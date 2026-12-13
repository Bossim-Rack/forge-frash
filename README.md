# La Forge de Frash

Catalogue de la forge de Frash : armes et armures, avec prix, stock et description RP.

- **Clients** (sans compte) : parcourent le catalogue par onglets (Armes, Torse, Casques, Gants, Bottes…) et sous-onglets (Une main, Deux mains…), et font un **panier provisoire** pour connaître le total. Rien n'est payé sur le site : l'échange se fait en jeu.
- **Frash** (lien « Espace forgeron » en haut à droite) : ajoute et modifie les pièces, règle le stock (0 = « Sur commande »), gère les onglets et catégories, les comptes et les réglages.

## Organisation

- `docs/` : le site (GitHub Pages).
- `docs/modeles/` : les modèles 3D (.glb) affichés dans la fiche d'une pièce, et `liste.json` (suggestions du champ « Modèle 3D »).
- `serveur/Code.js` : le serveur (écrit comme un script Apps Script).
- `serveur/cloudflare/` : le worker Cloudflare **forge-frash** qui fait tourner Code.js sur la base D1 « tavernes » (tables `forge-frash_*`). `worker.js` y est reconstruit à chaque publication : ne pas le modifier à la main.
- `outils/3d/` : extraction des modèles du jeu (`bsa.py`) et conversion en .glb (`nif2glb.py`, demande Pillow).

## Publier

```bash
npm run api:publier    # serveur : worker Cloudflare « forge-frash » (1re fois : connexion Cloudflare dans le navigateur)
npm run site:publier   # site sur GitHub
```

Première connexion : compte **Frash**, il choisit son mot de passe (4 caractères au moins).
