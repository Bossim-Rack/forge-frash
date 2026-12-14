#!/usr/bin/env python3
"""
Ajuste la présentation d'un .glb produit par nif2glb.py (sommets et normales, sans toucher aux textures).
  python ajuster-glb.py <entree.glb> <sortie.glb> [--pivoter-x DEG] [--pivoter-y DEG] [--pivoter-z DEG] [--paire]
  --pivoter-x -90 : redresse une pièce posée à plat (bouclier) pour qu'elle regarde le spectateur.
  --paire         : pièces en double portées bras en croix (gantelets) : chaque moitié est redressée
                    (doigts vers le bas) et les deux sont rapprochées côte à côte.
"""
import json, math, struct, sys


def lire(chemin):
    d = open(chemin, 'rb').read()
    lj = struct.unpack_from('<I', d, 12)[0]
    g = json.loads(d[20:20 + lj])
    lb = struct.unpack_from('<I', d, 20 + lj)[0]
    return g, bytearray(d[28 + lj:28 + lj + lb])


def ecrire(chemin, g, b):
    j = json.dumps(g, separators=(',', ':')).encode()
    while len(j) % 4: j += b' '
    open(chemin, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(b), 0x004E4942) + bytes(b))


def vec3(g, b, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; o = v['byteOffset'] + a.get('byteOffset', 0)
    return o, [list(struct.unpack_from('<3f', b, o + 12 * k)) for k in range(a['count'])]


def poser(g, b, i, pts, bornes=False):
    o, _ = vec3(g, b, i)
    for k, p in enumerate(pts): struct.pack_into('<3f', b, o + 12 * k, *p)
    if bornes:
        g['accessors'][i]['min'] = [min(p[c] for p in pts) for c in range(3)]
        g['accessors'][i]['max'] = [max(p[c] for p in pts) for c in range(3)]


def rot(axe, deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return {'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axe]


def appl(M, p): return [sum(M[i][k] * p[k] for k in range(3)) for i in range(3)]


def vers(u, v):
    """Rotation qui amène le vecteur unitaire u sur v (formule de Rodrigues)."""
    ax = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    s = math.sqrt(sum(x * x for x in ax)); c = sum(u[i] * v[i] for i in range(3))
    if s < 1e-9: return [[1, 0, 0], [0, 1, 0], [0, 0, 1]] if c > 0 else rot('z', 180)
    k = [x / s for x in ax]; K = [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]
    K2 = [[sum(K[i][m] * K[m][j] for m in range(3)) for j in range(3)] for i in range(3)]
    return [[(1 if i == j else 0) + s * K[i][j] + (1 - c) * K2[i][j] for j in range(3)] for i in range(3)]


def axe_principal(pts):
    n = len(pts); m = [sum(p[c] for p in pts) / n for c in range(3)]
    C = [[sum((p[i] - m[i]) * (p[j] - m[j]) for p in pts) / n for j in range(3)] for i in range(3)]
    v = [0.6, -0.8, 0.0]
    for _ in range(60):
        w = appl(C, v); l = math.sqrt(sum(x * x for x in w)) or 1; v = [x / l for x in w]
    return m, v


def main(a):
    if len(a) < 2: print(__doc__); return 1
    g, b = lire(a[0])
    for mesh in g['meshes']:
        for prim in mesh['primitives']:
            ip, inn = prim['attributes']['POSITION'], prim['attributes']['NORMAL']
            _, P = vec3(g, b, ip); _, N = vec3(g, b, inn)
            for opt, axe in (('--pivoter-x', 'x'), ('--pivoter-y', 'y'), ('--pivoter-z', 'z')):
                if opt in a:
                    M = rot(axe, float(a[a.index(opt) + 1])); P = [appl(M, p) for p in P]; N = [appl(M, n) for n in N]
            if '--paire' in a:
                for cote in (-1, 1):
                    ids = [k for k, p in enumerate(P) if (p[0] > 0) == (cote > 0)]
                    if not ids: continue
                    m, v = axe_principal([P[k] for k in ids])
                    if v[0] * cote < 0: v = [-x for x in v]   # l'axe pointe vers le bout des doigts (vers l'extérieur)
                    R = vers(v, [0, -1, 0])                    # doigts vers le bas
                    for k in ids:
                        q = appl(R, [P[k][c] - m[c] for c in range(3)]); P[k] = q; N[k] = appl(R, N[k])
                    largeur = max(abs(P[k][0]) for k in ids)
                    for k in ids: P[k][0] += cote * (largeur + 0.02)
            # posé au sol, centré
            y0 = min(p[1] for p in P); cx = (min(p[0] for p in P) + max(p[0] for p in P)) / 2; cz = (min(p[2] for p in P) + max(p[2] for p in P)) / 2
            P = [[p[0] - cx, p[1] - y0, p[2] - cz] for p in P]
            poser(g, b, ip, P, True); poser(g, b, inn, N)
    ecrire(a[1], g, b)
    print(a[1], ': ajusté')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
