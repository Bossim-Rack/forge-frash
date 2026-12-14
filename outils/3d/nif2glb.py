#!/usr/bin/env python3
"""
Convertit un modèle .nif de Skyrim Special Edition (armure, arme) en .glb pour le web.
  python3 nif2glb.py textures <fichier.nif>                       -> liste les textures utilisées
  python3 nif2glb.py convertir <fichier.nif> <dossier_data> <sortie.glb> [--taille 1024] [--normales-dx] [--sans motif1,motif2]
<dossier_data> : dossier où se trouvent les textures extraites (textures\\...).
Seules les formes visibles (BSTriShape et dérivées) sont gardées ; la peau du corps est retirée si demandé.
"""
import io, json, math, os, re, struct, sys

# ---------------------------------------------------------------- lecture
class Flux:
    def __init__(self, data, pos=0): self.d = data; self.p = pos
    def lire(self, fmt):
        v = struct.unpack_from('<' + fmt, self.d, self.p); self.p += struct.calcsize('<' + fmt); return v
    def u8(self): return self.lire('B')[0]
    def u16(self): return self.lire('H')[0]
    def u32(self): return self.lire('I')[0]
    def i32(self): return self.lire('i')[0]
    def u64(self): return self.lire('Q')[0]
    def f32(self): return self.lire('f')[0]
    def half(self): return self.lire('e')[0]
    def octets(self, n): b = self.d[self.p:self.p + n]; self.p += n; return b
    def chaine_courte(self): n = self.u8(); return self.octets(n).rstrip(b'\0').decode('cp1252', 'replace')
    def chaine(self): n = self.u32(); return self.octets(n).decode('cp1252', 'replace')


VF_VERTEX, VF_UV, VF_UV2, VF_NORMAL, VF_TANGENT, VF_COLORS, VF_SKINNED, VF_LAND, VF_EYE = (1 << i for i in range(9))
VF_FULLPREC = 0x400


def lire_sommets(f, desc, n, flux_sse):
    """Sommets au format BSVertexData (desc : vertex descriptor 64 bits)."""
    drap = (desc >> 44) & 0xFFFF
    taille_pos = ((desc & 0xFF00) >> 8) * 4
    pas = (desc & 0xF) * 4   # taille d'un sommet en octets : on se recale dessus après chaque sommet
    pos, uv, nor = [], [], []
    for _ in range(n):
        debut = f.p
        p = (0.0, 0.0, 0.0)
        if drap & VF_VERTEX and taille_pos <= 16:
            if drap & VF_FULLPREC or flux_sse: p = f.lire('fff'); f.f32()
            else: p = (f.half(), f.half(), f.half()); f.half()
        elif taille_pos > 16:
            p = f.lire('fff'); f.octets(taille_pos - 16); f.f32()
        t = (0.0, 0.0)
        if drap & VF_UV: t = (f.half(), f.half())
        if drap & VF_UV2: f.octets(4)
        nn = (0.0, 0.0, 1.0)
        if drap & VF_NORMAL:
            b = f.octets(4); nn = tuple(x / 255.0 * 2 - 1 for x in b[:3])
            if drap & VF_TANGENT: f.octets(4)
        if drap & VF_COLORS: f.octets(4)
        if drap & VF_SKINNED: f.octets(12)
        if drap & VF_EYE: f.octets(4)
        if pas: f.p = debut + pas
        pos.append(p); uv.append(t); nor.append(nn)
    return pos, uv, nor


