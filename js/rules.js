// Cartes, talents, formes et lieux de PokéTriade.
(() => {
'use strict';
const T = {1:['Normal','#a8a77a'],2:['Combat','#c22e28'],3:['Vol','#a98ff3'],4:['Poison','#a33ea1'],5:['Sol','#e2bf65'],
  6:['Roche','#b6a136'],7:['Insecte','#a6b91a'],8:['Spectre','#735797'],9:['Acier','#b7b7ce'],10:['Feu','#ee8130'],
  11:['Eau','#6390f0'],12:['Plante','#7ac74c'],13:['Électrik','#f7d02c'],14:['Psy','#f95587'],15:['Glace','#96d9d6'],
  16:['Dragon','#6f35fc'],17:['Ténèbres','#705746'],18:['Fée','#d685ad']};
// type attaquant -> types contre lesquels il est super efficace
const STRONG = {2:[1,6,9,15,17],3:[2,7,12],4:[12,18],5:[4,6,9,10,13],6:[3,7,10,15],7:[12,14,17],8:[8,14],9:[6,15,18],
  10:[7,9,12,15],11:[5,6,10],12:[5,6,11],13:[3,11],14:[2,4],15:[3,5,12,16],16:[16],17:[8,14],18:[2,16,17]};

const tn = t => T[t][0];
const A = {};

// ---- Formes à condition : test(g,c) vrai => forme alternative ----
const form = (pid, name, bonus, text, test) => ({pid, name, bonus, text, test});
const FORMS = {
  746: form(10127,'Banc',4,`Forme Banc (+4 PC) avec au moins 2 alliés ici.`, (g,c) => g.alliesHere(c).length >= 2),
  681: form(10026,'Assaut',5,`Forme Assaut (+5 PC) tant que vous ne gagnez pas ce lieu.`, (g,c) => !g.winning(c.p, c.lane)),
  555: form(10017,'Transe',5,`Forme Transe (+5 PC) dès que ses PC sont réduits.`, (g,c) => c.mod < 0),
  877: form(10187,'Affamé',2,`Mode Affamé (+2 PC) aux tours pairs.`, (g) => g.s.turn % 2 === 0),
  778: form(10143,'Démasqué',-1,`Son déguisement annule la 1re perte de PC, puis il passe en forme Démasquée (-1 PC).`, (g,c) => !!c.fl.busted),
  875: form(10185,'Tête Dégel',4,`Sa tête de glace annule la 1re perte de PC, puis il la perd (+4 PC).`, (g,c) => !!c.fl.busted),
  774: form(10136,'Noyau',3,`Sa carapace se brise (+3 PC) à partir du tour 5.`, (g) => g.s.turn >= 5),
  964: form(10256,'Super',5,`Forme Super (+5 PC) dès qu'un allié arrive ici après lui.`, (g,c) => !!c.fl.joined),
  718: form(10120,'Parfaite',6,`Forme Parfaite (+6 PC) si vous perdez un lieu à partir du tour 5.`,
    (g,c) => g.s.turn >= 5 && [0,1,2].some(l => g.losing(c.p, l))),
  648: form(10018,'Danse',3,`Forme Danse (+3 PC) aux tours impairs.`, (g) => g.s.turn % 2 === 1),
  720: form(10086,'Déchaîné',5,`Se déchaîne (+5 PC) au tour 6.`, (g) => g.s.turn >= 6),
  487: form(10007,'Originelle',3,`Forme Originelle (+3 PC) après la 1re destruction de la partie.`, (g) => g.s.destroyed > 0),
  492: form(10006,'Céleste',4,`Forme Céleste (+4 PC) avec un allié Plante ici.`,
    (g,c) => g.alliesHere(c).some(a => g.typesOf(a).includes(12))),
  658: form(10117,'Sacha',4,`Forme Sacha (+4 PC) quand un de vos Pokémon a été détruit ou défaussé.`, (g,c) => g.s.players[c.p].lost + g.s.players[c.p].tossed > 0),
  845: form(10182,'Gobe-Tout',3,`Gobe une proie (+3 PC) avec un allié Eau ici.`,
    (g,c) => g.alliesHere(c).some(a => g.typesOf(a).includes(11))),
};
// ---- Lieux (texte : js/sheet.js ; règles : js/places.js) ----
const KINDS = {reveal:['💥','Effet à la révélation'], cont:['♾️','Effet continu'], energy:['🔋','Énergie'], time:['⏳','Effet à un moment précis'], rule:['📏','Règle spéciale']};
const TINT = {reveal:'#6ea84f', cont:'#4a78c2', energy:'#d9a21b', time:'#8d5fb0', rule:'#c2604a'};
const kindOf = (h, text) => /Énergie/.test(text) ? 'energy' : h.reveal ? 'reveal' : h.turns || h.end || h.turn || /issue du tour|pendant le tour/i.test(text) ? 'time' : h.power || h.lane || h.spread ? 'cont' : 'rule';
const L = PLACE_SHEET.map(([name, text]) => {
  const hooks = PLACE_HOOKS[name], kind = kindOf(hooks, text);
  return {region:'', name, kind, color:TINT[kind], text, ...hooks};
});

// ---- Cartes ----
// un mot-clé par phrase du texte : c'est ce que l'interface affiche en tête de ligne
const WORDS = {A:['Arrivée','Arrivé'], T:['Continu','Continu'], F:['Fin de tour','Fin de tour'], U:['Début de tour','Début de tour'], G:['Début de partie','Début de partie'],
  Z:['Fin de partie','Fin de partie'], O:['Objectif','Objectif'], K:['Activation','Activation'], S:['Compétence','Compétence'], N:['Passif','']};
const HEAD = /(?=(?:Arrivée?|Continu|Fin de tour|Fin de partie|Début de tour|Début de partie|Objectif|Activation|Compétence) :)/;
const sections = text => text.split(HEAD).map(s => s.trim()).filter(Boolean).map(s => {
  const m = /^(Arrivée?|Continu|Fin de tour|Fin de partie|Début de tour|Début de partie|Objectif|Activation|Compétence) : (.*)$/s.exec(s);
  const key = m ? Object.keys(WORDS).find(k => WORDS[k].includes(m[1])) : 'N';
  return {key, when:WORDS[key][0], hint:'', text:m ? m[2][0].toUpperCase() + m[2].slice(1) : s.replace(/^Passif : /, '')};
});
// ceux qui relancent d'autres cartes ne sont pas relancés à leur tour
const COPYCATS = new Set(['Dialga','Tag-Tag','Queulorior','Zoroark','Tokopiyon','Miascarade','Paume-de-Fer','Kaorine','Tarpaud','Branette','Simularbre','Boumata','Morphéo','Pêchaminus','Meloetta']);
const TEXT = {};
const custom = (key, name, text, shown) => {
  const def = EFFECTS[name] || {};
  const lines = TEXT[key] = sections(shown || def.text || text);
  const list = lines.map(l => ({when:l.key}));
  if (def.destroyed) list.push({when:'D'});
  if (def.discarded) list.push({when:'X'});
  return {...def, name:lines[0]?.when || '', list, custom:true, copycat:COPYCATS.has(name), relay:def.relay};
};

// ---- Construction des cartes ----
const CARDS = {};
const IDS = Object.fromEntries(DEX.map(d => [d[1], d[0]]));
const SWAPPED = Object.fromEntries(SWAPS.flatMap(([a, b]) => [[a, b], [b, a]]));
for (const [id, name, types, , gen, legend] of DEX) {
  // `src` : le Pokémon dont la carte reprend le coût, les PC et l'effet (js/swaps.js)
  const src = SWAPPED[name] || name, sid = IDS[src];
  // le classeur d'abord ; sans effet chez lui, c'est js/invented.js qui le donne
  const row = SHEET[sid] || EXTRA[src];
  const [cost, power] = row, text = row[2] || EXTRA[src]?.[2] || '';
  const ab = A[id] = text || EFFECTS[src]?.text ? custom(id, src, text, SWAP_TEXT[name]) : {name:'', list:[]};
  const growth = ab.end ? 1.5 : ab.played ? 1 : 0;
  CARDS[id] = {id, name, types, cost, power, key:id, gen, legend, form:null, growth,
    megas:MEGAS.filter(m => m[0] === id).map(m => {
      const fx = MEGA_OF[m[1]], {run, ...data} = MEGA_FX[fx];     // l'état de la partie reste en JSON
      return {pid:m[1], name:m[2], fx, ...data};
    })};
}

// ---- Invocations ----
// le Pokémon qui prête son image à chacune
const FACE = {'Rocher Brut':[74,6], 'Rongourmand':[819,1], 'Tutankafer':[563,8], 'Séracrawl':[713,15], 'Méios':[578,14], 'Apitrini':[415,7], 'Raikou (Esprit)':[243,13],
  'Magnéti':[81,13], 'Gringolem':[622,5], 'Reshiram':[643,10], 'Reflet Métamorph':[132,1], 'Mimigal':[167,7], 'Charme Cocotine':[682,18], 'Plume Électhor':[145,13],
  'Aile Flamenroule':[662,3], 'Éclat Hachécateur':[900,6], 'Lame Monorpale':[679,9], 'Moyade':[592,11], 'Gourmelet':[820,1], 'Polarhume':[613,15], 'Furaiglon':[627,3],
  'Nucléos':[774,6], 'Archéomire':[437,9], 'Khélocrok':[833,11], 'Sorbébé':[582,15], 'Vrombi':[965,4], 'Archéapti':[566,6], 'Ningale':[714,3], 'Ptyranidur':[697,6],
  'Flamme Funécire':[607,8], 'Orbe de Qulbutoké':[202,14], 'Fantyrm':[885,16], 'Bleuseille':[872,15], 'Charbambin':[935,10], 'Fusion Kyurem':[646,16]};
const blank = {megas:[], form:null, growth:0, legend:false};
const TOKENS = {};
const token = (name, cost, power, text) => {
  const [pid, type] = FACE[name] || (name.startsWith('Gemme') ? [493,1] : name.startsWith('Flèche') ? [332,12] : name.startsWith('Pierre') ? [386,14]
    : name.startsWith('Sort') ? [225,15] : name.startsWith('Rituel') ? [890,4] : name.startsWith('Outil') ? [553,17] : name.startsWith('Bouclier') ? [280,14] : [132,1]);
  TOKENS[name] = {pid, name, types:[type], cost, power, ...blank};
  A['t:' + name] = text ? custom('t:' + name, 't:' + name, text) : {...EFFECTS['t:' + name], name:'', list:[]};
};
for (const row of TOKEN_SHEET) token(...row);
token('Monstre', 6, 10, '');
token('Chevalier d\'Avalon', 4, 8, '');
Object.assign(TOKENS, Talents.TOKENS);
const textOf = key => TEXT[key] || (A[key]?.list?.length && !A[key].custom ? Talents.describe(A[key]) : []);

// cartes remplacées par le classeur : un deck ou une Ligue enregistrés suivent leur remplaçante
const RENAMED = {"35":225,"41":549,"56":400,"57":766,"64":756,"67":369,"75":303,"88":337,"92":338,"93":367,"104":105,"113":272,"114":284,"120":313,"125":12,"126":512,"137":130,"176":735,"198":586,"200":770,"215":195,"223":645,"233":71,"234":899,"256":286,"261":639,"280":210,"281":666,"328":617,"353":615,"355":631,"356":131,"410":740,"431":685,"443":202,"447":550,"509":660,"524":78,"540":542,"552":398,"580":469,"595":618,"599":565,"611":699,"613":402,"619":463,"622":758,"624":738,"633":730,"662":676,"679":455,"680":470,"686":490,"726":673,"744":777,"772":184,"789":760,"790":776,"808":768,"810":746,"848":556,"857":414,"884":516,"891":514,"917":370,"940":941,"957":457,"958":162,"10161":413,"10173":323,"100":28,"82":166};
const successor = id => CARDS[id] ? id : RENAMED[id] ?? id;

globalThis.PT = {successor, TYPES:T, STRONG, A, CARDS, LOCS:L, KINDS, textOf, FORMS, TOKENS};
})();
