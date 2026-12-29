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
// Morphéo suit la météo du lieu
const CASTFORM = {10:[10013,'Solaire'], 11:[10014,'Eau de Pluie'], 15:[10015,'Blizzard']};

// ---- Lieux ----
const L = [];
// Chaque lieu est un vrai endroit d'une région. Sa catégorie dit comment il agit :
const KINDS = {reveal:['💥','Effet à la révélation'], cont:['♾️','Effet continu'], goal:['🎯','Objectif (une fois par camp)'],
  energy:['🔋','Énergie'], stack:['📈','Effet cumulé'], time:['⏳','Effet à un moment précis'], rule:['📏','Règle spéciale']};
let region = '';
const loc = (name, emoji, kind, color, text, hooks = {}) => L.push({region, name, emoji, kind, color, text, ...hooks});
const is = (g, c, ...types) => g.typesOf(c).some(t => types.includes(t));
const both = fn => [0,1].forEach(fn);
const fl = (g, i) => g.s.lanes[i].fl;
const once = (g, c, i, key) => !fl(g, i)[key + c.p] && (fl(g, i)[key + c.p] = 1);
const bump = (g, i, key, n = 1, max = 99) => fl(g, i)[key] = Math.min(max, (fl(g, i)[key] || 0) + n);
// objectif : « progress » renvoie où en est un camp, « need » la cible, « reward » la récompense
const goal = (need, progress, reward) => ({goal:{need, progress, reward},
  track:(g,i,p) => fl(g, i)['goal' + p] ? '✓' : `${Math.min(need, Math.max(0, progress(g, p, i)))}/${need}`});

region = 'Kanto';
loc('Bourg Palette', '🏠', 'reveal', '#6ea84f', 'Chaque joueur pioche 1 carte.', {reveal:g => both(p => g.draw(p, 1))});
loc('Forêt de Jade', '🐛', 'cont', T[7][1], '+1 PC par autre allié ici (+2 pour les Insecte).',
  {power:(g,c) => (g.side(c.p, c.lane).length - 1) * (is(g, c, 7) ? 2 : 1)});
loc('Mont Sélénite', '🌙', 'stack', T[18][1], 'Chaque fin de tour : +1 PC de clair de lune aux coûts 1 et 2.',
  {end:(g,i) => bump(g, i, 'moon'), power:(g,c) => g.card(c).cost <= 2 ? fl(g, c.lane).moon || 0 : 0,
    track:(g,i) => `+${fl(g, i).moon || 0}`});
loc('Tour Pokémon', '👻', 'time', T[8][1], 'Fin du tour 5 : dans chaque camp, le plus faible cède 3 PC au plus fort.',
  {end:(g,i) => { if (g.s.turn !== 5) return; both(p => { const list = g.side(p, i); if (list.length < 2) return;
    const lo = g.weakest(list), hi = g.strongest(list); if (lo !== hi) { g.boost(lo, -3); g.boost(hi, 3); } }); }});
loc('Centrale de Kanto', '⚡', 'energy', T[13][1], 'Votre 1er Pokémon joué ici : +2 Énergie au prochain tour.',
  {enter:(g,c,i) => { if (once(g, c, i, 'volt')) g.addEnergy(c.p, 2); }});
loc('Île Cramoisie', '🌋', 'time', T[10][1], 'Éruption fin du tour 4 : les Feu gagnent +4, les autres brûlent.',
  {weather:10, end:(g,i) => { if (g.s.turn === 4) g.here(i).forEach(c => is(g, c, 10) ? g.boost(c, 4) : g.burn(c)); }});
loc('Casino de Céladopole', '🎰', 'rule', '#c2465a', 'Un Pokémon joué ici gagne de -2 à +5 PC au hasard.',
  {enter:(g,c) => g.boost(c, Math.floor(g.rand() * 8) - 2)});
loc('Plateau Indigo', '🏆', 'goal', '#3d6fd6', 'Ayez 3 Pokémon ici : ils gagnent +3 PC.',
  goal(3, (g,p,i) => g.side(p, i).length, (g,p,i) => g.side(p, i).forEach(c => g.boost(c, 3))));

region = 'Johto';
loc('Bourg Geon', '🌬️', 'reveal', '#5f9ea8', 'Les Pokémon dans les deux mains gagnent +1 PC.',
  {reveal:g => both(p => g.s.players[p].hand.forEach(c => g.boost(c, 1)))});
loc('Puits Ramoloss', '💤', 'rule', '#d9779c', 'Les Pokémon qui arrivent s\'endorment : leur talent ne s\'active pas.', {enter:(g,c) => g.sleep(c)});
loc('Dojo d\'Irisia', '🥊', 'rule', T[2][1], 'En arrivant : duel avec le plus fort adversaire. Le perdant : -3 PC.',
  {enter:(g,c) => { const f = g.strongest(g.foesHere(c)); if (f) g.boost(g.power(c) >= g.power(f) ? f : c, -3); }});
