# Guide de la salle de jeux

Comment ajouter un jeu, en modifier un, ou changer une chose dans tous. Les commandes se lancent depuis ce dossier, les dépôts des jeux étant à côté (`~/Projets/jeux/<dépôt>`). Node 22 ou plus, aucune installation.

| Je veux | Commande |
|---|---|
| Savoir si tout est aligné | `node outils/salle.mjs controle` |
| Contrôler un seul jeu | `node outils/salle.mjs controle turris-invicta` |
| Recopier les fichiers communs partout | `node outils/salle.mjs synchro` |
| Monter une version | `node outils/salle.mjs version turris-invicta correctif` |
| Créer un jeu | `node outils/salle.mjs nouveau mon-jeu "Mon Jeu" "Simili de ..."` |
| Obtenir la liste et le tableau | `node outils/salle.mjs liste` |

## 1. Qui contient quoi

- `commun/` : la source unique de `socle.js` (menu Pause, volumes, difficulté, bulles, records), `intro.js` (ouverture), `tactile.js` (croix et boutons à l’écran) et, au choix, `entree.js` (cartons d’entrée des boss, portraits, vibrations). Les jeux en ont une copie.
- `gabarit/` : un petit jeu complet et jouable, point de départ de tout nouveau jeu.
- `index.html` : la liste des jeux affichée par le portail (`window.JEUX`).
- `jeu.json`, dans chaque dépôt de jeu : sa fiche (titre, version, fichiers où figure la version, copies communes, devise).
- `ETAT.md` : le tableau des jeux, réécrit par `controle`.

## 2. Modifier un jeu

1. Récupérer la dernière version : `git pull`.
2. Corriger, sans toucher aux copies de `socle.js`, `intro.js` et `tactile.js`.
3. Un fichier ajouté à la page s'ajoute aussi à la liste de `sw.js`, sinon le jeu ne marche plus hors ligne.
4. Monter la version : `correctif` pour une réparation, `mineure` pour une nouveauté. Le numéro change partout à la fois.
5. `controle <dépôt>`, puis les essais propres au jeu (`outils/` de son dépôt).
6. `git push` sur `main` : Vercel republie. Ouvrir le site et lire le numéro affiché.

## 3. Changer une chose dans tous les jeux

1. Modifier le fichier dans `commun/`, jamais dans un jeu.
2. `synchro`, puis `version <dépôt> correctif` pour chaque jeu signalé.
3. `controle`, essais, publication de chaque dépôt.

Une option nouvelle du socle doit rester facultative : un jeu qui ne la demande pas ne change pas.

## 4. Ajouter un jeu

1. Vérifier que le nom est libre sur GitHub, puis `nouveau <dépôt> "<Titre>" "<Simili de ...>"`.
2. Écrire les textes dans `js/donnees.js`, le jeu dans `js/jeu.js`. Garder les accroches du gabarit.
3. Passer la liste de la section 5.
4. Faire l'image de partage `img/partage.jpg` (1200x630).
5. Créer le dépôt public, l'importer sur https://vercel.com/new (« Import », puis « Deploy »).
6. L'ajouter au portail : une entrée dans `window.JEUX`, au moins quatre photos 1280x720 dans `img/<dossier>/`, leurs légendes dans `img/photos.js`.
7. Ajouter deux trophées pour le jeu dans `palmares.js` (`EXPLOITS`), tirés de ses relevés `Salle.add` ou `Salle.best`. Le temps de jeu est compté par le socle, rien à coder.
8. `controle`, puis `liste` pour mettre à jour la compétence.

Par défaut, un jeu s'écrit en JavaScript simple, sans compilation : on ouvre la page, il tourne. TypeScript et Vite se justifient pour un gros moteur (Secret of Latinus, Veilleurs d'Ambre) ; la fiche porte alors `"compilation": true` et les copies communes vont dans `public/`.

## 5. Ce que tout jeu doit avoir

Vérifié par `controle` : copies communes identiques, version unique, fichiers hors ligne complets, README et licence, image de partage, aucune ressource extérieure pour l'affichage, aucun fichier de travail publié, devise présente.

À vérifier soi-même :

- Clavier lu par position (`event.code`), manette (première réellement branchée), tactile ou absence annoncée.
- Récit d'entrée, écran de fin, devise latine, abbé de passage. Le plus court chemin : `Salle.firstGuide('recit', RECIT)` au départ, `Salle.guide(FIN)` à la victoire.
- Trois niveaux de difficulté qui changent vraiment le jeu.
- Affichage en 1280x800 (Steam Deck), téléphone en paysage et en portrait. Un jeu large ajoute `rotation: true` à `Salle.init`.
- Une partie complète, sans erreur dans la console et sans son pendant les essais automatiques.
- Aucun nom, image ou son repris d'une marque ; aucun tiret long dans les textes.

## 6. Pièges connus

- `sw.js` garde les anciens fichiers tant que sa version ne change pas : toujours passer par `version`.
- `controle` et `synchro` travaillent sur les copies du disque : un dépôt en retard donne un résultat en retard.
- Le tableau du portail et la fiche d'un jeu portent tous deux le titre : `controle` signale l'écart.
