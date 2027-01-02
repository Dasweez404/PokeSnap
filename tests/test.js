// node tests/test.js [nombre de parties]
const assert = require('assert');
for (const f of ['data', 'sheet', 'talents', 'effects', 'cards', 'invented', 'swaps', 'megas', 'places', 'rules', 'engine', 'bot', 'trainers', 'league', 'daily']) require(`../js/${f}.js`);
const {CARDS, LOCS, TOKENS, Game, Bot, LeagueRules} = PT;
const DECK = 12;
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const byName = n => Object.values(CARDS).find(c => c.name === n).id;
const lieu = n => LOCS.findIndex(l => l.name === n);

// ---- le classeur est repris tel quel ----
assert.strictEqual(Object.keys(CARDS).length, DEX.length);
assert.strictEqual(LOCS.length, PLACE_SHEET.length);
for (const c of Object.values(CARDS)) {
  assert(c.cost >= 0 && c.cost <= 8 && Number.isInteger(c.power), c.name);
  assert(!/undefined|NaN/.test(JSON.stringify(PT.textOf(c.id))), c.name);
  const other = SWAPS.find(s => s.includes(c.name)), src = other ? other.find(n => n !== c.name) : c.name, row = SHEET[byName(src)];
  if (!row) continue;
  assert(c.cost === row[0] && c.power === row[1], c.name + ' : coût et PC du classeur');
  if (row[2]) assert(EFFECTS[c.name] && PT.textOf(c.id).length, c.name + ' : effet manquant');
}
for (const [name, text] of PLACE_SHEET) assert(PLACE_HOOKS[name] && text, name + ' : lieu sans règle');
for (const [name] of TOKEN_SHEET) assert(TOKENS[name] && EFFECTS['t:' + name], name + ' : invocation sans règle');
assert(!Object.values(CARDS).some(c => PT.textOf(c.id).some(l => /empoisonn|brûle|endor|fige/i.test(l.text))), 'plus aucun état');
for (const n of ['MINE', 'THEIRS']) {
  const ids = JSON.parse(require('fs').readFileSync(`${__dirname}/../js/coach.js`, 'utf8').match(new RegExp(`const ${n} = (\\[[^\\]]*\\])`))[1]);
  assert(ids.every(id => CARDS[id]), 'partie guidée : carte absente');
}
for (const R of LeagueRules.REGIONS) assert(R.starters.every(id => CARDS[id]), R.name + ' : starter absent');
for (let i = 0; i < 200; i++) assert.strictEqual(new Set(Bot.buildDeck(rnd)).size, DECK);
for (const t of Object.values(Trainers.LIST)) {
  assert.strictEqual(t.team.length, t.names.length, `${t.name} : Pokémon inconnu dans ${t.names}`);
  const d = Bot.buildDeck(rnd, {core:t.team, type:t.type});
  assert.strictEqual(new Set(d).size, DECK, t.name);
  assert(t.team.slice(0, DECK).every(id => d.includes(id)), `${t.name} : équipe absente du deck`);
}

