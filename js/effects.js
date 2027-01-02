// Effets des cartes du classeur, codés un par un. Le texte affiché vient de js/sheet.js ;
// `text` ne le remplace que là où la règle d'origine n'avait pas d'équivalent dans ce jeu.
(() => {
'use strict';
const EFFECTS = {};
const E = (name, def) => { if (EFFECTS[name]) throw new Error('effet en double : ' + name); EFFECTS[name] = def; };

// ---- raccourcis ----
let byName;
const id = n => { byName ||= Object.fromEntries(DEX.map(d => [d[1], d[0]])); return byName[n]; };
const me = (g,c) => g.s.players[c.p], them = (g,c) => g.s.players[1 - c.p];
const hand = (g,c) => me(g,c).hand, deck = (g,c) => me(g,c).deck;
const ohand = (g,c) => them(g,c).hand, odeck = (g,c) => them(g,c).deck;
const top = list => list[list.length - 1];
const mates = (g,c) => g.alliesHere(c), foes = (g,c) => g.foesHere(c), allies = (g,c) => g.allies(c), enemies = (g,c) => g.foes(c);
const b = (g, list, n) => list.forEach(x => x && g.boost(x, n));
const self = (g,c,n) => g.boost(c, n);
const pick = (g, list) => g.pick(list);
const some = (g, list, n) => g.shuffle(list.slice()).slice(0, n);
const txt = (g,x,w) => g.kind(x, w);
const movable = (g,x) => x.aug === 'mobile' || !!g.ability(x).move;
const here = (g,c) => [...g.side(c.p, c.lane), ...g.side(1 - c.p, c.lane)];
const others = (g,c) => here(g,c).filter(x => x !== c);
const elsewhere = c => [0,1,2].filter(i => i !== c.lane);
const otherAllies = (g,c) => allies(g,c).filter(x => x.lane !== c.lane);
const mine = (g,c) => g.s.plays.filter(q => q.p === c.p);
const theirs = (g,c) => g.s.plays.filter(q => q.p !== c.p);
const foePlayedHere = (g,c) => theirs(g,c).some(q => q.lane === c.lane);
const byU = (g,u) => g.all().find(x => x.u === u);
const lastMine = (g,c) => { const q = top([...g.s.before, ...mine(g,c)].filter(r => r.p === c.p && r.u !== c.u)); return q && byU(g, q.u); };
const dearest = (g,l) => g.dearest(l), cheapest = (g,l) => g.cheapest(l), strongest = (g,l) => g.strongest(l), weakest = (g,l) => g.weakest(l);
const discardSome = (g, list, n) => some(g, list, n).filter(x => g.discard(x)).length;
const destroyAll = (g, list) => list.slice().filter(x => g.destroy(x)).length;
const freeLane = (g, p, not) => pick(g, g.freeLanes(p, not));
const full = (g, p, i) => g.full(p, i);
const bothFull = (g,c) => c.lane >= 0 && full(g, 0, c.lane) && full(g, 1, c.lane);
const led = (g,c) => c.lane >= 0 && g.winning(c.p, c.lane);
const behind = (g,c) => c.lane >= 0 && g.losing(c.p, c.lane);
const alone = (g,c) => !mates(g,c).length;
const next = (g,c,w) => g.prepare(c.p, {then:g.key(c), ...w});     // agit sur la prochaine carte jouée
const nextHere = fn => ({played:(g,c,x) => { if (x.p === c.p && x.lane === c.lane && g.s.turn === c.fl.born + 1 && !c.fl.used) { c.fl.used = 1; fn(g,c,x); } }});
const onPlayMine = fn => ({played:(g,c,x) => { if (x.p === c.p) fn(g,c,x); }});
const onPlayHere = fn => ({played:(g,c,x,i) => { if (x.p === c.p && i === c.lane) fn(g,c,x); }});
const onPlayAny = fn => ({played:(g,c,x,i) => { if (i === c.lane) fn(g,c,x); }});
const onFoeHere = fn => ({played:(g,c,x,i) => { if (x.p !== c.p && i === c.lane) fn(g,c,x); }});
const aura = (test, n) => ({aura:(g,c,o) => o.lane >= 0 && test(g,c,o) ? (typeof n === 'function' ? n(g,c,o) : n) : 0});
const ally = (g,c,o) => o.p === c.p, allyHere = (g,c,o) => o.p === c.p && o.lane === c.lane, foeHere = (g,c,o) => o.p !== c.p && o.lane === c.lane;
const cont = fn => ({self:fn});
const arr = fn => ({arrive:fn});
const end = fn => ({end:fn});
const act = fn => ({activate:fn});
const skill = fn => ({skill:fn});
const goal = (ready, reward) => ({ready, goal:reward});
const cost = fn => ({cost:fn});
const PARADOX = ['Rugit-Lune','Chef-de-Fer','Flotte-Mèche','Pelage-Sablé','Fort-Ivoire','Hurle-Queue','Fongus-Furie','Rampe-Ailes','Feu-Perçant','Koraidon','Miraidon',
  'Roue-de-Fer','Hotte-de-Fer','Paume-de-Fer','Têtes-de-Fer','Mite-de-Fer','Épine-de-Fer','Garde-de-Fer','Vert-de-Fer','Roc-de-Fer','Serpente-Eau','Ire-Foudre','Reshiram'];
const paradox = (g,x) => PARADOX.includes(g.name(x));
const horde = (g,c,n,lane) => {
  me(g,c).horde += n;
  if (!g.board(c.p).some(x => x.tok === 'Fantyrm')) g.summon(c.p, 'Fantyrm', lane ?? (c.lane >= 0 ? c.lane : freeLane(g, c.p)));
};
const rocks = (g,p,n) => { for (let i = 0; i < n; i++) g.shuffleIn(p, 'Rocher Brut'); };

// ---------------- invocations ----------------
for (const n of ['Rocher Brut','Rongourmand','Tutankafer','Séracrawl','Méios','Apitrini','Raikou (Esprit)','Magnéti','Gringolem','Moyade','Archéapti','Ningale','Ptyranidur','Bleuseille','Charbambin','Flèche Basique (Cacturne)','Reflet Métamorph']) E('t:' + n, {});
E('t:Reshiram', aura((g,c,o) => o.p === c.p && paradox(g,o), 1));
E('t:Mimigal', {blockDraw:true});
E('t:Charme Cocotine', cont((g,c) => full(g, c.p, c.lane) ? 4 : 0));
E('t:Plume Électhor', arr((g,c) => g.board(c.p).concat(hand(g,c), deck(g,c)).filter(x => x.id === id('Électhor')).forEach(x => g.boost(x, 6))));
E('t:Aile Flamenroule', arr((g,c) => g.board(c.p).concat(hand(g,c), deck(g,c)).filter(x => x.id === id('Flamenroule')).forEach(x => g.boost(x, g.value(x)))));
const shard = (g,c) => g.board(c.p).concat(hand(g,c), deck(g,c)).filter(x => x.id === id('Hachécateur')).forEach(x => g.boost(x, g.value(x)));
E('t:Éclat Hachécateur', {destroyed:shard, discarded:shard});
E('t:Lame Monorpale', {anchor:true, sturdy:true});
E('t:Gourmelet', {});
E('t:Polarhume', arr((g,c) => { const l = g.loc(c.lane); if (l?.reveal) l.reveal(g, c.lane); else if (l?.end) l.end(g, c.lane); else if (l?.enter) l.enter(g, c, c.lane); }));
E('t:Furaiglon', arr(g => { g.s.calm = g.s.turn + 1; }));
const myArceus = (g,c) => g.board(c.p).concat(hand(g,c), deck(g,c)).filter(x => x.id === id('Arceus') && !x.tok);
const GEMS = ['Gemme de l\'Esprit (Arceus)','Gemme de Pouvoir (Arceus)','Gemme de Réalité (Arceus)','Gemme d\'Âme (Arceus)','Gemme de l\'Espace (Arceus)','Gemme du Temps (Arceus)'];
const gemsPlayed = (g,p) => GEMS.every(n => g.board(p).some(x => x.tok === n) || (g.s.players[p].gems || []).includes(n));
const gem = (n, def) => E('t:' + n, {...def, arrive:(g,c) => { (me(g,c).gems ||= []).push(n); def.arrive?.(g,c); }});
gem(GEMS[0], {arrive:(g,c) => g.draw(c.p, 2, x => g.cost(x) === 1)});
gem(GEMS[1], {lane:(g,c,p,i) => p === c.p && i === c.lane && gemsPlayed(g, c.p) && g.board(c.p).some(x => x.id === id('Arceus')) ? 10 : 0});
gem(GEMS[2], {arrive:(g,c) => { g.changePlace(c.lane); g.draw(c.p, 1); }});
gem(GEMS[3], {hoard:(g,c,o) => o.p === c.p && o.id === id('Arceus'), keep:(g,c,o) => o.p === c.p && o.id === id('Arceus')});
gem(GEMS[4], {lets:(g,c,o,to) => o.p === c.p && o.id === id('Arceus') && to === c.lane});
gem(GEMS[5], {arrive:(g,c) => { myArceus(g,c).forEach(x => g.cheapen(x, 1)); g.draw(c.p, 1); }});
E('t:Nucléos', {});
E('t:Archéomire', {keep:(g,c,o) => o === c});
E('t:Khélocrok', {keep:(g,c,o) => o === c, ...aura((g,c,o) => o.p === c.p && o.lane === c.lane && (o.id === id('Zamazenta') || o.id === id('Torgamord')), 2)});
E('t:Sorbébé', end((g,c) => { g.addEnergy(c.p, 1); if (full(g, c.p, c.lane)) g.destroy(c); }));
E('t:Vrombi', arr((g,c) => { const x = pick(g, mates(g,c)); if (x) { g.absorb(x, c); x.fl.free = g.s.turn + 1; } }));
E('t:Flèche Acide (Cacturne)', arr((g,c) => g.defect(c)));
E('t:Flèche Grappin (Cacturne)', {arrive:(g,c) => next(g,c), next:(g,x,w) => { const to = g.s.lanes.findIndex((l,i) => l.cards[x.p].some(y => y.tok === 'Flèche Grappin (Cacturne)')); if (to >= 0 && to !== x.lane) g.move(x, to); }});
E('t:Flèche Pym (Cacturne)', cont((g,c) => full(g, c.p, c.lane) ? 4 : 0));
E('t:Bouclier de l\'Âme (Tarsal)', skill((g,c) => g.prepare(c.p, {n:2})));
E('t:Flamme Funécire', skill((g,c,i) => g.boost(strongest(g, g.side(1 - c.p, i)), -3)));
E('t:Orbe de Qulbutoké', skill((g,c,i) => { const src = g.side(c.p, i).find(x => txt(g,x,'T')); if (src) g.side(c.p, i).filter(x => x !== src).forEach(x => g.copyText(x, src)); }));
E('t:Fantyrm', cont((g,c) => me(g,c).horde));
E('t:Fusion Kyurem', {});
const stone = (n, fn) => E('t:Pierre de Deoxys - ' + n, arr(fn));
stone('Énergie', (g,c) => g.addEnergy(c.p, 2));
stone('Puissance', (g,c) => b(g, g.board(c.p).filter(x => x.id === id('Deoxys')), 3));
stone('Réalité', (g,c) => g.summon(c.p, 'Magnéti', freeLane(g, c.p, c.lane)));
stone('Espace', (g,c) => g.push(weakest(g, foes(g,c))));
stone('Temps', (g,c) => { const x = pick(g, hand(g,c)); if (x) g.summon(c.p, x, freeLane(g, c.p)); });
stone('Âme', (g,c) => b(g, foes(g,c), -1));
const spell = (n, fn) => E('t:' + n, skill(fn));
spell('Sort Boréal (Métamorphose)', (g,c,i) => { const x = pick(g, g.side(c.p, i).filter(y => !y.tok)); if (x) { const k = g.cost(x) + 1, n = g.anyId(d => d.cost === k); if (n) g.become(x, n); } });
spell('Sort Boréal (Rappel)', (g,c,i) => { if (g.bounce(weakest(g, g.side(c.p, i)))) g.addEnergy(c.p, 2); });
spell('Sort Boréal (Omnipotence)', (g,c,i) => { g.changePlace(i); b(g, g.side(c.p, i), 1); });
const ritual = (g,p) => g.s.players[p].rites = (g.s.players[p].rites || 0) + 1;
const summonEternatus = (g,c,i) => { const pl = me(g,c), x = hand(g,c).concat(deck(g,c)).find(y => y.id === id('Éthernatos')); if (x && (pl.rites || 0) >= 3) g.summon(c.p, x, i); };
spell('Rituel d\'Éthernatos 1', (g,c,i) => { if (g.destroy(weakest(g, g.side(c.p, i)))) ritual(g, c.p); else ritual(g, c.p); g.give(c.p, 'Rituel d\'Éthernatos 2'); });
spell('Rituel d\'Éthernatos 2', (g,c,i) => { ritual(g, c.p); const x = strongest(g, g.side(1 - c.p, i)); let n = 0; if (x) { n = 3; g.boost(x, -3); } hand(g,c).concat(deck(g,c)).filter(y => y.id === id('Éthernatos')).forEach(y => g.boost(y, n)); g.give(c.p, 'Rituel d\'Éthernatos 3'); });
spell('Rituel d\'Éthernatos 3', (g,c,i) => { ritual(g, c.p); summonEternatus(g,c,i); });
spell('Outil Escroco (Grappin)', (g,c,i) => { const x = pick(g, g.board(c.p).filter(y => y.lane !== i)); if (x) g.move(x, i); });
spell('Outil Escroco (Gantelets)', (g,c,i) => g.boost(pick(g, g.side(c.p, i)), 2));

globalThis.EFFECTS = EFFECTS;
globalThis.FXLIB = {E, id, me, them, hand, deck, ohand, odeck, top, mates, foes, allies, enemies, b, self, pick, some, txt, movable, here, others, elsewhere,
  otherAllies, mine, theirs, foePlayedHere, byU, lastMine, dearest, cheapest, strongest, weakest, discardSome, destroyAll, freeLane, full, bothFull, led,
  behind, alone, next, nextHere, onPlayMine, onPlayHere, onPlayAny, onFoeHere, aura, ally, allyHere, foeHere, cont, arr, end, act, skill, goal, cost,
  paradox, horde, rocks, GEMS};
})();
