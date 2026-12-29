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
  746: form(10127,'Banc',6,`Forme Banc (+6 PC) avec au moins 2 alliés ici.`, (g,c) => g.alliesHere(c).length >= 2),
  681: form(10026,'Assaut',5,`Forme Assaut (+5 PC) tant que vous ne gagnez pas ce lieu.`, (g,c) => !g.winning(c.p, c.lane)),
  555: form(10017,'Transe',5,`Forme Transe (+5 PC) dès que ses PC sont réduits.`, (g,c) => c.mod < 0),
  877: form(10187,'Affamé',3,`Mode Affamé (+3 PC) aux tours pairs.`, (g) => g.s.turn % 2 === 0),
  778: form(10143,'Démasqué',-1,`Survit au premier K.O. et passe en forme Démasquée (-1 PC).`, (g,c) => !!c.fl.busted),
  875: form(10185,'Tête Dégel',4,`Survit au premier K.O. et perd sa tête de glace (+4 PC).`, (g,c) => !!c.fl.busted),
  774: form(10136,'Noyau',5,`Sa carapace se brise (+5 PC) à partir du tour 5.`, (g) => g.s.turn >= 5),
  964: form(10256,'Super',5,`Forme Super (+5 PC) dès qu'un allié arrive ici après lui.`, (g,c) => !!c.fl.joined),
  718: form(10120,'Parfaite',6,`Forme Parfaite (+6 PC) si vous perdez un lieu à partir du tour 5.`,
    (g,c) => g.s.turn >= 5 && [0,1,2].some(l => g.losing(c.p, l))),
  648: form(10018,'Danse',3,`Forme Danse (+3 PC) aux tours impairs.`, (g) => g.s.turn % 2 === 1),
  720: form(10086,'Déchaîné',5,`Se déchaîne (+5 PC) au tour 6.`, (g) => g.s.turn >= 6),
  487: form(10007,'Originelle',3,`Forme Originelle (+3 PC) après le premier K.O. de la partie.`, (g) => g.s.koCount > 0),
  492: form(10006,'Céleste',4,`Forme Céleste (+4 PC) avec un allié Plante ici.`,
    (g,c) => g.alliesHere(c).some(a => g.typesOf(a).includes(12))),
  658: form(10117,'Sacha',4,`Forme Sacha (+4 PC) après le K.O. d'un de vos Pokémon.`, (g,c) => g.s.players[c.p].ko.length > 0),
  845: form(10182,'Gobe-Tout',3,`Gobe une proie (+3 PC) avec un allié Eau ici.`,
    (g,c) => g.alliesHere(c).some(a => g.typesOf(a).includes(11))),
};
// Morphéo suit la météo du lieu
const CASTFORM = {10:[10013,'Solaire'], 11:[10014,'Eau de Pluie'], 15:[10015,'Blizzard']};

// ---- Lieux ----
const L = [];
const INK = {'🏥':'#ff7b93','🫧':'#7a8f3c','🔥':'#e8622c','🍄':'#b5548f','⛩️':'#d9483b','🗿':'#8a8577','🪨':'#8d7358','🌾':'#c9a227','🏔️':'#5aa9d6',
  '🏟️':'#3d6fd6','🥚':'#e8a13c','🏭':'#c2465a','🔋':'#3aa66b','🏜️':'#cf9a4a','♨️':'#d9777a','🕯️':'#6a5a8c','🌪️':'#5f9ea8','🏡':'#6ea84f'};
const loc = (name, emoji, text, hooks = {}) => L.push({name, emoji, text, color:INK[emoji] || '#888', ...hooks});
const boostType = (name, emoji, types, n = 3) => loc(name, emoji,
  `Les Pokémon ${types.map(tn).join(' et ')} ont +${n} PC ici.`,
  {power:(g,c) => g.typesOf(c).some(t => types.includes(t)) ? n : 0, weather:types[0], color:T[types[0]][1]});