// ---- quelques effets, un par mécanique ----
const open = (place = 'Ruines d\'Alpha') => {
  const g = Game.create([Bot.buildDeck(rnd), Bot.buildDeck(rnd)], 11);
  g.s.lanes.forEach(l => Object.assign(l, {open:true, loc:lieu(place), fl:{}, cards:[[], []]}));
  g.s.players.forEach(pl => Object.assign(pl, {hand:[], deck:[], det:[], disc:[], energy:30}));
  return g;
};
const on = (g, name, lane = 0, p = 0) => { const c = g.make(byName(name), p); g.place(c, p, lane); return c; };
const hold = (g, name, p = 0) => g.hold(g.make(typeof name === 'string' && TOKENS[name] ? name : byName(name), p), p);
const play = (g, name, lane = 0, p = 0) => { const c = hold(g, name, p); g.s.players[p].energy = 30; assert(g.playCard(p, c.u, lane), name); return c; };
const turn = (g, plans = [{}, {}]) => g.endTurn(plans, [0, 1]);
{
  let g = open(); const a = on(g, 'Lucario'), m = on(g, 'Métalosse');
  assert.strictEqual(g.total(0, 0), 2 * (g.power(a) + g.power(m)), 'Métalosse double le lieu');
  g = open(); on(g, 'Lucario'); const ally = on(g, 'Latios', 1); assert.strictEqual(g.power(ally), g.base(ally) + 1, 'Lucario : +1 aux autres');
  g = open(); on(g, 'Rafflesia'); assert.strictEqual(g.power(on(g, 'Latios', 2)), CARDS[byName('Latios')].power - 1, 'Rafflesia : -1');
  g = open(); play(g, 'Regirock'); assert.strictEqual(g.s.players[1].deck.filter(c => c.tok === 'Rocher Brut').length, 2, 'Rochers chez l\'adversaire');
  g = open(); const s = play(g, 'Spiritomb'); assert(s.p === 1, 'Spiritomb change de camp');
  g = open(); const l = on(g, 'Latios'); assert(g.canMove(l, 1)); turn(g, [{moves:[{u:l.u, lane:1}]}, {}]); assert.strictEqual(l.lane, 1, 'Latios se déplace');
  g = open(); const j = on(g, 'Joliflor'), foe = on(g, 'Latios', 0, 1), before = g.power(foe), n = g.power(j);
  assert(g.canActivate(j)); turn(g, [{acts:[j.u]}, {}]); assert.strictEqual(g.power(foe), before - n, 'activation'); assert(!g.canActivate(j), 'une seule fois');
  g = open(); g.s.players[0].deck = []; const z = play(g, 'Zarbi'); assert(z.lane === -1 && !g.side(0, 0).length, 'une compétence disparaît');
  g = open(); const gir = hold(g, 'Giratina'); g.discard(gir); assert(g.s.players[0].hand.includes(gir) && gir.mod === 4, 'Giratina revient');
  g = open(); play(g, 'Celebi'); assert.strictEqual(g.s.max, 7, 'la partie passe à 7 tours');
  g.changePlace(0, 'Bourg Palette'); assert.strictEqual(g.s.max, 6, 'le lieu disparu, on revient à 6 tours');
  g = open('Autel de la Lune'); turn(g); assert.strictEqual(g.s.max, 4, 'Autel de la Lune');
  g = open(); turn(g); assert.strictEqual(g.s.max, 6, '6 tours par défaut');
  g = open(); const k = play(g, 'Métamorph'); assert(k.fl.hidden && g.power(k) === 0, 'face cachée'); g.s.turn = g.s.max; turn(g); assert(!k.fl.hidden, 'dévoilée à la fin');
  g = open(); play(g, 'Élekable'); g.s.turn++; g.s.plays = []; play(g, 'Lucario', 1); const more = hold(g, 'Lucario'); assert(!g.canPlay(0, more, 2), 'une carte par tour');
  g = open('Forge de Motorby'); assert.strictEqual(g.power(on(g, 'Latios')), CARDS[byName('Latios')].power + 5, 'lieu continu');
  g = open('Chemin Ardent'); play(g, 'Lucario'); assert(!g.side(0, 0).length && g.s.players[0].lost === 1, 'lieu destructeur');
  g = open('Zone de Combat'); on(g, 'Latios'); on(g, 'Lançargot', 0, 1); assert.strictEqual(g.leader(0), 1, 'le plus petit total gagne');
}

// quelques effets inventés pour les cartes que le classeur laisse vides
{
  let g = open(); play(g, 'Roigada de Galar');
  const next1 = play(g, 'Latios', 2); assert.strictEqual(g.power(next1), g.base(next1) + 2 * g.cost(next1), 'Roigada de Galar prépare la suivante');
  g = open(); const p = on(g, 'Paragruel'), a = on(g, 'Latios'), was = g.power(p); g.destroy(a); assert.strictEqual(g.power(p), was + CARDS[a.id].power, 'Paragruel absorbe');
  g = open(); const foe = on(g, 'Latios', 0, 1); play(g, 'Garde-de-Fer'); assert.strictEqual(g.power(foe), g.base(foe) - Math.floor(g.base(foe) / 2), 'Garde-de-Fer tranche');
  g = open(); const s1 = on(g, 'Séracrawl de Hisui'), m = on(g, 'Latios'); g.boost(m, 5); g.boost(m, -5); assert.strictEqual(m.mod, 0, 'Séracrawl de Hisui fige les PC');
}

