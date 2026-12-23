# __TITRE__

**[Jouer en ligne](https://__DEPOT__.vercel.app)**

__SIMILI__. Hommage amateur, gratuit et non officiel : textes, images et sons sont écrits pour ce jeu.

## Commandes

| Action | Clavier | Manette | Tactile |
|---|---|---|---|
| Se déplacer | ZQSD ou flèches | stick, croix | croix à l'écran |
| Pause, volumes, difficulté | Échap | Start | bouton en haut à gauche |

## Installer

Dans Chrome ou Edge, icône d'installation de la barre d'adresse. Le jeu fonctionne ensuite hors connexion.

## Lancer en local

```bash
python3 -m http.server 8080
```

## Structure

- `js/donnees.js` : textes, niveaux ; `js/jeu.js` : moteur ; `js/extras.js` : menu commun, tactile, version.
- `js/socle.js`, `js/intro.js`, `js/tactile.js` : copies de la salle de jeux, à ne pas modifier ici.
- `jeu.json` : fiche du jeu, lue par l'outil commun de la salle.

## Mise en ligne

Site statique sur Vercel : chaque `git push` sur `main` redéploie.

## Licence

MIT, Louis Rouanet ([arx-systema.fr](https://arx-systema.fr)).
