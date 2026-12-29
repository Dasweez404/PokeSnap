// Interpréteur des talents : chaque carte est décrite dans specs.js, et son texte
// est généré depuis la même description que son effet. Les deux ne peuvent pas diverger.
(() => {
'use strict';
const TYPE = {Nor:1,Com:2,Vol:3,Poi:4,Sol:5,Roc:6,Ins:7,Spe:8,Aci:9,Feu:10,Eau:11,Pla:12,Ele:13,Psy:14,Gla:15,Dra:16,Ten:17,Fee:18};
const NAME = ['','Normal','Combat','Vol','Poison','Sol','Roche','Insecte','Spectre','Acier','Feu','Eau','Plante','Électrik','Psy','Glace','Dragon','Ténèbres','Fée'];

const laneOf = c => c.lane >= 0 ? c.lane : c.fl.lastLane ?? -1;
const mates = (g,c) => laneOf(c) < 0 ? [] : g.side(c.p, laneOf(c)).filter(x => x !== c);
const foes = (g,c) => laneOf(c) < 0 ? [] : g.side(1 - c.p, laneOf(c)).slice();
const isType = (g,x,t) => g.typesOf(x).includes(t);
const byPower = (g,c,fn) => { if (g.probing) return false; g.probing = 1; try { return fn(); } finally { g.probing = 0; } };

// ---- conditions : [texte, test, probabilité estimée] ----
const COND = {
  se:['si un adversaire ici est faible contre son type', (g,c) => foes(g,c).some(f => g.weakTo(f, g.typesOf(c))), .4],
  tard:['à partir du tour 5', g => g.s.turn >= 5, .5],
  tot:['jusqu\'au tour 3', g => g.s.turn <= 3, .45],
  pair:['aux tours pairs', g => g.s.turn % 2 === 0, .5],
  impair:['aux tours impairs', g => g.s.turn % 2 === 1, .5],
  perd:['si vous perdez ce lieu', (g,c) => byPower(g,c, () => g.losing(c.p, c.lane)), .45],
  gagne:['si vous gagnez ce lieu', (g,c) => byPower(g,c, () => g.winning(c.p, c.lane)), .5],
  fort:['si un adversaire ici a plus de PC que lui', (g,c) => byPower(g,c, () => foes(g,c).some(f => g.power(f) > g.power(c))), .5],
  seul:['s\'il est votre seul Pokémon ici', (g,c) => !mates(g,c).length, .5],
  duo:['si vous avez un autre Pokémon ici', (g,c) => mates(g,c).length > 0, .6],
  plein:['si votre côté de ce lieu est plein', (g,c) => g.full(c.p, c.lane), .3],
  nombre:['s\'il y a au moins 2 adversaires ici', (g,c) => foes(g,c).length >= 2, .5],
  vide:['s\'il n\'y a aucun adversaire ici', (g,c) => !foes(g,c).length, .35],
  statut:['si un adversaire ici a un statut', (g,c) => foes(g,c).some(f => g.hasStatus(f)), .25],
  ko:['si un Pokémon en jeu a perdu des PC', g => g.weakened() > 0, .7],
  dort:['tant qu\'il dort', (g,c) => !!c.st.sleep, .6],
  degat:['si ses PC ont été réduits', (g,c) => c.mod < 0, .25],
  main:['si vous avez au moins 3 cartes en main', (g,c) => g.s.players[c.p].hand.length >= 3, .6],
};
for (const [code, t] of Object.entries(TYPE))
  COND[code] = [`avec un allié ${NAME[t]} ici`, (g,c) => mates(g,c).some(a => isType(g,a,t)), .35];

// ---- « par … » ----
const PER = {
  adv:['par adversaire ici', (g,c) => foes(g,c).length, 1.7],
  al:['par autre allié ici', (g,c) => mates(g,c).length, 1.7],
  main:['par carte dans votre main', (g,c) => g.s.players[c.p].hand.length, 2.5],
  ko:['par Pokémon affaibli en jeu', g => Math.min(4, g.weakened()), 1.3],
  stat:['par adversaire ayant un statut', (g,c) => g.board(1 - c.p).filter(f => g.hasStatus(f)).length, 1],
  type:['par allié ici du même type', (g,c) => mates(g,c).filter(a => g.typesOf(a).some(t => isType(g,c,t))).length, .9],
  eng:['par Énergie non dépensée', (g,c) => g.s.players[c.p].energy, .8],
};

// ---- cibles : [« à qui », liste, poids] ----
const TARGET = {
  moi:['', (g,c) => [c], 1],
  F:['à l\'adversaire le plus fort ici', (g,c) => [g.strongest(foes(g,c))], .9],
  f:['à l\'adversaire le plus faible ici', (g,c) => [g.weakest(foes(g,c))], .7],
  '*f':['à tous les adversaires ici', (g,c) => foes(g,c), 1.8],
  Fp:['à l\'adversaire le plus fort de chaque lieu', (g,c) => [0,1,2].map(i => g.strongest(g.side(1 - c.p, i))), 2.2],
  Rp:['à un adversaire au hasard dans chaque lieu', (g,c) => [0,1,2].map(i => g.pick(g.side(1 - c.p, i))), 1.8],
  a:['à un allié ici', (g,c) => [g.pick(mates(g,c))], .8],
  '*a':['à vos autres alliés ici', (g,c) => mates(g,c), 1.5],
  A:['à tous vos autres Pokémon', (g,c) => g.allies(c), 2.5],
  ail:['à un allié dans chacun des autres lieux', (g,c) => g.otherLanes(laneOf(c)).map(i => g.pick(g.side(c.p, i))), 1.5],
  main:['à deux Pokémon de votre main', (g,c) => g.shuffle(g.s.players[c.p].hand.slice()).slice(0, 2), 1],
  tous:['à tous les autres Pokémon ici', (g,c) => [...mates(g,c), ...foes(g,c)], .3],
};
for (const [code, t] of Object.entries(TYPE)) {
  TARGET['A:' + code] = [`à vos autres Pokémon ${NAME[t]} en jeu`, (g,c) => g.allies(c).filter(a => isType(g,a,t)), 1.2];
  TARGET['*a:' + code] = [`à vos autres alliés ${NAME[t]} ici`, (g,c) => mates(g,c).filter(a => isType(g,a,t)), .9];
  TARGET['F:' + code] = [`à tous les adversaires ${NAME[t]}`, (g,c) => g.foes(c).filter(a => isType(g,a,t)), .7];
}

const direct = k => ({'à':'', 'à l\'adversaire le plus fort ici':'l\'adversaire le plus fort ici',
  'à l\'adversaire le plus faible ici':'l\'adversaire le plus faible ici', 'à tous les adversaires ici':'tous les adversaires ici',
  'à l\'adversaire le plus fort de chaque lieu':'l\'adversaire le plus fort de chaque lieu',
  'à un adversaire au hasard dans chaque lieu':'un adversaire au hasard dans chaque lieu', 'à un allié ici':'un allié ici',
  'à vos autres alliés ici':'vos autres alliés ici', 'à tous vos autres Pokémon':'tous vos autres Pokémon',
  'à tous les autres Pokémon ici':'tous les autres Pokémon ici'}[TARGET[k][0]] ?? TARGET[k][0].replace(/^à /, ''));
const gain = (n, k) => k === 'moi' ? `gagne +${n} PC` : `+${n} PC ${TARGET[k][0]}`;
const loss = (n, k) => k === 'moi' ? `perd ${n} PC` : `-${n} PC ${TARGET[k][0]}`;

// ---- actions : texte(n, cible), effet(g, c, cibles, n), valeur(n, poids) ----
const VERB = {
  '+':{text:gain, run:(g,c,l,n) => l.forEach(x => g.boost(x, n)), value:(n,w) => n * w},
  '-':{text:loss, run:(g,c,l,n) => l.forEach(x => g.boost(x, -n)), value:(n,w,k) => k === 'moi' ? -n : k === '*a' || k === 'tous' ? -n * w * .6 : n * w * .9},
  brule:{text:(n,k) => `brûle ${direct(k)}`, run:(g,c,l) => l.forEach(x => g.burn(x)), value:(n,w) => 1.6 * w},
  poison:{text:(n,k) => `empoisonne ${direct(k)}`, run:(g,c,l) => l.forEach(x => g.poison(x)), value:(n,w) => 1.7 * w},
  dort:{text:(n,k) => k === 'moi' ? 's\'endort' : `endort ${direct(k)}`, run:(g,c,l) => l.forEach(x => { if (x === c) c.st.sleep = 2; else g.sleep(x); }), value:(n,w,k) => k === 'moi' ? -1.5 : 1.1 * w},
  soin:{text:(n,k) => k === 'moi' ? 'soigne ses statuts' : `soigne les statuts de ${direct(k).replace(/^tous /, '')}`, run:(g,c,l) => l.forEach(x => x && g.cure(x)), value:(n,w) => .4 * w},
  reset:{text:(n,k) => `annule les bonus de PC de ${direct(k)}`, run:(g,c,l) => l.forEach(x => { if (x && x.mod > 0) x.mod = 0; }), value:(n,w) => w},
  // une attaque retire des PC ; le K.O. n'arrive que si la cible tombe à 0
  ko:{text:(n,k) => `attaque ${direct(k)} : -${n} PC`, run:(g,c,l,n) => l.forEach(x => g.attack(x, n)), value:(n,w) => n * w},
  souffle:{text:(n,k) => `souffle ${direct(k)} vers un autre lieu`, run:(g,c,l) => l.forEach(x => g.push(x)), value:(n,w) => 1.6 * w},
  vole:{text:(n,k) => `vole ${n} PC ${TARGET[k][0]}`, run:(g,c,l,n) => l.forEach(x => { if (x) { g.boost(x, -n); g.boost(c, n); } }), value:(n,w) => n * 1.8 * w},
  copie:{text:(n,k) => `prend les PC de ${direct(k)} s'ils sont supérieurs`, run:(g,c,l) => l.forEach(x => x && g.boost(c, Math.max(0, g.power(x) - g.power(c)))), value:() => 2},
  pioche:{text:n => `piochez ${n > 1 ? n + ' cartes' : 'une carte'}`, run:(g,c,l,n) => g.draw(c.p, n), value:n => 1.5 * n, self:true},
  energie:{text:n => `+${n} Énergie au prochain tour`, run:(g,c,l,n) => g.addEnergy(c.p, n), value:n => 1.6 * n, self:true},
  rabais:{text:n => `la carte la plus chère de votre main coûte ${n} de moins`,
    run:(g,c,l,n) => g.cheapen(g.s.players[c.p].hand.slice().sort((a,b) => g.cost(b) - g.cost(a))[0], n), value:n => 1.2 * n, self:true},
  attire:{text:() => 'attire ici l\'adversaire le plus faible d\'un autre lieu', self:true, value:() => .8,
    run:(g,c) => { const x = g.weakest(g.otherLanes(laneOf(c)).flatMap(i => g.side(1 - c.p, i))), to = laneOf(c);
      if (x && to >= 0 && !g.full(x.p, to) && !g.protected(x)) { g.remove(x); g.place(x, x.p, to); } }},
  rallie:{text:() => 'amène ici un allié d\'un autre lieu', self:true, value:() => .4,
    run:(g,c) => { const x = g.pick(g.otherLanes(laneOf(c)).flatMap(i => g.side(c.p, i))), to = laneOf(c);
      if (x && to >= 0 && !g.full(c.p, to)) { g.remove(x); g.place(x, c.p, to); } }},
  fuit:{text:() => 'repart vers un autre lieu', self:true, value:() => .2, run:(g,c) => g.push(c)},
  mange:{text:() => 'met K.O. votre allié le plus faible ici et gagne le double de ses PC', self:true, value:() => 1,
    run:(g,c) => { const x = g.weakest(mates(g,c)); if (!x) return; const p = Math.max(0, g.power(x)); if (g.ko(x)) g.boost(c, 2 * p); }},
  ranime:{text:() => 'ramène ici votre dernier Pokémon K.O.', self:true, value:() => 2,
    run:(g,c) => { const x = g.s.players[c.p].ko.filter(y => y !== c).pop(); if (x && !g.full(c.p, laneOf(c))) { x.mod = Math.max(0, x.mod); g.cure(x); g.place(x, c.p, laneOf(c)); } }},
  retour:{text:n => `revient dans votre main avec +${n} PC (une fois)`, self:true, value:n => .6 * n,
    run:(g,c,l,n) => { if (c.fl.back) return; c.fl.back = 1; g.toHand(c); if (g.s.players[c.p].hand.includes(c)) g.boost(c, n); }},
  renait:{text:n => `revient au même lieu avec +${n} PC (une fois)`, self:true, value:n => 1 + .6 * n,
    run:(g,c,l,n) => { if (!c.fl.back) { c.fl.back = 1; if (g.place(c, c.p, c.fl.lastLane)) g.boost(c, n); } }},
  boom:{text:() => 'explose et se met K.O.', self:true, value:() => -3, run:(g,c) => g.ko(c)},
  rejoue:{text:() => 'rejoue l\'effet d\'Arrivée d\'un de vos alliés ici', self:true, value:() => 2,
    run:(g,c) => { const x = mates(g,c).find(y => g.ability(y).arrive && !g.ability(y).copycat); if (x) g.ability(x).arrive(g, c); }},
};
const FLAGS = {
  immu:['immunisé contre les statuts', 'immune', .6],
  garde:['lui et vos alliés ici sont immunisés contre les statuts', 'guard', 1],
  protege:['vos Pokémon ici sont à l\'abri des attaques et du souffle', 'protect', 1.6],
  ancre:['il est à l\'abri des attaques et du souffle', 'anchor', .8],
};
const WHEN = {A:'Arrivée', T:'Talent', F:'Fin de tour', K:'Riposte'};

function parse(clause) {
  // « Quand verbe cible ?condition » — la condition peut aussi suivre le quand : « T?perd +4 moi »
  const words = clause.trim().split(/\s+/), at = words.findIndex((w, i) => i > 0 && w.startsWith('?'));
  const late = at > 0 ? words.splice(at, 1)[0].slice(1) : undefined;
  const [head, verb, target = 'moi'] = words;
  const [when, early] = head.split('?');
  const cond = early || late;
  const m = /^(\+|-|[a-z]+)(\d*)(?:\*(\w+))?$/.exec(verb || '');
  const q = {when, cond, verb:m?.[1], n:+(m?.[2] || 1), per:m?.[3], target};
  if (!WHEN[when] || (cond && !COND[cond]) || (q.per && !PER[q.per]) || !TARGET[target] || (!VERB[q.verb] && !FLAGS[q.verb]))
    throw new Error('talent illisible : ' + clause);
  if (FLAGS[q.verb] && (when !== 'T' || cond || q.per)) throw new Error('propriété permanente seulement : ' + clause);
  if (when === 'T' && !FLAGS[q.verb] && q.verb !== '+' && q.verb !== '-') throw new Error('talent continu invalide : ' + clause);
  if (when === 'T' && target !== 'moi' && ['perd','gagne','fort'].includes(cond)) throw new Error('aura conditionnée au score : ' + clause);
  return q;
}

const amount = (g,c,q) => q.per ? q.n * PER[q.per][1](g,c) : q.n;
const holds = (g,c,q) => !q.cond || (c.lane >= 0 || q.when === 'K') && COND[q.cond][1](g,c);

function compile(name, spec) {
  const list = spec.split(';').map(parse);
  const ab = {name, list};
  for (const [when, hook] of [['A','arrive'], ['F','end'], ['K','ko']]) {
    const own = list.filter(q => q.when === when);
    if (own.length) ab[hook] = (g,c) => own.forEach(q => {
      if (!holds(g,c,q)) return;
      const v = VERB[q.verb];
      v.run(g, c, v.self ? [] : TARGET[q.target][1](g,c).filter(Boolean), amount(g,c,q));
    });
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
    const ok = kind === 'A' ? o.p === src.p : kind === '*a' ? o.p === src.p && o.lane === src.lane
      : kind === '*f' ? o.p !== src.p && o.lane === src.lane : kind === 'F' ? o.p !== src.p : kind === 'tous' && o.lane === src.lane;
    return ok ? s + signed(q) * amount(g,src,q) : s;
  }, 0);
  ab.sleepProof = self.some(q => q.cond === 'dort');
  ab.copycat = list.some(q => q.verb === 'rejoue');
  return ab;
}

const cap = s => s[0].toUpperCase() + s.slice(1);
function describe(ab) {
  const out = {};
  for (const q of ab.list) {
    let s = FLAGS[q.verb] ? FLAGS[q.verb][0] : VERB[q.verb].text(q.n, q.target);
    if (q.per) s += ' ' + PER[q.per][0];
    if (q.cond) s += ' ' + COND[q.cond][0];
    (out[q.when] ||= []).push(s);
  }
  return Object.entries(out).map(([w, l]) => ({when:WHEN[w], text:cap(l.join(w === 'T' ? ' ; ' : ', puis ')).replace(/\.?$/, '.')}));
}

// Valeur estimée d'un talent, en PC : sert à retirer des PC aux talents puissants.
function worth(ab) {
  return ab.list.reduce((s, q) => {
    let v;
    if (FLAGS[q.verb]) v = FLAGS[q.verb][2];
    else {
      const w = TARGET[q.target][2];
      v = VERB[q.verb].value(q.n * (q.per ? PER[q.per][2] : 1), w, q.target);
      if (q.when === 'F') v *= q.verb === 'soin' ? 1.5 : 2.2;
      if (q.when === 'K') v *= .5;
    }
    if (q.cond) v *= COND[q.cond][2];
    return s + v;
  }, 0);
}

globalThis.Talents = {compile, describe, worth, TYPE};
})();
