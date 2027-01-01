# PokéTriade

Jeu de cartes Pokémon contre un bot ou en duel en ligne : 3 lieux, 6 tours, deck de 12. Projet personnel de fan, sans but commercial.
Pokémon et artworks © Nintendo / Creatures / GAME FREAK. Données et images : [PokeAPI](https://pokeapi.co).

## Jouer

Ouvrir `index.html` (ou publier le dépôt avec GitHub Pages). Une connexion est nécessaire pour les artworks.

## La Ligue

Une aventure façon roguelike, dans la région de son choix (neuf). On part avec un partenaire et onze Pokémon modestes ;
chaque victoire permet d'en capturer un (parmi trois) ou d'en entraîner un (+2 PC). Trois vies, dont une rendue à mi-parcours
et après le dernier badge. Alola n'a pas d'Arènes (Tour des Îles) et Galar pas de Conseil 4 (Coupe des Champions).
Une aventure est gardée par région.

Une **partie guidée** se lance depuis les règles. En touchant une carte posée, on voit d'où viennent ses PC.

## Duel en ligne

Un joueur crée un salon et envoie le code (ou le lien) ; l'autre le rejoint. Les deux navigateurs se parlent en direct
(WebRTC). [PeerJS](https://peerjs.com) (MIT) les met en relation avec son serveur public gratuit : si celui-ci est en panne,
ou si un réseau bloque le direct, le duel ne passe pas. Chaque joueur peut voir l'adresse IP de l'autre.

Une partie tient dans une graine, deux decks et les coups joués : chaque navigateur la rejoue lui-même. Il n'y a pas de
serveur arbitre, donc un joueur qui fouille dans son navigateur peut voir la main adverse.

## Règles en bref

- Les **PC ne sont pas des points de vie** : ils montent et descendent, même sous zéro, sans éliminer personne.
- La **destruction** et la **défausse** sont des mécaniques à part, qui ne viennent que des effets qui les nomment.
- Déclencheurs : Arrivée, Continu, Fin de tour, Objectif, Renfort, Embuscade, Mouvement, Riposte, Détruit, Défaussé, En main, Final.
- Statuts : Poison, Brûlure, Gel, Sommeil.
- Des effets **doublent** les PC d'un lieu ou d'une carte, **rejouent** des Arrivées, **amplifient** les effets continus,
  renforcent les cartes encore dans la **pioche**, préparent le **prochain Pokémon** ou font entrer la carte du dessus.

## Cartes

Sont incluses les espèces sans évolution suivante (chaque branche compte) ainsi que tous les légendaires et fabuleux.

- **Coût** : selon le total des stats de base (1 à 6).
- **Effet** : un par Pokémon dans `js/specs.js`, écrit pour ce jeu à partir de ses types et de son comportement. Le texte affiché est généré depuis la même ligne que l'effet.
  Deux Pokémon n'ont jamais le même effet, même avec des chiffres différents, ni le même nom de talent (les tests le vérifient).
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
| `js/duel.js` | duel en ligne : salon, échange des coups, reprise |
| `js/ui.js` | partie : glisser-déposer, appui long, révélations, détail des PC |
| `js/league.js` | la Ligue : parcours, deck qui grandit, récompenses, vies |
| `js/coach.js` | la partie guidée |
| `js/menu.js` | accueil, decks, options |
| `js/fx.js` | particules par type, textes flottants, sons |
| `js/scenes.js` | décors des lieux et des cartes « full art » (variantes au choix), composés en SVG (dessins originaux) |
| `js/pics.js` | images importées par le joueur, gardées sur son appareil |
| `js/trainers.js` | les dresseurs adverses, leurs Pokémon et leurs répliques |
| `js/vendor/` | PeerJS |
| `css/style.css` | habillage et animations |
| `js/data.js` | généré par `python3 tools/build-data.py` |
| `js/balance.js` | généré par `node tools/balance.js` |

## Tests et équilibrage

    node tests/test.js 300
    node tools/balance.js 12 24000   # itérations, parties par itération (quelques minutes)

L'équilibrage fait jouer le bot contre lui-même et vise 50 % de victoires quand une carte est piochée.
Il mesure le jeu du bot, pas celui d'un joueur humain : à reprendre après des parties réelles.

## Comptes (facultatif)

Pseudo et mot de passe, la progression suit d'un navigateur à l'autre. Il faut un projet Firebase (offre gratuite) :

1. <https://console.firebase.google.com> → créer un projet.
2. **Authentication** → Commencer → **Adresse e-mail/Mot de passe** → activer.
3. **Firestore Database** → créer la base (mode production) → onglet **Règles** : coller `firebase/firestore.rules`, publier.
4. **Paramètres du projet** : reporter la *clé API Web* et l'*ID du projet* dans `js/cloud-config.js`.

Tant que `js/cloud-config.js` est vide, le jeu n'affiche aucun compte.
