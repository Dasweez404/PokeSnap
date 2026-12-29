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
const loc = (name, emoji, color, text, hooks = {}) => L.push({name, emoji, color, text, ...hooks});
// un lieu par type : chacun a sa propre règle, pas seulement un bonus
const tloc = (type, name, emoji, text, hooks = {}) => loc(name, emoji, T[type][1], text, {type, ...hooks});
const is = (g, c, ...types) => g.typesOf(c).some(t => types.includes(t));

tloc(1, 'Salle de Jeux', '🎰', 'Métronome ! Un Pokémon joué ici gagne de -2 à +5 PC au hasard.',
  {enter:(g,c) => g.boost(c, Math.floor(g.rand() * 8) - 2)});
tloc(10, 'Volcan Braisier', '🌋', 'Éruption à la fin du tour 4 : les Feu gagnent +4, les autres brûlent.',
  {weather:10, end:(g,i) => { if (g.s.turn === 4) g.here(i).forEach(c => is(g, c, 10) ? g.boost(c, 4) : g.burn(c)); }});
tloc(11, 'Lagon des Marées', '🌊', 'Fin de tour : la marée emporte ailleurs le plus faible de chaque camp (sauf Eau).',
  {weather:11, end:(g,i) => [0,1].forEach(p => g.push(g.weakest(g.side(p, i).filter(c => !is(g, c, 11)))))});
tloc(12, 'Lianes Voraces', '🌿', 'Fin de tour : le plus fort perd 2 PC, le plus faible les absorbe.',
  {end:(g,i) => { const all = g.here(i); if (all.length < 2) return; const hi = g.strongest(all), lo = g.weakest(all); if (hi !== lo) { g.boost(hi, -2); g.boost(lo, 2); } }});
tloc(7, 'Essaim Grouillant', '🐝', '+1 PC par autre allié ici (+2 pour les Insecte).',
  {power:(g,c) => (g.side(c.p, c.lane).length - 1) * (is(g, c, 7) ? 2 : 1)});
tloc(13, 'Barrage Voltaïque', '⚡', 'Le premier Pokémon de chaque camp joué ici donne +2 Énergie au prochain tour.',
  {enter:(g,c,i) => { const k = 'volt' + c.p; if (!g.s.lanes[i].fl[k]) { g.s.lanes[i].fl[k] = 1; g.addEnergy(c.p, 2); } }});
tloc(2, 'Ring du Dojo', '🥊', 'En arrivant : duel avec le plus fort adversaire. Le perdant perd 3 PC.',
  {enter:(g,c) => { const f = g.strongest(g.foesHere(c)); if (f) g.boost(g.power(c) >= g.power(f) ? f : c, -3); }});
tloc(15, 'Blizzard Éternel', '❄️', 'Fin de tour : -1 PC à chacun. Les Glace gagnent +2 à la place.',
  {weather:15, end:(g,i) => g.here(i).forEach(c => g.boost(c, is(g, c, 15) ? 2 : -1))});
tloc(8, 'Manoir Hanté', '👻', 'Fin du tour 5 : dans chaque camp, le plus faible cède 3 PC au plus fort.',
  {end:(g,i) => { if (g.s.turn !== 5) return; [0,1].forEach(p => { const list = g.side(p, i); if (list.length < 2) return;
    const lo = g.weakest(list), hi = g.strongest(list); if (lo !== hi) { g.boost(lo, -3); g.boost(hi, 3); } }); }});
tloc(17, 'Ruelle des Voleurs', '🌑', 'Fin de tour : le camp en retard vole 2 PC au plus fort adverse.',
  {end:(g,i) => { const w = g.leader(i); if (w < 0) return; const mine = g.strongest(g.side(1 - w, i)), prey = g.strongest(g.side(w, i)); if (mine && prey) { g.boost(prey, -2); g.boost(mine, 2); } }});
tloc(16, 'Nid des Dragons', '🐉', 'Seuls les coûts 3 et plus entrent. Les Dragon ont +4 PC.',
  {canPlay:(g,c) => !c || g.card(c).cost >= 3, power:(g,c) => is(g, c, 16) ? 4 : 0});
tloc(18, 'Jardin des Lutins', '🧚', 'Magie féerique : les Pokémon de coût 1 ou 2 ont leurs PC doublés.',
  {power:(g,c) => g.card(c).cost <= 2 ? Math.max(0, g.card(c).power + c.mod) : 0});
