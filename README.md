# La salle de jeux

**[Entrer dans la salle](https://salle-de-jeux-louis.vercel.app)**

Page d'accueil qui ouvre les jeux, à trier et à filtrer par genre, nombre de joueurs et commandes. La liste vit dans `index.html` (`window.JEUX`) ; les versions et l'état de chaque jeu sont dans [ETAT.md](ETAT.md).

Pour ajouter ou modifier un jeu, ou changer une chose dans tous : [GUIDE.md](GUIDE.md).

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

Voir [GUIDE.md](GUIDE.md), section 4.

## Licence

MIT, Louis Rouanet ([arx-systema.fr](https://arx-systema.fr)).
