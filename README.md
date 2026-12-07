# La salle de jeux

**[Entrer dans la salle](https://salle-de-jeux-louis.vercel.app)**

Page d'accueil qui ouvre les cinq jeux.

| Jeu | Façon | Jouer | Code |
|---|---|---|---|
| Bataille des Champions | mode Bataille de Super Mario (Super Nintendo) | [jouer](https://bataille-champions.vercel.app) | [dépôt](https://github.com/Louis75011/bataille-champions) |
| Trias Balambiana | Triple Triad (Final Fantasy VIII) | [jouer](https://trias-balambiana.vercel.app) | [dépôt](https://github.com/Louis75011/trias-balambiana) |
| Insula Chartarum | Pokémon Trading Card Game | [jouer](https://insula-chartarum-bestiarium.vercel.app) | [dépôt](https://github.com/Louis75011/insula-chartarum-bestiarium) |
| ABYSS BALL : Mare Nostrum | Blitzball et Captain Tsubasa V | [jouer](https://abyss-ball-mare-nostrum.vercel.app) | [dépôt](https://github.com/Louis75011/abyss-ball-mare-nostrum) |
| Frater Fortis : Legio Invicta | Broforce | [jouer](https://frater-fortis-legio-invicta.vercel.app) | [dépôt](https://github.com/Louis75011/frater-fortis-legio-invicta) |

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

## Ajouter un jeu

Copier un bloc `<li>` de `index.html`, puis changer l'adresse, le dessin, le texte et `data-folder`.

## Licence

MIT, Louis Rouanet ([arx-systema.fr](https://arx-systema.fr)).
