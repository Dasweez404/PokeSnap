// Bot : simule chaque combinaison jouable sur une copie de la partie et garde la meilleure.
// Il ne lit ni la main, ni le deck, ni les coups en attente de l'adversaire.
(() => {
'use strict';
const {CARDS, Game} = PT;

// Toutes les combinaisons (cartes + lieux) payables avec l'énergie du tour.
function enumerate(g, p, limit = 900) {
  const pl = g.s.players[p], out = [[]];
  const walk = (start, energy, plays, used) => {
    if (plays.length >= 4 && out.length > limit * 4) return;
    for (let k = start; k < pl.hand.length; k++) {
      const c = pl.hand[k], cost = g.cost(c);
      if (cost > energy) continue;
      for (let i = 0; i < 3; i++) {
        if (!g.canPlay(p, c, i, used[i], plays.length)) continue;
        const next = [...plays, {u:c.u, lane:i}], room = g.ability(c).skill ? 0 : 1;
        out.push(next);
        used[i] += room; walk(k + 1, energy - cost, next, used); used[i] -= room;
      }
    }
  };
  walk(0, pl.energy, [], [0, 0, 0]);
  if (out.length > limit) return [[], ...g.shuffle(out.slice(1)).slice(0, limit)];
  return out;
}

// Probabilité estimée de gagner au moins 2 lieux, plus la valeur gardée pour la suite.
// La position évaluée ne contient pas encore les cartes adverses de ce tour (jeu simultané).
function evaluate(g, p) {
  const left = g.s.max - g.s.turn;                       // tours après celui-ci
  let coming = 0;                                         // énergie que l'adversaire peut encore dépenser
  for (let t = g.s.turn; t <= g.s.max; t++) coming += t;
  let points = 0;
  // PC que les talents « à répétition » devraient encore ajouter
  const later = (q, i) => left ? g.side(q, i).reduce((s, c) => s + g.card(c).growth, 0) * left * .7 : 0;
  const pr = [0,1,2].map(i => {
    const sense = g.sense(i), raw = g.total(p, i) - g.total(1 - p, i) + later(p, i) - later(1 - p, i), diff = raw * sense;
    points += raw;
    const room = g.cap(i) - g.side(1 - p, i).length;
    const threat = room > 0 && sense > 0 ? Math.min(coming * .75, room * 7) : 0;
    return 1 / (1 + Math.exp(-(diff - threat) / (1.5 + threat * .5)));
  });
  const [a, b, c] = pr;
  const win = a*b + a*c + b*c - 2*a*b*c;
  const hand = g.s.players[p].hand.reduce((s, x) => s + g.base(x) + x.mod, 0);
  const slots = [0,1,2].reduce((s, i) => s + g.cap(i) - g.side(p, i).length, 0);
  // ce qui est mis de côté : bonus dans le deck (s'il reste des pioches) et pour la prochaine carte
  const me = g.s.players[p];
  const stored = !left || !me.deck.length ? 0 : me.deck.reduce((s, x) => s + x.mod, 0) * Math.min(1, left / me.deck.length) * .6
    + (me.prep || []).reduce((s, w) => s + (w.n || 4), 0) * .6;
  return win * 100 + points * (left ? .6 : .05) + (left ? hand * .08 + slots * .4 + me.next + stored : 0);
}

function megaOptions(g, p, plays) {
  if (g.s.players[p].mega) return [null];
  const later = g.s.turn < g.s.max;
  const cards = g.board(p).concat(plays.map(m => g.s.players[p].hand.find(c => c.u === m.u)));
  const opts = [null];
  for (const c of cards) g.card(c).megas.forEach((_, i) => opts.push({u:c.u, i, keepCost:later ? (g.s.max - g.s.turn) * 1.5 : 0}));
  return opts;
}

// level : 'facile' | 'normal' | 'expert'
function plan(g, p, level = 'expert') {
  const seed = Math.floor(Math.random() * 2 ** 31);   // ne pas « deviner » le hasard réel
  const root = g.clone(seed);
  root.s.sim = true;
  for (const pl of root.s.players) root.shuffle(pl.deck);   // ne pas connaître la prochaine carte
  const simulate = (plays, mega, extra = {}) => {
    const sim = root.clone(), mine = {plays, mega, ...extra};
    sim.endTurn(p ? [{}, mine] : [mine, {}], [p, 1 - p]);
    return evaluate(sim, p) - (mega?.keepCost || 0);
  };
  const scored = enumerate(root, p, level === 'expert' ? 900 : 250)
    .map(plays => ({plays, mega:null, score:simulate(plays, null)}))
    .sort((a, b) => b.score - a.score);
  if (level === 'facile') return scored[Math.floor(Math.random() * Math.min(6, scored.length))];
  let best = scored[0];
  for (const cand of scored.slice(0, level === 'expert' ? 25 : 8)) {
    for (const mega of megaOptions(root, p, cand.plays)) {
      if (!mega) continue;
      const score = simulate(cand.plays, mega);
      if (score > best.score) best = {plays:cand.plays, mega, score};
    }
  }
  // activations et déplacements : on les ajoute un par un tant qu'ils améliorent le tour
  const acts = [], moves = [];
  for (const c of root.board(p)) {
    if (root.canActivate(c)) {
      const score = simulate(best.plays, best.mega, {acts:[...acts, c.u], moves});
      if (score > best.score) { acts.push(c.u); best = {...best, score}; }
    }
    let to = null;
    for (const i of [0,1,2].filter(i => root.canMove(c, i))) {
      const score = simulate(best.plays, best.mega, {acts, moves:[...moves, {u:c.u, lane:i}]});
      if (score > best.score) { to = i; best = {...best, score}; }
    }
    if (to !== null) moves.push({u:c.u, lane:to});
  }
  return {...best, acts, moves};
}

// Stratégies qui ne tiennent pas à un type : cartes dont les talents se répondent
const PLANS = {
  destruction:/détrui|destruction/i,
  defausse:/défauss/i,
  mouvement:/déplac|autre lieu|autre emplacement|décale/i,
};
const fits = (c, plan) => PT.textOf(c.id).some(l => plan.test(l.text));

// Deck de 12 : une bonne courbe, une idée directrice (un type ou une stratégie) et deux méga-évolutions possibles.
// `core` : des cartes imposées (les Pokémon d'un dresseur), complétées autour de son `type`.
function buildDeck(rand = Math.random, {core = [], type = 0} = {}) {
  const all = Object.values(CARDS);
  const pick = a => a[Math.floor(rand() * a.length)];
  const theme = type || pick(Object.keys(PT.TYPES).map(Number));
  const plan = !type && rand() < .25 ? pick(Object.values(PLANS)) : null;
  const deck = [...new Set(core)].slice(0, 12);
  const add = list => { if (deck.length >= 12) return false; const f = list.filter(c => !deck.includes(c.id)); if (f.length) deck.push(pick(f).id); return f.length > 0; };
  const themed = pool => pool.filter(c => plan ? fits(c, plan) : c.types.includes(theme));
  // les deux méga-évolutions se trouvent à des coûts variables, pour laisser toutes les cartes sortir
  const spots = [2, 3, 4, 5, 6];
  for (let i = deck.filter(id => CARDS[id].megas.length).length; i < 2; i++) {
    const cost = spots.splice(Math.floor(rand() * spots.length), 1)[0];
    add(all.filter(c => c.cost === cost && c.megas.length));
  }
  const curve = {1:2, 2:3, 3:3, 4:2, 5:1, 6:1};
  for (const [cost, n] of Object.entries(curve)) {
    for (let have = deck.filter(id => CARDS[id].cost === +cost).length; have < n && deck.length < 12; have++) {
      const pool = all.filter(c => c.cost === +cost);
      if (!(rand() < (core.length ? .8 : .65) && add(themed(pool)))) add(pool);
    }
  }
  while (deck.length < 12) { const cheap = all.filter(c => c.cost <= 3); if (!(rand() < .65 && add(themed(cheap)))) add(cheap); }
  return deck;
}

// Deck demandé par le joueur : un maximum de cartes du thème, en suivant la courbe tant que le thème le permet.
function themeDeck(test, rand = Math.random, curve = {1:2, 2:3, 3:3, 4:2, 5:1, 6:1}) {
  const all = Object.values(CARDS), themed = all.filter(test), deck = [];
  const take = pool => {
    const free = pool.filter(c => !deck.includes(c.id));
    if (deck.length >= 12 || !free.length) return false;
    deck.push(free[Math.floor(rand() * free.length)].id);
    return true;
  };
  const byCurve = pool => {
    for (const [cost, n] of Object.entries(curve))
      for (let have = deck.filter(id => CARDS[id].cost === +cost).length; have < n; have++) if (!take(pool.filter(c => c.cost === +cost))) break;
  };
  take(themed.filter(c => c.megas.length && c.cost >= 3)); take(themed.filter(c => c.megas.length));   // deux méga du thème, s'il en a
  byCurve(themed);
  while (take(themed.filter(c => c.cost <= 3)) || take(themed));                                       // le thème avant la courbe
  byCurve(all);
  while (take(all));
  return deck;
}

PT.Bot = {plan, enumerate, evaluate, buildDeck, themeDeck};
})();
