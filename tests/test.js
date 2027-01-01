// node tests/test.js [nombre de parties]
const assert = require('assert');
for (const f of ['data', 'specs', 'talents', 'balance', 'rules', 'engine', 'bot', 'trainers', 'league', 'daily']) require(`../js/${f}.js`);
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

// chaque Pokémon a son effet à lui : mêmes déclencheurs, actions, cibles et conditions = doublon, quels que soient les chiffres
{
  const names = new Map(), effects = new Map();
  const talent = id => SPECS.match(new RegExp('^' + id + '\\|([^|]*)\\|', 'm'))[1];
  for (const c of Object.values(CARDS)) {
    const key = PT.A[c.id].list.map(q => [q.when, q.verb, q.per, q.target, q.cond].join(' ')).sort().join(';');
    for (const [seen, k, what] of [[effects, key, 'même effet'], [names, talent(c.id), 'même nom de talent']]) {
      assert(!seen.has(k), `${what} : ${seen.get(k)} et ${c.name}`);
      seen.set(k, c.name);
    }
  }
}

// chaque dresseur : ses Pokémon existent et se retrouvent dans son deck de 12
require('../js/trainers.js');
for (const t of Object.values(Trainers.LIST)) {
  assert.strictEqual(t.team.length, t.names.length, `${t.name} : Pokémon inconnu dans ${t.names}`);
  const d = Bot.buildDeck(rnd, {core:t.team, type:t.type});
  assert.strictEqual(new Set(d).size, DECK, t.name);
  assert(t.team.slice(0, DECK).every(id => d.includes(id)), `${t.name} : équipe absente du deck`);
}

