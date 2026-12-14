#!/usr/bin/env python3
"""
Convertit tout un lot de pièces en .glb d'après un plan (JSON), sans jamais écrire dans le dossier du jeu.
  python outils\\3d\\lot.py "<dossier Data>" <plan.json> [dossier_sortie]
Pour chaque pièce du plan : cherche le modèle (fichier libre dans Data\\meshes, sinon dans les archives .bsa),
l'extrait dans modeles-source\\, extrait ses textures de la même façon, le convertit en .glb et l'ajuste
(gants côte à côte, boucliers et armes debout). Un rapport est écrit à côté de la sortie.
Plan : [{"sortie": "fer-armure", "modele": "armor\\\\iron\\\\male\\\\cuirasslight_1.nif",
         "ajuster": ["--paire"] ou ["--pivoter-x", "-90"], "taille": 1024, "sans": "scb"}, ...]
"""
import importlib.util, json, os, re, sys, time, traceback
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from bsa import BSA
import nif2glb


def charger(nom, fichier):
    spec = importlib.util.spec_from_file_location(nom, os.path.join(ICI, fichier))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


ajuster = charger('ajuster_glb', 'ajuster-glb.py')


class Sources:
    """Fichiers du jeu : d'abord les fichiers libres de Data, puis les archives (la dernière chargée gagne)."""
    def __init__(self, data):
        self.data = data
        self.index = {}
        archives = sorted(f for f in os.listdir(data) if f.lower().endswith('.bsa'))
        archives.sort(key=lambda f: 0 if f.lower().startswith('skyrim - ') else 1)
        for a in archives:
            try: b = BSA(os.path.join(data, a))
            except Exception as e: print('!', a, e); continue
            for e in b.fichiers: self.index[e[0]] = (b, e)
        print('%d archives indexées, %d fichiers' % (len(archives), len(self.index)))

    def lire(self, chemin):
        chemin = chemin.replace('/', '\\').lower().lstrip('\\')
        libre = os.path.join(self.data, *chemin.split('\\'))
        if os.path.exists(libre): return open(libre, 'rb').read()
        if chemin in self.index:
            b, e = self.index[chemin]; return b.lire(e)
        return None


def copier(src, chemin, dossier):
    """Extrait un fichier du jeu vers modeles-source (si pas déjà fait)."""
    dest = os.path.join(dossier, *chemin.replace('/', '\\').lower().split('\\'))
    if os.path.exists(dest): return dest
    d = src.lire(chemin)
    if d is None: return None
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, 'wb').write(d)
    return dest


def main(a):
    if len(a) < 2: print(__doc__); return 1
    data, plan = a[0], json.load(open(a[1], encoding='utf-8'))
    sortie = a[2] if len(a) > 2 else os.path.join('modeles-source', 'glb')
    source = 'modeles-source'   # fichiers extraits du jeu (jamais publiés)
    os.makedirs(sortie, exist_ok=True)
    src = Sources(data)
    rapport = []
    t0 = time.time()
    for k, p in enumerate(plan, 1):
        r = dict(sortie=p['sortie'], modele=p['modele'])
        try:
            m = copier(src, 'meshes\\' + p['modele'], source)
            if not m: raise FileNotFoundError('modèle introuvable : meshes\\' + p['modele'])
            n = nif2glb.Nif(open(m, 'rb').read())
            formes = n.formes()
            if p.get('sans'):
                motifs = [x for x in p['sans'].lower().split(',') if x]
                formes = [s for s in formes if not any(x in s['nom'].lower() for x in motifs)]
            manquantes = []
            for s in formes:
                if s['shader'] < 0: continue
                for t in n.shader(s['shader'])['textures'][:2]:
                    c = nif2glb.chemin_texture(t)
                    if not c or re.match(r'textures\\actors?\\(character|beast)', c): continue   # peau : non affichée
                    if not copier(src, c, source): manquantes.append(c)
            out = os.path.join(sortie, p['sortie'] + '.glb')
            open(out, 'wb').write(nif2glb.glb(formes, n, source, p.get('taille', 1024)))
            if p.get('ajuster'): ajuster.main([out, out] + p['ajuster'])
            r.update(ok=True, ko=round(os.path.getsize(out) / 1024), textures_manquantes=sorted(set(manquantes)))
        except Exception as e:
            r.update(ok=False, erreur='%s: %s' % (type(e).__name__, e))
        rapport.append(r)
        etat = 'ok' if r['ok'] else 'ERREUR ' + r['erreur']
        print('[%d/%d] %s : %s' % (k, len(plan), p['sortie'], etat))
    chemin_r = os.path.join(sortie, 'rapport.json')
    json.dump(rapport, open(chemin_r, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    ok = sum(1 for r in rapport if r['ok'])
    print('-- %d/%d convertis en %d s ; rapport : %s' % (ok, len(rapport), time.time() - t0, chemin_r))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
