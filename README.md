# La salle de jeux

**[Entrer dans la salle](https://salle-de-jeux-louis.vercel.app)**

Page d'accueil qui ouvre les quatre jeux : Trias Balambiana, Broforce: Legio Invicta, ABYSS BALL : Mare Nostrum, Bataille des Champions.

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