boostType('Volcan Braisier','🌋',[10]); boostType('Lagon Turquoise','🌊',[11]); boostType('Sous-Bois Ancien','🌳',[12,7]);
boostType('Barrage Voltaïque','⚡',[13]); boostType('Dojo des Cimes','🥋',[2]); boostType('Grotte de Givre','❄️',[15]);
boostType('Manoir Grinçant','👻',[8,17]); boostType('Nid Céleste','🐉',[16]); boostType('Jardin des Lutins','🧚',[18]);
boostType('Observatoire Mental','🔮',[14]); boostType('Mine Profonde','⛏️',[5,9]); boostType('Canyon des Fossiles','🦴',[6]);
boostType('Falaises aux Vents','🪶',[3]); boostType('Décharge Fumante','☠️',[4]);
loc('Centre de Soins','🏥','Un Pokémon qui arrive ici est soigné et gagne +1 PC.', {enter:(g,c) => { g.cure(c); g.boost(c, 1); }});
loc('Marais Vaseux','🫧','Les Pokémon qui arrivent ici sont empoisonnés (sauf Poison et Acier).', {enter:(g,c) => g.poison(c)});
loc('Sol Brûlant','🔥','Les Pokémon qui arrivent ici sont brûlés (sauf Feu).', {enter:(g,c) => g.burn(c)});
loc('Champ de Spores','🍄','Les Pokémon qui arrivent ici s\'endorment : leur talent ne s\'active pas.', {enter:(g,c) => g.sleep(c)});
loc('Sanctuaire Paisible','⛩️','Aucun Pokémon ne peut être mis K.O. ici.', {noKo:true});
loc('Ruines Muettes','🗿','Les talents des Pokémon sont sans effet ici (sauf ceux au K.O.).', {mute:true});
loc('Sentier Étroit','🪨','On ne peut plus jouer ici dès qu\'un camp a 2 Pokémon.', {cap:2});
loc('Grande Plaine','🌾','5 Pokémon possibles par camp ici.', {cap:5});
loc('Pic Verglacé','🏔️','Impossible de jouer ici au tour 6.', {canPlay:(g) => g.s.turn < 6});
loc('Stade des Champions','🏟️','Les Pokémon de coût 5 ou 6 ont +3 PC ici.', {power:(g,c) => g.card(c).cost >= 5 ? 3 : 0});
loc('Pension Pokémon','🥚','Les Pokémon de coût 1 ou 2 ont +3 PC ici.', {power:(g,c) => g.card(c).cost <= 2 ? 3 : 0});
loc('Usine Pokéball','🏭','Fin de tour : le camp en tête ici pioche une carte.', {end:(g,i) => { const w = g.leader(i); if (w >= 0) g.draw(w, 1); }});
loc('Centrale de Secours','🔋','Jouer ici donne +1 Énergie au prochain tour.', {enter:(g,c) => g.addEnergy(c.p, 1)});
loc('Désert Cinglant','🏜️','Fin de tour : -1 PC au Pokémon le plus fort de chaque camp ici.',
  {end:(g,i) => [0,1].forEach(p => g.boost(g.strongest(g.side(p, i)), -1))});
loc('Source Chaude','♨️','Fin de tour : +1 PC à chaque Pokémon ici.', {end:(g,i) => g.here(i).forEach(c => g.boost(c, 1))});
loc('Tour du Souvenir','🕯️','Chaque Pokémon gagne +2 PC ici par K.O. de la partie (max +6).', {power:(g) => Math.min(6, 2 * g.s.koCount)});
loc('Tornade Errante','🌪️','La première carte de chaque camp jouée ici est soufflée ailleurs.',
  {enter:(g,c,i) => { const k = 'blown' + c.p; if (!g.s.lanes[i].fl[k]) { g.s.lanes[i].fl[k] = 1; g.push(c); } }});
loc('Bourg Tranquille','🏡','Aucun effet. Que le meilleur gagne.');

// ---- Construction des cartes ----
const CURVE = [0,2.5,4.5,6.5,9,11.5,14.5];  // PC d'une carte dont le talent ne vaudrait rien
const SHARE = [.15,.37,.59,.77,.91,1.01];   // répartition des coûts par rang de stats

const SPEC = {};
for (const line of SPECS.trim().split('\n')) {
  const [id, name, spec] = line.split('|');
  SPEC[id] = [name, spec];
}
const rank = DEX.slice().sort((a,b) => a[3] - b[3] || a[0] - b[0]);
const CARDS = {};
rank.forEach(([id, name, types, bst, gen, legend], i) => {
  const cost = 1 + SHARE.findIndex(s => (i + .5) / rank.length < s);
  if (!SPEC[id]) throw new Error('talent manquant : ' + id + ' ' + name);
  const ab = A[id] = Talents.compile(...SPEC[id]);
  const power = Math.min(18, Math.max(1, Math.round(CURVE[cost] + (legend ? 1 : 0) - Talents.worth(ab) * (.6 + cost * .1))));
  CARDS[id] = {id, name, types, cost, power, key:id, gen, legend, form:FORMS[id] || null,
    megas:MEGAS.filter(m => m[0] === id).map(m => ({pid:m[1], name:m[2]}))};
});
const textOf = id => Talents.describe(A[id]);

globalThis.PT = {TYPES:T, STRONG, A, CARDS, LOCS:L, CASTFORM, textOf};
})();
