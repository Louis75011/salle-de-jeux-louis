# La salle de jeux

**[Entrer dans la salle](https://salle-de-jeux-louis.vercel.app)**

Page d'accueil qui ouvre les jeux (sans compte à tenir : l'en-tête ne cite aucun nombre). Deux blocs titrés : « Action et plateformes, souvent à deux » (Bataille des Champions, Frater Fortis, Cursus Honorum, Turris Invicta, Gladius Arcis) puis « Rôle, cartes et stratégie, souvent en solo » (Trias Balambiana, ABYSS BALL, Castrum Aquilae, Insula Chartarum, Arx Vigilia, Secret of Latinus, Chocobo Odyssey). Cartes de même taille, rangées centrées : affichage complet 3+2 puis 3+1, compact 4+1 puis 4 (cinq par rangée dès 1600 px). Les images de chaque carte défilent en fondu, une carte après l'autre, chacune changeant toutes les deux secondes, au choix par le bouton « Affichage » en haut de page ; le réglage est gardé dans le navigateur. À la manette ou au clavier, gauche et droite suivent l'ordre de lecture, haut et bas vont à la carte la plus proche de la rangée voisine, d'un bloc à l'autre.

| Jeu | Façon | Jouer | Code |
|---|---|---|---|
| Bataille des Champions | mode Bataille de Super Mario (Super Nintendo) | [jouer](https://bataille-champions.vercel.app) | [dépôt](https://github.com/Louis75011/bataille-champions) |
| Trias Balambiana | Triple Triad (Final Fantasy VIII) | [jouer](https://trias-balambiana.vercel.app) | [dépôt](https://github.com/Louis75011/trias-balambiana) |
| Insula Chartarum | Pokémon Trading Card Game | [jouer](https://insula-chartarum-bestiarium.vercel.app) | [dépôt](https://github.com/Louis75011/insula-chartarum-bestiarium) |
| ABYSS BALL : Mare Nostrum | Blitzball et Captain Tsubasa V | [jouer](https://abyss-ball-mare-nostrum.vercel.app) | [dépôt](https://github.com/Louis75011/abyss-ball-mare-nostrum) |
| Frater Fortis : Legio Invicta | Broforce | [jouer](https://frater-fortis-legio-invicta.vercel.app) | [dépôt](https://github.com/Louis75011/frater-fortis-legio-invicta) |
| Cursus Honorum : Ludus Insidiarum | Ultimate Chicken Horse | [jouer](https://cursus-honorum-ludus-insidiarum.vercel.app) | [dépôt](https://github.com/Louis75011/cursus-honorum-ludus-insidiarum) |
| Turris Invicta : Les Archers du Rempart | TowerFall Ascension | [jouer](https://turris-invicta.vercel.app) | [dépôt](https://github.com/Louis75011/turris-invicta) |
| Castrum Aquilae : Le Siège du Mont | Fort Condor (Final Fantasy VII) | [jouer](https://castrum-aquilae-obsidio-montis.vercel.app) | [dépôt](https://github.com/Louis75011/castrum-aquilae-obsidio-montis) |

## Utiliser

Ouvrir `index.html`. Les cartes mènent aux versions en ligne. Ouverte depuis le disque, la page propose aussi les copies locales des dossiers voisins.

Servir en local :

```
python3 -m http.server 8080
```

## Commandes

| Action | Clavier | Manette | Tactile |
|---|---|---|---|
| Choisir un jeu | flèches, Tab | croix, stick | défiler |
| Ouvrir | Entrée | A | toucher |
| Présentation (photos) | Tab puis Entrée | Y | toucher « Présentation » |
| Photo suivante ou précédente | flèches | croix | glisser |
| Fermer la présentation | Échap | B | toucher à côté |
| Affichage complet ou compact | bouton « Affichage » | X | bouton « Affichage » (écran large) |

## Photos et partage

- `img/<jeu>/vignette.jpg` (640x360) ouvre la carte, puis `v1.jpg`, `v2.jpg`, ... (480x270) y défilent en fondu, une carte à la fois (immobiles si le système demande moins d'animations).
- `img/<jeu>/1.jpg`, `2.jpg`, ... (1280x720) dans la présentation, légendes dans `img/photos.js` : leur nombre fixe celui des photos.
- Bandeau de partage (1200x630) : `img/partage.jpg` ici et dans chaque jeu, déclaré par les balises `og:image` de `index.html`. Celui du portail est une mosaïque des jeux, produite par `turris-invicta/outils/bandeau_portail.mjs` ; le refaire à chaque jeu ajouté et monter `?v=` dans `index.html` (sinon Telegram et les réseaux gardent l ancienne image en cache).
- Les messageries gardent l'aperçu en mémoire : sur Telegram, envoyer le lien à @WebpageBot pour le rafraîchir.

## Ajouter un jeu

Copier un bloc `<li>` de `index.html`, puis changer l'adresse, le texte, `data-folder` et `data-game`. Ajouter les photos, leurs légendes et le bandeau de partage.

## Licence

MIT, Louis Rouanet ([arx-systema.fr](https://arx-systema.fr)).
