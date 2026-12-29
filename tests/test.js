// node tests/test.js [nombre de parties]
const assert = require('assert');
for (const f of ['data', 'specs', 'talents', 'rules', 'engine', 'bot']) require(`../js/${f}.js`);
const {CARDS, LOCS, Game, Bot} = PT;
const DECK = 12;
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

assert.strictEqual(Object.keys(CARDS).length, DEX.length);
for (const c of Object.values(CARDS)) {
  assert(c.cost >= 1 && c.cost <= 6 && c.power >= 0, c.name);
  assert(!/undefined|NaN/.test(JSON.stringify(PT.textOf(c.id))), c.name);
}
for (let i = 0; i < 200; i++) assert.strictEqual(new Set(Bot.buildDeck(rnd)).size, DECK);

// chaque carte doit pouvoir être jouée, méga-évoluée et mise K.O. sans erreur, dans chaque lieu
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
  g.ko(c);
  for (let i = 0; i < 3; i++) assert(g.side(0, i).length <= g.cap(i), 'capacité');
});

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
