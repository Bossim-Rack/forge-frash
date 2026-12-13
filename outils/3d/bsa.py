#!/usr/bin/env python3
"""
Lecture des archives .bsa de Skyrim (LE v104 / SE-AE v105), sans dépendance.
  python bsa.py lister  <archive.bsa> [motif]            -> liste les fichiers (motif : expression régulière, sans casse)
  python bsa.py extraire <archive.bsa> <motif> <dossier> -> extrait les fichiers dont le chemin correspond
Ne modifie jamais l'archive : lecture seule.
"""
import os, re, struct, sys, zlib


def lz4_bloc(src, dst):
    """Décompresse un bloc LZ4 (format brut) en l'ajoutant à dst (bytearray) : les blocs liés se réfèrent à ce qui précède."""
    i, n = 0, len(src)
    while i < n:
        jeton = src[i]; i += 1
        lit = jeton >> 4
        if lit == 15:
            while True:
                b = src[i]; i += 1; lit += b
                if b != 255: break
        dst += src[i:i + lit]; i += lit
        if i >= n: break
        dec = src[i] | (src[i + 1] << 8); i += 2
        if dec == 0: raise ValueError('LZ4 : décalage nul')
        lon = jeton & 15
        if lon == 15:
            while True:
                b = src[i]; i += 1; lon += b
                if b != 255: break
        lon += 4
        debut = len(dst) - dec
        if debut < 0: raise ValueError('LZ4 : décalage hors limites')
        if dec >= lon: dst += dst[debut:debut + lon]
        else:
            for k in range(lon): dst.append(dst[debut + k])


def lz4_trame(data):
    """Décompresse une trame LZ4 (magic 0x184D2204), comme dans les BSA de Skyrim SE."""
    if struct.unpack_from('<I', data, 0)[0] != 0x184D2204: raise ValueError('LZ4 : trame invalide')
    flg = data[4]; i = 6
    if flg & 0x08: i += 8          # taille du contenu
    if flg & 0x01: i += 4          # identifiant de dictionnaire
    i += 1                          # somme de contrôle de l'en-tête
    sortie = bytearray()
    while True:
        taille = struct.unpack_from('<I', data, i)[0]; i += 4
        if taille == 0: break
        brut = taille & 0x80000000; taille &= 0x7FFFFFFF
        bloc = data[i:i + taille]; i += taille
        if brut: sortie += bloc
        else: lz4_bloc(bloc, sortie)
        if flg & 0x10: i += 4      # somme de contrôle du bloc
    return bytes(sortie)


class BSA:
    def __init__(self, chemin):
        self.chemin = chemin
        self.f = open(chemin, 'rb')
        h = self.f.read(36)
        magie, self.version, ofs, self.drapeaux, nd, nf, lnd, lnf, _ = struct.unpack('<4sIIIIIIIH', h[:34])
        if magie != b'BSA\0' or self.version not in (103, 104, 105): raise ValueError('Archive BSA non reconnue (version %s)' % self.version)
        self.f.seek(ofs)
        dossiers = []
        for _ in range(nd):
            if self.version == 105:
                _, compte, _, decal = struct.unpack('<QIIQ', self.f.read(24))
            else:
                _, compte, decal = struct.unpack('<QII', self.f.read(16))
            dossiers.append(compte)
        fichiers = []   # [dossier, taille, décalage]
        for compte in dossiers:
            nom = ''
            if self.drapeaux & 1:
                l = self.f.read(1)[0]; nom = self.f.read(l)[:-1].decode('cp1252')
            for _ in range(compte):
                _, taille, decal = struct.unpack('<QII', self.f.read(16))
                fichiers.append([nom, taille, decal])
        noms = self.f.read(lnf).split(b'\0') if self.drapeaux & 2 else []
        self.fichiers = []
        for k, (d, taille, decal) in enumerate(fichiers):
            nom = noms[k].decode('cp1252') if k < len(noms) else '?'
            self.fichiers.append(((d + '\\' + nom).lower().replace('/', '\\'), taille, decal))

    def lire(self, entree):
        chemin, taille, decal = entree
        comp = bool(self.drapeaux & 4) != bool(taille & 0x40000000)
        taille &= 0x3FFFFFFF
        self.f.seek(decal)
        if self.drapeaux & 0x100:   # noms intégrés devant les données
            l = self.f.read(1)[0]; self.f.read(l); taille -= l + 1
        data = self.f.read(taille)
        if not comp: return data
        orig = struct.unpack_from('<I', data, 0)[0]; data = data[4:]
        out = lz4_trame(data) if self.version == 105 else zlib.decompress(data)
        if len(out) != orig: raise ValueError('Taille décompressée inattendue pour ' + chemin)
        return out


def main(a):
    if len(a) < 2 or a[0] not in ('lister', 'extraire'):
        print(__doc__); return 1
    b = BSA(a[1])
    motif = re.compile(a[2], re.I) if len(a) > 2 else None
    choix = [e for e in b.fichiers if not motif or motif.search(e[0])]
    if a[0] == 'lister':
        for e in choix: print(e[0])
        print('-- %d fichier(s) sur %d' % (len(choix), len(b.fichiers)))
        return 0
    if len(a) < 4: print(__doc__); return 1
    for e in choix:
        dest = os.path.join(a[3], *e[0].split('\\'))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, 'wb') as s: s.write(b.lire(e))
        print('extrait :', e[0])
    print('-- %d fichier(s) extrait(s)' % len(choix))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
