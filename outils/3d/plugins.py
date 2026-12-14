#!/usr/bin/env python3
"""
Inventaire des armes et armures définies dans les plugins du jeu (.esm/.esp/.esl), en lecture seule.
  python outils\\3d\\plugins.py "<dossier Data>" modeles-source\\objets.json
Pour chaque arme (WEAP) et armure (ARMO) : nom affiché (y compris les noms traduits du jeu de base,
lus dans les fichiers Strings), type (une main, arc, torse, casque…), modèle 3D porté et modèle au sol.
Les noms traduits sont cherchés en français, puis en anglais.
"""
import json, os, re, struct, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bsa import BSA

LANGUES = ('french', 'english')
ARMES = {0: 'Mains nues', 1: 'Épée', 2: 'Dague', 3: 'Hache', 4: 'Masse', 5: 'Espadon', 6: 'Hache de guerre', 7: 'Arc', 8: 'Bâton', 9: 'Arbalète'}
# emplacements du corps (BOD2/BODT, bit = numéro d'emplacement - 30)
SLOTS = [(9, 'Bouclier'), (2, 'Torse'), (0, 'Casque'), (1, 'Casque'), (12, 'Casque'), (3, 'Gants'), (7, 'Bottes'), (5, 'Bijou'), (6, 'Bijou'), (4, 'Avant-bras')]


def lire_strings(data, dl):
    n, taille = struct.unpack_from('<II', data, 0)
    base = 8 + 8 * n; res = {}
    for k in range(n):
        ident, ofs = struct.unpack_from('<II', data, 8 + 8 * k)
        p = base + ofs
        if dl: l = struct.unpack_from('<I', data, p)[0]; s = data[p + 4:p + 4 + l]
        else: s = data[p:data.index(b'\0', p)]
        s = s.rstrip(b'\0')
        try: res[ident] = s.decode('utf-8')
        except UnicodeDecodeError: res[ident] = s.decode('cp1252', 'replace')
    return res


class Plugin:
    def __init__(self, chemin):
        self.nom = os.path.basename(chemin)
        self.data = open(chemin, 'rb').read()
        self.masters = []
        self.localise = False
        self.records = {}   # type -> [ (formid_global, subrecords) ]
        self._lire()

    def _subs(self, d):
        i, n, res, grande = 0, len(d), [], None
        while i + 6 <= n:
            t = d[i:i + 4].decode('ascii', 'replace'); l = struct.unpack_from('<H', d, i + 4)[0]; i += 6
            if t == 'XXXX': grande = struct.unpack_from('<I', d, i)[0]; i += l; continue
            if grande is not None: l = grande; grande = None
            res.append((t, d[i:i + l])); i += l
        return res

    def _record(self, p):
        typ = self.data[p:p + 4].decode('ascii', 'replace')
        taille, drap, fid = struct.unpack_from('<III', self.data, p + 4)
        d = self.data[p + 24:p + 24 + taille]
        if drap & 0x40000: d = zlib.decompress(d[4:])
        return typ, drap, fid, d, p + 24 + taille

    def _lire(self):
        typ, drap, fid, d, p = self._record(0)
        if typ != 'TES4': raise ValueError('pas un plugin')
        self.localise = bool(drap & 0x80)
        self.masters = [v.rstrip(b'\0').decode('cp1252').lower() for t, v in self._subs(d) if t == 'MAST']
        n = len(self.data)
        while p + 24 <= n:
            if self.data[p:p + 4] != b'GRUP': break
            gt = struct.unpack_from('<I', self.data, p + 4)[0]
            label = self.data[p + 8:p + 12].decode('ascii', 'replace')
            if label in ('WEAP', 'ARMO', 'ARMA'):
                q, fin = p + 24, p + gt
                while q < fin:
                    if self.data[q:q + 4] == b'GRUP': q += struct.unpack_from('<I', self.data, q + 4)[0]; continue
                    try: t, dr, f, dd, q2 = self._record(q)
                    except Exception: break
                    if not dr & 0x20:   # pas supprimé
                        self.records.setdefault(t, []).append((self.cle(f), dict_subs(self._subs(dd))))
                    q = q2
            p += gt

    def cle(self, fid):
        i = fid >> 24
        prop = self.masters[i] if i < len(self.masters) else self.nom.lower()
        return '%s:%06X' % (prop, fid & 0xFFFFFF)


def dict_subs(subs):
    d = {}
    for t, v in subs: d.setdefault(t, []).append(v)
    return d


def chaine(v): return v.split(b'\0')[0].decode('cp1252', 'replace')


