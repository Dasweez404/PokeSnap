// node tests/test.js [nombre de parties]
const assert = require('assert');
for (const f of ['data', 'specs', 'talents', 'balance', 'rules', 'engine', 'bot', 'trainers', 'league']) require(`../js/${f}.js`);
const {CARDS, LOCS, Game, Bot, LeagueRules} = PT;
const DECK = 12;
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

assert.strictEqual(Object.keys(CARDS).length, DEX.length);
for (const c of Object.values(CARDS)) {
  assert(c.cost >= 1 && c.cost <= 6 && c.power >= 0, c.name);
  assert(!/undefined|NaN/.test(JSON.stringify(PT.textOf(c.id))), c.name);
}
for (let i = 0; i < 200; i++) assert.strictEqual(new Set(Bot.buildDeck(rnd)).size, DECK);

// chaque dresseur : ses Pokémon existent et se retrouvent dans son deck de 12
require('../js/trainers.js');
for (const t of Object.values(Trainers.LIST)) {
  assert.strictEqual(t.team.length, t.names.length, `${t.name} : Pokémon inconnu dans ${t.names}`);
  const d = Bot.buildDeck(rnd, {core:t.team, type:t.type});
  assert.strictEqual(new Set(d).size, DECK, t.name);
  assert(t.team.slice(0, DECK).every(id => d.includes(id)), `${t.name} : équipe absente du deck`);
}

// les PC montent et descendent sans détruire ; la destruction est un effet à part
{
  const g = Game.create([Bot.buildDeck(rnd), Bot.buildDeck(rnd)], 3);
  g.s.lanes.forEach(l => { l.open = false; });
  const c = g.make(150, 0); g.place(c, 0, 0);
  g.boost(c, -99);
  assert(c.lane === 0 && g.power(c) < 0 && !g.s.players[0].lost, 'perdre des PC ne détruit pas');
  g.boost(c, 200); assert(g.power(c) > 0);
  assert(g.destroy(c) && c.lane === -1 && g.s.players[0].lost === 1, 'destruction explicite');
  const d = g.make(354, 0); g.s.players[0].hand.push(d);
  assert(g.discard(d) && d.lane >= 0 && g.s.players[0].tossed === 1, 'Branette défaussée revient en jeu');
}

// chaque carte doit pouvoir être jouée, méga-évoluée, déplacée, défaussée et détruite sans erreur, dans chaque lieu
const ids = Object.keys(CARDS).map(Number);
ids.forEach((id, n) => {
  const g = Game.create([[id, ...Bot.buildDeck(rnd).slice(1)], Bot.buildDeck(rnd)], n + 1);
  g.s.lanes.forEach((l, i) => { l.open = true; l.loc = (n + i) % LOCS.length; });
  for (let t = 0; t < 3; t++) g.endTurn([Bot.enumerate(g, 0, 30).at(-1) && {plays:Bot.enumerate(g, 0, 30).at(-1)}, {plays:Bot.enumerate(g, 1, 30).at(-1)}]);
  const c = g.make(id, 0);
  const lane = [0, 1, 2].find(i => !g.full(0, i));
  if (lane === undefined) return;
  g.s.players[0].hand.push(c); g.s.players[0].energy = 9;
  g.playCard(0, c.u, lane);
  if (CARDS[id].megas.length) g.megaEvolve(0, {u:c.u, i:0});
  assert(Number.isFinite(g.power(c)), CARDS[id].name);
  g.boost(c, -3); g.push(c); g.destroy(c);
  const x = g.make(id, 1); if (g.s.players[1].hand.length < 7) { g.s.players[1].hand.push(x); g.discard(x); }
  g.endTurn([{}, {}]);
  for (let p = 0; p < 2; p++) for (let i = 0; i < 3; i++) {
    assert(g.side(p, i).length <= g.cap(i), 'capacité ' + CARDS[id].name);
    for (const y of g.side(p, i)) assert(y.lane === i && y.p === p && Number.isFinite(g.power(y)), CARDS[id].name);
  }
  const all = [0,1].flatMap(p => [...g.board(p), ...g.s.players[p].hand, ...g.s.players[p].det, ...g.s.players[p].disc, ...g.s.players[p].deck].map(y => y.u));
  assert(new Set(all).size === all.length, 'carte en double : ' + CARDS[id].name);
});