class Nif:
    def __init__(self, data):
        f = Flux(data)
        fin = data.index(b'\n'); self.entete = data[:fin].decode('ascii', 'replace'); f.p = fin + 1
        self.version = f.u32(); f.u8(); self.user = f.u32(); nb = f.u32()
        self.bsver = 0
        if self.user >= 3:
            self.bsver = f.u32(); f.chaine_courte()
            if self.bsver > 130: f.u32()
            if self.bsver < 131: f.chaine_courte()
            f.chaine_courte()
            if self.bsver >= 103: f.chaine_courte()
        nt = f.u16(); types = [f.chaine() for _ in range(nt)]
        idx = [f.u16() & 0x7FFF for _ in range(nb)]
        tailles = [f.u32() for _ in range(nb)]
        ns = f.u32(); f.u32(); self.chaines = [f.chaine() for _ in range(ns)]
        ng = f.u32(); f.octets(4 * ng)
        self.blocs = []
        for k in range(nb):
            self.blocs.append((types[idx[k]], f.p, tailles[k])); f.p += tailles[k]
        self.data = data
        if not (self.version == 0x14020007 and self.user == 12 and self.bsver in (83, 100)):
            print('Attention : fichier %s (user %d, bsver %d) — prévu pour Skyrim SE (bsver 100).' % (self.entete, self.user, self.bsver), file=sys.stderr)

    def nom(self, i): return self.chaines[i] if 0 <= i < len(self.chaines) else ''
    def flux(self, k): return Flux(self.data, self.blocs[k][1])

    def objet_net(self, f):
        nom = self.nom(f.i32()); n = f.u32(); f.octets(4 * n); f.i32(); return nom

    def av(self, f):
        drap = f.u32(); t = f.lire('fff'); r = f.lire('9f'); s = f.f32(); f.i32()
        return drap, t, r, s

    def noeud(self, k):
        f = self.flux(k); nom = self.objet_net(f); drap, t, r, s = self.av(f)
        n = f.u32(); enfants = [f.i32() for _ in range(n)]
        return dict(nom=nom, drap=drap, t=t, r=r, s=s, enfants=enfants)

    def forme(self, k):
        f = self.flux(k); nom = self.objet_net(f); drap, t, r, s = self.av(f)
        f.lire('4f')
        if self.bsver > 139: f.lire('6f')
        peau, shader, alpha = f.i32(), f.i32(), f.i32()
        desc = f.u64()
        if self.user >= 12 and self.bsver < 130: ntri = f.u16()
        else: ntri = f.u32()
        nv = f.u16(); taille = f.u32()
        pos = uv = nor = tri = []
        if taille > 0:
            pos, uv, nor = lire_sommets(f, desc, nv, self.bsver == 100)
            tri = [f.lire('HHH') for _ in range(ntri)]
        return dict(nom=nom, drap=drap, t=t, r=r, s=s, peau=peau, shader=shader, alpha=alpha, pos=pos, uv=uv, nor=nor, tri=tri)

    def forme_le(self, k):
        """NiTriShape / NiTriStrips (format de Skyrim original) : géométrie dans un bloc NiTriShapeData / NiTriStripsData."""
        f = self.flux(k); nom = self.objet_net(f); drap, t, r, s = self.av(f)
        data, peau = f.i32(), f.i32()
        nm = f.u32(); f.octets(4 * nm); f.octets(4 * nm); f.i32(); f.u8()      # matériaux (noms, données, actif, à jour)
        shader, alpha = f.i32(), f.i32()
        pos = uv = nor = tri = []
        if 0 <= data < len(self.blocs):
            pos, uv, nor, tri = self.donnees_le(data)
        return dict(nom=nom, drap=drap, t=t, r=r, s=s, peau=-1, shader=shader, alpha=alpha, pos=pos, uv=uv, nor=nor, tri=tri)

    def donnees_le(self, k):
        typ = self.blocs[k][0]; f = self.flux(k)
        f.i32(); n = f.u16(); f.u8(); f.u8()                     # groupe, nb sommets, drapeaux
        pos = [f.lire('fff') for _ in range(n)] if f.u8() else []
        vf = f.u16()                                              # drapeaux de vecteurs (UV, tangentes)
        f.u32()                                                   # CRC du matériau (20.2.0.7)
        nor = []
        if f.u8():
            nor = [f.lire('fff') for _ in range(n)]
            if vf & 0x1000: f.octets(24 * n)                      # tangentes + bitangentes
        f.lire('4f')                                              # centre, rayon
        if f.u8(): f.octets(16 * n)                               # couleurs de sommets
        nuv = vf & 0x3F
        uvs = [[f.lire('ff') for _ in range(n)] for _ in range(nuv)]
        f.u16(); f.i32()                                          # cohérence, données additionnelles
        ntri = f.u16()
        tri = []
        if typ == 'NiTriShapeData':
            f.u32()
            if f.u8(): tri = [f.lire('HHH') for _ in range(ntri)]
        elif typ == 'NiTriStripsData':
            ns = f.u16(); lg = [f.u16() for _ in range(ns)]
            if f.u8():
                for l in lg:
                    b = [f.u16() for _ in range(l)]
                    for i in range(l - 2):
                        a_, b_, c_ = b[i], b[i + 1], b[i + 2]
                        if a_ == b_ or b_ == c_ or a_ == c_: continue
                        tri.append((a_, b_, c_) if i % 2 == 0 else (a_, c_, b_))
        uv = uvs[0] if uvs else [(0.0, 0.0)] * n
        if not nor: nor = [(0.0, 0.0, 1.0)] * n
        return pos, uv, nor, tri

    def partition(self, k):
        """NiSkinPartition (SSE) : sommets globaux + triangles « vrais » de chaque partition."""
        f = self.flux(k); np_ = f.u32()
        if not (self.user >= 12 and self.bsver == 100): raise ValueError('partition hors SSE')
        taille = f.u32(); tsom = f.u32(); desc = f.u64()
        nv = taille // tsom if tsom else 0
        pos, uv, nor = lire_sommets(f, desc, nv, True)   # SSE : positions toujours en float 32 bits
        tri = []
        for _ in range(np_):
            pnv, pnt, pnb, pns, pnw = f.lire('5H')
            f.octets(2 * pnb)
            if f.u8(): f.octets(2 * pnv)
            if f.u8(): f.octets(4 * pnv * pnw)
            longueurs = [f.u16() for _ in range(pns)]
            if f.u8():
                if pns: [f.octets(2 * l) for l in longueurs]
                else: f.octets(6 * pnt)
            if f.u8(): f.octets(pnv * pnw)
            f.u8(); f.u8()
            f.u64()
            tri += [f.lire('HHH') for _ in range(pnt)]
        return pos, uv, nor, tri

    def shader(self, k):
        typ = self.blocs[k][0]
        if typ != 'BSLightingShaderProperty': return dict(type=typ, textures=[], drap1=0, drap2=0)
        f = self.flux(k)
        if self.user >= 12 and self.bsver <= 139: f.u32()
        nom = self.objet_net(f)
        d1, d2 = f.u32(), f.u32()
        uvo = f.lire('ff'); uvs = f.lire('ff'); ts = f.i32()
        f.lire('3f'); f.f32(); f.u32()
        alpha = f.f32(); f.f32(); gloss = f.f32(); spec = f.lire('3f'); force = f.f32()
        tex = []
        if 0 <= ts < len(self.blocs) and self.blocs[ts][0] == 'BSShaderTextureSet':
            g = self.flux(ts); n = g.i32(); tex = [g.chaine() for _ in range(n)]
        return dict(type=typ, textures=tex, drap1=d1, drap2=d2, uv_decalage=uvo, uv_echelle=uvs, alpha=alpha, brillance=gloss, speculaire=spec, force=force)

    def alpha_prop(self, k):
        if not (0 <= k < len(self.blocs)) or self.blocs[k][0] != 'NiAlphaProperty': return None
        f = self.flux(k); self.objet_net(f); drap = f.u16(); seuil = f.u8()
        return dict(melange=bool(drap & 1), test=bool(drap & 0x200), seuil=seuil)

    def formes(self):
        """Toutes les formes visibles, avec leur transformation cumulée depuis la racine."""
        res = []
        def mat(r, s):
            return [[r[0] * s, r[1] * s, r[2] * s], [r[3] * s, r[4] * s, r[5] * s], [r[6] * s, r[7] * s, r[8] * s]]
        def compose(A, B):   # (M, t) parent ∘ enfant
            (Ma, ta), (Mb, tb) = A, B
            M = [[sum(Ma[i][k] * Mb[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
            t = tuple(sum(Ma[i][k] * tb[k] for k in range(3)) + ta[i] for i in range(3))
            return M, t
        vus = set()
        def visiter(k, T):
            if k < 0 or k >= len(self.blocs) or k in vus: return
            vus.add(k); typ = self.blocs[k][0]
            if typ in ('BSTriShape', 'BSSubIndexTriShape', 'BSMeshLODTriShape', 'BSDynamicTriShape'):
                s = self.forme(k)
                if s['drap'] & 1: return   # caché
                if s['peau'] >= 0 and not s['pos']:
                    g = self.flux(s['peau']); g.i32(); part = g.i32()
                    if 0 <= part < len(self.blocs) and self.blocs[part][0] == 'NiSkinPartition':
                        s['pos'], s['uv'], s['nor'], s['tri'] = self.partition(part)
                s['T'] = compose(T, (mat(s['r'], s['s']), s['t'])); s['bloc'] = k
                res.append(s)
            elif typ in ('NiTriShape', 'NiTriStrips', 'BSLODTriShape'):
                try: s = self.forme_le(k)
                except Exception as e:
                    print('  forme illisible (%s) : %s' % (typ, e), file=sys.stderr); return
                if s['drap'] & 1: return
                s['T'] = compose(T, (mat(s['r'], s['s']), s['t'])); s['bloc'] = k
                res.append(s)
            elif 'Node' in typ:
                try: n = self.noeud(k)
                except Exception: return
                if n['drap'] & 1 and k != 0: return
                T2 = compose(T, (mat(n['r'], n['s']), n['t'])) if k != 0 else T
                for e in n['enfants']: visiter(e, T2)
        visiter(0, ([[1, 0, 0], [0, 1, 0], [0, 0, 1]], (0.0, 0.0, 0.0)))
        return res


# ---------------------------------------------------------------- textures
def chemin_texture(t):
    t = t.replace('/', '\\').lower().strip()
    if not t: return ''
    if not t.startswith('textures\\'): t = 'textures\\' + t
    return t


def charger_dds(data_dir, t):
    from PIL import Image
    p = os.path.join(data_dir, *chemin_texture(t).split('\\'))
    if not os.path.exists(p): return None
    im = Image.open(p); im.load(); return im


def encoder(im, taille, alpha, qualite=88):
    from PIL import Image
    if max(im.size) > taille:
        r = taille / max(im.size); im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    b = io.BytesIO()
    if alpha:
        im.convert('RGBA').save(b, 'PNG', optimize=False); return b.getvalue(), 'image/png'
    im.convert('RGB').save(b, 'JPEG', quality=qualite, optimize=True); return b.getvalue(), 'image/jpeg'


# ---------------------------------------------------------------- glb
def glb(formes, nif, data_dir, taille_tex=1024, normales_dx=False, echelle=1 / 70.0):
    from PIL import Image, ImageChops
    bin_ = bytearray(); vues, accs, images, textures, materiaux, meshes, noeuds = [], [], [], [], [], [], []
    def vue(octets, cible=None):
        while len(bin_) % 4: bin_.append(0)
        v = {'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(octets)}
        if cible: v['target'] = cible
        bin_.extend(octets); vues.append(v); return len(vues) - 1
    def image(im, alpha):
        oct_, mime = encoder(im, taille_tex, alpha)
        images.append({'bufferView': vue(oct_), 'mimeType': mime}); textures.append({'source': len(images) - 1, 'sampler': 0})
        return len(textures) - 1
    cache_mat = {}
    for s in formes:
        if not s['pos'] or not s['tri']: continue
        sh = nif.shader(s['shader']) if s['shader'] >= 0 else dict(textures=[], type='')
        if sh['type'] == 'BSEffectShaderProperty': continue   # effets lumineux : ignorés
        al = nif.alpha_prop(s['alpha'])
        tex = sh['textures']
        if tex and re.search(r'^textures\\actors?\\(character|beast)', chemin_texture(tex[0])): continue   # peau du personnage (bras, mains, corps)
        cle = (tuple(tex[:2]) if tex else (), bool(al and (al['test'] or al['melange'])))
        if cle not in cache_mat:
            m = {'name': (chemin_texture(tex[0]).split('\\')[-1] if tex else 'sans texture'), 'pbrMetallicRoughness': {'metallicFactor': 0.0, 'roughnessFactor': 0.6}, 'doubleSided': True}
            dif = charger_dds(data_dir, tex[0]) if tex and tex[0] else None
            nor = charger_dds(data_dir, tex[1]) if len(tex) > 1 and tex[1] else None
            if dif is not None:
                a = bool(al and (al['test'] or al['melange'])) and dif.mode == 'RGBA'
                m['pbrMetallicRoughness']['baseColorTexture'] = {'index': image(dif, a)}
                if a:
                    if al['test']: m['alphaMode'] = 'MASK'; m['alphaCutoff'] = round(al['seuil'] / 255, 3)
                    else: m['alphaMode'] = 'BLEND'
            if nor is not None:
                n = nor.convert('RGBA'); r, g, b, spec = n.split()
                if normales_dx: g = ImageChops.invert(g)
                m['normalTexture'] = {'index': image(Image.merge('RGB', (r, g, b)), False)}
                # brillance : le canal alpha de la carte de normales sert de masque spéculaire
                rough = spec.point(lambda v: int(255 - v * 0.55)); metal = spec.point(lambda v: int(v * 0.5))
                m['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': image(Image.merge('RGB', (Image.new('L', spec.size, 255), rough, metal)), False)}
                m['pbrMetallicRoughness']['metallicFactor'] = 1.0; m['pbrMetallicRoughness']['roughnessFactor'] = 1.0
            materiaux.append(m); cache_mat[cle] = len(materiaux) - 1
        # sommets : repère de Skyrim (Z vers le haut, Y vers l'avant) -> glTF (Y vers le haut, +Z vers le spectateur)
        M, t = s['T']
        def tr(p):
            x = sum(M[0][k] * p[k] for k in range(3)) + t[0]; y = sum(M[1][k] * p[k] for k in range(3)) + t[1]; z = sum(M[2][k] * p[k] for k in range(3)) + t[2]
            return (-x * echelle, z * echelle, y * echelle)
        def trn(n):
            x = sum(M[0][k] * n[k] for k in range(3)); y = sum(M[1][k] * n[k] for k in range(3)); z = sum(M[2][k] * n[k] for k in range(3))
            l = math.sqrt(x * x + y * y + z * z) or 1; return (-x / l, z / l, y / l)
        P = [tr(p) for p in s['pos']]; N = [trn(n) for n in s['nor']]
        nv = len(P)
        tri = [x for x in s['tri'] if max(x) < nv]
        mn = [min(p[i] for p in P) for i in range(3)]; mx = [max(p[i] for p in P) for i in range(3)]
        a_pos = len(accs); accs.append({'bufferView': vue(struct.pack('<%df' % (3 * nv), *[c for p in P for c in p]), 34962), 'componentType': 5126, 'count': nv, 'type': 'VEC3', 'min': mn, 'max': mx})
        a_nor = len(accs); accs.append({'bufferView': vue(struct.pack('<%df' % (3 * nv), *[c for n in N for c in n]), 34962), 'componentType': 5126, 'count': nv, 'type': 'VEC3'})
        a_uv = len(accs); accs.append({'bufferView': vue(struct.pack('<%df' % (2 * nv), *[c for u in s['uv'] for c in u]), 34962), 'componentType': 5126, 'count': nv, 'type': 'VEC2'})
        a_idx = len(accs); accs.append({'bufferView': vue(struct.pack('<%dH' % (3 * len(tri)), *[i for x in tri for i in x]), 34963), 'componentType': 5123, 'count': 3 * len(tri), 'type': 'SCALAR'})
        meshes.append({'name': s['nom'], 'primitives': [{'attributes': {'POSITION': a_pos, 'NORMAL': a_nor, 'TEXCOORD_0': a_uv}, 'indices': a_idx, 'material': cache_mat[cle]}]})
        noeuds.append({'name': s['nom'], 'mesh': len(meshes) - 1})
    if not meshes: raise ValueError('Aucune forme visible dans ce modèle.')
    while len(bin_) % 4: bin_.append(0)
    g = {'asset': {'version': '2.0', 'generator': 'Forge de Frash — nif2glb'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(noeuds)))}], 'nodes': noeuds, 'meshes': meshes,
         'materials': materiaux, 'accessors': accs, 'bufferViews': vues, 'buffers': [{'byteLength': len(bin_)}],
         'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]}
    if images: g['images'] = images; g['textures'] = textures
    j = json.dumps(g, separators=(',', ':')).encode()
    while len(j) % 4: j += b' '
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    return out


def main(a):
    if len(a) >= 2 and a[0] == 'textures':
        n = Nif(open(a[1], 'rb').read()); vues = set()
        for s in n.formes():
            if s['shader'] < 0: continue
            sh = n.shader(s['shader'])
            print('# forme « %s » : %d sommets, %d triangles, shader %s' % (s['nom'], len(s['pos']), len(s['tri']), sh['type']))
            for t in sh['textures']:
                c = chemin_texture(t)
                if c and c not in vues: vues.add(c); print(c)
        return 0
    if len(a) >= 4 and a[0] == 'convertir':
        taille = int(a[a.index('--taille') + 1]) if '--taille' in a else 1024
        n = Nif(open(a[1], 'rb').read())
        formes = n.formes()
        if '--sans' in a:
            motifs = [m for m in a[a.index('--sans') + 1].lower().split(',') if m]   # plusieurs motifs séparés par des virgules
            formes = [s for s in formes if not any(m in s['nom'].lower() for m in motifs)]
        out = glb(formes, n, a[2], taille, '--normales-dx' in a)
        open(a[3], 'wb').write(out)
        print('%s : %d forme(s), %.1f Ko' % (a[3], len(formes), len(out) / 1024))
        return 0
    print(__doc__); return 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
