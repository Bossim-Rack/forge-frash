# Passation — La Forge de Frash (vue 3D des armures)

Utilisateur : Quentin. **Toujours répondre en français.** Il gère plusieurs applis de gestion RP Skyrim et demande les fonctions une par une.

## Le projet

Catalogue de la forge de Frash (RP Skyrim).
- **Clients, sans compte** : parcourent le catalogue avec des onglets (Armes, Torse, Casques, Gants, Bottes, Boucliers, Bijoux) et des sous-onglets (Armes › Une main, Deux mains, Dagues, Arcs, Arbalètes, Flèches et carreaux).
- **Une carte par pièce** : prix, stock (0 = « Sur commande »), matériau, dégâts, armure, poids, description RP.
- **Panier provisoire** dans le navigateur (localStorage), avec total et « Copier la liste ». Aucune transaction sur le site : l'échange se fait en jeu.
- **Espace forgeron** (Frash + comptes qu'il crée) : pièces, stock, onglets et catégories modifiables, comptes, réglages.
- **Style** : forge, fer noirci, braise, cuivre. Polices Grenze Gotisch, Alegreya et Alegreya SC.

### Fichiers (zip joint)
- `docs/` : le site, pour GitHub Pages.
  - `index.html`, `style.css`.
  - `app.js` : une IIFE, état `S`, `fenetre({titre, html, large, boutons:[{t, cls, f, confirmer}]})` ; `f` qui renvoie `false` garde la fenêtre ouverte.
  - `config.js` : `api: https://tavernes.faillaise.workers.dev/forge-frash`.
  - `serveur.js` : pont fetch, `window.appelServeur(fn, args)`.
- `serveur/Code.js` : serveur de style Google Apps Script.
  - Tables `Comptes`, `Categories` (id, nom, parent, ordre, icone), `Articles` (id, nom, categorie, materiau, prix, stock, degats, armure, poids, description, actif, ordre, **image**, cree_le, modifie_le), `Parametres`.
  - `catalogue()` est public. Les autres fonctions passent par `appel(jeton, action, args)` et la table `ACTIONS_`.
  - **Quand on ajoute une colonne, il faut augmenter `VERSION_`** : c'est ce qui déclenche la migration dans `preparer_`.
- `outils/publier-site.mjs` : `npm run site:publier`. Il pousse sur GitHub et fait `push -u` au premier envoi.
- `outils/3d/bsa.py` et `outils/3d/nif2glb.py` : outils 3D, voir plus bas.

### Hébergement
- **Serveur** : c'est une branche du worker Cloudflare « tavernes », base D1 « tavernes », tables `forge-frash_*`. Ce worker se construit et se publie depuis le dossier `palais-gourmandises`, qui est sur le **Mac** de Quentin. Le fichier `api/applis.json` y contient déjà `"forge-frash": "../../Skyrim/Echope/Forge/Forge de Frash/serveur/Code.js"`, puis on lance `npm run api:publier`. Si on modifie `serveur/Code.js` depuis le PC, il faudra recopier le fichier sur le Mac (dans `Documents/Skyrim/Echope/Forge/Forge de Frash/serveur/`) pour le publier, ou récupérer `palais-gourmandises` sur le PC.
- **Site** : dépôt GitHub `Bossim-Rack/forge-frash`, à créer par Quentin s'il ne l'a pas fait. Pages sur `main` /docs, adresse `https://bossim-rack.github.io/forge-frash/`.
- **État** : le code est fini et testé en local, mais **rien n'est encore publié**.

### Règles
- Quentin lance lui-même les commandes de publication.
- Ne jamais saisir de mot de passe à sa place.
- Avant d'écrire dans un dossier existant, regarder ce qu'il contient.
- Vérifier les fichiers écrits sur son ordinateur (md5).

## Tâche en cours : armure en 3D qu'on fait tourner

Objectif : sur la fiche d'une pièce (clic sur la carte), afficher le modèle 3D du jeu, qu'on fait tourner dans tous les angles avec rotation et zoom. **Premier test : l'armure d'acier** (cuirasse). On ne fait tout le catalogue qu'une fois ce test réussi et validé par Quentin.

Le jeu est **Skyrim Special Edition/AE**, sur ce PC. Le dossier `Data` du jeu est à ouvrir **en lecture seule** : on n'y écrit jamais.

### Chaîne prévue (outils écrits et testés sur des fichiers d'essai au format SSE, pas encore sur les vrais)
1. **Extraction** avec `outils/3d/bsa.py`, en Python pur sans dépendance. Il lit les archives BSA v104/v105, y compris la compression LZ4.
   - `python bsa.py lister "<Data>\Skyrim - Meshes0.bsa" "armor\\steel"` pour trouver le modèle (en général `meshes\armor\steel\m\cuirass_1.nif` et `_0.nif`). Les modèles peuvent aussi être dans `Skyrim - Meshes1.bsa`.
   - `python bsa.py extraire <archive> <motif> <dossier_sortie>` pour extraire **hors du dossier du jeu**, par exemple dans `Forge de Frash\modeles-source\`.
   - Si Python manque sur le PC : le faire installer par Quentin (python.org ou Microsoft Store), ou réécrire l'extraction en PowerShell.
2. **Textures** : `python nif2glb.py textures cuirass_1.nif` liste les `.dds` utilisées (ex. `textures\armor\steel\steelarmor.dds` et `_n.dds`). On les extrait ensuite des archives `Skyrim - Textures*.bsa`.
3. **Conversion** : `python nif2glb.py convertir cuirass_1.nif <dossier_sortie_extraction> steel-cuirasse.glb [--taille 1024] [--normales-dx] [--sans <motif de forme à retirer>]`.
   - Dépendance : Pillow (`pip install pillow`), qui décode les DDS, BC7 compris.
   - Le script lit les BSTriShape SSE, y compris les sommets d'une forme avec peau, qui se trouvent dans la NiSkinPartition (trueTriangles). Il passe du repère Z vers le haut au repère Y vers le haut, à l'échelle 1/70.
   - Matériaux : diffuse en couleur de base ; carte de normales ; masque spéculaire (alpha de `_n`) converti en métal/rugosité. Les BSEffectShaderProperty sont ignorées.
   - À vérifier sur le vrai fichier :
     - l'orientation des normales (option `--normales-dx` si le relief semble inversé) ;
     - le sens de la matrice de rotation des nœuds (normalement l'identité pour les armures) ;
     - la présence éventuelle de morceaux de corps ou de peau (option `--sans`).
4. **Contrôle visuel** : afficher le `.glb` avec model-viewer et montrer une capture à Quentin avant d'aller plus loin.

### Intégration prévue dans le site (après validation)
- Ajouter une colonne `modele` à `Articles`, avec `VERSION_` à '2'. Elle contient le chemin du `.glb`, rangé dans `docs/modeles/` (dépôt GitHub du site, 1 à 10 Mo par fichier).
- Côté forgeron : un champ « Modèle 3D » dans la fenêtre d'une pièce.
- Côté client :
  - sur la carte, un petit badge « 3D » ;
  - dans la fiche, `<model-viewer>` à la place de la silhouette, avec `camera-controls auto-rotate`, un fond braise, une ombre et un bouton plein écran ;
  - script chargé à la demande depuis `https://cdn.jsdelivr.net/npm/@google/model-viewer@4/dist/model-viewer.min.js` (type module).
- Garder la silhouette quand une pièce n'a pas de modèle.
- Les images 2D des cartes (colonne `image`) restent à décider plus tard.

## Fait le 13/12/2026 : vue 3D intégrée (à publier)

- **Test validé par Quentin** : cuirasse d'acier (`meshes\armor\steel\cuirass_1.nif`, version portée ; la version au sol `cuirasssteelgo.nif` est aplatie et rend mal).
- Sur le PC, le projet est dans `C:\Users\quent\OneDrive\Bureau\Projet frash\Forge de Frash`. Le jeu est dans `E:\SteamLibrary\steamapps\common\Skyrim Special Edition\Data`. Python 3.13 est installé.
- `modeles-source\` contient tout `armor\steel\` (65 .nif et 19 .dds, tirés de `Meshes0` et `Textures2`). Ce dossier est exclu de git par le `.gitignore`.
- Corrections de `nif2glb.py` :
  - les sommets d'une NiSkinPartition SSE sont en float 32 bits, et la lecture se recale sur la taille de sommet ;
  - nouveau repère : (-x, z, y), pour que l'armure regarde le spectateur.
- Commande type : `python outils\3d\nif2glb.py convertir <nif> modeles-source docs\modeles\<nom>.glb --sans malebody`. Pillow est nécessaire.
- Serveur : colonne `modele` dans `Articles`, `VERSION_` = '2'. `modele_()` n'accepte que `modeles/<nom>.glb`.
- Site :
  - `docs/modeles/` contient les .glb, et `liste.json` sert de suggestions au champ « Modèle 3D » de la fenêtre d'une pièce ;
  - badge « 3D » sur la carte ;
  - dans la fiche, `<model-viewer>` (4.4.0, chargé à la demande) avec rotation, zoom, rotation automatique et bouton plein écran. La silhouette s'affiche si le modèle manque.
- **À faire** (voir plus bas : tout se publie maintenant depuis le PC) :
  1. Publier le serveur (`npm run api:publier`).
  2. Publier le site (`npm run site:publier`).
  3. Dans l'Espace forgeron, mettre `modeles/steel-cuirasse.glb` dans le champ « Modèle 3D » de la pièce.
  4. Ensuite, convertir les autres pièces une par une et ajouter chaque fichier à `liste.json`.

## Fait le 13/12/2026 : tout se fait depuis le PC (plus besoin du Mac)

- **Serveur** : worker Cloudflare **autonome « forge-frash »** à l'adresse `https://forge-frash.faillaise.workers.dev`. Il ne passe plus par le worker « tavernes », qui fait tourner d'autres applis : alchimie, confiserie, elgrim, garde-chasse.
  - `serveur/cloudflare/adaptateur.js` : copie de l'adaptateur Apps Script → D1 du worker « tavernes » (récupérée depuis Cloudflare).
  - `outils/construire-serveur.mjs` assemble `worker.js` à partir de l'adaptateur et de `Code.js`.
  - `npm run api:publier` construit puis lance `npx wrangler@4 deploy`. La première fois, wrangler demande de se connecter à Cloudflare dans le navigateur.
  - Base : D1 « tavernes », tables `forge-frash_*`. Elles seront créées au premier appel ; au 13/12, elles n'existaient pas encore.
  - Testé en local avec `wrangler dev --local` : catalogue, première connexion, enregistrement d'une pièce avec modèle, refus d'un mauvais chemin, site branché dessus.
- **Site** : `docs/config.js` pointe sur le nouveau worker. `npm run site:publier` crée lui-même le dépôt git local la première fois (`git init -b main` + remote `https://github.com/Bossim-Rack/forge-frash.git`).
  - Le dépôt GitHub doit exister et être **vide** (sans README).
  - Pages : `main` /docs.
- L'entrée `forge-frash` de `palais-gourmandises/api/applis.json` sur le Mac ne sert plus. Ne pas la republier, sinon on aurait deux serveurs.

## Fait le 13/12/2026 : catalogue rempli avec l'équipement d'acier

- 7 pièces, avec leurs modèles dans `docs/modeles/` :
  - armure d'acier, et la même sans épaulières (`cuirasslight_1.nif`) ;
  - casque à cornes (`helmet_1`) et casque simple (`helmetlight_1`) ;
  - gantelets, bottes, bouclier.
- Chiffres : armure, poids et prix du jeu de base. Stock 0, donc « Sur commande ». Frash règle le stock avec les boutons + et −.
- Les fiches ont été écrites directement dans D1 (`forge-frash_lignes`, feuille `Articles`), au format de l'adaptateur.
- `outils/3d/ajuster-glb.py` corrige la présentation d'un modèle déjà converti :
  - `--paire` pour les gantelets (les deux mains redressées et rapprochées) ;
  - `--pivoter-x -90` pour un bouclier posé à plat.
- Gantelets : convertis avec `--sans hand_m` pour retirer les mains.

## Fait le 13/12/2026 : vitrine simplifiée (demande de Quentin)

- Côté clients, il ne reste que le nom, la description RP et la vue 3D.
- Prix, stock, panier, caractéristiques et filtres matériau/stock sont retirés de `app.js` et `index.html`.
- La fenêtre d'une pièce côté forgeron ne garde que : nom, catégorie, description, modèle 3D, visible. Les anciennes valeurs (prix, stock, armure…) restent en base et sont renvoyées telles quelles à l'enregistrement.
- Le texte de contact par défaut ne parle plus de panier. Il est modifié dans `Code.js` et directement en base.
- `outils/3d/inventaire.py "<Data>" modeles-source\inventaire-armures.txt` compte les armures et vêtements de toutes les archives du jeu, en lecture seule.

## Fait le 13/12/2026 : 7 nouveaux ensembles (48 pièces au catalogue)

- Ajoutés : fer (7), peau (11), cuir clouté (4), elfique (5 : une seule armure gardée, à la demande de Quentin), orque (5), plates d'acier (4, pas de bouclier dans le jeu), verre (5). Fiches écrites dans D1 avec une description RP, sans prix ni stock.
- Modèles masculins seulement (`m\`, `male\` ou `…m_1.nif`). Avec `--sans underwear,hand,malebody`, `nif2glb.py` retire les sous-vêtements et les mains ; `--sans` accepte maintenant plusieurs motifs séparés par des virgules. L'armure orque demande aussi `arms`.
- Gants : `ajuster-glb.py --paire`. Boucliers : `--pivoter-x -90`.
- La texture du bouclier elfique est rangée dans `textures\weapons\elven\shield\`.
- Pour un nouvel ensemble : extraire `\\armor\\(nom)\\` des archives Meshes et Textures, convertir, faire une planche de contrôle, puis faire valider par Quentin.

## Fait le 14/12/2026 : catalogue complet d'après la liste de Quentin (337 fiches)

- La liste de Quentin (319 lignes, variantes « xN » comptées à part) **remplace** le catalogue. Noms traduits en français, onglets par type. Nouvel onglet « Capes et cols » (id `kcapescols1`, ordre 7 ; Bijoux passe en 8).
- Chaîne de production, en 5 étapes :
  1. `outils\3d\plugins.py "<Data>" modeles-source\objets.json` lit les `.esm/.esp/.esl` (en lecture seule), avec les noms traduits pris dans les fichiers Strings. Pour chaque arme et armure, il donne le type, le modèle porté et le modèle au sol. Il préfère la vue à la troisième personne.
  2. Rapprochement des noms et plan (côté Claude) : `plan-catalogue.json` contient la sortie, le modèle, la taille de texture et les ajustements. Les objets `DEMO`/`Dummy` sont écartés. Pour un bouclier, si le modèle porté est en 1re personne ou factice, on prend le modèle au sol.
  3. `outils\3d\lot.py "<Data>" <plan.json> modeles-source\glb-catalogue` extrait les fichiers (Data libre puis archives), convertit et ajuste, puis écrit `rapport.json`.
  4. Vignettes (côté Claude, model-viewer, fond transparent, meilleur angle pour les armes et les boucliers), puis `images-catalogue.zip`.
  5. Mise en ligne :
     - copie vers `docs\modeles` et `docs\images` ;
     - `npm.cmd run site:publier` ;
     - puis `npx.cmd wrangler@4 d1 execute tavernes --remote --file=modeles-source\catalogue.sql --config serveur\cloudflare\wrangler.toml`.
- `nif2glb.py` :
  - lit aussi l'ancien format Skyrim LE (NiTriShape/NiTriStrips, bsver 83) ;
  - ignore les formes dont la texture est la peau du personnage (`textures\actor(s)\character|beast`).
- Absents des fichiers du jeu, donc non créés : Fur Coat ×2, Fur Shawl, Fur Skirt, Rogue's Hide Helmet. Il y a 9 « Robed Steel Armor » au lieu de 10. Le « Col de fourrure léger » a une fiche sans 3D (modèle manquant).
- Limite connue : les textures alternatives des mods ne sont pas appliquées. Par exemple, l'armure dorée est identique à l'elfique, et les pièces Vvardenfell sont identiques aux pièces de verre.
- Pense-bête PowerShell : toujours `cd "C:\Users\quent\OneDrive\Bureau\Projet frash\Forge de Frash"` d'abord ; `npm.cmd`/`npx.cmd` (la politique d'exécution bloque `npm.ps1`).
