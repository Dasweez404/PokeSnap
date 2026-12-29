// Équilibrage par simulation : des milliers de parties bot contre bot mesurent le taux de
// victoire de chaque carte quand elle est piochée, puis ses PC sont corrigés vers 50 %.
// Usage : node tools/balance.js [itérations] [parties par itération]
// Écrit js/balance.js (globalThis.PT_ADJ).
const {Worker, isMainThread, parentPort, workerData} = require('worker_threads');
const fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..');

if (!isMainThread) {
  const {adj, from, to, salt} = workerData;
  globalThis.PT_ADJ = adj;
  for (const f of ['data', 'specs', 'talents', 'rules', 'engine', 'bot']) require(path.join(root, 'js', f + '.js'));
  const {Game, Bot} = PT;
  const seen = {};
  for (let n = from; n < to; n++) {
    let seed = (salt * 7919 + n * 104729) % 2147483646 + 1;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    Math.random = rnd;
    const g = Game.create([Bot.buildDeck(rnd), Bot.buildDeck(rnd)], salt * 100000 + n + 1);
    const held = [new Set(), new Set()];
    const note = () => g.s.players.forEach((pl, p) => pl.hand.forEach(c => held[p].add(c.id)));
    while (!g.s.over) {
      note();
      g.endTurn([Bot.plan(g, 0, 'normal'), Bot.plan(g, 1, 'normal')]);
    }
    for (const p of [0, 1]) for (const id of held[p]) {
      const s = seen[id] ||= [0, 0];
      s[0]++;
      s[1] += g.s.winner === p ? 1 : g.s.winner === -1 ? .5 : 0;
    }
  }
  parentPort.postMessage(seen);
} else {
  const file = path.join(root, 'js', 'balance.js');
  const ITER = +process.argv[2] || 8, GAMES = +process.argv[3] || 16000, CPUS = os.cpus().length;
  let adj = {};
  if (fs.existsSync(file)) { require(file); adj = {...globalThis.PT_ADJ}; }

  const run = salt => Promise.all(Array.from({length:CPUS}, (_, w) => new Promise((ok, fail) => {
    const size = Math.ceil(GAMES / CPUS);
    const worker = new Worker(__filename, {workerData:{adj, from:w * size, to:Math.min(GAMES, (w + 1) * size), salt}});
    worker.on('message', ok).on('error', fail);
  }))).then(parts => {
    const all = {};
    for (const part of parts) for (const [id, [n, w]] of Object.entries(part)) { const s = all[id] ||= [0, 0]; s[0] += n; s[1] += w; }
    return all;
  });

  (async () => {
    for (let it = 1; it <= ITER; it++) {
      const stats = await run(it + Object.keys(adj).length);
      const rates = Object.entries(stats).map(([id, [n, w]]) => ({id, n, wr:w / n}));
      const off = d => rates.filter(r => Math.abs(r.wr - .5) > d).length;
      const sd = Math.sqrt(rates.reduce((s, r) => s + (r.wr - .5) ** 2, 0) / rates.length);
      console.log(`itération ${it} : écart type ${(sd * 100).toFixed(1)} pts, hors 45–55 % : ${off(.05)}, hors 40–60 % : ${off(.1)} (≈${Math.round(GAMES * 17 / rates.length)} parties par carte)`);
      // pas de plus en plus prudent ; on ne touche pas aux cartes déjà dans la marge
      const step = it <= ITER / 2 ? 22 : 14;
      for (const r of rates) {
        const d = Math.max(-2, Math.min(2, Math.round((.5 - r.wr) * step)));
        if (d) adj[r.id] = Math.max(-8, Math.min(8, (adj[r.id] || 0) + d));
        if (!adj[r.id]) delete adj[r.id];
      }
      fs.writeFileSync(file, '// Correction de PC par carte, générée par tools/balance.js (ne pas modifier à la main).\n'
        + `globalThis.PT_ADJ = ${JSON.stringify(adj)};\n`);
    }
    // bilan sur des parties neuves
    const stats = await run(999);
    const rates = Object.entries(stats).map(([id, [n, w]]) => ({id:+id, n, wr:w / n})).sort((a, b) => b.wr - a.wr);
    for (const f of ['data', 'specs', 'talents', 'rules']) require(path.join(root, 'js', f + '.js'));
    const show = r => `  ${(r.wr * 100).toFixed(0)} %  ${r.id} ${PT.CARDS[r.id].name} (coût ${PT.CARDS[r.id].cost}, ${PT.CARDS[r.id].power} PC)  ${PT.textOf(r.id).map(t => t.text).join(' ')}`;
    const sd = Math.sqrt(rates.reduce((s, r) => s + (r.wr - .5) ** 2, 0) / rates.length);
    console.log(`bilan : écart type ${(sd * 100).toFixed(1)} pts, hors 45–55 % : ${rates.filter(r => Math.abs(r.wr - .5) > .05).length}, hors 40–60 % : ${rates.filter(r => Math.abs(r.wr - .5) > .1).length}, sur ${rates.length} cartes`);
    console.log('les plus fortes :'); rates.slice(0, 25).forEach(r => console.log(show(r)));
    console.log('les plus faibles :'); rates.slice(-25).forEach(r => console.log(show(r)));
  })();
}