// invocations : chacun fait venir ce qu'il annonce, un invoqué n'a pas de talent et ne se copie pas en main
for (const [id, names] of [[31, ['Nidoran♀']], [416, ['Apitrini', 'Apitrini']], [870, ['Soldat', 'Soldat']], [977, ['Nigirigon']], [486, null]]) {
  const g = Game.create([Bot.buildDeck(rnd), Bot.buildDeck(rnd)], id);
  g.s.lanes.forEach(l => { l.open = true; l.loc = LOCS.findIndex(x => x.name === 'Bourg Palette'); l.cards = [[], []]; });
  const c = g.make(id, 0); g.s.players[0].hand.push(c); g.s.players[0].energy = 9;
  g.playCard(0, c.u, 1);
  const called = g.board(0).filter(x => x !== c);
  if (names) assert.deepStrictEqual(called.map(x => g.name(x)), names, CARDS[id].name);
  else assert(called.length === 1 && ['Regirock', 'Regice', 'Registeel'].includes(g.name(called[0])) && called[0].lane !== 1, 'titan ailleurs');
  for (const x of called.filter(x => x.tok)) assert(!g.ability(x).list.length && g.cost(x) === 1 && Number.isFinite(g.power(x)), 'invoqué sans talent');
}

// détail des PC : sur des parties au hasard, les lignes retombent toujours sur le total affiché
for (let n = 0; n < 150; n++) {
  const g = Game.create([Bot.buildDeck(rnd).map(id => rnd() < .3 ? {id, lv:2} : id), Bot.buildDeck(rnd)], 500 + n);
  while (!g.s.over) {
    const moves = p => { const m = Bot.enumerate(g, p, 40); return {plays:m[Math.floor(rnd() * m.length)]}; };
    g.endTurn([moves(0), moves(1)]);
    for (let p = 0; p < 2; p++) for (const c of [...g.board(p), ...g.s.players[p].hand]) {
      const sum = g.explain(c).reduce((s, r) => s + r[1], 0);
      assert.strictEqual(sum, c.lane < 0 ? g.base(c) + c.mod + (c.mega ? PT.MEGA_BONUS : 0) : g.power(c), `détail de ${g.name(c)}`);
    }
  }
}

// la Ligue : neuf parcours dont tous les dresseurs existent, un deck de départ valable, des vies et des récompenses
for (const R of LeagueRules.REGIONS) {
  for (const s of R.road) assert(Trainers.LIST[s.id], `${R.name} : dresseur inconnu ${s.id}`);
  for (const starter of R.starters) {
    const run = LeagueRules.newRun(R.name, starter, rnd);
    assert(run.deck.length === DECK && new Set(run.deck.map(e => e.id)).size === DECK && run.deck.every(e => CARDS[e.id]), R.name + ' : deck de départ');
    for (run.stage = 1; run.stage < R.road.length; run.stage++) {
      const o = LeagueRules.offers(run, rnd);
      assert(new Set(o).size === 3 && o.every(id => CARDS[id] && !run.deck.some(e => e.id === id)), `${R.name} : offres au duel ${run.stage}`);
      assert(LeagueRules.foeDeck(run, rnd).length === DECK, R.name + ' : deck adverse');
    }
  }
}
{
  const run = LeagueRules.newRun('Sinnoh', 389, rnd), end = w => { run.match = {}; LeagueRules.settle(run, w, rnd); };
  end(1); assert(run.lives === 2 && run.stage === 0, 'une défaite coûte une vie');
  end(-1); assert(run.lives === 2 && run.stage === 0, 'un nul se rejoue');
  for (let i = 0; i < 4; i++) { end(0); run.reward = null; }
  assert(run.lives === 3 && run.stage === 4, 'une vie rendue à mi-parcours');
  end(1); end(1); end(1); assert(run.over === 'lost', 'plus de vies : aventure finie');
}

// parties complètes : bot expert contre coups aléatoires
const N = +process.argv[2] || 100;
let wins = 0, draws = 0, ms = 0, turns = 0, megas = 0;
for (let n = 0; n < N; n++) {
  const g = Game.create([Bot.buildDeck(rnd), Bot.buildDeck(rnd)], 1000 + n);
  while (!g.s.over) {
    const moves = Bot.enumerate(g.clone(n + 5), 0);
    const spent = m => m.reduce((s, x) => s + g.cost(g.s.players[0].hand.find(c => c.u === x.u)), 0);
    const max = Math.max(...moves.map(spent));
    const best = moves.filter(m => spent(m) === max);
    const human = {plays:best[Math.floor(rnd() * best.length)]};
    const t = performance.now();
    const bot = Bot.plan(g, 1);
    ms += performance.now() - t; turns++;
    g.endTurn([human, bot]);
  }
  wins += g.s.winner === 1; draws += g.s.winner === -1; megas += g.s.players[1].mega;
}
console.log(`OK — ${ids.length} cartes. Bot vs hasard : ${wins}/${N} gagnées, ${draws} nulles, méga utilisée ${megas} fois, ${(ms / turns).toFixed(0)} ms par tour.`);
assert(wins / N > .7, 'le bot devrait dominer un joueur aléatoire');