// les Pokémon ajoutés hors classeur
{
  const name = c => g.name(c), next = () => turn(g);
  let g = open(); const cos = play(g, 'Cosmog'); next(); next(); assert.strictEqual(name(cos), 'Cosmovum', 'Cosmog évolue');
  next(); assert(['Solgaleo', 'Lunala'].includes(name(cos)), 'Cosmovum évolue');
  g = open(); const z = on(g, 'Type:0'); g.destroy(on(g, 'Latios')); assert.strictEqual(name(z), 'Silvallié', 'Type:0 brise son casque');
  g = open(); on(g, 'Meltan'); on(g, 'Meltan', 1); play(g, 'Meltan', 2); assert(g.board(0).some(x => name(x) === 'Melmetal'), 'les Meltan fusionnent');
  g = open(); on(g, 'Tutankafer'); const dead = on(g, 'Latios'); g.destroy(dead); assert(g.s.players[0].hand.includes(dead) && !g.s.players[0].det.includes(dead), 'Tutankafer momifie');
  g = open(); const f = on(g, 'Ferdeter'), was = g.power(f); g.boost(f, -3); assert.strictEqual(g.power(f), was + 3, 'Ferdeter se renforce');
  g = open(); const k = on(g, 'Ékaïser'), ally = on(g, 'Latios'); g.boost(ally, -3); assert.strictEqual(ally.mod, 0, 'Ékaïser protège');
  g = open(); play(g, 'Famignol'); assert.strictEqual(g.board(0).length, 3, 'Famignol en famille');
  g = open(); play(g, 'Sylveroy'); assert(['Blizzeval', 'Spectreval'].includes(g.name(g.s.players[0].hand.at(-1))), 'Sylveroy appelle sa monture');
  g = open(); const c = on(g, 'Craparoi'), before = g.power(c); g.boost(c, -1); g.boost(c, -1); assert.strictEqual(g.power(c), before + 5, 'Craparoi s\'emporte une fois');
}

// échanges d'effets : la carte prend le coût, les PC et l'effet de l'autre
{
  const C = n => CARDS[byName(n)];
  assert.deepStrictEqual([C('Magnézone').cost, C('Magnézone').power], [6, 8], 'Magnézone prend les valeurs de Métalosse');
  const g = open(); play(g, 'Magnézone'); assert(g.board(0).filter(x => x.tok === 'Magnéti').length > 0, 'Magnézone appelle ses Magnéti');
}

// Méga-Évolutions : un effet selon le type, différent entre deux formes d'un même Pokémon
{
  for (const c of Object.values(CARDS)) assert.strictEqual(new Set(c.megas.map(m => m.fx)).size, c.megas.length, c.name + ' : deux Méga au même effet');
  for (const c of Object.values(CARDS)) c.megas.forEach((m, i) => {
    const g = open(), x = on(g, c.name); on(g, 'Latios'); on(g, 'Lucario', 0, 1); hold(g, 'Latios', 1); g.s.players[0].deck = [g.make(byName('Latios'), 0)];
    assert(g.megaEvolve(0, {u:x.u, i}) && Number.isFinite(g.power(x)), m.name);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(x.mega)), x.mega, m.name + ' : état en JSON');
  });
  const g = open(), a = on(g, 'Dracaufeu'), f = on(g, 'Latios', 0, 1), was = g.power(f); g.megaEvolve(0, {u:a.u, i:1});
  assert.strictEqual(g.power(f), was - 2, 'Méga-Dracaufeu Y brûle');
}

// les PC montent et descendent sans détruire ; la destruction est un effet à part
{
  const g = open(), c = on(g, 'Latios');
  g.boost(c, -99);
  assert(c.lane === 0 && g.power(c) < 0 && !g.s.players[0].lost, 'perdre des PC ne détruit pas');
  g.boost(c, 200); assert(g.power(c) > 0);
  assert(g.destroy(c) && c.lane === -1 && g.s.players[0].lost === 1, 'destruction explicite');
}

// ---- chaque carte, dans un lieu différent : jouée, méga-évoluée, déplacée, défaussée et détruite ----
const ids = Object.keys(CARDS).map(Number);
const plans = (g, p) => { const m = Bot.enumerate(g, p, 40); return {plays:m[Math.floor(rnd() * m.length)],
  acts:g.board(p).filter(c => g.canActivate(c)).map(c => c.u), moves:g.board(p).map(c => ({u:c.u, lane:Math.floor(rnd() * 3)}))}; };
