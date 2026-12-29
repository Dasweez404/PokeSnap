# PokéTriade

Jeu de cartes Pokémon contre un bot : 3 lieux, 6 tours, deck de 12. Projet personnel de fan, sans but commercial.
Pokémon et artworks © Nintendo / Creatures / GAME FREAK. Données et images : [PokeAPI](https://pokeapi.co).

## Jouer

Ouvrir `index.html` (ou publier le dépôt avec GitHub Pages). Une connexion est nécessaire pour les artworks.

## Cartes

Sont incluses les espèces sans évolution suivante (chaque branche compte) ainsi que tous les légendaires et fabuleux.

- **Coût** : selon le total des stats de base (1 à 6).
- **Effet** : un par Pokémon dans `js/specs.js`, inspiré de ses types, de ses talents officiels et de son comportement. Le texte affiché est généré depuis la même ligne que l'effet. Les PC sont réduits selon la force de l'effet.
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
| `js/fx.js` | particules, textes flottants, sons |
| `js/trainers.js` | les trois dresseurs adverses (dessins originaux) |
| `css/style.css` | habillage et animations |
| `js/data.js` | généré par `python3 tools/build-data.py` |

## Tests

    node tests/test.js 300
