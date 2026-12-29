// La Ligue : une aventure façon roguelike, une région à la fois. On part avec un partenaire et des
// Pokémon modestes ; chaque victoire fait grandir le deck. Trois vies.
(() => {
'use strict';
const {CARDS, TYPES, Bot} = PT;
const LIVES = 3, TRAIN = 2, TRAIN_MAX = 6;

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
const stageOf = run => BY_NAME[run.region].road[run.stage];
// la difficulté monte le long du parcours : niveau du bot, taille de ses Pokémon, PC en plus ou en moins
function tier(run) {
  const t = run.stage / (BY_NAME[run.region].road.length - 1);
  return {level:t < .35 ? 'facile' : t < .9 ? 'normal' : 'expert', cap:t < .15 ? 3 : t < .35 ? 4 : t < .6 ? 5 : 6, lv:t < .4 ? -2 : t < .75 ? -1 : 0};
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
  return deck.map(id => ({id, lv}));
}
// trois Pokémon à capturer : un du dresseur battu, un du type que vous jouez le plus, et de la surprise
function offers(run, rand = Math.random) {
  const R = BY_NAME[run.region], beaten = Trainers.get(R.road[run.stage - 1].id), t = run.stage / R.road.length;
  const [lo, hi] = t < .2 ? [3, 4] : t < .45 ? [3, 5] : [4, 6];
  const owned = new Set(run.deck.map(e => e.id)), out = [];
  const add = list => { const free = list.filter(c => !owned.has(c.id) && !out.includes(c.id)); if (free.length) out.push(fromRegion(R, free, rand).id); };
  const range = pool(R).filter(c => c.cost >= lo && c.cost <= hi);
  add(beaten.team.map(id => CARDS[id]).filter(c => c.cost <= hi));
  if (run.stage === Math.ceil(R.badges / 2) || run.stage === R.badges) add(pool(R).filter(c => c.legend));    // un légendaire aux grands moments
  const count = {};
  for (const e of run.deck) for (const type of CARDS[e.id].types) count[type] = (count[type] || 0) + 1;
  const main = +Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  add(range.filter(c => c.types.includes(main)));
  for (let k = 0; out.length < 3 && k < 20; k++) add(range);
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
    run.reward = {offers:offers(run, rand)};
  } else if (winner === 1 && --run.lives <= 0) run.over = 'lost';
}
const capture = (run, id, out) => { run.deck = run.deck.map(e => e.id === out ? {id, lv:0} : e); run.reward = null; };
const train = (run, id) => { const e = run.deck.find(x => x.id === id); e.lv = Math.min(TRAIN_MAX, e.lv + TRAIN); run.reward = null; };

PT.LeagueRules = {REGIONS, BY_NAME, KINDS, LIVES, TRAIN, TRAIN_MAX, newRun, stageOf, tier, foeDeck, offers, settle, capture, train};

// ---------- écrans ----------
PT.League = ui => {
  const {$, esc, store, sheet, closeModal, screen, cardHTML, talentLines, typeTags, toast, ART} = ui;
  const {icon} = PT;
  const load = () => { const s = store.get('league', null); return s?.v === 1 ? s : {v:1, runs:{}, trophies:{}, last:null}; };
  const save = s => store.set('league', s);
  // l'aventure d'une région, ou null ; une sauvegarde devenue illisible est abandonnée
  const runOf = (s, name) => { const r = s.runs[name]; return r && BY_NAME[name] && r.deck?.length === 12 && r.deck.every(e => CARDS[e.id]) && (r.over || BY_NAME[name].road[r.stage]) ? r : null; };
  const current = () => { const s = load(); return s.last ? runOf(s, s.last) : null; };
  const update = change => { const s = load(), run = runOf(s, s.last); if (run) { change(run, s); save(s); } return run; };
  let step = null;          // récompense en cours de choix : {take:id} ou {train:true}

  const hearts = n => `<span class="hearts" aria-label="${n} vies">${Array.from({length:LIVES}, (_, i) => `<i class="${i < n ? 'on' : ''}">${icon('heart')}</i>`).join('')}</span>`;
  // badges dessinés pour ce jeu : une forme par étape, à la couleur du type du champion
  const SHAPES = ['12,2 22,20 2,20', '12,1 22,12 12,23 2,12', '12,2 22,10 18,22 6,22 2,10', '7,3 17,3 23,12 17,21 7,21 1,12',
    '8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8', '3,3 21,3 21,13 12,23 3,13', '12,1 15,9 23,12 15,15 12,23 9,15 1,12 9,9', '12,2 15,9 22,9 16,14 19,22 12,17 5,22 8,14 2,9 9,9'];
  const colorOf = id => Trainers.color(Trainers.get(id));
  const badges = (R, won) => `<div class="badges">${R.road.slice(0, R.badges).map((s, i) =>
    `<svg viewBox="0 0 24 24" class="${i < won ? 'won' : ''}" style="--c:${colorOf(s.id)}" aria-label="Badge ${i + 1}${i < won ? ' obtenu' : ''}"><polygon points="${SHAPES[i % SHAPES.length]}"/></svg>`).join('')}</div>`;
  const entry = (e, attr) => `<div class="slot">${cardHTML(e.id, {power:CARDS[e.id].power + e.lv, attr:`data-peek="${e.id}" data-lv="${e.lv}" ${attr || ''}`})}${e.lv ? `<strong class="lvtag">+${e.lv}</strong>` : ''}</div>`;
  const deckGrid = (run, action) => `<div class="lg-deck">${run.deck.map(e => entry(e, action ? `data-lg="${action}"` : '')).join('')}</div>`;
  // un Pokémon proposé : la carte à gauche, son talent lisible à droite
  const offer = (id, action, label) => `<div class="offer">${cardHTML(id, {attr:`data-peek="${id}" data-lg="${action}"`})}
    <div><h4>${esc(CARDS[id].name)}<small>Coût ${CARDS[id].cost} · ${CARDS[id].power} PC</small></h4><div>${typeTags(id)}</div>${talentLines(id).join('')}
    <button class="btn primary" data-lg="${action}" data-mon="${id}">${label}</button></div></div>`;
  const back = (to, label) => `<button class="btn back" ${to === 'home' ? 'data-go="home"' : `data-lg="${to}"`}>‹ ${label}</button>`;

  function show(html) { ui.tab('league'); $('#sub').textContent = 'Ligue Pokémon'; screen(`<div class="panel league">${html}</div>`); }

  // ---- choisir sa région ----
  function regions() {
    step = null;
    const s = load();
    show(`${back('home', 'Accueil')}<h2>Choisis ta Ligue</h2>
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
    if (run.reward) return reward(run, R);
    road(run, R);
  }
  function begin(R) {
    show(`${back('regions', 'Les Ligues')}<h2>Ligue de ${R.name}</h2>${badges(R, 0)}
      <p class="muted">${R.road.length} duels. Tu pars avec un partenaire et onze Pokémon modestes. Chaque victoire : capture un Pokémon, ou entraîne l'un des tiens.</p>
      <h3>Choisis ton partenaire</h3>
      ${R.starters.map(id => offer(id, 'starter', 'Partir avec lui')).join('')}`);
  }
  function road(run, R) {
    const next = R.road[run.stage], t = Trainers.get(next.id);
    show(`${back('regions', 'Les Ligues')}
      <div class="lg-head"><h2>Ligue de ${R.name}</h2>${hearts(run.lives)}</div>${badges(R, Math.min(run.stage, R.badges))}
      <div class="lg-next" style="--c:${Trainers.color(t)}">${Trainers.face(t, ART)}
        <div><small>Duel ${run.stage + 1}/${R.road.length} · ${KINDS[next.kind]}</small><b>${t.name}</b><small>${t.title}</small>
          <span class="aces">${t.team.slice(0, 4).map(id => `<img src="${ART(id)}" alt="${CARDS[id].name}" loading="lazy">`).join('')}</span></div></div>
      <button class="btn primary big" data-lg="fight">${icon('battle')} ${run.match ? 'Reprendre le duel' : 'Affronter'}</button>
      <h3>Ton deck</h3><p class="muted">Maintiens une carte pour lire son talent.</p>${deckGrid(run)}
      <h3>Le parcours</h3>
      <ol class="route">${R.road.map((s, i) => { const x = Trainers.get(s.id); return `<li class="${i < run.stage ? 'done' : i === run.stage ? 'now' : 'locked'}" style="--c:${Trainers.color(x)}">
        ${Trainers.face(x, ART)}<span><b>${x.name}</b><small>${KINDS[s.kind]}</small></span>${i < run.stage ? icon('check') : ''}</li>`; }).join('')}</ol>
      <button class="link" data-lg="quit">Abandonner cette aventure</button>`);
  }
  function reward(run, R) {
    const beaten = Trainers.get(R.road[run.stage - 1].id);
    const badge = run.stage <= R.badges ? `${R.road[run.stage - 1].kind === 'ile' ? 'Sceau' : 'Badge'} ${run.stage}/${R.badges} obtenu !` : 'Étape franchie !';
    if (step?.take) return show(`${back('reward', 'Retour')}<h2>Qui laisse sa place ?</h2><p class="muted">Touche le Pokémon que ${esc(CARDS[step.take].name)} remplace.</p>${deckGrid(run, 'release')}`);
    if (step?.train) return show(`${back('reward', 'Retour')}<h2>Entraînement</h2><p class="muted">Touche le Pokémon qui gagne +${TRAIN} PC pour toute l'aventure (+${TRAIN_MAX} au plus).</p>${deckGrid(run, 'coach')}`);
    show(`${back('regions', 'Les Ligues')}<div class="lg-head"><h2>Victoire contre ${beaten.name}</h2>${hearts(run.lives)}</div>${badges(R, Math.min(run.stage, R.badges))}
      <p class="won">${badge}${run.healed ? ' Le Centre Pokémon te rend une vie.' : ''}</p>
      <h3>Capture un Pokémon</h3>${run.reward.offers.map(id => offer(id, 'take', 'Capturer')).join('')}
      <h3>Ou bien</h3><button class="btn gold big" data-lg="train">${icon('wand')} Entraîner un de tes Pokémon (+${TRAIN} PC)</button>
      <button class="link" data-lg="skip">Ne rien prendre</button>`);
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
    ui.startMatch({foeId:stage.id, level, decks:[run.deck.map(e => ({...e})), foeDeck(run)]});
  }

  return {
    regions, fight,
    open:() => { const s = load(); s.last ? open(s.last) : regions(); },
    keep:data => update(run => { run.match = data; }),       // le duel en cours suit l'aventure
    record(winner) {
      return update((run, s) => {
        settle(run, winner);
        if (run.over === 'won') s.trophies[run.region] = (s.trophies[run.region] || 0) + 1;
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
      if (d.lg === 'starter') {
        const s = load();
        s.runs[s.last] = newRun(s.last, mon); save(s);
        FX.sound('up'); return open(s.last);
      }
      if (d.lg === 'reward') { step = null; return open(run.region); }
      if (d.lg === 'take') { step = {take:mon}; return open(run.region); }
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
        <div class="row"><button class="btn danger" data-lg="restart">Abandonner</button><button class="btn" data-close>Continuer</button></div>`);
      if (d.lg === 'restart') {
        const s = load();
        delete s.runs[s.last]; save(s); closeModal();
        return open(s.last);
      }
    },
  };
};
})();