const sound = (g, why) => {
  const seen = new Set();
  for (let p = 0; p < 2; p++) {
    for (let i = 0; i < 3; i++) { assert(g.side(p, i).length <= 5 && Number.isFinite(g.total(p, i)), 'lieu : ' + why);
      for (const y of g.side(p, i)) assert(y.lane === i && y.p === p, 'carte mal rangée : ' + why); }
    const pl = g.s.players[p];
    assert(pl.hand.length <= 7, 'main trop grande : ' + why);
    for (const c of [...g.board(p), ...pl.hand, ...pl.det, ...pl.disc, ...pl.deck]) { assert(!seen.has(c.u), 'carte en double : ' + why); seen.add(c.u); assert(g.cost(c) >= 0, 'coût : ' + why); }
    for (const c of [...g.board(p), ...pl.hand])
      assert.strictEqual(g.explain(c).reduce((s, r) => s + r[1], 0), g.value(c) + (c.lane < 0 && c.mega ? c.mega.bonus : 0), `détail de ${g.name(c)} (${why})`);
  }
};
ids.forEach((id, n) => {
  const g = Game.create([[id, ...Bot.buildDeck(rnd).filter(x => x !== id).slice(0, 11)], Bot.buildDeck(rnd)], n + 1);
  g.s.lanes.forEach((l, i) => { l.loc = (n + i * 47) % LOCS.length; });
  const why = `${CARDS[id].name} / ${g.s.lanes.map(l => LOCS[l.loc].name)}`;
  for (let t = 0; t < 3 && !g.s.over; t++) g.endTurn([plans(g, 0), plans(g, 1)]);
  const c = g.make(id, 0), lane = [0, 1, 2].find(i => !g.full(0, i));
  if (lane !== undefined && !g.s.over) {
    g.hold(c, 0); g.s.players[0].hand = g.s.players[0].hand.slice(-7); g.s.players[0].energy = 30; g.playCard(0, c.u, lane);
    if (CARDS[id].megas.length && c.lane >= 0) g.megaEvolve(0, {u:c.u, i:0});
    assert(Number.isFinite(g.power(c)), why);
    if (c.lane >= 0) { g.boost(c, -3); g.push(c); g.destroy(c); }
    const x = g.make(id, 1); if (g.s.players[1].hand.length < 7) { g.hold(x, 1); g.discard(x); }
  }
  while (!g.s.over) g.endTurn([plans(g, 0), plans(g, 1)]);
  sound(g, why);
});

// détail des PC et rangement : sur des parties au hasard, à chaque tour
for (let n = 0; n < 1500; n++) {
  const deck = () => { const d = new Set(); while (d.size < DECK) d.add(ids[Math.floor(rnd() * ids.length)]); return [...d].map(id => rnd() < .2 ? {id, lv:2} : id); };
  const g = Game.create([deck(), deck()], 500 + n);
  while (!g.s.over) { g.endTurn([plans(g, 0), plans(g, 1)]); sound(g, 'partie ' + n); }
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
          assert.strictEqual(g.explain(c).reduce((s, r) => s + r[1], 0), c.lane < 0 ? g.base(c) + c.mod + (c.mega?.bonus || 0) : g.power(c), `détail avec ${c.aug} / ${g.s.players[p].perk}`);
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
    assert([...g.s.players[0].deck, ...g.s.players[0].hand].every(c => c.tok || c.aug === 'pow2'), 'l\'amélioration suit la carte en duel');
  }
  const ids = () => Bot.buildDeck(rnd);
  const table = perk => {
    const mine = ids(); if (perk) mine.perk = perk;
    const g = Game.create([mine, ids()], 7);
    g.s.lanes.forEach(l => { l.open = true; l.loc = LOCS.findIndex(x => x.name === 'Ruines d\'Alpha'); l.cards = [[], []]; });
    g.s.turn = 1; g.s.players[0].energy = 99; g.s.players[0].hand = [];
    return g;
  };
  const give = (g, aug, id = BARE) => { const c = g.make(id, 0, 0, aug); g.s.players[0].hand.push(c); return c; };
  const BARE = +Object.keys(SHEET).find(k => !SHEET[k][2] && SHEET[k][0] >= 1 && SHEET[k][0] <= 2), d = CARDS[BARE];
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
  }
  assert.notDeepStrictEqual(D.challenge('2027-01-01').rounds, D.challenge('2027-01-02').rounds, 'un défi par jour');
  assert(D.streak({'2027-01-01':1, '2026-12-31':1}, '2027-01-01') === 2 && D.streak({'2026-12-31':1}, '2027-01-01') === 1, 'série');
}

// parties complètes : bot expert contre coups aléatoires
const N = +process.argv[2] || 40;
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