loc('Ruines d\'Alpha', '🔤', 'stack', '#8a8577', 'Vos Pokémon ici : +1 PC par type différent parmi eux.',
  {power:(g,c) => new Set(g.side(c.p, c.lane).flatMap(x => g.typesOf(x))).size,
    track:(g,i,p) => `+${new Set(g.side(p, i).flatMap(x => g.typesOf(x))).size}`});
loc('Lac Colère', '🐡', 'time', '#d9483b', 'Fin du tour 4 : le plus faible de chaque camp évolue : +5 PC.',
  {end:(g,i) => { if (g.s.turn === 4) both(p => g.boost(g.weakest(g.side(p, i)), 5)); }});
loc('Antre du Dragon', '🐉', 'rule', T[16][1], 'Seuls les coûts 3 et plus entrent. Les Dragon ont +4 PC.',
  {canPlay:(g,c) => !c || g.card(c).cost >= 3, power:(g,c) => is(g, c, 16) ? 4 : 0});
loc('Tour Carillon', '🔔', 'goal', '#e8a13c', 'Totalisez 12 PC ici : +2 Énergie au prochain tour.',
  goal(12, (g,p,i) => g.total(p, i), (g,p) => g.addEnergy(p, 2)));

region = 'Hoenn';
loc('Sources de Vermilava', '♨️', 'cont', '#d9777a', 'Fin de tour : +1 PC à chaque Pokémon ici.', {end:(g,i) => g.here(i).forEach(c => g.boost(c, 1))});
loc('Atalanopolis', '🌊', 'time', T[11][1], 'Fin de tour : la marée emporte le plus faible non-Eau de chaque camp.',
  {weather:11, end:(g,i) => both(p => g.push(g.weakest(g.side(p, i).filter(c => !is(g, c, 11)))))});
loc('Pilier Céleste', '🪶', 'time', T[3][1], 'Fin de tour : les Vol s\'envolent vers un autre lieu avec +2 PC.',
  {end:(g,i) => g.here(i).filter(c => is(g, c, 3)).forEach(c => { if (g.push(c)) g.boost(c, 2); })});
loc('Site Météore', '☄️', 'energy', '#8d5fb0', 'Fin de tour : le camp en tête ici gagne +1 Énergie.',
  {end:(g,i) => { const w = g.leader(i); if (w >= 0) g.addEnergy(w, 1); }});
loc('Mérouville', '🏢', 'goal', '#4f8a8b', 'Jouez un coût 5 ou 6 ici : il gagne +4 PC.',
  goal(1, (g,p,i) => g.side(p, i).filter(c => g.card(c).cost >= 5).length,
    (g,p,i) => g.boost(g.strongest(g.side(p, i).filter(c => g.card(c).cost >= 5)), 4)));

region = 'Sinnoh';
loc('Mont Couronné', '❄️', 'time', T[15][1], 'Fin de tour : -1 PC à chacun. Les Glace gagnent +2 à la place.',
  {weather:15, end:(g,i) => g.here(i).forEach(c => g.boost(c, is(g, c, 15) ? 2 : -1))});
loc('Île de Fer', '⚙️', 'cont', T[9][1], 'Force brute : aucun talent ici, mais chacun a +4 PC.', {mute:true, power:() => 4});
loc('Grand Marais', '☠️', 'time', T[4][1], 'Fin de tour : tous empoisonnés. Les Poison gagnent +1 PC.',
  {end:(g,i) => g.here(i).forEach(c => is(g, c, 4) ? g.boost(c, 1) : g.poison(c))});
loc('Monde Distorsion', '🙃', 'rule', '#7b5cc4', 'Si les deux camps sont là, le total le plus BAS gagne.', {reverse:true});
loc('Lac Savoir', '🔮', 'rule', T[14][1], 'En arrivant : comble la moitié de l\'écart avec le plus fort adverse.',
  {enter:(g,c) => { const f = g.strongest(g.foesHere(c)); if (f) g.boost(c, Math.max(0, Math.ceil((g.power(f) - g.power(c)) / 2))); }});
loc('Colonnes Lances', '🏛️', 'stack', '#8d94a6', 'Chaque Pokémon joué ici réveille les Colonnes : +1 PC à tous les siens.',
  {enter:(g,c,i) => { bump(g, i, 'pillar' + c.p, 1, 4); }, power:(g,c) => fl(g, c.lane)['pillar' + c.p] || 0,
    track:(g,i,p) => `+${fl(g, i)['pillar' + p] || 0}`});

