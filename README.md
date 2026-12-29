# PokéTriade

Jeu de cartes Pokémon contre un bot : 3 lieux, 6 tours, deck de 12. Projet personnel de fan, sans but commercial.
Pokémon et artworks © Nintendo / Creatures / GAME FREAK. Données et images : [PokeAPI](https://pokeapi.co).

## Jouer

Ouvrir `index.html` (ou publier le dépôt avec GitHub Pages). Une connexion est nécessaire pour les artworks.

## Cartes

Sont incluses les espèces sans évolution suivante (chaque branche compte) ainsi que tous les légendaires et fabuleux.

- **Coût** : selon le total des stats de base (1 à 6).
- **Talent** : selon le type et le profil de stats (attaquant, défenseur, rapide). Une trentaine de Pokémon ont un talent signature.
- **Formes** : Froussardine, Exagide, Darumacho, Morpeko, Mimiqui, Palafin, Zygarde… changent selon une condition.
- **Méga-Évolution** : une par partie.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/rules.js` | talents, formes, lieux, coûts et PC |
| `js/engine.js` | déroulement d'une partie |
| `js/bot.js` | adversaire et decks aléatoires |
| `js/ui.js`, `css/style.css` | interface |
| `js/data.js` | généré par `python3 tools/build-data.py` |

## Tests

    node tests/test.js 300
