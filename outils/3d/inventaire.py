#!/usr/bin/env python3
"""
Inventaire des armures présentes dans les archives du jeu (lecture seule, rien n'est extrait).
  python outils\\3d\\inventaire.py "<dossier Data du jeu>" [fichier_sortie]
Parcourt toutes les archives .bsa du dossier (jeu de base, DLC, Creations), garde les modèles portés
(meshes\\armor\\... et meshes\\clothes\\...), sans les vues à la première personne, les objets posés au sol,
les doublons de poids (_0/_1) ni les versions féminines, puis compte les pièces par ensemble et par type.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bsa import BSA

TYPES = [  # (type, motifs dans le nom du fichier) : le premier qui correspond gagne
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
            m = re.match(r'^meshes\\(armor|clothes)\\(.+)\.nif$', chemin)
            if not m: continue
            parties = m.group(2).split('\\')
            fichier = parties[-1]
            if '1stperson' in fichier or re.search(r'(go|_go|gnd|ground)$', fichier): continue
            if any(p in ('f', 'female') for p in parties[1:-1]): continue
            if re.search(r'_0$', fichier): continue
            base = re.sub(r'_1$', '', fichier)
            ensemble = parties[0] if len(parties) > 1 else '(racine)'
            pieces.setdefault((m.group(1), ensemble, base), (type_de(base), nom_arch))
    lignes = []
    par_type, ensembles = {}, {}
    for (fam, ens, base), (t, arch) in sorted(pieces.items()):
        par_type[t] = par_type.get(t, 0) + 1
        ensembles.setdefault((fam, ens), []).append((t, base, arch))
    lignes.append('INVENTAIRE DES ARMURES ET VÊTEMENTS (%d archives lues)' % len(archives))
    lignes.append('Pièces portables : %d, dans %d ensembles' % (len(pieces), len(ensembles)))
    lignes.append('Par type : ' + ', '.join('%s %d' % (t, par_type[t]) for t in sorted(par_type, key=lambda x: -par_type[x])))
    for fam in ('armor', 'clothes'):
        sel = {k: v for k, v in ensembles.items() if k[0] == fam}
        lignes.append('')
        lignes.append('== %s : %d ensembles, %d pièces' % ('ARMURES' if fam == 'armor' else 'VÊTEMENTS', len(sel), sum(len(v) for v in sel.values())))
        for (f, ens), l in sorted(sel.items()):
            lignes.append('%s (%s) : %s' % (ens, l[0][2], ', '.join('%s=%s' % (t, b) for t, b, _ in sorted(l))))
    texte = '\n'.join(lignes)
    if sortie:
        open(sortie, 'w', encoding='utf-8').write(texte + '\n')
        print('\n'.join(lignes[:3])); print('Détail écrit dans', sortie)
    else:
        print(texte)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