region = 'Unys';
loc('Méanville', '🎡', 'stack', '#3aa66b', 'Chaque fin de tour en tête ici : +2 PC à vos Pokémon ici.',
  {end:(g,i) => { const w = g.leader(i); if (w >= 0) bump(g, i, 'fan' + w, 2, 8); }, power:(g,c) => fl(g, c.lane)['fan' + c.p] || 0,
    track:(g,i,p) => `+${fl(g, i)['fan' + p] || 0}`});
loc('Désert Délassant', '🏜️', 'time', '#cf9a4a', 'Fin de tour : -1 PC au plus fort de chaque camp.',
  {end:(g,i) => both(p => g.boost(g.strongest(g.side(p, i)), -1))});
loc('Grotte Électrolithe', '💎', 'reveal', '#d9b52a', 'Chaque joueur a +2 Énergie ce tour.', {reveal:g => both(p => g.addEnergy(p, 2))});
loc('Mont Foré', '🌀', 'time', T[5][1], 'Séisme fin du tour 5 : -4 PC à tous, sauf Vol et Sol.',
  {end:(g,i) => { if (g.s.turn === 5) g.here(i).forEach(c => { if (!is(g, c, 3, 5)) g.boost(c, -4); }); }});
loc('Volucité', '🌆', 'cont', '#4a78c2', 'Les Pokémon de coût 5 ou 6 ont +3 PC ici.', {power:(g,c) => g.card(c).cost >= 5 ? 3 : 0});

region = 'Kalos';
loc('Illumis', '🗼', 'reveal', '#e0b13c', 'La carte la plus chère de chaque main coûte 2 de moins.',
  {reveal:g => both(p => g.cheapen(g.s.players[p].hand.slice().sort((a,b) => g.cost(b) - g.cost(a))[0], 2))});
loc('Tour Maîtrise', '🧬', 'cont', '#b5548f', 'Les Pokémon capables de Méga-Évoluer ont +3 PC ici.',
  {power:(g,c) => g.card(c).megas.length ? 3 : 0});
loc('Grotte Coda', '🪨', 'rule', T[6][1], 'Le 2e Pokémon d\'un camp fait un éboulis : -3 PC au plus faible adverse.',
  {enter:(g,c,i) => { if (g.side(c.p, i).length === 2) g.boost(g.weakest(g.foesHere(c)), -3); }});
loc('Château de Combat', '🏰', 'goal', '#c2465a', 'Finissez 2 tours en tête ici : piochez 2 cartes.',
  {end:(g,i) => { const w = g.leader(i); if (w >= 0) bump(g, i, 'lead' + w); },
    ...goal(2, (g,p,i) => fl(g, i)['lead' + p] || 0, (g,p) => g.draw(p, 2))});
loc('Flusselles', '🌺', 'goal', '#d9779c', 'Réunissez 3 types différents ici : +2 PC à tous vos Pokémon.',
  goal(3, (g,p,i) => new Set(g.side(p, i).flatMap(x => g.typesOf(x))).size, (g,p) => g.board(p).forEach(c => g.boost(c, 2))));

region = 'Alola';
loc('Mont Lanakila', '🏔️', 'rule', '#5aa9d6', 'Impossible de jouer ici au tour 6.', {canPlay:g => g.s.turn < 6});
loc('Jungle Sombrefange', '🌿', 'time', T[12][1], 'Fin de tour : le plus fort perd 2 PC, le plus faible les absorbe.',
  {end:(g,i) => { const all = g.here(i); if (all.length < 2) return; const hi = g.strongest(all), lo = g.weakest(all); if (hi !== lo) { g.boost(hi, -2); g.boost(lo, 2); } }});
loc('Paradis Æther', '🕊️', 'cont', '#c9b458', 'Sanctuaire : ici, aucun PC ne peut baisser et rien n\'est détruit.', {safe:true});
loc('Canyon de Poni', '🚧', 'rule', '#8d7358', 'Seulement 2 Pokémon par camp ici.', {cap:2});
loc('Colline Clapotis', '🔌', 'stack', T[13][1], 'Chaque fin de tour : les Électrik ici se chargent de +2 PC.',
  {end:(g,i) => g.here(i).filter(c => is(g, c, 13)).forEach(c => g.boost(c, 2)), power:(g,c) => is(g, c, 13) ? 1 : 0});

region = 'Galar';
loc('Terres Sauvages', '⛺', 'reveal', '#5f8f4e', 'Un Pokémon sauvage apparaît ici dans chaque camp.',
  {reveal:(g,i) => both(p => { if (g.full(p, i)) return; const ids = Object.keys(CARDS).map(Number).filter(id => CARDS[id].cost <= 2);
    g.place(g.make(g.pick(ids), p), p, i); })});
