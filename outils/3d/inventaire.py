#!/usr/bin/env python3
"""
Inventaire des armures présentes dans les archives du jeu (lecture seule, rien n'est extrait).
  python outils\\3d\\inventaire.py "<dossier Data du jeu>" [fichier_sortie]
Parcourt toutes les archives .bsa du dossier, garde les modèles portés (meshes\\[dlc..\\]armor|clothes\\...),
sans les vues à la première personne, les objets posés au sol, les doublons de poids (_0/_1), les versions
féminines ni les variantes pour Argoniens, Khajiits ou Orques, puis compte les pièces par origine, ensemble et type.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bsa import BSA

TYPES = [  # (type, motifs dans le nom du fichier) : le premier qui correspond gagne
    ('Bijou', ('amulet', 'necklace', 'ring', 'circlet', 'torc')),
    ('Bouclier', ('shield',)),
    ('Casque', ('helmet', 'helm', 'hood', 'mask', 'crown', 'circlet', 'hat', 'cowl', 'head')),
    ('Gants', ('gauntlet', 'glove', 'bracer', 'hand', 'vambrace')),
    ('Bottes', ('boot', 'shoe', 'feet', 'foot')),
    ('Torse', ('cuirass', 'armor', 'body', 'robe', 'outfit', 'clothes', 'torso', 'chest', 'tunic', 'shirt', 'dress', 'jerkin')),
]


def type_de(nom):
    for t, mots in TYPES:
        if any(m in nom for m in mots): return t
    return 'Autre'


def origine(arch):
    a = arch.lower()
    if a.startswith('skyrim - '): return 'Jeu de base'
    if a.split('.')[0] in ('dawnguard', 'dragonborn', 'hearthfires', 'update', 'highrestexturepack01', 'highrestexturepack02', 'highrestexturepack03'): return 'DLC'
    if a.startswith('cc'): return 'Creations (AE)'
    return 'Mods'


VARIANTE = re.compile(r'(^1st)|(fx$)|(static$)|(^demo)|(_?(arg|kha|argonian|khajiit|orc)\d*$)|(helmet(arg|kha|orc)$)|(gauntlets(arg|kha)$)|(empty$)|(gnd$)|(go(_[fm])?$)|(_?go$)')


def main(a):
    if not a: print(__doc__); return 1
    data = a[0]
    sortie = a[1] if len(a) > 1 else None
    archives = sorted(f for f in os.listdir(data) if f.lower().endswith('.bsa'))
    pieces = {}   # (famille, ensemble, fichier sans _0/_1) -> (type, archive)
    for nom_arch in archives:
        try: b = BSA(os.path.join(data, nom_arch))
        except Exception as e: print('!', nom_arch, ':', e); continue
        for chemin, _, _ in b.fichiers:
            m = re.match(r'^meshes\\(?:(dlc0\d|[^\\]+)\\)??(armor|clothes)\\(.+)\.nif$', chemin)
            if not m: continue
            parties = m.group(3).split('\\')
            fichier = parties[-1]
            if '1stperson' in fichier or VARIANTE.search(re.sub(r'_[01]$', '', fichier)): continue
            if any(p in ('f', 'female') for p in parties[1:-1]): continue
            if re.search(r'_0$', fichier): continue
            base = re.sub(r'_1$', '', fichier)
            ensemble = (m.group(1) + '/' if m.group(1) else '') + (parties[0] if len(parties) > 1 else '(racine)')
            pieces.setdefault((m.group(2), ensemble, base), (type_de(base), nom_arch))
    # versions féminines nommées « …f » quand la version masculine existe dans le même ensemble
    for (fam, ens, base) in list(pieces):
        if base.endswith('f') and ((fam, ens, base[:-1]) in pieces or (fam, ens, base[:-1] + 'm') in pieces):
            del pieces[(fam, ens, base)]
    for (fam, ens, base) in list(pieces):
        if base.endswith('m') and (fam, ens, base[:-1] + 'f') not in pieces and (fam, ens, base[:-1]) in pieces:
            del pieces[(fam, ens, base)]
    lignes = []
    par_type, ensembles = {}, {}
    for (fam, ens, base), (t, arch) in sorted(pieces.items()):
        par_type[t] = par_type.get(t, 0) + 1
        ensembles.setdefault((fam, ens), []).append((t, base, arch))
    lignes.append('INVENTAIRE DES ARMURES ET VÊTEMENTS (%d archives lues)' % len(archives))
    lignes.append('Pièces portables : %d, dans %d ensembles' % (len(pieces), len(ensembles)))
    lignes.append('Par type : ' + ', '.join('%s %d' % (t, par_type[t]) for t in sorted(par_type, key=lambda x: -par_type[x])))
    par_orig = {}
    for (fam, ens), l in ensembles.items():
        o = origine(l[0][2]); x = par_orig.setdefault((o, fam), [0, 0]); x[0] += 1; x[1] += len(l)
    for o in ('Jeu de base', 'DLC', 'Creations (AE)', 'Mods'):
        ar, vt = par_orig.get((o, 'armor'), [0, 0]), par_orig.get((o, 'clothes'), [0, 0])
        if ar[0] or vt[0]: lignes.append('%s : armures %d ensembles / %d pièces ; vêtements %d ensembles / %d pièces' % (o, ar[0], ar[1], vt[0], vt[1]))
    for fam in ('armor', 'clothes'):
        sel = {k: v for k, v in ensembles.items() if k[0] == fam}
        lignes.append('')
        lignes.append('== %s : %d ensembles, %d pièces' % ('ARMURES' if fam == 'armor' else 'VÊTEMENTS', len(sel), sum(len(v) for v in sel.values())))
        for (f, ens), l in sorted(sel.items(), key=lambda kv: (['Jeu de base', 'DLC', 'Creations (AE)', 'Mods'].index(origine(kv[1][0][2])), kv[0][1])):
            lignes.append('[%s] %s (%s) : %s' % (origine(l[0][2]), ens, l[0][2], ', '.join('%s=%s' % (t, b) for t, b, _ in sorted(l))))
    texte = '\n'.join(lignes)
    if sortie:
        open(sortie, 'w', encoding='utf-8').write(texte + '\n')
        print('\n'.join(l for l in lignes if l and not l.startswith('['))); print('Détail écrit dans', sortie)
    else:
        print(texte)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
