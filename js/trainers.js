// Les adversaires : des personnages nommés des jeux (aucun dresseur générique), avec leurs Pokémon phares dans le deck.
// Sprites chargés depuis Pokémon Showdown (le premier Pokémon sert de secours). Les répliques sont écrites pour ce jeu.
(() => {
'use strict';
const {CARDS, TYPES} = PT;

const SPRITES = 'https://play.pokemonshowdown.com/sprites/trainers/';
const CATS = {arene:'Champions d\'Arène', conseil:'Conseil 4', maitre:'Maîtres', rival:'Rivaux', allie:'Alliés', ennemi:'Ennemis', zone:'Tours de Combat'};
const REGIONS = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unys', 'Kalos', 'Alola', 'Galar', 'Paldea'];
const LEVELS = {f:'facile', n:'normal', e:'expert'};

// « Nom | titre | type du deck (vide : au hasard) | niveau | sprite | Pokémon phares »
const ROSTER = {
  arene:{
    Kanto:[
      'Pierre|Champion Roche|Roche|f|brock|Steelix,Grolem,Ptéra,Kabutops,Amonistar',
      'Ondine|Championne Eau|Eau|f|misty|Staross,Akwakwak,Léviator,Poissoroy,Lokhlass',
      'Major Bob|Champion Électrik|Électrik|n|ltsurge|Raichu,Électrode,Voltali,Élekable',
      'Erika|Championne Plante|Plante|n|erika|Rafflesia,Empiflor,Bouldeneu,Joliflor',
      'Koga|Champion Poison|Poison|n|koga|Smogogo,Grotadmorv,Aéromite,Nostenfer',
      'Morgane|Championne Psy|Psy|n|sabrina|Alakazam,M. Glaquette,Mentali,Hypnomade',
      'Auguste|Champion Feu|Feu|n|blaine|Arcanin,Maganon,Galopa,Feunard',
    ],
    Johto:[
      'Albert|Champion Vol|Vol|f|falkner|Roucarnage,Noarfang,Rapasdepic,Étouraptor',
      'Hector|Champion Insecte|Insecte|f|bugsy|Cizayox,Coxyclaque,Migalos,Papilusion',
      'Blanche|Championne Normal|Normal|n|whitney|Écrémeuh,Mélodelfe,Grodoudou,Leuphorie',
      'Mortimer|Champion Spectre|Spectre|n|morty|Ectoplasma,Magirêve,Branette,Noctunoir',
      'Chuck|Champion Combat|Combat|n|chuck|Tartard,Courrousinge,Mackogneur,Tygnon',
      'Jasmine|Championne Acier|Acier|n|jasmine|Steelix,Magnézone,Airmure,Foretress',
      'Frédo|Champion Glace|Glace|n|pryce|Mammochon,Lamantine,Crustabri,Kaimorse',
      'Sandra|Championne Dragon|Dragon|n|clair|Hyporoi,Dracolosse,Léviator,Ptéra',
    ],
    Hoenn:[
      'Roxanne|Championne Roche|Roche|f|roxanne|Tarinorme,Grolem,Vacilys,Bastiodon',
      'Bastien|Champion Combat|Combat|f|brawly|Hariyama,Mackogneur,Charmina,Judokrak',
      'Voltère|Champion Électrik|Électrik|n|wattson|Élecsprint,Magnézone,Électrode,Pharamp',
      'Adriane|Championne Feu|Feu|n|flannery|Chartor,Camérupt,Feunard,Maganon',
      'Norman|Champion Normal|Normal|n|norman|Monaflèmit,Spinda,Tauros,Berserkatt',
      'Alizée|Championne Vol|Vol|n|winona|Altaria,Airmure,Bekipan,Tropius',
      'Lévy et Tatia|Champions Psy|Psy|n|liza+tate|Solaroc,Séléroc,Xatu,Kaorine',
      'Juan|Champion Eau|Eau|n|juan|Milobellus,Kaimorse,Barbicha,Hyporoi,Lovdisc',
    ],
    Sinnoh:[
      'Pierrick|Champion Roche|Roche|f|roark|Charkos,Steelix,Grolem,Simularbre',
      'Flo|Championne Plante|Plante|f|gardenia|Roserade,Ceriflor,Torterra,Phyllali',
      'Mélina|Championne Combat|Combat|n|maylene|Lucario,Charmina,Mackogneur,Coatox',
      'Lovis|Champion Eau|Eau|n|crasherwake|Léviator,Maraiste,Mustéflott,Tritosor',
      'Kiméra|Championne Spectre|Spectre|n|fantina|Magirêve,Ectoplasma,Grodrive,Branette',
      'Charles|Champion Acier|Acier|n|byron|Bastiodon,Steelix,Métalosse,Archéodong',
      'Gladys|Championne Glace|Glace|n|candice|Momartik,Blizzaroi,Dimoret,Givrali',
      'Tanguy|Champion Électrik|Électrik|n|volkner|Luxray,Raichu,Élekable,Voltali',
    ],
    Unys:[
      'Aloé|Championne Normal|Normal|f|lenora|Mastouffe,Miradar,Nanméouïe',
      'Artie|Champion Insecte|Insecte|n|burgh|Manternel,Brutapode,Limaspeed,Lançargot',
      'Inezia|Championne Électrik|Électrik|n|elesa|Zéblitz,Emolga,Mygavolt,Ohmassacre',
      'Bardane|Champion Sol|Sol|n|clay|Minotaupe,Crocorible,Crapustule,Golemastoc',
      'Carolina|Championne Vol|Vol|n|skyla|Lakmécygne,Gueriaigle,Déflaisan,Rhinolove',
      'Zhu|Champion Glace|Glace|n|brycen|Polagriffe,Hexagel,Sorbouboul',
      'Watson|Champion Dragon|Dragon|n|drayden|Tranchodon,Drakkarmin,Trioxhydre',
    ],
    Kalos:[
      'Violette|Championne Insecte|Insecte|f|viola|Prismillon,Manternel,Muciole',
      'Lino|Champion Roche|Roche|n|grant|Rexillius,Dragmara,Charkos',
      'Cornélia|Championne Combat|Combat|n|korrina|Lucario,Brutalibré,Mackogneur',
      'Amaro|Champion Plante|Plante|n|ramos|Chevroum,Cotovol,Empiflor',
      'Lem|Champion Électrik|Électrik|n|clemont|Iguolta,Dedenne,Magnézone',
      'Valériane|Championne Fée|Fée|n|valerie|Nymphali,Mysdibule,Cocotine,Florges',
      'Astera|Championne Psy|Psy|n|olympia|Mistigrix,Roigada,Cryptéro',
      'Urup|Champion Glace|Glace|n|wulfric|Séracrawl,Blizzaroi,Hexagel',
    ],
    Galar:[
      'Percy|Champion Plante|Plante|f|milo|Pomdrapi,Blancoton,Dratatin,Gorythmic',
      'Donna|Championne Eau|Eau|n|nessa|Torgamord,Hastacuda,Nigosier,Léviator',
      'Kabu|Champion Feu|Feu|n|kabu|Scolocendre,Feunard,Arcanin,Monthracite',
      'Faïza|Championne Combat|Combat|n|bea|Mackogneur,Brutalibré,Krakos,Palarticho',
      'Alistair|Champion Spectre|Spectre|n|allister|Ectoplasma,Polthégeist,Tutétékri,Mimiqui',
      'Sally|Championne Fée|Fée|n|opal|Charmilly,Farfaduvet,Mysdibule,Togekiss',
      'Roy|Champion Dragon|Dragon|n|raihan|Pondralugon,Dunaconda,Libégon,Muplodocus',
    ],
    Paldea:[
      'Éra|Championne Insecte|Insecte|f|katy|Filentrappe,Gambex,Ursaking',
      'Colza|Champion Plante|Plante|n|brassius|Arboliva,Simularbre,Fragilady',
      'Mashynn|Championne Électrik|Électrik|n|iono|Magirêve,Ampibidou,Luxray',
      'Kombu|Champion Eau|Eau|n|kofu|Délestin,Triopikeau,Crabominable',
      'Okuba|Champion Normal|Normal|n|larry|Étouraptor,Dodoala,Deusolourdo',
      'Laïm|Championne Spectre|Spectre|n|ryme|Salarsen,Mimiqui,Tomberro,Branette',
      'Tully|Championne Psy|Psy|n|tulip|Farigiraf,Gardevoir,Florges,Cléopsytra',
      'Grusha|Champion Glace|Glace|n|grusha|Balbalèze,Altaria,Hexagel,Beldeneige',
    ],
  },
  conseil:{
    Kanto:[
      'Olga|Conseil 4 Glace|Glace|e|lorelei-gen3|Lokhlass,Lamantine,Crustabri,Flagadoss,Lippoutou',
      'Aldo|Conseil 4 Combat|Combat|e|bruno|Mackogneur,Tygnon,Kicklee,Steelix',
      'Agatha|Conseil 4 Spectre|Spectre|e|agatha-gen3|Ectoplasma,Nostenfer,Arbok,Magirêve',
    ],
    Johto:[
      'Clément|Conseil 4 Psy|Psy|e|will|Xatu,Flagadoss,Lippoutou,Noadkoko',
      'Marion|Conseil 4 Ténèbres|Ténèbres|e|karen|Noctali,Démolosse,Corboss,Ectoplasma',
    ],
    Hoenn:[
      'Damien|Conseil 4 Ténèbres|Ténèbres|e|sidney|Absol,Grahyèna,Tengalice,Sharpedo,Cacturne',
      'Spectra|Conseil 4 Spectre|Spectre|e|phoebe-gen3|Noctunoir,Branette,Ténéfix',
      'Glacia|Conseil 4 Glace|Glace|e|glacia|Kaimorse,Oniglali,Momartik',
      'Aragon|Conseil 4 Dragon|Dragon|e|drake-gen3|Drattak,Libégon,Altaria',
    ],
    Sinnoh:[
      'Aaron|Conseil 4 Insecte|Insecte|e|aaron|Drascore,Yanmega,Scarhino,Cizayox',
      'Terry|Conseil 4 Sol|Sol|e|bertha|Hippodocus,Rhinastoc,Maraiste,Barbicha',
      'Adrien|Conseil 4 Feu|Feu|e|flint|Simiabraz,Maganon,Lockpin',
      'Lucio|Conseil 4 Psy|Psy|e|lucian|Gallame,Alakazam,Archéodong',
    ],
    Unys:[
      'Anis|Conseil 4 Spectre|Spectre|e|shauntal|Lugulabre,Tutankafer,Moyade,Golemastoc',
      'Pieris|Conseil 4 Ténèbres|Ténèbres|e|grimsley|Scalpereur,Crocorible,Léopardus',
      'Percila|Conseil 4 Psy|Psy|e|caitlin|Symbios,Sidérella,Mushana',
      'Kunz|Conseil 4 Combat|Combat|e|marshal|Shaofouine,Judokrak,Bétochef',
    ],
    Kalos:[
      'Malva|Conseil 4 Feu|Feu|e|malva|Némélios,Flambusard,Chartor',
      'Narcisse|Conseil 4 Eau|Eau|e|siebold|Golgopathe,Gamblast,Staross,Léviator',
      'Thyméo|Conseil 4 Acier|Acier|e|wikstrom|Exagide,Cizayox,Trousselin',
      'Dracéna|Conseil 4 Dragon|Dragon|e|drasna|Muplodocus,Bruyverne,Kravarech',
    ],
    Alola:[
      'Margie|Conseil 4 Spectre|Spectre|e|acerola|Trépassable,Mimiqui,Ténéfix',
      'Kahili|Conseil 4 Vol|Vol|e|kahili|Bazoucan,Plumeline,Vaututrice',
      'Molène|Conseil 4 Acier|Acier|e|molayne|Magnézone,Métalosse,Cliticlic',
    ],
    Paldea:[
      'Cayenn|Conseil 4 Sol|Sol|e|rika|Terraiste,Barbicha,Camérupt,Donphan',
      'Popi|Conseil 4 Acier|Acier|e|poppy|Forgelina,Pachyradjah,Corvaillus,Archéodong',
      'Hassa|Conseil 4 Dragon|Dragon|e|hassel|Glaivodo,Bruyverne,Dratatin',
    ],
  },
  maitre:{
    Kanto:[
      'Blue|Maître|Normal|e|blue|Roucarnage,Alakazam,Rhinastoc,Tortank,Arcanin,Noadkoko',
      'Red|Maître légendaire|Normal|e|red|Dracaufeu,Raichu,Florizarre,Tortank,Ronflex,Lokhlass',
    ],
    Johto:['Peter|Maître|Dragon|e|lance|Dracolosse,Léviator,Ptéra,Dracaufeu,Hyporoi'],
    Hoenn:[
      'Pierre Rochard|Maître|Acier|e|steven|Métalosse,Airmure,Armaldo,Vacilys,Galeking',
      'Marc|Maître|Eau|e|wallace|Milobellus,Wailord,Ludicolo,Léviator',
    ],
    Sinnoh:['Cynthia|Maîtresse|Dragon|e|cynthia|Carchacrok,Spiritomb,Roserade,Lucario,Milobellus,Togekiss'],
    Unys:[
      'Goyah|Maître|Feu|e|alder|Pyrax,Gueriaigle,Vaututrice,Drakkarmin',
      'Iris|Maîtresse|Dragon|e|iris|Trioxhydre,Tranchodon,Aéroptéryx,Drakkarmin',
    ],
    Kalos:['Dianthéa|Maîtresse|Fée|e|diantha|Gardevoir,Brutalibré,Rexillius,Dragmara,Banshitrouye,Muplodocus'],
    Alola:['Euphorbe|Professeur et Maître|Roche|e|kukui|Lougaroc,Feunard,Magnézone,Félinferno'],
    Galar:['Tarak|Maître invaincu|Dragon|e|leon|Dracaufeu,Lanssorien,Exagide,M. Glaquette'],
    Paldea:['Alisma|Maîtresse en chef|Roche|e|geeta|Floréclat,Scalpereur,Cléopsytra,Chevroum'],
  },
  rival:{
    Johto:['Silver|Rival|Ténèbres|n|silver|Aligatueur,Dimoret,Nostenfer,Magnézone,Ectoplasma'],
    Hoenn:[
      'Flora|Rivale|Feu|n|may|Braségali,Laggron,Bekipan',
      'Brice|Rival|Plante|n|brendan|Jungko,Bekipan,Chapignon',
      'Timmy|Rival|Psy|n|wally|Gallame,Altaria,Roserade,Magnézone',
    ],
    Sinnoh:['Barry|Rival|Vol|n|barry|Étouraptor,Pingoléon,Roserade,Ronflex'],
    Unys:[
      'Bianca|Rivale|Normal|f|bianca|Mushana,Mastouffe,Roitiflam',
      'Tcheren|Rival|Normal|n|cheren|Majaspic,Mastouffe,Léopardus',
    ],
    Kalos:['Kalem|Rival|Eau|n|calem|Amphinobi,Blindépique,Lucario'],
    Alola:[
      'Tili|Rival|Électrik|f|hau|Raichu,Noadkoko,Archéduc',
      'Gladio|Rival|Normal|n|gladion|Silvallié,Nostenfer,Porygon-Z,Lucario',
    ],
    Galar:[
      'Nabil|Rival|Normal|f|hop|Moumouflon,Pyrobut,Zamazenta',
      'Rosemary|Rivale|Ténèbres|n|marnie|Morpeko,Coatox,Léopardus',
      'Travis|Rival|Fée|n|bede|Sorcilence,Gardevoir,Galopa',
    ],
    Paldea:[
      'Menzi|Rivale|Plante|n|nemona-s|Miascarade,Lougaroc,Pohmarmotte',
      'Pepper|Compagnon de route|Ténèbres|n|arven-s|Dogrino,Scovilain,Terracruel',
    ],
  },
  allie:{
    Kanto:['Chen|Professeur Pokémon|Normal|f|oak|Tauros,Noadkoko,Arcanin,Léviator,Ronflex'],
    Sinnoh:[
      'Aurore|Dresseuse alliée|Eau|f|dawn|Pingoléon,Lockpin,Togekiss',
      'Lucas|Dresseur allié|Plante|f|lucas|Torterra,Étouraptor,Luxray',
    ],
    Kalos:['Serena|Amie et voisine|Feu|f|serena|Goupelin,Nymphali,Pandarbare'],
    Alola:['Lilie|Alliée|Fée|f|lillie|Mélodelfe,Lunala,Solgaleo'],
    Galar:['Sonya|Chercheuse|Électrik|f|sonia|Fulgudog,Morpeko,Salarsen'],
    Paldea:['Pania|Alliée|Normal|f|penny|Noctali,Pyroli,Voltali,Aquali,Givrali,Nymphali'],
  },
  ennemi:{
    Kanto:[
      'Giovanni|Chef de la Team Rocket|Sol|e|giovanni|Rhinastoc,Persian,Nidoqueen,Nidoking,Triopikeur,Mewtwo',
      'Jessie et James|Team Rocket|Poison|f|jessiejames-gen1|Arbok,Smogogo,Qulbutoké',
    ],
    Hoenn:[
      'Max|Chef de la Team Magma|Feu|e|maxie-gen3|Camérupt,Grahyèna,Nostenfer,Groudon',
      'Arthur|Chef de la Team Aqua|Eau|e|archie-gen3|Sharpedo,Grahyèna,Nostenfer,Kyogre',
    ],
    Sinnoh:['Hélio|Chef de la Team Galaxie|Ténèbres|e|cyrus|Corboss,Dimoret,Nostenfer,Léviator'],
    Unys:[
      'N|Roi de la Team Plasma|Acier|e|n|Zoroark,Zekrom,Reshiram,Cliticlic',
      'Ghetis|Team Plasma|Ténèbres|e|ghetsis|Trioxhydre,Cryptéro,Baggaïd,Golemastoc',
    ],
    Kalos:['Lysandre|Chef de la Team Flare|Feu|e|lysandre|Yveltal,Léviator,Némélios,Corboss'],
    Alola:[
      'Guzma|Chef de la Team Skull|Insecte|n|guzma|Sarmuraï,Scarabrute,Migalos,Maskadra',
      'Elsa-Mina|Fondation Æther|Fée|e|lusamine|Zéroïd,Mélodelfe,Fragilady,Milobellus,Magirêve,Chelours',
    ],
    Galar:['Shehroz|Président de Macro Cosmos|Acier|e|rose|Pachyradjah,Galeking,Noacier,Éthernatos'],
  },
  zone:{
    Hoenn:[
      'Sam|Usine de Combat||e|noland|Métamorph',
      'Carole|Dojo de Combat|Combat|e|greta|Scarhino,Noctali,Munja,Chapignon',
      'Takim|Dôme de Combat|Dragon|e|tucker|Drattak,Dracaufeu,Laggron,Latias',
      'Charline|Reptile de Combat|Poison|e|lucy|Séviper,Caratroc,Milobellus,Léviator',
      'Esteban|Palace de Combat|Normal|e|spenser|Monaflèmit,Nostenfer,Lokhlass,Suicune',
      'Cathy|Tour de Combat|Psy|e|anabel|Alakazam,Ronflex,Entei,Latios',
      'Bayar|Pyramide de Combat|Roche|e|brandon|Regirock,Regice,Registeel',
    ],
    Sinnoh:[
      'Koner|Tour de Combat||e|palmer|Milobellus,Rhinastoc,Dracolosse,Regigigas,Heatran,Cresselia',
      'Cardus|Usine de Combat||e|thorton|Porygon-Z',
      'Dahlia|Arcade de Combat||e|dahlia|Noctunoir,Charmina,Ludicolo,Électhor,Braségali,Togekiss',
      'Parsley|Castel de Combat|Normal|e|darach|Étouraptor,Pingoléon,Gallame,Alakazam,Démolosse',
      'Célosia|Scène de Combat||e|argenta|Mélodelfe',
      'Sara|Partenaire de la Tour|Normal|n|cheryl|Leuphorie,Qulbutoké,Noctali',
      'Maïté|Partenaire de la Tour|Psy|n|mira|Alakazam,Gardevoir,Porygon-Z',
      'Armand|Partenaire de la Tour|Combat|n|riley|Lucario,Rhinastoc,Mackogneur',
      'Viviane|Partenaire de la Tour|Feu|n|marley|Arcanin,Ninjask,Dimoret',
      'Cornil|Partenaire de la Tour|Sol|n|buck|Kaorine,Caratroc,Heatran',
    ],
    Unys:[
      'Chammal|Chef du Métro de Combat||e|ingo|Lugulabre,Minotaupe,Tranchodon,Fermite',
      'Chamsin|Chef du Métro de Combat|Électrik|e|emmet|Ohmassacre,Aéroptéryx,Mygavolt,Minotaupe',
    ],
  },
};
// sprites dessinés par la communauté Showdown : leurs auteurs
const ARTISTS = 'kyledove, Gnomowladny, Brumirage, Beliot419, ZacWeavile, hyo-oppa, Grapo';

const byName = Object.fromEntries(Object.values(CARDS).map(c => [c.name, c.id]));
const typeByName = Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [t[0], +k]));
const slug = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-');
const LIST = {};
for (const [cat, regions] of Object.entries(ROSTER)) for (const [region, rows] of Object.entries(regions)) for (const row of rows) {
  const [name, title, type, level, sprite, team] = row.split('|');
  const id = `${slug(name)}-${slug(region)}`;
  const names = team.split(',');
  LIST[id] = {id, name, title, cat, region, level:LEVELS[level], type:typeByName[type] || 0, sprites:sprite.split('+'), names, team:names.map(n => byName[n]).filter(Boolean)};
}
const DEFAULT = 'cynthia-sinnoh';
const get = id => LIST[id] || LIST[DEFAULT];
const color = t => t.type ? TYPES[t.type][1] : '#8a93a8';

