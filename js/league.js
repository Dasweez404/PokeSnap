// La Ligue : une aventure façon roguelike, une région à la fois. On part avec un partenaire et des
// Pokémon modestes ; chaque victoire fait grandir le deck. Trois vies.
(() => {
'use strict';
const {CARDS, TYPES, Bot} = PT;
const LIVES = 3, TRAIN = 2, TRAIN_MAX = 6;
// Draft : on part à huit (le partenaire et sept choix), les quatre places restantes se gagnent une victoire à la fois.
// CURVE : le coût proposé à chaque choix, pour une courbe jouable.
const CURVE = [2, 1, 3, 2, 1, 3, 2], START = CURVE.length + 1;

// le titre de chaque étape du parcours
const KINDS = {arene:'Arène', ile:'Tour des Îles', conseil:'Conseil 4', coupe:'Coupe des Champions', maitre:'Maître'};
const suffix = (region, names) => names.split(' ').map(n => n.includes(':') ? n.replace(':', '-') : `${n}-${region}`);
// parcours : [étapes à badge, dernier carré, finale] ; `nom:région` désigne un dresseur venu d'ailleurs
const league = (name, gen, starters, first, then, final, kinds = ['arene', 'conseil', 'maitre']) => {
  const r = name.toLowerCase(), parts = [first, then, final].map(list => list ? suffix(r, list) : []);
  return {name, gen, starters, badges:parts[0].length, road:parts.flatMap((ids, k) => ids.map(id => ({id, kind:kinds[k]})))};
};
const REGIONS = [
  league('Kanto', 1, [3, 6, 9], 'pierre ondine major-bob erika koga morgane auguste giovanni', 'olga aldo agatha peter:johto', 'blue'),
  league('Johto', 2, [154, 157, 160], 'albert hector blanche mortimer chuck jasmine fredo sandra', 'clement koga:kanto aldo:kanto marion', 'peter red:kanto'),
  league('Hoenn', 3, [254, 257, 260], 'roxanne bastien voltere adriane norman alizee levy-et-tatia juan', 'damien spectra glacia aragon', 'pierre-rochard'),
  league('Sinnoh', 4, [389, 392, 395], 'pierrick flo melina lovis kimera charles gladys tanguy', 'aaron terry adrien lucio', 'cynthia'),
  league('Unys', 5, [497, 500, 503], 'aloe artie inezia bardane carolina zhu watson', 'anis pieris percila kunz', 'goyah'),
  league('Kalos', 6, [652, 655, 658], 'violette lino cornelia amaro lem valeriane astera urup', 'malva narcisse thymeo dracena', 'dianthea'),
  league('Alola', 7, [724, 727, 730], 'lilie tili gladio guzma elsa-mina', 'margie kahili molene', 'euphorbe', ['ile', 'conseil', 'maitre']),
  league('Galar', 8, [812, 815, 818], 'percy donna kabu faiza alistair sally roy', 'nabil rosemary travis', 'tarak', ['arene', 'coupe', 'maitre']),
  league('Paldea', 9, [908, 911, 914], 'era colza mashynn kombu okuba laim tully grusha', 'cayenn popi hassa', 'alisma'),
];
const BY_NAME = Object.fromEntries(REGIONS.map(r => [r.name, r]));

// ---------- règles de l'aventure (sans écran) ----------
const pickOne = (list, rand) => list[Math.floor(rand() * list.length)];
// les Pokémon connus à cette époque ; six fois sur dix, un de la région elle-même
const pool = R => Object.values(CARDS).filter(c => c.gen <= R.gen);
const fromRegion = (R, list, rand) => { const local = list.filter(c => c.gen === R.gen); return pickOne(local.length && rand() < .6 ? local : list, rand); };

function newRun(name, starter, rand = Math.random) {
  const R = BY_NAME[name], ids = [starter];
  const add = list => { const free = list.filter(c => !ids.includes(c.id)); if (free.length) ids.push(fromRegion(R, free, rand).id); };
  add(pool(R).filter(c => c.cost <= 2 && c.megas.length));       // une Méga possible dès le départ
  for (const [cost, n] of [[1, 3], [2, 4], [3, 4]]) while (ids.length < 12 && ids.filter(id => CARDS[id].cost === cost).length < n) add(pool(R).filter(c => c.cost === cost));
  while (ids.length < 12) add(pool(R).filter(c => c.cost <= 3));
  return {region:name, stage:0, lives:LIVES, deck:ids.map(id => ({id, lv:0})), reward:null, match:null, over:null};
}
// ---------- le draft ----------
const shuffled = (a, rand) => a.map(x => [rand(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
// des améliorations au hasard ; les plus fortes (`rare`) sortent moins souvent
function augs(count, ok, rand) {
  const free = Object.keys(PT.AUGS).filter(ok), out = [];
  while (out.length < count && free.length) {
    const i = Math.floor(rand() * free.length);
    if (PT.AUGS[free[i]].rare && rand() < .6 && free.length > count) continue;
    out.push(free.splice(i, 1)[0]);
  }
  return out;
}
// Les combos : des cartes qui se répondent, repérées dans le texte de leur effet.
const COMBOS = {
  destruction:['Destruction', /détrui|destruction/i],
  defausse:['Défausse', /défauss/i],
  mouvement:['Mouvement', /déplac|autre lieu|autre emplacement|décale/i],
  affaiblir:['Affaiblir', /adverses?[^.]*(-\d+ PC|perd(ent)? \d+ PC)|-\d+ PC[^.]*adverse/i],
  main:['Main renforcée', /(en|votre) main/i],
  invocation:['Invocations', /apparaître|invoque|copie|Horde/i],
  deck:['Pioche', /votre deck|pioche/i]
};
const fitsCombo = (c, k) => !!COMBOS[k] && PT.textOf(c.id).some(l => COMBOS[k][1].test(l.text));
// en draft, seule la génération de la région est proposée
const local = R => Object.values(CARDS).filter(c => c.gen === R.gen);
// la combo la mieux fournie dans la région, parmi celles de la carte
const comboOf = (R, c) => Object.keys(COMBOS).filter(k => fitsCombo(c, k))
  .map(k => [k, local(R).filter(x => fitsCombo(x, k)).length]).sort((a, b) => b[1] - a[1])[0]?.[0];
function draftOffers(run, rand) {
  const R = BY_NAME[run.region], owned = new Set(run.deck.map(e => e.id)), cost = CURVE[run.deck.length - 1], out = [];
  const free = test => local(R).filter(c => !owned.has(c.id) && !out.some(o => o.id === c.id) && test(c));
  // une carte qui convient, au coût prévu sinon au plus près
  const add = (test, tag, spread = [0, 1, -1]) => {
    if (out.length >= 3) return;
    for (const d of spread) {
      const list = free(c => c.cost === cost + d && test(c));
      if (list.length) return out.push({id:pickOne(list, rand).id, tag});
    }
  };
  const combo = k => add(c => fitsCombo(c, k), COMBOS[k][0], [0, 1, -1, 2, -2]);
  if (run.deck.length === 1) add(c => c.megas.length && (!run.theme || fitsCombo(c, run.theme)), 'Méga', [0, 1, -1]);
  if (run.theme) {
    // deux cartes pour la combo, la troisième ouvre une seconde piste
    combo(run.theme); combo(run.theme);
    const other = Object.keys(COMBOS).filter(k => k !== run.theme)
      .map(k => [k, run.deck.filter(e => fitsCombo(CARDS[e.id], k)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (other) combo(other);
    const type = CARDS[run.deck[0].id].types[0];
    add(c => c.types.includes(type), 'Type ' + TYPES[type][0]);
  } else for (const k of shuffled(Object.keys(COMBOS), rand)) combo(k);       // trois pistes différentes
  for (let d = 0; out.length < 3 && d < 8; d++) add(() => true, '', [d, -d]);
  return shuffled(out, rand);
}
function newDraft(name, starter, rand = Math.random) {
  const run = {region:name, mode:'draft', stage:0, lives:LIVES, deck:[{id:starter, lv:0}], reward:null, match:null, over:null};
  run.theme = comboOf(BY_NAME[name], CARDS[starter]);
  run.draft = {offers:draftOffers(run, rand)};
  run.perks = perkOffers(rand);
  return run;
}
// un avantage au choix parmi trois, qui dure toute l'aventure
const perkOffers = (rand = Math.random) => shuffled(Object.keys(PT.PERKS), rand).slice(0, 3);
const choosePerk = (run, key) => { if (PT.PERKS[key] && !run.perk) { run.perk = key; delete run.perks; } };
function draftPick(run, i, rand = Math.random) {
  const pick = run.draft?.offers[i];
  if (!pick) return;
  run.deck.push({id:pick.id, lv:0});
  run.theme ||= comboOf(BY_NAME[run.region], CARDS[pick.id]);
  run.draft = run.deck.length < START ? {offers:draftOffers(run, rand)} : null;
}
const canEnchant = (run, key) => PT.AUGS[key] ? run.deck.filter(e => e.aug !== key && PT.AUGS[key].ok(CARDS[e.id])) : [];
const enchant = (run, key, id) => { run.deck.find(x => x.id === id).aug = key; run.reward = null; };
const stageOf = run => BY_NAME[run.region].road[run.stage];
// la difficulté monte le long du parcours : niveau du bot, taille de ses Pokémon, PC en plus ou en moins
function tier(run) {
  const t = run.stage / (BY_NAME[run.region].road.length - 1);
  return {level:t < .2 ? 'facile' : t < .9 ? 'normal' : 'expert', cap:t < .35 ? 4 : t < .6 ? 5 : 6, lv:t < .75 ? -1 : t < 1 ? 0 : 1};
}
function foeDeck(run, rand = Math.random) {
  const t = Trainers.get(stageOf(run).id), {cap, lv} = tier(run);
  const deck = Bot.buildDeck(rand, {core:t.team, type:t.type});
  // en début de Ligue, le dresseur garde ses plus gros Pokémon au repos (sauf son premier, sa signature)
  for (let i = 0; i < deck.length; i++) {
    if (deck[i] === t.team[0] || CARDS[deck[i]].cost <= cap) continue;
    const small = Object.values(CARDS).filter(c => c.cost <= cap && !deck.includes(c.id)), themed = small.filter(c => c.types.includes(t.type));
    deck[i] = pickOne(themed.length ? themed : small, rand).id;
  }
  const out = deck.map(id => ({id, lv}));
  // face à un deck drafté, les dresseurs des dernières étapes ont aussi des améliorations
  if (run.mode === 'draft') {
    const n = Math.floor(run.stage / (BY_NAME[run.region].road.length - 1) * 4);
    for (const e of shuffled(out, rand).slice(0, n)) e.aug = augs(1, k => PT.AUGS[k].ok(CARDS[e.id]), rand)[0];
  }
  return out;
}
// trois Pokémon à capturer : un du dresseur battu, un du type que vous jouez le plus, et de la surprise
function offers(run, rand = Math.random) {
  const R = BY_NAME[run.region], beaten = Trainers.get(R.road[run.stage - 1].id), t = run.stage / R.road.length;
  const [lo, hi] = t < .2 ? [3, 4] : t < .45 ? [3, 5] : [4, 6];
  const owned = new Set(run.deck.map(e => e.id)), out = [];
  const draft = run.mode === 'draft', known = draft ? local(R) : pool(R);
  const add = list => { const free = list.filter(c => (!draft || c.gen === R.gen) && !owned.has(c.id) && !out.includes(c.id)); if (free.length) out.push(fromRegion(R, free, rand).id); };
  const range = known.filter(c => c.cost >= lo && c.cost <= hi);
  add(beaten.team.map(id => CARDS[id]).filter(c => c.cost <= hi));
  if (run.stage === Math.ceil(R.badges / 2) || run.stage === R.badges) add(known.filter(c => c.legend));    // un légendaire aux grands moments
  const count = {};
  for (const e of run.deck) for (const type of CARDS[e.id].types) count[type] = (count[type] || 0) + 1;
  const main = +Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  add(range.filter(c => draft && run.theme ? fitsCombo(c, run.theme) : c.types.includes(main)));
  for (let k = 0; out.length < 3 && k < 20; k++) add(range);
  for (let k = 0; out.length < 3 && k < 20; k++) add(known);
  return out.slice(0, 3);
}
// fin d'un duel : 0 gagné, 1 perdu, -1 nul (à rejouer)
function settle(run, winner, rand = Math.random) {
  if (run.over) return;
  run.match = null;
  const R = BY_NAME[run.region];
  if (winner === 0) {
    run.stage++;
    if (run.stage >= R.road.length) { run.over = 'won'; return; }
    // Centre Pokémon : une vie rendue à mi-parcours et après le dernier badge
    run.healed = (run.stage === Math.ceil(R.badges / 2) || run.stage === R.badges) && run.lives < LIVES;
    if (run.healed) run.lives++;
    run.reward = {offers:offers(run, rand), ...(run.deck.length < 12 && {grow:true})};
    // deck complet : trois améliorations proposées, à donner à une carte
    if (run.mode === 'draft' && !run.reward.grow) run.reward.enchant = augs(3, k => canEnchant(run, k).length, rand);
  } else if (winner === 1 && --run.lives <= 0) run.over = 'lost';
}
// tant que le deck n'est pas complet la carte s'ajoute, ensuite elle en remplace une
const capture = (run, id, out) => {
  const entry = {id, lv:0};
  run.deck = run.deck.length < 12 ? [...run.deck, entry] : run.deck.map(e => e.id === out ? entry : e);
  run.reward = null;
};
const train = (run, id) => { const e = run.deck.find(x => x.id === id); e.lv = Math.min(TRAIN_MAX, e.lv + TRAIN); run.reward = null; };

PT.LeagueRules = {REGIONS, BY_NAME, KINDS, LIVES, TRAIN, TRAIN_MAX, newRun, stageOf, tier, foeDeck, offers, settle, capture, train, newDraft, draftPick, enchant, canEnchant, choosePerk, perkOffers, CURVE, START, COMBOS, fitsCombo};

// ---------- écrans ----------
PT.League = ui => {
  const {$, esc, store, sheet, closeModal, screen, cardHTML, talentLines, typeTags, toast, ART} = ui;
  const {icon} = PT;
  const load = () => {
    const s = store.get('league', null);
    if (s?.v !== 1) return {v:1, runs:{}, trophies:{}, last:null};
    for (const r of Object.values(s.runs || {})) for (const e of [...(r.deck || []), ...(r.draft?.offers || [])]) e.id = PT.successor(e.id);
    return s;
  };
  const save = s => store.set('league', s);
  // l'aventure d'une région, ou null ; une sauvegarde devenue illisible est abandonnée
  const runOf = (s, name) => { const r = s.runs[name]; return r && BY_NAME[name] && (r.draft ? r.deck?.length < START && r.draft.offers?.every(o => CARDS[o.id]) : r.mode === 'draft' ? r.deck?.length >= START && r.deck.length <= 12 : r.deck?.length === 12) && r.deck.every(e => CARDS[e.id]) && (r.over || BY_NAME[name].road[r.stage]) ? r : null; };
  const current = () => { const s = load(); return s.last ? runOf(s, s.last) : null; };
  const update = change => { const s = load(), run = runOf(s, s.last); if (run) { change(run, s); save(s); } return run; };
  let step = null;          // récompense en cours de choix : {take:id}, {train:true} ou {aug}
  let style = 'classic', chosen = null, moving = false;     // façon de jouer, et la carte en vue pendant le draft

  const hearts = n => `<span class="hearts" aria-label="${n} vies">${Array.from({length:LIVES}, (_, i) => `<i class="${i < n ? 'on' : ''}">${icon('heart')}</i>`).join('')}</span>`;
  // badges dessinés pour ce jeu : une forme par étape, à la couleur du type du champion
  const SHAPES = ['12,2 22,20 2,20', '12,1 22,12 12,23 2,12', '12,2 22,10 18,22 6,22 2,10', '7,3 17,3 23,12 17,21 7,21 1,12',
    '8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8', '3,3 21,3 21,13 12,23 3,13', '12,1 15,9 23,12 15,15 12,23 9,15 1,12 9,9', '12,2 15,9 22,9 16,14 19,22 12,17 5,22 8,14 2,9 9,9'];
  const colorOf = id => Trainers.color(Trainers.get(id));
  const badges = (R, won) => `<div class="badges">${R.road.slice(0, R.badges).map((s, i) =>
    `<svg viewBox="0 0 24 24" class="${i < won ? 'won' : ''}" style="--c:${colorOf(s.id)}" aria-label="Badge ${i + 1}${i < won ? ' obtenu' : ''}"><polygon points="${SHAPES[i % SHAPES.length]}"/></svg>`).join('')}</div>`;
  // une carte telle que le deck la possède : entraînement et bonus compris
  const owned = (e, attr, cls = '') => cardHTML(e.id, {cls, aug:PT.AUGS[e.aug] && e.aug, power:CARDS[e.id].power + (e.lv || 0) + ({pow2:2, pow3:3}[e.aug] || 0),
    cost:Math.max(0, CARDS[e.id].cost - ({cost1:1, cost2:2}[e.aug] || 0)), attr:`data-peek="${e.id}" data-lv="${e.lv || 0}" ${e.aug ? `data-aug="${e.aug}"` : ''} ${attr || ''}`});
  const entry = (e, attr) => `<div class="slot">${owned(e, attr)}${e.lv ? `<strong class="lvtag">+${e.lv}</strong>` : ''}</div>`;
  const perkLine = run => { const a = PT.PERKS[run.perk]; return a ? `<p class="perkline" style="--c:${a.color}"><b>${PT.itemIcon(a)}${a.name}</b> ${a.text}</p>` : ''; };
  const medal = a => `<span class="medal">${PT.itemIcon(a)}</span>`;
  // les choix : une plaque par objet, à sa couleur
  const picks = (keys, set, action, attr, ns = 'lg') => `<div class="boons">${keys.map(k => { const a = set[k];
    return `<button class="${a.rare ? 'rare' : ''}" style="--c:${a.color}" data-${ns}="${action}" data-${attr}="${k}">${medal(a)}<span><b>${a.name}</b><small>${a.text}</small></span>${a.rare ? '<i>Rare</i>' : ''}</button>`; }).join('')}</div>`;
  // les plaques arrivent en pivotant, puis leur objet surgit avec un anneau de sa couleur
  function deal() {
    const tiles = [...document.querySelectorAll('.boons button')];
    tiles.forEach((t, i) => {
      t.animate([{opacity:0, transform:'perspective(700px) rotateX(-80deg) translateY(30px) scale(.9)'}, {opacity:1, transform:'none'}],
        {duration:FX.ms(560), delay:FX.ms(140 + i * 170), easing:'cubic-bezier(.2,1.5,.4,1)', fill:'backwards'});
      t.querySelector('.medal').animate([{transform:'scale(0) rotate(-200deg)'}, {transform:'scale(1.25) rotate(12deg)', offset:.7}, {transform:'none'}],
        {duration:FX.ms(620), delay:FX.ms(360 + i * 170), easing:'ease-out', fill:'backwards'});
      setTimeout(() => { if (!t.isConnected) return; const at = FX.center(t.querySelector('.medal')); FX.ring(at.x, at.y, t.style.getPropertyValue('--c'), at.w * 1.1); FX.sound('pick'); }, FX.ms(620 + i * 170));
    });
    FX.sound('reveal');
  }
  // la plaque choisie s'avance, les autres tombent, et l'objet grandit au milieu de l'écran
  async function celebrate(tile, a) {
    const tiles = [...document.querySelectorAll('.boons button')], at = FX.center(tile.querySelector('.medal'));
    FX.sound('up'); FX.buzz([20, 30, 60]);
    FX.burst(at.x, at.y, a.color, 40, {power:320});
    for (const t of tiles) if (t !== tile) t.animate([{}, {opacity:0, transform:`translateY(80px) rotate(${Math.random() * 14 - 7}deg) scale(.85)`}], {duration:FX.ms(340), fill:'forwards'});
    tile.animate([{transform:'none'}, {transform:'scale(1.06)', offset:.4}, {transform:'scale(1.02)'}], {duration:FX.ms(420), fill:'forwards'});
    const show = document.createElement('div');
    show.className = 'got'; show.style.setProperty('--c', a.color);
    show.innerHTML = `<div class="rays"></div>${medal(a)}<b>${a.name}</b><small>${a.text}</small>`;
    document.body.append(show);
    show.animate([{opacity:0}, {opacity:1}], {duration:FX.ms(220), delay:FX.ms(260), fill:'backwards'});
    show.querySelector('.medal').animate([{transform:`translate(${at.x - innerWidth / 2}px,${at.y - innerHeight / 2}px) scale(.4)`}, {transform:'scale(1.15)', offset:.75}, {transform:'none'}],
      {duration:FX.ms(620), delay:FX.ms(260), easing:'cubic-bezier(.3,1.2,.4,1)', fill:'backwards'});
    await FX.wait(950);
    FX.sound('win'); FX.confetti();
    await FX.wait(850);
    await show.animate([{opacity:1}, {opacity:0, transform:'scale(1.08)'}], {duration:FX.ms(260), fill:'forwards'}).finished.catch(() => {});
    show.remove();
  }
  // l'objet quitte l'en-tête et vient se poser sur la carte
  async function equip(card, a) {
    const from = document.querySelector('.lg-head2 .medal'), s = from?.getBoundingClientRect(), t = card.getBoundingClientRect();
    if (!s) return;
    const fly = from.cloneNode(true);
    fly.classList.add('flying'); fly.style.cssText = `--c:${a.color};left:${s.left}px;top:${s.top}px;width:${s.width}px;height:${s.height}px`;
    document.body.append(fly);
    const dx = t.left + t.width / 2 - s.left - s.width / 2, dy = t.top + t.height / 2 - s.top - s.height / 2;
    FX.sound('drop');
    await fly.animate([{transform:'none'}, {transform:`translate(${dx * .4}px,${dy * .4 - 70}px) scale(1.5) rotate(180deg)`, offset:.5}, {transform:`translate(${dx}px,${dy}px) scale(.5) rotate(360deg)`}],
      {duration:FX.ms(620), easing:'cubic-bezier(.4,0,.5,1)', fill:'forwards'}).finished.catch(() => {});
    fly.remove();
    const at = FX.center(card);
    FX.flash(a.color); FX.ring(at.x, at.y, a.color, at.w * 1.6); FX.burst(at.x, at.y, a.color, 30, {power:280}); FX.sound('up'); FX.buzz(40);
    await card.animate([{transform:'none'}, {transform:'scale(1.18) rotateY(360deg)', filter:'brightness(1.8)', offset:.6}, {transform:'rotateY(360deg)'}], {duration:FX.ms(620)}).finished.catch(() => {});
  }
  const deckGrid = (run, action) => `<div class="lg-deck">${run.deck.map(e => entry(e, action ? `data-lg="${action}"` : '')).join('')}</div>`;
  // un Pokémon proposé : la carte à gauche, son talent lisible à droite
  const offer = (id, action, label) => `<div class="offer">${owned({id}, `data-lg="${action}"`)}
    <div><h4>${esc(CARDS[id].name)}<small>Coût ${CARDS[id].cost} · ${CARDS[id].power} PC</small></h4><div>${typeTags(id)}</div>${talentLines(id).join('')}
    <button class="btn primary" data-lg="${action}" data-mon="${id}">${label}</button></div></div>`;
  const back = (to, label) => `<button class="btn back" ${to === 'home' ? 'data-go="home"' : `data-lg="${to}"`}>‹ ${label}</button>`;

  // en tête de chaque écran d'une aventure en cours : revenir, ou l'abandonner
  const head = () => `<div class="lg-top">${back('regions', 'Les Ligues')}<button class="btn quit" data-lg="quit">${icon('cross')} Abandonner</button></div>`;
  function show(html) { ui.tab('league'); $('#sub').textContent = 'Ligue Pokémon'; screen(`<div class="panel league">${html}</div>`); }

  // ---- choisir sa région ----
  function regions() {
    step = null;
    const s = load();
    show(`${back('home', 'Accueil')}<h2>Choisis ta Ligue</h2>
      <div class="lg-extras">${ui.extras()}</div>
      <p class="muted">Ton deck grandit à chaque victoire. Tu as ${LIVES} vies par aventure.</p>
      <div class="regions">${REGIONS.map(R => {
        const run = runOf(s, R.name), last = R.road[R.road.length - 1].id, won = s.trophies[R.name] || 0;
        return `<button class="region" data-lg="region" data-region="${R.name}" style="--c:${colorOf(last)}">${Trainers.face(Trainers.get(last), ART)}
          <b>${R.name}</b><small>${run && !run.over ? `Duel ${run.stage + 1}/${R.road.length}` : `${R.road.length} duels`}</small>
          ${run && !run.over ? hearts(run.lives) : won ? `<em>${icon('check')} Terminée</em>` : ''}</button>`;
      }).join('')}</div>`);
  }

  // ---- une région : départ, parcours, récompense ou bilan ----
  function open(name) {
    const s = load();
    s.last = name; save(s);
    const run = runOf(s, name), R = BY_NAME[name];
    if (!run) return begin(R);
    if (run.over) return ending(run, R);
    if (run.mode === 'draft' && !run.perk) return perk(run, R);
    if (run.draft) return draft(run, R);
    if (run.reward) return reward(run, R);
    road(run, R);
  }
  function begin(R) {
    show(`${back('regions', 'Les Ligues')}<h2>Ligue de ${R.name}</h2>${badges(R, 0)}
      <div class="seg">${[['classic', 'Classique'], ['draft', 'Draft']].map(([k, l]) => `<button class="${style === k ? 'on' : ''}" data-lg="style" data-style="${k}">${l}</button>`).join('')}</div>
      <p class="muted">${style === 'draft' ? `${R.road.length} duels. Choisis d'abord un avantage pour toute l'aventure, puis ${START} cartes, une sur trois, toutes de la génération de la région et choisies pour se répondre. Tes ${12 - START} premières victoires en ajoutent une chacune ; ensuite tu remplaces une carte, ou tu en améliores une.`
        : `${R.road.length} duels. Tu pars avec un partenaire et onze Pokémon modestes. Chaque victoire : capture un Pokémon, ou entraîne l'un des tiens.`}</p>
      <h3>Choisis ton partenaire</h3>
      ${R.starters.map(id => offer(id, 'starter', 'Partir avec lui')).join('')}`);
  }
  // ---- l'avantage de départ ----
  function perk(run, R) {
    if (!run.perks) run = update(r => { r.perks = perkOffers(); });
    show(`${head()}<h2>Ton avantage</h2><p class="muted">Il vaut pour toute l'aventure en ${R.name}.</p>${picks(run.perks, PT.PERKS, 'perk', 'perk')}`);
    deal();
  }
  // ---- le draft : trois cartes, on en touche une pour la lire, puis on la prend ----
  function draft(run, R, fresh = true) {
    const offers = run.draft.offers, n = run.deck.length;
    if (fresh) chosen = null;
    show(`${head()}<div class="lg-head"><h2>Draft · ${n}/${START - 1}</h2><span class="muted">Coût ${CURVE[n - 1]}${run.theme ? ` · Combo : ${COMBOS[run.theme][0]}` : ''}</span></div>
      ${perkLine(run)}<div class="dbar"><i style="width:${(n - 1) / (START - 1) * 100}%"></i></div>
      <div class="picks3">${offers.map((o, i) => `<div class="pick3">${owned(o, `data-lg="look" data-i="${i}"`)}${o.tag ? `<small class="combotag">${esc(o.tag)}</small>` : ''}</div>`).join('')}</div>
      <div class="pickinfo"><p class="muted">Touche une carte pour la lire.</p></div>
      <h3>Ton deck <small>${n}/${START}, puis ${12 - START} à gagner</small></h3><div class="dstrip">${run.deck.map(e => owned(e)).join('')}${'<i></i>'.repeat(START - n) + '<i class="later">＋</i>'.repeat(12 - START)}</div>`);
    if (fresh) dealCards();
  }
  // les trois cartes arrivent en se retournant, l'une après l'autre
  function dealCards() {
    document.querySelectorAll('.pick3').forEach((p, i) => p.animate(
      [{opacity:0, transform:'translateY(-60px) rotateY(180deg) scale(.7)'}, {opacity:1, transform:'none'}],
      {duration:FX.ms(520), delay:FX.ms(i * 110), easing:'cubic-bezier(.2,1.3,.4,1)', fill:'backwards'}));
    FX.sound('reveal');
  }
  function look(run, i) {
    const o = run.draft.offers[i], cards = [...document.querySelectorAll('.pick3')];
    if (chosen === i) return take(run, i);
    chosen = i;
    cards.forEach((p, k) => p.classList.toggle('on', k === i));
    document.querySelector('.picks3').classList.add('has');
    const box = document.querySelector('.pickinfo');
    box.innerHTML = `<h4>${esc(CARDS[o.id].name)}</h4><div>${typeTags(o.id)}</div>${talentLines(o.id).join('')}<button class="btn primary big" data-lg="draft" data-i="${i}">Prendre</button>`;
    box.animate([{opacity:0, translate:'0 14px'}, {opacity:1, translate:'0 0'}], {duration:FX.ms(240), easing:'ease-out'});
    FX.sound('pick'); FX.buzz(10);
  }
  // la carte choisie vole jusqu'au deck, les deux autres tombent
  async function take(run, i) {
    if (moving) return;
    moving = true;
    const card = await fly(i);
    moving = false;
    if (!card.isConnected) return;                       // l'écran a changé pendant le vol
    const next = update(r => draftPick(r, i));
    open(next.region);
    if (!next.draft) { FX.sound('win'); FX.confetti(); toast('Deck prêt : à toi la Ligue !'); Juice.cascade(document.querySelectorAll('.lg-deck .slot'), {step:60, y:30}); }
  }
  async function fly(i) {
    const cards = [...document.querySelectorAll('.pick3')], card = cards[i].querySelector('.card'), slot = document.querySelector('.dstrip i');
    FX.sound('drop'); FX.buzz(20);
    cards[i].style.cssText = 'position:relative;z-index:30;opacity:1';
    document.querySelector('.pickinfo').animate([{}, {opacity:0}], {duration:FX.ms(200), fill:'forwards'});
    const runs = cards.filter((_, k) => k !== i).map(p => p.animate([{}, {opacity:0, transform:'translateY(60px) scale(.8) rotate(8deg)'}], {duration:FX.ms(260), fill:'forwards'}));
    if (slot) {
      const a = card.getBoundingClientRect(), b = slot.getBoundingClientRect();
      runs.push(card.animate([{transform:'none'}, {transform:'translateY(-18px) scale(1.12)', offset:.25},
        {transform:`translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width})`}],
        {duration:FX.ms(480), easing:'cubic-bezier(.5,0,.3,1)', fill:'forwards'}));
    }
    await Promise.all(runs.map(x => x.finished.catch(() => {})));
    return card;
  }
  function road(run, R) {
    const next = R.road[run.stage], t = Trainers.get(next.id);
    show(`${head()}
      <div class="lg-head"><h2>Ligue de ${R.name}</h2>${hearts(run.lives)}</div>${badges(R, Math.min(run.stage, R.badges))}
      <div class="lg-next" style="--c:${Trainers.color(t)}">${Trainers.face(t, ART)}
        <div><small>Duel ${run.stage + 1}/${R.road.length} · ${KINDS[next.kind]}</small><b>${t.name}</b><small>${t.title}</small>
          <span class="aces">${t.team.slice(0, 4).map(id => `<img src="${ART(id)}" alt="${CARDS[id].name}" loading="lazy">`).join('')}</span></div></div>
      <button class="btn primary big" data-lg="fight">${icon('battle')} ${run.match ? 'Reprendre le duel' : 'Affronter'}</button>
      ${perkLine(run)}<h3>Ton deck</h3><p class="muted">Maintiens une carte pour lire son talent.</p>${deckGrid(run)}
      <h3>Le parcours</h3>
      <ol class="route">${R.road.map((s, i) => { const x = Trainers.get(s.id); return `<li class="${i < run.stage ? 'done' : i === run.stage ? 'now' : 'locked'}" style="--c:${Trainers.color(x)}">
        ${Trainers.face(x, ART)}<span><b>${x.name}</b><small>${KINDS[s.kind]}</small></span>${i < run.stage ? icon('check') : ''}</li>`; }).join('')}</ol>`);
  }
  function reward(run, R) {
    const beaten = Trainers.get(R.road[run.stage - 1].id);
    const badge = run.stage <= R.badges ? `${R.road[run.stage - 1].kind === 'ile' ? 'Sceau' : 'Badge'} ${run.stage}/${R.badges} obtenu !` : 'Étape franchie !';
    if (step?.take) return show(`${back('reward', 'Retour')}<h2>Qui laisse sa place ?</h2><p class="muted">Touche le Pokémon que ${esc(CARDS[step.take].name)} remplace.</p>${deckGrid(run, 'release')}`);
    if (step?.aug) { const ok = new Set(canEnchant(run, step.aug).map(e => e.id));
      return show(`${back('reward', 'Retour')}<div class="lg-head2" style="--c:${PT.AUGS[step.aug].color}">${medal(PT.AUGS[step.aug])}<div><h2>${PT.AUGS[step.aug].name}</h2><p>${PT.AUGS[step.aug].text}</p></div></div><p class="muted">Touche le Pokémon qui la reçoit (elle remplace son amélioration actuelle).</p>
        <div class="lg-deck">${run.deck.map(e => `<div class="slot ${ok.has(e.id) ? '' : 'no'}">${owned(e, 'data-lg="boonto"')}</div>`).join('')}</div>`); }
    if (step?.train) return show(`${back('reward', 'Retour')}<h2>Entraînement</h2><p class="muted">Touche le Pokémon qui gagne +${TRAIN} PC pour toute l'aventure (+${TRAIN_MAX} au plus).</p>${deckGrid(run, 'coach')}`);
    show(`${head()}<div class="lg-head"><h2>Victoire contre ${beaten.name}</h2>${hearts(run.lives)}</div>${badges(R, Math.min(run.stage, R.badges))}
      <p class="won">${badge}${run.healed ? ' Le Centre Pokémon te rend une vie.' : ''}</p>
      <h3>${run.reward.grow ? `Ajoute un Pokémon à ton deck (${run.deck.length + 1}/12)` : 'Capture un Pokémon'}</h3>${run.reward.offers.map(id => offer(id, 'take', run.reward.grow ? 'Ajouter' : 'Capturer')).join('')}
      ${run.reward.grow ? '' : `<h3>Ou bien améliore une carte</h3>`}${run.reward.grow ? '' : run.mode === 'draft' ? picks((run.reward.enchant || []).filter(k => PT.AUGS[k]), PT.AUGS, 'aug', 'aug')
        : `<button class="btn gold big" data-lg="train">${icon('wand')} Entraîner un de tes Pokémon (+${TRAIN} PC)</button>`}
      ${run.reward.grow ? '' : '<button class="link" data-lg="skip">Ne rien prendre</button>'}`);
    Juice.cascade(document.querySelectorAll('.league .offer'), {y:40, step:110});
    deal();
  }
  function ending(run, R) {
    const won = run.over === 'won';
    show(`${back('regions', 'Les Ligues')}<h2>${won ? `Maître de la Ligue de ${R.name} !` : 'Aventure terminée'}</h2>${badges(R, Math.min(run.stage, R.badges))}
      <p class="muted">${won ? `${R.road.length} duels remportés. Voici l'équipe de ton sacre.` : `Tu t'es arrêté au duel ${run.stage + 1}/${R.road.length}, contre ${Trainers.get(R.road[run.stage].id).name}.`}</p>
      ${deckGrid(run)}<button class="btn primary big" data-lg="restart">${icon('swap')} Nouvelle aventure</button>`);
    if (won) FX.confetti();
  }

  function fight() {
    const run = current();
    if (!run || run.over || run.reward) return;
    const stage = stageOf(run), level = tier(run).level;
    if (run.match) return ui.resumeMatch(run.match, level);
    const mine = run.deck.map(e => ({...e}));
    if (run.perk) mine.perk = run.perk;
    ui.startMatch({foeId:stage.id, level, decks:[mine, foeDeck(run)]});
  }

  return {
    regions, fight,
    kit:{picks, medal, deal, dealCards, fly, celebrate, equip, owned, perkLine, cascade:q => Juice.cascade(document.querySelectorAll(q), {y:40, step:70})},
    open:() => { const s = load(); s.last ? open(s.last) : regions(); },
    keep:data => update(run => { run.match = data; }),       // le duel en cours suit l'aventure
    record(winner) {
      return update((run, s) => {
        settle(run, winner);
        if (run.over === 'won') { s.trophies[run.region] = (s.trophies[run.region] || 0) + 1; ui.enshrine(run); }
      });
    },
    current,
    level:() => { const run = current(); return run && !run.over ? tier(run).level : 'normal'; },
    // pour l'accueil : la dernière aventure en cours
    summary() {
      const run = current();
      if (!run || run.over) return null;
      const R = BY_NAME[run.region];
      return {region:R.name, stage:run.stage + 1, total:R.road.length, lives:run.lives, foe:Trainers.get(R.road[run.stage].id).name, match:!!run.match, reward:!!run.reward};
    },
    click(d, t) {
      FX.sound('pick');
      const run = current(), mon = +(d.mon || 0);
      if (d.lg === 'regions') return regions();
      if (d.lg === 'region') { step = null; return open(d.region); }
      if (d.lg === 'fight') return fight();
      if (d.lg === 'style') { style = d.style; return open(load().last); }
      if (d.lg === 'perk') {
        if (moving) return;
        moving = true;
        return celebrate(t, PT.PERKS[d.perk]).then(() => {
          moving = false;
          if (!t.isConnected) return;                    // l'écran a changé entre-temps
          update(r => choosePerk(r, d.perk));
          open(run.region);
        });
      }
      if (d.lg === 'look') return look(run, +d.i);
      if (d.lg === 'draft') return take(run, +d.i);
      if (d.lg === 'starter') {
        const s = load();
        s.runs[s.last] = (style === 'draft' ? newDraft : newRun)(s.last, mon); save(s);
        FX.sound('up'); return open(s.last);
      }
      if (d.lg === 'reward') { step = null; return open(run.region); }
      if (d.lg === 'take' && run.reward?.grow) {
        update(r => { if (r.reward) capture(r, mon); });
        FX.sound('up'); toast(`${CARDS[mon].name} rejoint ton deck !`);
        open(run.region);
        return Juice.cascade([...document.querySelectorAll('.lg-deck .slot')].slice(-1), {y:-80, max:1});
      }
      if (d.lg === 'take') { step = {take:mon}; return open(run.region); }
      if (d.lg === 'aug') { step = {aug:d.aug}; return open(run.region); }
      if (d.lg === 'boonto') {
        const id = +t.dataset.peek, key = step?.aug;
        if (!canEnchant(run, key).some(e => e.id === id)) return toast('Cette amélioration ne convient pas à ce Pokémon.');
        if (moving) return;
        moving = true;
        return equip(t, PT.AUGS[key]).then(() => {
          moving = false;
          if (!t.isConnected) return;
          update(r => { if (r.reward) enchant(r, key, id); });
          step = null; toast(`${CARDS[id].name} : ${PT.AUGS[key].name} !`);
          open(run.region);
        });
      }
      if (d.lg === 'train') { step = {train:true}; return open(run.region); }
      if (d.lg === 'release' || d.lg === 'coach') {
        if (d.lg === 'coach' && run.deck.find(e => e.id === mon).lv >= TRAIN_MAX) return toast('Ce Pokémon est déjà au maximum.');
        const id = step?.take;
        update(r => { if (r.reward) d.lg === 'release' ? capture(r, id, mon) : train(r, mon); });
        step = null; FX.sound('up');
        toast(d.lg === 'release' ? `${CARDS[id].name} rejoint ton deck !` : `${CARDS[mon].name} gagne +${TRAIN} PC !`);
        return open(run.region);
      }
      if (d.lg === 'skip') { update(r => { r.reward = null; }); return open(run.region); }
      if (d.lg === 'quit') return sheet(`<h3>Abandonner l'aventure ?</h3><p class="center">Ton deck de ${run.region} et tes badges seront perdus.</p>
        <div class="row"><button class="btn danger" data-lg="abandon">Abandonner</button><button class="btn" data-close>Continuer</button></div>`);
      if (d.lg === 'abandon') {
        const s = load();
        delete s.runs[s.last]; s.last = null; save(s); closeModal();
        toast(`Ligue de ${run.region} abandonnée.`);
        return regions();
      }
      if (d.lg === 'restart') {
        const s = load();
        delete s.runs[s.last]; save(s); closeModal();
        return open(s.last);
      }
    },
  };
};
})();
