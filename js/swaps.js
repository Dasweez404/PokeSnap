// Échanges entre deux Pokémon : chacun prend le coût, les PC et l'effet de l'autre,
// quand cet effet lui va mieux. Les cartes elles-mêmes ne changent pas.
globalThis.SWAPS = [
  ['Ho-Oh', 'Sulfura'],            // Ho-Oh ressuscite
  ['Chevroum', 'Lançargot'],       // la lance au Pokémon chevalier, la course à la monture
  ['Haydaim', 'Trépassable'],      // les sarcophages au spectre des Tutafeh
  ['Pachirisu', 'Rongrigou'],      // Rongrigou appelle ses Rongourmand
  ['Charmillon', 'Torgamord'],     // Torgamord veille sur Khélocrok, sa pré-évolution
  ['Altaria', 'Moyade'],           // Moyade pose son propre Moyade
  ['Lanssorien', 'Dragmara'],      // Lanssorien commande l'horde de Fantyrm
  ['Ronflex', 'Chaffreux'],        // au gros dormeur le gros gabarit
  ['Métalosse', 'Magnézone']       // Magnézone appelle ses Magnéti
];
// flaveur à ajuster quand le texte parlait de l'ancien porteur
globalThis.SWAP_TEXT = {
  'Charmillon': 'Arrivé : Sa trompe aspire la carte adverse la plus chère ici, qui perd 1 PC par point de son Coût.',
  'Altaria': 'Passif : Chant Funeste : s\'il est détruit, efface le texte de toutes les cartes adverses de ce lieu.'
};