tloc(14, 'Salle des Miroirs', '🔮', 'En arrivant : gagne la moitié de l\'écart avec le plus fort adversaire.',
  {enter:(g,c) => { const f = g.strongest(g.foesHere(c)); if (f) g.boost(c, Math.max(0, Math.ceil((g.power(f) - g.power(c)) / 2))); }});
tloc(5, 'Faille Sismique', '🌍', 'Séisme à la fin du tour 5 : -4 PC à tous, sauf Vol et Sol.',
  {end:(g,i) => { if (g.s.turn === 5) g.here(i).forEach(c => { if (!is(g, c, 3, 5)) g.boost(c, -4); }); }});
tloc(9, 'Forge d\'Acier', '⚙️', 'Force brute : aucun talent ici, mais chacun a +4 PC.', {mute:true, power:() => 4});
tloc(6, 'Éboulis', '🪨', 'Le 2e Pokémon d\'un camp provoque un éboulement : -3 PC au plus faible adverse.',
  {enter:(g,c,i) => { if (g.side(c.p, i).length === 2) g.boost(g.weakest(g.foesHere(c)), -3); }});
tloc(3, 'Courants du Ciel', '🪶', 'Fin de tour : les Vol s\'envolent vers un autre lieu avec +2 PC.',
  {end:(g,i) => g.here(i).filter(c => is(g, c, 3)).forEach(c => { if (g.push(c)) g.boost(c, 2); })});
tloc(4, 'Marais Toxique', '☠️', 'Fin de tour : tout le monde est empoisonné. Les Poison gagnent +1 PC.',
  {end:(g,i) => g.here(i).forEach(c => is(g, c, 4) ? g.boost(c, 1) : g.poison(c))});

loc('Monde à l\'Envers', '🙃', '#7b5cc4', 'Si les deux camps sont présents, le total le plus BAS gagne ce lieu.', {reverse:true});
loc('Centre de Soins', '🏥', '#ff7b93', 'Un Pokémon qui arrive ici est soigné et gagne +1 PC.', {enter:(g,c) => { g.cure(c); g.boost(c, 1); }});
loc('Champ de Spores', '🍄', '#b5548f', 'Les Pokémon qui arrivent s\'endorment : leur talent ne s\'active pas.', {enter:(g,c) => g.sleep(c)});
loc('Sanctuaire Paisible', '⛩️', '#d9483b', 'Les attaques sont sans effet et personne n\'est mis K.O. ici.', {noKo:true});
loc('Sentier Étroit', '🚧', '#8d7358', 'Seulement 2 Pokémon par camp ici.', {cap:2});
loc('Grande Plaine', '🌾', '#c9a227', '5 Pokémon possibles par camp ici.', {cap:5});
loc('Pic Verglacé', '🏔️', '#5aa9d6', 'Impossible de jouer ici au tour 6.', {canPlay:(g) => g.s.turn < 6});
loc('Stade des Champions', '🏟️', '#3d6fd6', 'Les Pokémon de coût 5 ou 6 ont +3 PC ici.', {power:(g,c) => g.card(c).cost >= 5 ? 3 : 0});
loc('Usine Pokéball', '🏭', '#c2465a', 'Fin de tour : le camp en tête ici pioche une carte.', {end:(g,i) => { const w = g.leader(i); if (w >= 0) g.draw(w, 1); }});
loc('Source Chaude', '♨️', '#d9777a', 'Fin de tour : +1 PC à chaque Pokémon ici.', {end:(g,i) => g.here(i).forEach(c => g.boost(c, 1))});
loc('Tour du Souvenir', '🕯️', '#6a5a8c', '+1 PC par Pokémon affaibli en jeu (max +6).', {power:(g) => Math.min(6, g.weakened())});
loc('Tornade Errante', '🌪️', '#5f9ea8', 'La première carte de chaque camp jouée ici est soufflée ailleurs.',
  {enter:(g,c,i) => { const k = 'blown' + c.p; if (!g.s.lanes[i].fl[k]) { g.s.lanes[i].fl[k] = 1; g.push(c); } }});
loc('Bourg Tranquille', '🏡', '#6ea84f', 'Aucun effet. Que le meilleur gagne.');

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
