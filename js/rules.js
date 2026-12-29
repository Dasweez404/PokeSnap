// Cartes, talents, formes et lieux de PokéTriade.
(() => {
'use strict';
const T = {1:['Normal','#9fa19f'],2:['Combat','#ff8000'],3:['Vol','#81b9ef'],4:['Poison','#9141cb'],5:['Sol','#915121'],
  6:['Roche','#afa981'],7:['Insecte','#91a119'],8:['Spectre','#704170'],9:['Acier','#60a1b8'],10:['Feu','#e62829'],
  11:['Eau','#2980ef'],12:['Plante','#3fa129'],13:['Électrik','#fac000'],14:['Psy','#ef4179'],15:['Glace','#3dcef3'],
  16:['Dragon','#5060e1'],17:['Ténèbres','#624d4e'],18:['Fée','#ef70ef']};
// type attaquant -> types contre lesquels il est super efficace
const STRONG = {2:[1,6,9,15,17],3:[2,7,12],4:[12,18],5:[4,6,9,10,13],6:[3,7,10,15],7:[12,14,17],8:[8,14],9:[6,15,18],
  10:[7,9,12,15],11:[5,6,10],12:[5,6,11],13:[3,11],14:[2,4],15:[3,5,12,16],16:[16],17:[8,14],18:[2,16,17]};

const WHEN = {arrive:'Arrivée', talent:'Talent', end:'Fin de tour', ko:'K.O.', none:''};
const A = {};  // talents
const def = (key, when, text, hooks = {}, value = 1) => { A[key] = {key, when, text, value, ...hooks}; };
const tn = t => T[t][0];

// ---- Talents partagés ----
def('none','none',() => '', {}, 0);
def('superEff','arrive',(n) => `+${n} PC si un adversaire ici est faible contre son type.`,
  {arrive:(g,c,n) => { if (g.foesHere(c).some(f => g.weakTo(f, g.typesOf(c)))) g.boost(c, n); }}, 1);
def('burn','arrive',() => `Brûle l'adversaire le plus fort ici (-2 PC).`,
  {arrive:(g,c) => g.burn(g.strongest(g.foesHere(c).filter(f => !f.st.burn)))}, 1.5);
def('poison','arrive',() => `Empoisonne l'adversaire le plus fort ici (-1 PC par tour).`,
  {arrive:(g,c) => g.poison(g.strongest(g.foesHere(c).filter(f => !f.st.poison)))}, 1.5);
def('sleep','arrive',() => `Endort l'adversaire le plus fort ici jusqu'à la fin du prochain tour.`,
  {arrive:(g,c) => g.sleep(g.strongest(g.foesHere(c)))}, 1);
def('school','arrive',(n,c) => `+${n} PC à vos autres Pokémon ${tn(c.tt)} en jeu.`,
  {arrive:(g,c,n) => g.allies(c).filter(a => g.typesOf(a).includes(g.card(c).tt)).forEach(a => g.boost(a, n))}, 1.5);
def('banner','talent',(n,c) => `Vos autres Pokémon ${tn(c.tt)} ici ont +${n} PC.`,
  {aura:(g,c,o,n) => o.p === c.p && o.lane === c.lane && g.typesOf(o).includes(g.card(c).tt) ? n : 0}, 1.5);
def('pack','talent',(n) => `+${n} PC par autre allié ici qui partage un de ses types.`,
  {self:(g,c,n) => n * g.alliesHere(c).filter(a => g.typesOf(a).some(t => g.typesOf(c).includes(t))).length}, 1.5);
def('shell','talent',() => `Lui et vos alliés ici sont immunisés contre les statuts.`, {guard:true}, .5);
def('grow','end',(n) => `Gagne +${n} PC.`, {end:(g,c,n) => g.boost(c, n)}, 2);
def('comeback','talent',(n) => `+${n} PC tant que vous perdez ce lieu.`,
  {self:(g,c,n) => g.losing(c.p, c.lane) ? n : 0}, 1.5);
def('scout','arrive',() => `Piochez une carte.`, {arrive:(g,c) => g.draw(c.p, 1)}, 1.5);
def('charge','arrive',() => `+1 Énergie au prochain tour.`, {arrive:(g,c) => g.addEnergy(c.p, 1)}, 1.5);
def('mentor','arrive',() => `La carte la plus chère de votre main coûte 1 de moins.`,
  {arrive:(g,c) => g.cheapen(g.s.players[c.p].hand.slice().sort((a,b) => g.cost(b) - g.cost(a))[0], 1)}, 1.5);
def('gust','arrive',() => `Souffle l'adversaire le plus faible ici vers un autre lieu.`,
  {arrive:(g,c) => g.push(g.weakest(g.foesHere(c)))}, 1.5);
def('hunt','arrive',(n) => `Met K.O. l'adversaire le plus faible ici s'il a ${n} PC ou moins.`,
  {arrive:(g,c,n) => { const f = g.weakest(g.foesHere(c)); if (f && g.power(f) <= n) g.ko(f); }}, 2);
def('devour','arrive',() => `Met K.O. votre allié le plus faible ici et gagne le double de ses PC.`,
  {arrive:(g,c) => { const a = g.weakest(g.alliesHere(c)); if (!a) return; const p = Math.max(0, g.power(a)); if (g.ko(a)) g.boost(c, 2 * p); }}, 1);
def('legacy','ko',(n) => `+${n} PC à deux Pokémon de votre main.`,
  {ko:(g,c,n) => g.shuffle(g.s.players[c.p].hand.slice()).slice(0,2).forEach(a => g.boost(a, n))}, .5);
def('spirit','ko',(n) => `Revient dans votre main avec +${n} PC (une fois).`,
  {ko:(g,c,n) => { if (!c.fl.back) { c.fl.back = 1; g.toHand(c); if (g.s.players[c.p].hand.includes(c)) g.boost(c, n); } }}, 1);
def('lone','talent',(n) => `+${n} PC s'il est votre seul Pokémon ici.`,
  {self:(g,c,n) => g.alliesHere(c).length ? 0 : n}, 1);
def('crowd','talent',(n) => `+${n} PC si votre côté de ce lieu est plein.`,
  {self:(g,c,n) => g.full(c.p, c.lane) ? n : 0}, 1);
def('late','arrive',(n) => `+${n} PC s'il arrive au tour 5 ou après.`,
  {arrive:(g,c,n) => { if (g.s.turn >= 5) g.boost(c, n); }}, 1);
def('hoard','arrive',() => `+1 PC par carte dans votre main.`,
  {arrive:(g,c) => g.boost(c, g.s.players[c.p].hand.length)}, 1.5);
def('scare','arrive',(n) => `-${n} PC à tous les adversaires ici.`,
  {arrive:(g,c,n) => g.foesHere(c).forEach(f => g.boost(f, -n))}, 2);
def('heal','arrive',(n) => `Soigne vos Pokémon en jeu et leur donne +${n} PC s'ils avaient un statut ou des PC réduits.`,
  {arrive:(g,c,n) => g.allies(c).forEach(a => { const hurt = a.mod < 0 || g.hasStatus(a); g.cure(a); if (hurt) g.boost(a, n); })}, .5);
def('relay','arrive',(n) => `+${n} PC à un allié dans chacun des autres lieux.`,
  {arrive:(g,c,n) => g.otherLanes(c.lane).forEach(l => g.boost(g.pick(g.side(c.p, l)), n))}, 1.5);

// ---- Talents signature ----
const sig = (key, when, text, hooks, value = 2) => def('s_' + key, when, () => text, hooks, value);
const all = (g,c) => g.allies(c);
sig('alpha','talent',`Vos autres Pokémon, partout, ont +2 PC.`, {aura:(g,c,o) => o.p === c.p ? 2 : 0}, 5);
sig('mewtwo','arrive',`+2 PC par adversaire ici.`, {arrive:(g,c) => g.boost(c, 2 * g.foesHere(c).length)}, 3);
sig('mew','arrive',`Rejoue l'effet d'Arrivée d'un de vos alliés ici.`, {arrive:(g,c) => {
  const a = g.alliesHere(c).find(x => { const ab = g.ability(x); return ab.arrive && x.id !== c.id; });
  if (a) g.ability(a).arrive(g, c, g.card(a).n);   // les talents « type » suivent alors le type de Mew
}}, 2);
sig('tempest','arrive',`Souffle tous les adversaires ici qui ont moins de PC que lui.`,
  {arrive:(g,c) => g.foesHere(c).filter(f => g.power(f) < g.power(c)).forEach(f => g.push(f))}, 3);
sig('ocean','arrive',`-2 PC à tous les Pokémon Sol, Roche et Feu en face, partout. +2 PC à vos Pokémon Eau.`, {arrive:(g,c) => {
  g.foes(c).filter(f => g.typesOf(f).some(t => [5,6,10].includes(t))).forEach(f => g.boost(f, -2));
  all(g,c).filter(a => g.typesOf(a).includes(11)).forEach(a => g.boost(a, 2));
}}, 3);
sig('continent','arrive',`-2 PC à tous les Pokémon Eau, Vol et Plante en face, partout. +2 PC à vos Pokémon Sol et Feu.`, {arrive:(g,c) => {
  g.foes(c).filter(f => g.typesOf(f).some(t => [11,3,12].includes(t))).forEach(f => g.boost(f, -2));
  all(g,c).filter(a => g.typesOf(a).some(t => t === 5 || t === 10)).forEach(a => g.boost(a, 2));
}}, 3);
sig('distortion','talent',`+2 PC par Pokémon mis K.O. pendant la partie.`, {self:(g) => 2 * g.s.koCount}, 2);
sig('time','arrive',`+2 Énergie au prochain tour.`, {arrive:(g,c) => g.addEnergy(c.p, 2)}, 3);
sig('space','arrive',`Déplace vos autres alliés d'ici vers d'autres lieux avec +3 PC.`,
  {arrive:(g,c) => g.alliesHere(c).forEach(a => { if (g.push(a)) g.boost(a, 3); })}, 2);
sig('rainbow','ko',`Renaît au même lieu avec +3 PC.`, {ko:(g,c) => { if (!c.fl.back) { c.fl.back = 1; if (g.place(c, c.p, c.fl.lastLane)) g.boost(c, 3); } }}, 2);
sig('guardian','talent',`Vos Pokémon ici ne peuvent pas être mis K.O. ni soufflés.`, {protect:true}, 1.5);
sig('forest','end',`+1 PC à tous vos Pokémon Plante en jeu et à lui-même.`,
  {end:(g,c) => { g.boost(c, 1); all(g,c).filter(a => g.typesOf(a).includes(12)).forEach(a => g.boost(a, 1)); }}, 4);
sig('wish','arrive',`Piochez 2 cartes ; elles coûtent 1 de moins.`,
  {arrive:(g,c) => g.draw(c.p, 2).forEach(x => g.cheapen(x, 1))}, 4);
sig('nightmare','arrive',`Endort tous les adversaires ici.`, {arrive:(g,c) => g.foesHere(c).forEach(f => g.sleep(f))}, 2);
sig('moon','arrive',`Soigne et +2 PC à tous vos alliés ici.`, {arrive:(g,c) => g.alliesHere(c).forEach(a => { g.cure(a); g.boost(a, 2); })}, 3);
sig('life','arrive',`Ramène au combat ici votre dernier Pokémon K.O.`,
  {arrive:(g,c) => { const x = g.s.players[c.p].ko.pop(); if (x) { x.mod = Math.max(0, x.mod); g.cure(x); g.place(x, c.p, c.lane); } }}, 2);
sig('destruction','arrive',`Met K.O. tous les autres Pokémon ici ayant 4 PC ou moins.`,
  {arrive:(g,c) => g.here(c.lane).filter(x => x !== c && g.power(x) <= 4).forEach(x => g.ko(x))}, 2);
sig('order','arrive',`Les Pokémon adverses ici perdent tous leurs bonus de PC.`,
  {arrive:(g,c) => g.foesHere(c).forEach(f => { if (f.mod > 0) f.mod = 0; })}, 1);
sig('truth','talent',`+4 PC si vous gagnez ce lieu.`, {self:(g,c) => g.winning(c.p, c.lane) ? 4 : 0}, 2);
sig('ideal','talent',`+5 PC tant que vous perdez ce lieu.`, {self:(g,c) => g.losing(c.p, c.lane) ? 5 : 0}, 2);
sig('frozen','arrive',`-3 PC à l'adversaire le plus fort de chaque lieu.`,
  {arrive:(g,c) => [0,1,2].forEach(l => g.boost(g.strongest(g.side(1 - c.p, l)), -3))}, 3);
sig('thunder','arrive',`-2 PC à un adversaire au hasard dans chaque lieu, +1 Énergie au prochain tour.`,
  {arrive:(g,c) => { [0,1,2].forEach(l => g.boost(g.pick(g.side(1 - c.p, l)), -2)); g.addEnergy(c.p, 1); }}, 3);
sig('flame','arrive',`Brûle tous les adversaires ici.`, {arrive:(g,c) => g.foesHere(c).forEach(f => g.burn(f))}, 3);
sig('blaze','arrive',`Brûle l'adversaire le plus fort ici. +3 PC s'il a déjà un allié brûlé en face.`,
  {arrive:(g,c) => { if (g.foes(c).some(f => f.st.burn)) g.boost(c, 3); g.burn(g.strongest(g.foesHere(c))); }}, 2);
sig('aura','talent',`+1 PC par Pokémon en face de lui, et il est immunisé contre les statuts.`,
  {self:(g,c) => g.foesHere(c).length, immune:true}, 2);
sig('curse','arrive',`Vole 2 PC à l'adversaire le plus fort ici.`,
  {arrive:(g,c) => { const f = g.strongest(g.foesHere(c)); if (f) { g.boost(f, -2); g.boost(c, 2); } }}, 2);
sig('nap','talent',`+6 PC tant qu'il dort. S'endort en arrivant.`,
  {arrive:(g,c) => { c.st.sleep = 2; }, self:(g,c) => c.st.sleep ? 6 : 0, sleepProof:true}, 2);
sig('copy','arrive',`Prend les PC du Pokémon le plus fort en face.`,
  {arrive:(g,c) => { const f = g.strongest(g.foesHere(c)); if (f) g.boost(c, Math.max(0, g.power(f) - g.power(c))); }}, 2);
sig('boom','arrive',`Explose : met K.O. lui-même et l'adversaire le plus fort ici.`,
  {arrive:(g,c) => { const f = g.strongest(g.foesHere(c)); if (f) g.ko(f); g.ko(c); }}, 3);

// id national -> talent signature
const SIG = {493:'alpha',150:'mewtwo',151:'mew',384:'tempest',382:'ocean',383:'continent',487:'distortion',483:'time',
  484:'space',250:'rainbow',249:'guardian',251:'forest',385:'wish',491:'nightmare',488:'moon',716:'life',717:'destruction',
  718:'order',643:'truth',644:'ideal',144:'frozen',145:'thunder',146:'flame',6:'blaze',448:'aura',94:'curse',143:'nap',
  132:'copy',101:'boom'};
// Talents imposés pour les Pokémon à formes (choisis pour aller avec la forme)
const FIXED = {746:['shell',11],681:['shell',9],555:['burn',10],877:['grow',13],778:['hunt',8],875:['none',15],
  774:['none',6],964:['banner',11],351:['none',1],720:['hoard',14],492:['heal',12],648:['relay',14],658:['hunt',17],845:['scout',3]};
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
const loc = (name, emoji, text, hooks = {}) => L.push({name, emoji, text, ...hooks});
const boostType = (name, emoji, types, n = 3) => loc(name, emoji,
  `Les Pokémon ${types.map(tn).join(' et ')} ont +${n} PC ici.`,
  {power:(g,c) => g.typesOf(c).some(t => types.includes(t)) ? n : 0, weather:types[0]});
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
const CURVE = [0,2,4,6,8,11,14];           // PC d'une carte sans talent
const SHARE = [.15,.37,.59,.77,.91,1.01];  // répartition des coûts par rang de stats
// Talent selon le type et le profil de stats : [attaquant, défenseur, rapide]
const BY_TYPE = {1:['hoard','crowd','scout'],2:['superEff','comeback','lone'],3:['gust','relay','scout'],
  4:['poison','legacy','hunt'],5:['scare','shell','superEff'],6:['superEff','shell','crowd'],7:['superEff','grow','pack'],
  8:['hunt','spirit','sleep'],9:['superEff','shell','banner'],10:['burn','school','late'],11:['school','banner','relay'],
  12:['sleep','grow','heal'],13:['superEff','banner','charge'],14:['sleep','mentor','scout'],15:['scare','lone','superEff'],
  16:['late','comeback','gust'],17:['devour','comeback','hunt'],18:['banner','heal','sleep']};
const roleOf = ([hp, atk, def_, spa, spd, spe]) => {
  const v = [Math.max(atk, spa), (hp + def_ + spd) / 3 * 1.15, spe * 1.02];
  return v.indexOf(Math.max(...v));
};

const rank = DEX.slice().sort((a,b) => a[3] - b[3] || a[0] - b[0]);
const CARDS = {};
rank.forEach(([id, name, types, bst, gen, legend, stats], i) => {
  const cost = 1 + SHARE.findIndex(s => (i + .5) / rank.length < s);
  // un Pokémon Normal avec un second type prend le talent de ce second type
  let tt = types[0] === 1 && types[1] ? types[1] : types[0];
  let key = SIG[id] ? 's_' + SIG[id] : null;
  if (!key && FIXED[id]) [key, tt] = FIXED[id];
  if (!key) key = BY_TYPE[tt][roleOf(stats)];
  const ab = A[key];
  const n = {scare:cost >= 5 ? 2 : 1, hunt:cost + 1, school:cost >= 4 ? 2 : 1, banner:cost >= 4 ? 2 : 1, pack:2,
    grow:cost >= 4 ? 2 : 1, heal:2, relay:cost >= 4 ? 2 : 1, spirit:2, legacy:1 + (cost >= 3)}[key] ?? 1 + Math.ceil(cost / 2);
  const value = ab.value * (.6 + cost * .2);
  const power = Math.max(key === 'none' ? 1 : 0, Math.round(CURVE[cost] - value + (legend ? 1 : 0)));
  CARDS[id] = {id, name, types, cost, power, key, n, gen, legend, tt, form:FORMS[id] || null,
    megas:MEGAS.filter(m => m[0] === id).map(m => ({pid:m[1], name:m[2]}))};
});
const textOf = id => { const c = CARDS[id], ab = A[c.key]; return ab.text(c.n, c); };

globalThis.PT = {TYPES:T, STRONG, WHEN, A, CARDS, LOCS:L, CASTFORM, textOf};
})();