def main(a):
    if not a: print(__doc__); return 1
    data = a[0]; sortie = a[1] if len(a) > 1 else None
    fichiers = [f for f in os.listdir(data) if f.lower().endswith(('.esm', '.esp', '.esl'))]
    ordre = ['skyrim.esm', 'update.esm', 'dawnguard.esm', 'hearthfires.esm', 'dragonborn.esm']
    fichiers.sort(key=lambda f: (ordre.index(f.lower()) if f.lower() in ordre else (5 if f.lower().startswith('cc') else 6), 0 if f.lower().endswith('.esm') else 1, f.lower()))
    # chaînes traduites : fichiers Strings libres ou dans les archives
    strings = {}
    def charger_strings(plug):
        base = os.path.splitext(plug)[0].lower()
        for lang in LANGUES:
            trouve = {}
            for ext, dl in (('strings', False),):
                nomf = 'strings\\%s_%s.%s' % (base, lang, ext)
                libre = os.path.join(data, 'Strings', '%s_%s.%s' % (base, lang, ext))
                if os.path.exists(libre): trouve = lire_strings(open(libre, 'rb').read(), dl)
                else:
                    for arch in sorted(f for f in os.listdir(data) if f.lower().endswith('.bsa')):
                        try: b = BSA(os.path.join(data, arch))
                        except Exception: continue
                        e = [x for x in b.fichiers if x[0] == nomf]
                        if e: trouve = lire_strings(b.lire(e[0]), dl); break
            if trouve: return trouve, lang
        return {}, None
    armes, armures, arma = {}, {}, {}
    for f in fichiers:
        try: pl = Plugin(os.path.join(data, f))
        except Exception as e: print('!', f, e); continue
        if pl.localise and f.lower() not in strings:
            strings[f.lower()], lang = charger_strings(f)
            print('%s : noms traduits (%s, %d)' % (f, lang, len(strings[f.lower()])))
        def nom(s):
            if 'FULL' not in s: return ''
            v = s['FULL'][0]
            if pl.localise and len(v) == 4: return strings.get(f.lower(), {}).get(struct.unpack('<I', v)[0], '')
            return chaine(v)
        for cle, s in pl.records.get('ARMA', []):
            m2 = chaine(s['MOD2'][0]) if 'MOD2' in s else ''
            r = pl.cle(struct.unpack('<I', s['RNAM'][0])[0]) if 'RNAM' in s else ''
            arma[cle] = dict(modele=m2, race=r, plugin=f)
        for cle, s in pl.records.get('WEAP', []):
            anim = s['DNAM'][0][0] if 'DNAM' in s and s['DNAM'][0] else None
            armes[cle] = dict(famille='arme', id=cle, plugin=f, edid=chaine(s['EDID'][0]) if 'EDID' in s else '', nom=nom(s),
                              type=ARMES.get(anim, '?'), modele=chaine(s['MODL'][0]) if 'MODL' in s else '',
                              modele_ref=pl.cle(struct.unpack('<I', s['CNAM'][0])[0]) if 'CNAM' in s else '')
        for cle, s in pl.records.get('ARMO', []):
            bits = 0
            if 'BOD2' in s: bits = struct.unpack_from('<I', s['BOD2'][0])[0]
            elif 'BODT' in s: bits = struct.unpack_from('<I', s['BODT'][0])[0]
            t = next((n for b, n in SLOTS if bits >> b & 1), 'Autre')
            armures[cle] = dict(famille='armure', id=cle, plugin=f, edid=chaine(s['EDID'][0]) if 'EDID' in s else '', nom=nom(s), type=t,
                                sol=chaine(s['MOD2'][0]) if 'MOD2' in s else '',
                                arma=[pl.cle(struct.unpack('<I', v)[0]) for v in s.get('MODL', []) if len(v) == 4],
                                modele_ref=pl.cle(struct.unpack('<I', s['TNAM'][0])[0]) if 'TNAM' in s else '')
    # modèle porté : premier ARMA non spécifique aux Argoniens/Khajiits
    for x in armures.values():
        mods = [arma[k]['modele'] for k in x.pop('arma') if k in arma and arma[k]['modele']]
        bons = [m for m in mods if not re.search(r'(arg|kha|argonian|khajiit|beast)', m.lower())]
        tiers = [m for m in bons if '1stperson' not in m.lower()]   # vue à la troisième personne de préférence
        x['modele'] = (tiers or bons or mods or [''])[0]
        x['modeles'] = mods
    tout = [x for x in list(armes.values()) + list(armures.values()) if x['nom']]
    print('Armes nommées : %d ; armures nommées : %d' % (sum(1 for x in tout if x['famille'] == 'arme'), sum(1 for x in tout if x['famille'] == 'armure')))
    if sortie:
        json.dump(tout, open(sortie, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        print('Écrit :', sortie)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
