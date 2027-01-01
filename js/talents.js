// Interpréteur des talents : chaque carte est décrite dans specs.js, et son texte
// est généré depuis la même description que son effet. Les deux ne peuvent pas diverger.
//
// Une clause : « Quand verbe[N][*par] [cible] [?condition] », par exemple « A -3 F ?tard ».
// Les PC ne sont pas des points de vie : ils montent et descendent (même sous zéro) sans jamais
// détruire une carte. La destruction et la défausse sont des mécaniques à part.
(() => {
'use strict';
const TYPE = {Nor:1,Com:2,Vol:3,Poi:4,Sol:5,Roc:6,Ins:7,Spe:8,Aci:9,Feu:10,Eau:11,Pla:12,Ele:13,Psy:14,Gla:15,Dra:16,Ten:17,Fee:18};
const NAME = ['','Normal','Combat','Vol','Poison','Sol','Roche','Insecte','Spectre','Acier','Feu','Eau','Plante','Électrik','Psy','Glace','Dragon','Ténèbres','Fée'];

const laneOf = c => c.lane >= 0 ? c.lane : c.fl.lastLane ?? -1;
const mates = (g,c) => laneOf(c) < 0 ? [] : g.side(c.p, laneOf(c)).filter(x => x !== c);
const foes = (g,c) => laneOf(c) < 0 ? [] : g.side(1 - c.p, laneOf(c)).slice();
const isType = (g,x,t) => g.typesOf(x).includes(t);
const low = (g,x) => g.card(x).cost <= 2;
const lanesLed = (g,p) => [0,1,2].filter(i => g.winning(p, i)).length;
const byPower = (g,fn) => { if (g.probing) return false; g.probing = 1; try { return fn(); } finally { g.probing = 0; } };

// ---- conditions : [texte, test, probabilité estimée] ----
const COND = {
  se:['si un adversaire ici est faible contre son type', (g,c) => foes(g,c).some(f => g.weakTo(f, g.typesOf(c))), .4],
  tard:['à partir du tour 5', g => g.s.turn >= 5, .5],
  tot:['jusqu\'au tour 3', g => g.s.turn <= 3, .45],
  pair:['aux tours pairs', g => g.s.turn % 2 === 0, .5],
  impair:['aux tours impairs', g => g.s.turn % 2 === 1, .5],
  perd:['si vous perdez ce lieu', (g,c) => byPower(g, () => g.losing(c.p, c.lane)), .45],
  gagne:['si vous gagnez ce lieu', (g,c) => byPower(g, () => g.winning(c.p, c.lane)), .5],
  fort:['si un adversaire ici a plus de PC que lui', (g,c) => byPower(g, () => foes(g,c).some(f => g.power(f) > g.power(c))), .55],
  seul:['s\'il est votre seul Pokémon ici', (g,c) => !mates(g,c).length, .5],
  duo:['si vous avez un autre Pokémon ici', (g,c) => mates(g,c).length > 0, .6],
  trois:['si vous avez 3 Pokémon ici', (g,c) => mates(g,c).length >= 2, .35],
  plein:['si votre côté de ce lieu est plein', (g,c) => g.full(c.p, laneOf(c)), .2],
  nombre:['s\'il y a au moins 2 adversaires ici', (g,c) => foes(g,c).length >= 2, .5],
  vide:['s\'il n\'y a aucun adversaire ici', (g,c) => !foes(g,c).length, .3],
  statut:['si un adversaire ici a un statut', (g,c) => foes(g,c).some(f => g.hasStatus(f)), .3],
  degat:['si ses PC ont été réduits', (g,c) => c.mod < 0, .25],
  dort:['tant qu\'il dort', (g,c) => !!c.st.sleep, .5],
  detruit:['si un de vos Pokémon a été détruit', (g,c) => g.s.players[c.p].lost > 0, .3],
  mainvide:['si votre main est vide', (g,c) => !g.s.players[c.p].hand.length, .15],
  main:['si vous avez au moins 3 cartes en main', (g,c) => g.s.players[c.p].hand.length >= 3, .6],
  partout:['si vous avez un Pokémon dans chaque lieu', (g,c) => [0,1,2].every(i => g.side(c.p, i).length), .55],
  mene:['si vous menez dans au moins 2 lieux', (g,c) => byPower(g, () => lanesLed(g, c.p) >= 2), .4],
  neg:['si un adversaire ici a 0 PC ou moins', (g,c) => byPower(g, () => foes(g,c).some(f => g.power(f) <= 0)), .15],
};
for (const [code, t] of Object.entries(TYPE))
  COND[code] = [`avec un allié ${NAME[t]} ici`, (g,c) => mates(g,c).some(a => isType(g,a,t)), .3];

// ---- « par … » : [texte, compte, valeur attendue] ----
const PER = {
  adv:['par adversaire ici', (g,c) => foes(g,c).length, 1.8],
  al:['par autre allié ici', (g,c) => mates(g,c).length, 1.6],
  main:['par carte dans votre main', (g,c) => g.s.players[c.p].hand.length, 2.5],
  det:['par Pokémon détruit chez vous', (g,c) => Math.min(5, g.s.players[c.p].lost), .8],
  def:['par carte que vous avez défaussée', (g,c) => Math.min(5, g.s.players[c.p].tossed), .6],
  dep:['par déplacement de vos Pokémon', (g,c) => Math.min(5, g.s.players[c.p].moves), .8],
  stat:['par adversaire ayant un statut', (g,c) => g.board(1 - c.p).filter(f => g.hasStatus(f)).length, 1],
  aff:['par Pokémon en jeu ayant perdu des PC', g => Math.min(5, g.weakened()), 2],
  type:['par allié ici du même type', (g,c) => mates(g,c).filter(a => g.typesOf(a).some(t => isType(g,c,t))).length, .9],
  eng:['par Énergie non dépensée', (g,c) => g.s.players[c.p].energy, .7],
};

// ---- cibles : [« à qui », liste, poids] ----
const TARGET = {
  moi:['', (g,c) => [c], 1],
  n:['au Pokémon qui arrive', (g,c,x) => x && x.lane >= 0 ? [x] : [], .9],
  F:['à l\'adversaire le plus fort ici', (g,c) => [g.strongest(foes(g,c))], .85],
  f:['à l\'adversaire le plus faible ici', (g,c) => [g.weakest(foes(g,c))], .7],
  '*f':['à tous les adversaires ici', (g,c) => foes(g,c), 1.7],
  z:['aux adversaires ici à 0 PC ou moins', (g,c) => foes(g,c).filter(f => g.power(f) <= 0), .3],
  S:['aux adversaires ici ayant un statut', (g,c) => foes(g,c).filter(f => g.hasStatus(f)), .6],
  Fp:['à l\'adversaire le plus fort de chaque lieu', (g,c) => [0,1,2].map(i => g.strongest(g.side(1 - c.p, i))), 2.1],
  Rp:['à un adversaire au hasard dans chaque lieu', (g,c) => [0,1,2].map(i => g.pick(g.side(1 - c.p, i))), 1.8],
  Y:['à tous les adversaires en jeu', (g,c) => g.foes(c), 3],
  a:['à un allié ici', (g,c) => [g.pick(mates(g,c))], .75],
  '*a':['à vos autres alliés ici', (g,c) => mates(g,c), 1.5],
  A:['à tous vos autres Pokémon', (g,c) => g.allies(c), 2.6],
  ail:['à un allié dans chacun des autres lieux', (g,c) => g.otherLanes(laneOf(c)).map(i => g.pick(g.side(c.p, i))), 1.4],
  pe:['à vos autres Pokémon de coût 1 ou 2', (g,c) => g.allies(c).filter(a => low(g,a)), 1.4],
  main:['à deux Pokémon de votre main', (g,c) => g.shuffle(g.s.players[c.p].hand.slice()).slice(0, 2), .8],
  M:['aux Pokémon de votre main', (g,c) => g.s.players[c.p].hand.slice(), 1.4],
  tous:['à tous les autres Pokémon ici', (g,c) => [...mates(g,c), ...foes(g,c)], .2],
  D:['aux Pokémon de votre deck', (g,c) => g.s.players[c.p].deck.slice(), 1.6],
  haut:['à la carte au-dessus de votre deck', (g,c) => g.s.players[c.p].deck.slice(-1), .6],
  t3:['à vos autres Pokémon de coût 3', (g,c) => g.allies(c).filter(a => g.card(a).cost === 3), .8],
  cont:['à vos autres Pokémon à effet Continu', (g,c) => g.allies(c).filter(a => g.ability(a).list?.some(q => q.when === 'T')), .9],
};
for (const [code, t] of Object.entries(TYPE)) {
  const only = list => (g,c) => list(g,c).filter(a => isType(g,a,t));
  TARGET['A:' + code] = [`à vos autres Pokémon ${NAME[t]} en jeu`, only((g,c) => g.allies(c)), 1.1];
  TARGET['*a:' + code] = [`à vos autres alliés ${NAME[t]} ici`, only(mates), .8];
  TARGET['F:' + code] = [`à tous les adversaires ${NAME[t]}`, only((g,c) => g.foes(c)), .5];
  TARGET['M:' + code] = [`aux Pokémon ${NAME[t]} de votre main`, only((g,c) => g.s.players[c.p].hand.slice()), .5];
}
// cibles possibles pour un effet continu
const AURA = k => ['moi','*f','*a','A','Y','tous','pe'].includes(k) || /^(A|\*a|F):/.test(k);

const direct = k => TARGET[k][0].replace(/^aux /, 'les ').replace(/^au /, 'le ').replace(/^à /, '');
const gain = (n, k) => k === 'moi' ? `gagne +${n} PC` : `+${n} PC ${TARGET[k][0]}`;
const loss = (n, k) => k === 'moi' ? `perd ${n} PC` : `-${n} PC ${TARGET[k][0]}`;
const cards = n => n > 1 ? `${n} cartes` : 'une carte';
const each = l => l.filter(Boolean);

// ---- invocations ----
// Alliés invoqués qui ne sont pas des cartes de la collection : sans talent, coût 1.
const TOKENS = {
  apitrini:{pid:415, name:'Apitrini', types:[7,3], power:1},
  nidoran:{pid:29, name:'Nidoran♀', types:[4], power:2},
  soldat:{pid:870, name:'Soldat', types:[2], power:1},
};
for (const t of Object.values(TOKENS)) Object.assign(t, {cost:1, megas:[], form:null, growth:0, legend:false});
// la Poké Ball du « Sac Sans Fond » : ni talent ni lieu à occuper, elle rejoint un allié
TOKENS.ball = {pid:3, name:'Poké Ball', types:[1], power:1, cost:0, megas:[], form:null, growth:0, legend:false};
// ce que chaque invocation fait venir, et où (« ici » ou « ailleurs »)
const SUMMON = {
  apitrini:{text:'invoque deux Apitrini (1 PC), ici et dans un autre lieu', value:2.5, who:() => ({tok:'apitrini'}), spots:['ici', 'ailleurs']},
  nidoran:{text:'invoque un Nidoran♀ (2 PC) ici', value:2.2, who:() => ({tok:'nidoran'}), spots:['ici']},
  soldats:{text:'invoque deux soldats (1 PC) ici', value:2.5, who:() => ({tok:'soldat'}), spots:['ici', 'ici']},
  nigirigon:{text:'invoque un Nigirigon ici', value:3, who:() => ({id:978}), spots:['ici']},
  titans:{text:'invoque Regirock, Regice ou Registeel dans un autre lieu', value:6, who:g => ({id:g.pick([377, 378, 379])}), spots:['ailleurs']},
};

// ---- actions : texte(n, cible), effet(g, c, cibles, n, cible), valeur(n, poids, cible) ----
const VERB = {
  '+':{text:gain, run:(g,c,l,n) => each(l).forEach(x => g.boost(x, n)), value:(n,w) => n * w},
  '-':{text:loss, run:(g,c,l,n) => each(l).forEach(x => g.boost(x, -n)), value:(n,w,k) => k === 'moi' ? -n : k === 'tous' || k === '*a' ? -n * w * .5 : n * w},
  brule:{text:(n,k) => `brûle ${direct(k)}`, run:(g,c,l) => each(l).forEach(x => g.burn(x)), value:(n,w) => 1.6 * w},
  poison:{text:(n,k) => `empoisonne ${direct(k)}`, run:(g,c,l) => each(l).forEach(x => g.poison(x)), value:(n,w) => 1.8 * w},
  dort:{text:(n,k) => k === 'moi' ? 's\'endort' : `endort ${direct(k)}`, run:(g,c,l) => each(l).forEach(x => { if (x === c) c.st.sleep = 99; else g.sleep(x); }), value:(n,w,k) => k === 'moi' ? -1 : w},
  fige:{text:(n,k) => `fige ${direct(k)} (plus aucun gain de PC)`, run:(g,c,l) => each(l).forEach(x => g.freeze(x)), value:(n,w) => .9 * w},
  soin:{text:(n,k) => k === 'moi' ? 'retrouve ses PC perdus et se soigne' : `rend leurs PC perdus et soigne ${direct(k).replace(/^tous /, '')}`,
    run:(g,c,l) => each(l).forEach(x => g.heal(x)), value:(n,w) => .7 * w},
  reset:{text:(n,k) => `annule les bonus de PC de ${direct(k)}`, run:(g,c,l) => each(l).forEach(x => g.shift(x, -Math.max(0, x.mod))), value:(n,w) => w},
  vole:{text:(n,k) => `vole ${n} PC ${TARGET[k][0]}`, run:(g,c,l,n) => each(l).forEach(x => { const had = x.mod; g.boost(x, -n); g.boost(c, had - x.mod); }), value:(n,w) => n * 1.8 * w},
  copie:{text:(n,k) => `prend les PC de ${direct(k)} s'ils sont supérieurs`, run:(g,c,l) => each(l).forEach(x => g.boost(c, Math.max(0, g.power(x) - g.power(c)))), value:() => 2.5},
  echange:{text:(n,k) => `échange ses PC avec ${direct(k)}`, run:(g,c,l) => each(l).forEach(x => { const d = g.power(x) - g.power(c); g.boost(c, d); g.boost(x, -d); }), value:() => 3},
  souffle:{text:(n,k) => `souffle ${direct(k)} vers un autre lieu`, run:(g,c,l) => each(l).forEach(x => g.push(x)), value:(n,w) => 1.2 * w},
  detruit:{text:(n,k) => `détruit ${direct(k)}`, run:(g,c,l) => each(l).forEach(x => g.destroy(x)), value:(n,w) => 4 * w},
  attire:{text:() => 'attire ici l\'adversaire le plus faible d\'un autre lieu', self:true, value:() => .8,
    run:(g,c) => { const to = laneOf(c), x = g.weakest(g.otherLanes(to).flatMap(i => g.side(1 - c.p, i)));
      if (x && to >= 0 && !g.full(x.p, to) && !g.stuck(x)) g.move(x, to); }},
  rallie:{text:() => 'amène ici un allié d\'un autre lieu', self:true, value:() => .5,
    run:(g,c) => { const to = laneOf(c), x = g.pick(g.otherLanes(to).flatMap(i => g.side(c.p, i)));
      if (x && to >= 0 && !g.full(c.p, to) && !g.stuck(x)) g.move(x, to); }},
  fuit:{text:() => 'repart vers un autre lieu', self:true, value:() => .2, run:(g,c) => g.push(c)},
  sacrifie:{text:() => 'détruit votre allié le plus faible ici', self:true, value:() => -1,
    run:(g,c) => { const x = g.weakest(mates(g,c)); if (x) g.destroy(x); }},
  mange:{text:() => 'détruit votre allié le plus faible ici et gagne le double de ses PC', self:true, value:() => 1.5,
    run:(g,c) => { const x = g.weakest(mates(g,c)); if (!x) return; const p = Math.max(0, g.power(x)); if (g.destroy(x)) g.boost(c, 2 * p); }},
  boom:{text:() => 'se détruit', self:true, value:() => -3, run:(g,c) => g.destroy(c)},
  ranime:{text:() => 'ramène ici votre dernier Pokémon détruit', self:true, value:() => 2,
    run:(g,c) => { const x = g.s.players[c.p].det.filter(y => y !== c).pop(), to = laneOf(c);
      if (x && to >= 0 && !g.full(c.p, to)) { g.cure(x); g.shift(x, Math.max(0, -x.mod)); g.place(x, c.p, to); } }},
  renait:{text:n => `revient en jeu avec +${n} PC (une fois)`, self:true, value:n => 2 + .7 * n,
    run:(g,c,l,n) => { if (c.fl.back) return; const last = c.fl.lastLane;
      const to = last !== undefined && !g.full(c.p, last) ? last : g.pick([0,1,2].filter(i => !g.full(c.p, i)));
      if (to === null) return; c.fl.back = 1; g.shift(c, Math.max(0, -c.mod)); g.place(c, c.p, to); g.boost(c, n); }},
  essaime:{text:() => 'place une copie de lui dans un autre lieu (une fois)', self:true, value:() => 3.5,
    run:(g,c) => { const to = g.pick(g.otherLanes(laneOf(c)).filter(i => !g.full(c.p, i))); if (c.fl.split || to === null) return;
      const x = g.make(c.id, c.p, c.lv); c.fl.split = x.fl.split = 1; x.mod = c.mod; if (c.log) x.log = c.log.map(e => [...e]); g.place(x, c.p, to); }},
  dupe:{text:() => 'copie dans votre main l\'adversaire le plus fort ici', self:true, value:() => 2.5,
    run:(g,c) => { const x = g.strongest(foes(g,c).filter(f => !f.tok)); if (x) g.give(c.p, x.id); }},
  defausse:{text:n => `défaussez ${cards(n)} au hasard`, self:true, value:n => -1.8 * n,
    run:(g,c,l,n) => { for (let i = 0; i < n; i++) { const x = g.pick(g.s.players[c.p].hand); if (x) g.discard(x); } }},
  jette:{text:() => 'défaussez votre carte la plus chère', self:true, value:() => -2.2,
    run:(g,c) => { const x = g.s.players[c.p].hand.slice().sort((a,b) => g.cost(b) - g.cost(a))[0]; if (x) g.discard(x); }},
  pioche:{text:n => `piochez ${cards(n)}`, self:true, value:n => 1.6 * n, run:(g,c,l,n) => g.draw(c.p, n)},
  energie:{text:n => `+${n} Énergie au prochain tour`, self:true, value:n => 1.7 * n, run:(g,c,l,n) => g.addEnergy(c.p, n)},
  rabais:{text:n => `la carte la plus chère de votre main coûte ${n} de moins`, self:true, value:n => 1.3 * n,
    run:(g,c,l,n) => g.cheapen(g.s.players[c.p].hand.slice().sort((a,b) => g.cost(b) - g.cost(a))[0], n)},
  invoque:{text:(n,k) => SUMMON[k].text, self:true, value:(n,w,k) => SUMMON[k].value,
    run:(g,c,l,n,k) => { const here = laneOf(c); if (here < 0) return;
      for (const spot of SUMMON[k].spots) {
        const lane = spot === 'ici' ? here : g.pick(g.otherLanes(here).filter(i => !g.full(c.p, i)));
        g.summon(c, SUMMON[k].who(g), lane);
      } }},
  rejoue:{text:() => 'rejoue l\'effet d\'Arrivée d\'un de vos alliés ici', self:true, value:() => 2.2,
    run:(g,c) => { const x = mates(g,c).find(y => g.ability(y).arrive && !g.ability(y).copycat); if (x) g.ability(x).arrive(g, x); }},
  rejouetous:{text:() => 'rejoue les effets d\'Arrivée de tous vos autres alliés ici', self:true, value:() => 4,
    run:(g,c) => { const here = c.lane; for (const x of mates(g,c)) { const a = g.ability(x);
      if (x.lane === here && a.arrive && !a.copycat && !g.muted(x)) g.trigger(x, a.arrive, 'A'); } }},
  gonfle:{text:() => 'double ses PC', run:(g,c,l) => each(l).forEach(x => g.boost(x, Math.max(0, g.power(x)))), value:() => 3},
  forge:{text:n => `le prochain Pokémon que vous jouez gagne +${n} PC`, self:true, value:n => .8 * n, run:(g,c,l,n) => g.prepare(c.p, {n})},
  turbo:{text:() => 'le prochain Pokémon que vous jouez a ses PC doublés', self:true, value:() => 3, run:(g,c) => g.prepare(c.p, {x2:true})},
  appel:{text:() => 'fait entrer ici la carte au-dessus de votre deck', self:true, value:() => 3.5, run:(g,c) => g.fromDeck(c)},
};

// propriétés permanentes : [texte, clé, valeur]
const FLAGS = {
  immu:['immunisé contre les statuts', 'immune', .5],
  garde:['vous et vos alliés ici êtes immunisés contre les statuts', 'guard', 1],
  solide:['ses PC ne peuvent pas être réduits', 'sturdy', 1.4],
  bouclier:['les PC de vos Pokémon ici ne peuvent pas être réduits', 'shield', 2.8],
  ancre:['il ne peut être ni détruit ni déplacé', 'anchor', .5],
  protege:['vos Pokémon ici ne peuvent être ni détruits ni déplacés', 'protect', 1],
  silence:['les talents adverses sont sans effet ici', 'silence', 2.5],
  barrage:['l\'adversaire ne peut plus jouer de carte de coût 1 ou 2 ici', 'barrier', 1.8],
  double:['vos PC à ce lieu sont doublés', 'double', 4],
  echo:['les effets d\'Arrivée de vos autres Pokémon ici se déclenchent deux fois', 'echo', 2.5],
  ampli:['les effets continus de vos autres Pokémon ici sont doublés', 'ampli', 2],
};

// quand : [nom, précision, méthode, poids de valeur]
const WHEN = {
  A:['Arrivée', '', 'arrive', 1],
  T:['Continu', '', null, 1],
  F:['Fin de tour', '', 'end', 2.2],
  O:['Objectif', 'une seule fois', 'goal', 1],
  P:['Renfort', 'quand vous jouez un autre Pokémon ici', 'ally', 1.5],
  E:['Embuscade', 'quand l\'adversaire joue un Pokémon ici', 'foe', 1.3],
  M:['Mouvement', 'quand il change de lieu', 'moved', .8],
  R:['Riposte', 'la 1re fois qu\'il perd des PC', 'hurt', .5],
  D:['Détruit', 'quand il est détruit', 'destroyed', .4],
  X:['Défaussé', 'quand il est défaussé', 'discarded', .4],
  H:['En main', 'à chaque fin de tour', 'hand', 1.6],
  Z:['Final', 'à la fin de la partie', 'final', .9],
};

function parse(clause) {
  const words = clause.trim().split(/\s+/), at = words.findIndex((w, i) => i > 0 && w.startsWith('?'));
  const late = at > 0 ? words.splice(at, 1)[0].slice(1) : undefined;
  const [head, verb, target = 'moi'] = words;
  const [when, early] = head.split('?');
  const cond = early || late;
  const m = /^(\+|-|[a-z]+)(\d*)(?:\*(\w+))?$/.exec(verb || '');
  const q = {when, cond, verb:m?.[1], n:+(m?.[2] || 1), per:m?.[3], target};
  const fail = why => { throw new Error(`talent illisible (${why}) : ${clause}`); };
  if (!WHEN[when]) fail('quand');
  if (cond && !COND[cond]) fail('condition');
  if (q.per && !PER[q.per]) fail('par');
  if (q.verb === 'invoque' ? !SUMMON[target] : !TARGET[target]) fail('cible');
  if (!VERB[q.verb] && !FLAGS[q.verb]) fail('verbe');
  if (FLAGS[q.verb] && (when !== 'T' || cond || q.per)) fail('propriété permanente');
  if (when === 'T' && !FLAGS[q.verb]) {
    if (q.verb !== '+' && q.verb !== '-') fail('effet continu');
    if (!AURA(target)) fail('cible continue');
    if (target !== 'moi' && ['perd','gagne','fort','mene','neg'].includes(cond)) fail('aura selon le score');
  }
  if (when === 'O' && !(cond && COND[cond][0].startsWith('s'))) fail('objectif sans condition « si »');
  if (target === 'n' && when !== 'P' && when !== 'E') fail('aucune arrivée');
  return q;
}

const amount = (g,c,q) => q.per ? q.n * PER[q.per][1](g,c) : q.n;
const holds = (g,c,q) => !q.cond || (c.lane >= 0 || q.when === 'D' || q.when === 'X' || q.when === 'H') && COND[q.cond][1](g,c);
const act = (g,c,q,x) => { const v = VERB[q.verb]; v.run(g, c, v.self ? [] : TARGET[q.target][1](g,c,x).filter(Boolean), amount(g,c,q), q.target); };

function compile(name, spec) {
  const list = spec.split(';').map(parse);
  const ab = {name, list};
  for (const [when, [, , hook]] of Object.entries(WHEN)) {
    const own = list.filter(q => q.when === when);
    if (!hook || !own.length) continue;
    if (when === 'O') {
      ab.ready = (g,c) => holds(g,c,own[0]);
      ab.goal = (g,c) => own.forEach(q => act(g,c,q));
    } else ab[hook] = (g,c,x) => own.forEach(q => { if (holds(g,c,q)) act(g,c,q,x); });
  }
  const passive = list.filter(q => q.when === 'T');
  for (const q of passive) if (FLAGS[q.verb]) ab[FLAGS[q.verb][1]] = true;
  const signed = q => q.verb === '-' ? -1 : 1;
  const self = passive.filter(q => q.target === 'moi' && !FLAGS[q.verb]);
  const aura = passive.filter(q => q.target !== 'moi' && !FLAGS[q.verb]);
  if (self.length) ab.self = (g,c) => self.reduce((s,q) => s + (holds(g,c,q) ? signed(q) * amount(g,c,q) : 0), 0);
  if (aura.length) ab.aura = (g,src,o) => aura.reduce((s,q) => {
    if (o.lane < 0 || !holds(g,src,q)) return s;
    const [kind, code] = q.target.split(':');
    const t = code && TYPE[code];
    if (t && !isType(g,o,t)) return s;
    const mine = o.p === src.p, here = o.lane === src.lane;
    const ok = kind === 'A' ? mine : kind === '*a' ? mine && here : kind === '*f' ? !mine && here
      : kind === 'F' || kind === 'Y' ? !mine : kind === 'pe' ? mine && low(g,o) : kind === 'tous' && here;
    return ok ? s + signed(q) * amount(g,src,q) : s;
  }, 0);
  // ceux qui relancent d'autres cartes ne sont pas relancés à leur tour
  ab.copycat = list.some(q => ['rejoue', 'rejouetous', 'appel'].includes(q.verb));
  ab.sleepProof = list.some(q => q.cond === 'dort');
  return ab;
}

const cap = s => s[0].toUpperCase() + s.slice(1);
function describe(ab) {
  const out = {};
  for (const q of ab.list) {
    let s = FLAGS[q.verb] ? FLAGS[q.verb][0] : VERB[q.verb].text(q.n, q.target);
    if (q.per) s += ' ' + PER[q.per][0];
    if (q.cond) s = q.when === 'O' ? `dès que ${COND[q.cond][0].replace(/^si |^s'/, '')}, ${s}` : `${s} ${COND[q.cond][0]}`;
    (out[q.when] ||= []).push(s);
  }
  return Object.entries(out).map(([w, l]) => ({key:w, when:WHEN[w][0], hint:WHEN[w][1],
    text:cap(l.join(w === 'T' ? ' ; ' : ', puis ')).replace(/\.?$/, '.')}));
}

// Valeur estimée d'un talent, en PC : sert à retirer des PC aux talents puissants.
// Ce n'est qu'un point de départ : tools/balance.js ajuste ensuite chaque carte par simulation.
function worth(ab) {
  return ab.list.reduce((s, q) => {
    if (FLAGS[q.verb]) return s + FLAGS[q.verb][2];
    const w = TARGET[q.target]?.[2];
    let v = VERB[q.verb].value(q.n * (q.per ? PER[q.per][2] : 1), w, q.target) * WHEN[q.when][3];
    if (q.cond) v *= COND[q.cond][2];
    return s + v;
  }, 0);
}

// PC qu'un talent devrait encore rapporter à chaque tour restant (le bot s'en sert pour voir loin)
function growth(ab) {
  const rate = {F:1, P:.6, E:.5, M:.2};
  return ab.list.reduce((s, q) => {
    if (!rate[q.when]) return s;
    let v = VERB[q.verb].value(q.n * (q.per ? PER[q.per][2] : 1), TARGET[q.target]?.[2], q.target) * rate[q.when];
    if (q.cond) v *= COND[q.cond][2];
    return s + v;
  }, 0);
}

globalThis.Talents = {compile, describe, worth, growth, TYPE, WHEN, TOKENS};
})();