const SAY = {
  arene:{intro:['Bienvenue dans mon Arène.', 'Montre-moi que tu mérites ce badge.'], big:['Voici ma force.', 'Regarde bien celui-là.'], mega:['Au-delà de nos limites !'],
    hurt:['Pas mal du tout.', 'Tu m\'as surpris.'], gloat:['Il va falloir changer de plan.', 'Mon terrain, mes règles.'], win:['Reviens quand tu auras progressé.'], lose:['Le badge est à toi.'], draw:['Nul ? On remet ça.']},
  conseil:{intro:['Tu as fait du chemin pour arriver ici.', 'Le Conseil t\'attend.'], big:['Maintenant, sérieusement.', 'Admire.'], mega:['Voilà toute sa puissance !'],
    hurt:['Impressionnant.', 'Je ne l\'avais pas vu venir.'], gloat:['Tu faiblis.', 'Trop attendu.'], win:['La route s\'arrête ici.'], lose:['Va, la suite t\'attend.'], draw:['Aucun vainqueur. Rare.']},
  maitre:{intro:['J\'attendais ce duel.', 'Donne tout ce que tu as.'], big:['Voici mon partenaire.', 'Le combat commence vraiment.'], mega:['Évoluons ensemble !'],
    hurt:['Magnifique coup.', 'Enfin un vrai défi.'], gloat:['Tu peux faire mieux.', 'Reste dans le match.'], win:['Un beau combat. Encore un effort.'], lose:['Le titre te va bien.'], draw:['Nous sommes à égalité, toi et moi.']},
  rival:{intro:['Te voilà ! Prêt à perdre ?', 'Cette fois, c\'est moi qui gagne.'], big:['Tu ne l\'attendais pas, hein ?', 'Prends ça !'], mega:['Regarde un peu ça !'],
    hurt:['Hé !', 'Coup de chance.'], gloat:['Alors, on traîne ?', 'Je suis devant !'], win:['Je te l\'avais dit !'], lose:['La prochaine fois, je t\'aurai.'], draw:['Ça ne compte pas !']},
  allie:{intro:['On s\'entraîne un peu ?', 'Sans pression, d\'accord ?'], big:['J\'ai un bon pressentiment.', 'À toi de jouer !'], mega:['Il brille !'],
    hurt:['Bien joué !', 'Oh, joli.'], gloat:['Je progresse, non ?', 'Attention à toi.'], win:['J\'ai réussi ! On recommence ?'], lose:['Bravo, vraiment.'], draw:['On est aussi forts l\'un que l\'autre.']},
  ennemi:{intro:['Tu tombes mal.', 'Écarte-toi de mon chemin.'], big:['Voici de quoi t\'arrêter.', 'Tu vas regretter d\'être là.'], mega:['Plus de puissance !'],
    hurt:['Insolence !', 'Ça ne changera rien.'], gloat:['Tu vois ? Inutile.', 'Abandonne.'], win:['Mes plans avancent.'], lose:['Ce n\'est que partie remise.'], draw:['Nous n\'en avons pas fini.']},
  zone:{intro:['Ici, seule la stratégie compte.', 'Voyons ta série s\'arrêter.'], big:['Coup calculé.', 'Étape suivante.'], mega:['Puissance maximale.'],
    hurt:['Bonne lecture.', 'Solide.'], gloat:['Erreur de placement.', 'Je l\'avais prévu.'], win:['Série interrompue.'], lose:['Le symbole est mérité.'], draw:['Match à rejouer.']},
};
const line = (t, kind) => { const a = SAY[t.cat][kind]; return a[Math.floor(Math.random() * a.length)]; };
// Sprite du dresseur sur un fond à sa couleur ; si l'image ne charge pas, son Pokémon phare prend la place.
// Un joueur en ligne n'a pas de sprite : on montre son Pokémon partenaire.
const face = (t, art, mood = 'idle') => `<span class="face ${mood}${t.sprites.length > 1 ? ' duo' : ''}" style="--c:${color(t)}">${t.sprites.length ? t.sprites.map(s =>
  `<img src="${SPRITES}${s}.png" alt="" draggable="false" loading="lazy" onerror="this.onerror=null;this.className='mon';this.src='${art(t.team[0])}'">`).join('')
  : `<img class="mon" src="${art(t.team[0])}" alt="" draggable="false">`}</span>`;
const sprite = s => `${SPRITES}${s}.png`;

globalThis.Trainers = {LIST, CATS, REGIONS, DEFAULT, ARTISTS, get, line, face, color, sprite};
})();