// doubler, rejouer, amplifier, préparer la pioche ou la prochaine carte
{
  const open = () => {
    const g = Game.create([Bot.buildDeck(rnd), Bot.buildDeck(rnd)], 11);
    const plain = LOCS.findIndex(l => l.name === 'Bourg Palette');
    g.s.lanes.forEach(l => Object.assign(l, {open:true, loc:plain, cards:[[], []]}));
    g.s.players.forEach(pl => Object.assign(pl, {hand:[], deck:[], energy:30}));
    return g;
  };
  const on = (g, id, lane = 0, p = 0) => { const c = g.make(id, p); g.place(c, p, lane); return c; };
  const play = (g, id, lane = 0, p = 0) => { const c = g.make(id, p); g.s.players[p].hand.push(c); g.s.players[p].energy = 30; assert(g.playCard(p, c.u, lane), CARDS[id].name); return c; };
  const PLAIN = 292;                                   // Munja : talent sans effet sur les autres

  let g = open(); const a = on(g, PLAIN), sum = g.power(a);
  on(g, 484); const pair = g.power(a) + g.power(g.side(0, 0)[1]);
  assert.strictEqual(g.total(0, 0), 2 * pair, 'Palkia double le lieu');
  on(g, 849); assert.strictEqual(g.total(0, 0), 4 * (pair + g.power(g.side(0, 0)[2])), 'amplifié, il le quadruple');
  assert.strictEqual(g.times(1, 0), 1); assert(sum >= 0);

  g = open(); on(g, 889); const ally = on(g, PLAIN), before = g.power(ally);      // Zamazenta : +1 aux alliés ici
  on(g, 462); assert.strictEqual(g.power(ally), before + 1, 'Magnézone double un effet continu');
  assert.strictEqual(g.explain(ally).reduce((s, r) => s + r[1], 0), g.power(ally), 'le détail suit');

  g = open(); g.s.players[0].deck = [g.make(PLAIN, 0), g.make(PLAIN, 0)];
  play(g, 225); assert.deepStrictEqual(g.s.players[0].deck.map(c => c.mod), [1, 1], '+1 à toute la pioche');
  play(g, 201, 1); assert.deepStrictEqual(g.s.players[0].deck.map(c => c.mod), [1, 4], '+3 à la carte du dessus');

  g = open(); on(g, 715); g.s.players[0].deck = [g.make(PLAIN, 0)];
  play(g, 225); assert.strictEqual(g.s.players[0].deck[0].mod, 2, 'Bruyverne fait résonner l\'arrivée');

  g = open(); g.s.players[0].deck = [g.make(PLAIN, 0)]; on(g, 225); play(g, 483);
  assert.strictEqual(g.s.players[0].deck[0].mod, 1, 'Dialga rejoue les arrivées des alliés');

  g = open(); play(g, 959); const boosted = play(g, PLAIN, 1);
  assert.strictEqual(boosted.mod, 3, 'Forgelina prépare la suivante'); assert(!g.s.players[0].prep);
  play(g, 474, 2); const twice = play(g, PLAIN, 0); assert.strictEqual(g.power(twice), 2 * g.base(twice), 'Porygon-Z double la suivante');

  g = open(); const lev = g.make(212, 0); g.shift(lev, 4); g.s.players[0].hand.push(lev); g.playCard(0, lev.u, 0);
  assert.strictEqual(g.power(lev), 2 * (g.base(lev) + 4), 'Cizayox double ses PC');

  g = open(); g.s.players[0].deck = [g.make(PLAIN, 0)]; play(g, 229);
  assert.strictEqual(g.side(0, 0).length, 2); assert.strictEqual(g.s.players[0].deck.length, 0, 'Démolosse appelle la carte du dessus');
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

// le draft : un avantage, huit cartes, puis douze, puis des améliorations qui agissent vraiment
const {AUGS, PERKS} = PT;
assert(Object.keys(AUGS).length >= 24 && Object.keys(PERKS).length === 14, 'améliorations et avantages');
for (const R of LeagueRules.REGIONS) {
  const run = LeagueRules.newDraft(R.name, R.starters[0], rnd);
  assert(run.perks.length === 3 && run.perks.every(k => PERKS[k]), R.name + ' : trois avantages');
  LeagueRules.choosePerk(run, run.perks[0]); assert(run.perk && !run.perks, 'avantage choisi');
  while (run.draft) {
    const o = run.draft.offers;
    assert(o.length === 3 && new Set(o.map(x => x.id)).size === 3 && o.every(x => !x.aug && !run.deck.some(e => e.id === x.id)), R.name + ' : offres du draft');
    LeagueRules.draftPick(run, Math.floor(rnd() * 3), rnd);
  }
  assert(run.deck.length === 8 && LeagueRules.START === 8, R.name + ' : deck drafté');
  while (run.deck.length < DECK) {
    run.match = {}; LeagueRules.settle(run, 0, rnd);
    assert(run.reward.grow && !run.reward.enchant, 'récompense d\'agrandissement');
    LeagueRules.capture(run, run.reward.offers[0]);
  }
  assert(new Set(run.deck.map(e => e.id)).size === DECK, R.name + ' : deck complété');
  run.stage = R.road.length - 1;
  assert(LeagueRules.foeDeck(run, rnd).filter(e => e.aug).length === 4, 'améliorations adverses en fin de Ligue');
  run.stage = 0; run.match = {}; LeagueRules.settle(run, 0, rnd);
  assert(new Set(run.reward.enchant).size === 3, 'trois améliorations proposées');
  const key = run.reward.enchant[0], target = LeagueRules.canEnchant(run, key)[0].id;
  LeagueRules.enchant(run, key, target); assert(run.deck.find(e => e.id === target).aug === key && !run.reward, 'amélioration posée');
}
{
  const augKeys = Object.keys(AUGS), perkKeys = Object.keys(PERKS), used = new Set();
  for (let n = 0; n < 400; n++) {             // parties entières : rien ne casse, le détail des PC tombe juste
    const deck = side => {
      const d = Bot.buildDeck(rnd).map(id => { const ok = augKeys.filter(k => AUGS[k].ok(CARDS[id])); return {id, aug:ok[Math.floor(rnd() * ok.length)]}; });
      d.perk = perkKeys[(n * 2 + side) % perkKeys.length];
      return d;
    };
    const g = Game.create([deck(0), deck(1)], 900 + n);
    while (!g.s.over) {
      const plan = p => {
        const m = Bot.enumerate(g, p, 40);
        const moves = g.board(p).filter(c => c.aug === 'mobile').map(c => ({u:c.u, lane:Math.floor(rnd() * 3)}));
        return {plays:m[Math.floor(rnd() * m.length)], moves};
      };
      g.endTurn([plan(0), plan(1)]);
      for (let p = 0; p < 2; p++) {
        for (const c of [...g.board(p), ...g.s.players[p].hand]) {
          used.add(c.aug);
          assert.strictEqual(g.explain(c).reduce((s, r) => s + r[1], 0), c.lane < 0 ? g.base(c) + c.mod + (c.mega ? PT.MEGA_BONUS : 0) : g.power(c), `détail avec ${c.aug} / ${g.s.players[p].perk}`);
          assert(g.cost(c) >= 0, 'coût négatif');
        }
        for (let i = 0; i < 3; i++) assert(g.side(p, i).length <= 5 && g.side(p, i).every(c => c.lane === i), `lieux avec ${g.s.players[p].perk}`);
        assert(g.s.players[p].hand.length <= 7, 'main trop grande');
      }
    }
  }
  // une par une
  {
    const d = Bot.buildDeck(rnd).map(id => ({id, aug:'pow2'})), g = Game.create([d, d], 5);
    assert([...g.s.players[0].deck, ...g.s.players[0].hand].every(c => c.aug === 'pow2'), 'l\'amélioration suit la carte en duel');
  }
  const ids = () => Bot.buildDeck(rnd);
  const table = perk => {
    const mine = ids(); if (perk) mine.perk = perk;
    const g = Game.create([mine, ids()], 7);
    g.s.lanes.forEach(l => { l.open = true; l.loc = LOCS.findIndex(x => x.name === 'Bourg Palette'); l.cards = [[], []]; });
    g.s.turn = 1; g.s.players[0].energy = 9; g.s.players[0].hand = [];
    return g;
  };
  const give = (g, aug, id = 292) => { const c = g.make(id, 0, 0, aug); g.s.players[0].hand.push(c); return c; };
  const d = CARDS[292];
  let g = table();
  assert(g.cost(give(g, 'cost1', 6)) === CARDS[6].cost - 1 && g.cost(give(g, 'cost2', 6)) === CARDS[6].cost - 2, 'Léger, Poids Plume');
  assert(g.base(give(g, 'pow2')) === d.power + 2 && g.base(give(g, 'pow3')) === d.power + 3, 'Vigueur, Colosse');
  const sur = give(g, 'surplus'); g.boost(sur, 1); assert(sur.mod === 2, 'Surcroissance');
  const dancer = give(g, 'dancer'); g.playCard(0, dancer.u, 0); g.move(dancer, 1); assert(dancer.mod === 3, 'Élan');
  const agile = give(g, 'mobile'); g.playCard(0, agile.u, 0); assert(g.canMove(agile, 2), 'Agile');
  const phoenix = give(g, 'phenix'); g.playCard(0, phoenix.u, 0); g.destroy(phoenix); assert(phoenix.lane > 0 && phoenix.mod === 2, 'Phénix');
  const back = give(g, 'boomerang'); g.playCard(0, back.u, 2); g.destroy(back); assert(g.s.players[0].hand.includes(back), 'Boomerang');
  g = table('petits'); assert(g.cost(give(g)) === Math.max(0, d.cost - 1) && g.base(give(g)) === d.power + 2, 'Petits mais Costauds');
  g = table('duo'); const one = give(g), two = give(g); g.playCard(0, one.u, 0); g.playCard(0, two.u, 0); assert(two.mod === 3, 'Duo de Choc');
  g = table('vents'); const fly = give(g); g.playCard(0, fly.u, 0); g.move(fly, 1); assert(fly.mod === 2, 'Vents Porteurs');
  g = table('sac'); g.startTurn(); const ball = g.s.players[0].hand.find(c => c.tok === 'ball');
  assert(ball && g.cost(ball) === 0 && !g.canPlay(0, ball, 0), 'Poké Ball sans allié');
  const friend = give(g); g.playCard(0, friend.u, 0); g.playCard(0, ball.u, 0); assert(friend.mod === 1 && g.side(0, 0).length === 1, 'Poké Ball fusionne');
  g = table('centrale'); g.s.turn = 2; g.startTurn(); assert(g.s.players[0].energy === 4, 'Centrale Électrique');
}

// le défi du jour : le même pour tous, quel que soit le jeu du joueur
{
  const D = PT.DailyRules;
  for (let n = 1; n <= 60; n++) {
    const day = `2027-${String(1 + (n % 12)).padStart(2, '0')}-${String(1 + (n % 28)).padStart(2, '0')}`, c = D.challenge(day);
    assert.deepStrictEqual(c, D.challenge(day), 'défi reproductible');
    assert(c.perks.length === 3 && c.augs.length === 3 && c.rounds.length === D.PICKS && c.rounds.every(r => r.length === 3), day + ' : tirages');
    assert(new Set(c.rounds.flat()).size === 3 * D.PICKS && c.foe.length === DECK, day + ' : cartes');
    const play = pick => {
      const deck = D.myDeck({picks:c.rounds.map(r => r[pick]), perk:c.perks[pick], aug:null});
      return Game.create([deck, c.foe.map(e => ({...e}))], c.seed);
    };
    const a = play(0), b = play(2);
    assert.deepStrictEqual(a.s.lanes.map(l => l.loc), b.s.lanes.map(l => l.loc), day + ' : mêmes lieux');
    assert.deepStrictEqual(a.s.players[1].hand.map(x => x.id), b.s.players[1].hand.map(x => x.id), day + ' : même adversaire');
  }
  assert.notDeepStrictEqual(D.challenge('2027-01-01').rounds, D.challenge('2027-01-02').rounds, 'un défi par jour');
  assert(D.streak({'2027-01-01':1, '2026-12-31':1}, '2027-01-01') === 2 && D.streak({'2026-12-31':1}, '2027-01-01') === 1, 'série');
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
