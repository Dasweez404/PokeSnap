# PokéTriade

Jeu de cartes Pokémon contre un bot : 3 lieux, 6 tours, deck de 12. Projet personnel de fan, sans but commercial.
Pokémon et artworks © Nintendo / Creatures / GAME FREAK. Données et images : [PokeAPI](https://pokeapi.co).

## Jouer

Ouvrir `index.html` (ou publier le dépôt avec GitHub Pages). Une connexion est nécessaire pour les artworks.

## Règles en bref

- Les **PC ne sont pas des points de vie** : ils montent et descendent, même sous zéro, sans éliminer personne.
- La **destruction** et la **défausse** sont des mécaniques à part, qui ne viennent que des effets qui les nomment.
- Déclencheurs : Arrivée, Continu, Fin de tour, Objectif, Renfort, Embuscade, Mouvement, Riposte, Détruit, Défaussé, En main, Final.
- Statuts : Poison, Brûlure, Gel, Sommeil.

## Cartes

Sont incluses les espèces sans évolution suivante (chaque branche compte) ainsi que tous les légendaires et fabuleux.

- **Coût** : selon le total des stats de base (1 à 6).
- **Effet** : un par Pokémon dans `js/specs.js`, écrit pour ce jeu à partir de ses types et de son comportement. Le texte affiché est généré depuis la même ligne que l'effet.
- **PC** : une valeur de départ selon le coût et la force de l'effet, puis une correction mesurée par simulation (`js/balance.js`).
- **Formes** : Froussardine, Exagide, Darumacho, Morpeko, Mimiqui, Palafin, Zygarde… changent selon une condition.
- **Méga-Évolution** : une par partie.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/specs.js` | l'effet de chaque Pokémon : `id\|nom\|description` |
| `js/talents.js` | interprète ces descriptions et écrit leur texte |
| `js/rules.js` | formes, lieux, coûts et PC |
| `js/engine.js` | déroulement d'une partie |
| `js/bot.js` | adversaire et decks aléatoires |
| `js/ui.js` | partie : glisser-déposer, appui long, révélations |
| `js/menu.js` | accueil, decks, options |
| `js/fx.js` | particules par type, textes flottants, sons |
| `js/scenes.js` | décors des lieux, composés en SVG (dessins originaux) |
| `js/trainers.js` | les trois dresseurs adverses (dessins originaux) |
| `css/style.css` | habillage et animations |
| `js/data.js` | généré par `python3 tools/build-data.py` |
| `js/balance.js` | généré par `node tools/balance.js` |

## Tests et équilibrage

    node tests/test.js 300
    node tools/balance.js 12 24000   # itérations, parties par itération (quelques minutes)

L'équilibrage fait jouer le bot contre lui-même et vise 50 % de victoires quand une carte est piochée.
Il mesure le jeu du bot, pas celui d'un joueur humain : à reprendre après des parties réelles.