loc('Stade de Winscor', '🏟️', 'rule', '#d9483b', 'Dynamax ! Votre 1er Pokémon ici gagne +2 PC par tour restant.',
  {enter:(g,c,i) => { if (once(g, c, i, 'max')) g.boost(c, 2 * (6 - g.s.turn)); }});
loc('Motorby', '🏭', 'energy', '#c9772a', 'Fin de tour : +1 Énergie aux camps ayant 2 Pokémon ici.',
  {end:(g,i) => both(p => { if (g.side(p, i).length >= 2) g.addEnergy(p, 1); })});
loc('Kickenham', '🛡️', 'goal', '#6a5a8c', 'Totalisez 16 PC ici : -3 PC à tous les adversaires ici.',
  goal(16, (g,p,i) => g.total(p, i), (g,p,i) => g.side(1 - p, i).slice().forEach(c => g.boost(c, -3))));
loc('Corrifey', '🍄', 'cont', '#d67ac0', '+2 PC aux Fée et Psy, -1 PC aux Ténèbres.', {power:(g,c) => is(g, c, 14, 18) ? 2 : is(g, c, 17) ? -1 : 0});

region = 'Hisui';
loc('Rusti-Cité', '⛑️', 'cont', '#ff7b93', 'Un Pokémon qui arrive ici est soigné et gagne +1 PC.', {enter:(g,c) => { g.heal(c); g.boost(c, 1); }});
loc('Plaines Obsidiennes', '🌾', 'rule', '#c9a227', '5 Pokémon possibles par camp ici.', {cap:5});
loc('Terres Immaculées', '🌪️', 'rule', '#8fb8d0', 'La 1re carte de chaque camp jouée ici est soufflée ailleurs.',
  {enter:(g,c,i) => { if (once(g, c, i, 'blown')) g.push(c); }});
loc('Temple de Sinnoh', '🕯️', 'stack', '#6a5a8c', '+1 PC par Pokémon affaibli en jeu (max +6).',
  {power:g => Math.min(6, g.weakened()), track:g => `+${Math.min(6, g.weakened())}`});

region = 'Paldea';
loc('Mesaledo', '🎓', 'reveal', '#c86b2e', 'Chaque joueur pioche 1 carte et gagne +1 Énergie.',
  {reveal:g => both(p => { g.draw(p, 1); g.addEnergy(p, 1); })});
loc('Zone Zéro', '🔷', 'stack', '#3f9fc4', 'Dès le tour 4, chaque tour : +1 PC à tous les Pokémon ici.',
  {power:g => Math.max(0, g.s.turn - 3), track:g => `+${Math.max(0, g.s.turn - 3)}`});
loc('Forteresse Star', '⭐', 'goal', '#4a4f9c', 'Ayez 2 Pokémon du même type ici : +1 Énergie par tour.',
  {...goal(2, (g,p,i) => Math.max(0, ...g.side(p, i).flatMap(x => g.typesOf(x)).map((t, _, a) => a.filter(y => y === t).length)), (g,p,i) => { fl(g, i)['fort' + p] = 1; }),
    end:(g,i) => both(p => { if (fl(g, i)['fort' + p]) g.addEnergy(p, 1); })});
loc('Grotte des Voleurs', '🌑', 'time', T[17][1], 'Fin de tour : le camp en retard vole 2 PC au plus fort adverse.',
  {end:(g,i) => { const w = g.leader(i); if (w < 0) return; const mine = g.strongest(g.side(1 - w, i)), prey = g.strongest(g.side(w, i)); if (mine && prey) { g.boost(prey, -2); g.boost(mine, 2); } }});

// ---- Construction des cartes ----
const CURVE = [0,2.5,4.5,6.5,9,11.5,14.5];  // PC d'une carte dont le talent ne vaudrait rien
const SHARE = [.15,.37,.59,.77,.91,1.01];   // répartition des coûts par rang de stats

// PT_ADJ (js/balance.js) : correction de PC par carte, mesurée par tools/balance.js
const ADJ = globalThis.PT_ADJ || {};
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
  const base = CURVE[cost] + (legend ? 1 : 0) - Talents.worth(ab) * (.6 + cost * .1);
  const power = Math.min(18, Math.max(0, Math.round(base) + (ADJ[id] || 0)));
  CARDS[id] = {id, name, types, cost, power, key:id, gen, legend, form:FORMS[id] || null, growth:Talents.growth(ab),
    megas:MEGAS.filter(m => m[0] === id).map(m => ({pid:m[1], name:m[2]}))};
});
const textOf = id => Talents.describe(A[id]);

globalThis.PT = {TYPES:T, STRONG, A, CARDS, LOCS:L, KINDS, CASTFORM, textOf, FORMS, TOKENS:Talents.TOKENS};
})();
