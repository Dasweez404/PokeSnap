// Le Défi du jour : mêmes tirages, même adversaire et mêmes lieux pour tout le monde, tirés de la date.
// Le Panthéon : les decks qui ont remporté une Ligue.
(() => {
'use strict';
const {CARDS, LeagueRules:L} = PT;
const PICKS = 12, CURVE = [2, 1, 3, 4, 2, 1, 5, 3, 2, 6, 3, 2], HALL = 40;

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
// hasard reproductible (mulberry32)
const seeded = seed => () => {
  seed = seed + 0x6D2B79F5 >>> 0;
  let t = Math.imul(seed ^ seed >>> 15, seed | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const shuffled = (list, rand) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// tout ce que le jour impose ; les tirages ne dépendent pas des choix du joueur
function challenge(day) {
  const rand = seeded(hash(day));
  const region = L.REGIONS[Math.floor(rand() * L.REGIONS.length)];
  const stage = 4 + Math.floor(rand() * (region.road.length - 7));        // ni le début ni la finale
  const perks = shuffled(Object.keys(PT.PERKS), rand).slice(0, 3);
  const pool = shuffled(Object.values(CARDS), rand), used = new Set();
  const rounds = CURVE.map(cost => {
    const three = pool.filter(c => c.cost === cost && !used.has(c.id)).slice(0, 3);
    three.forEach(c => used.add(c.id));
    return three.map(c => c.id);
  });
  const augs = shuffled(Object.keys(PT.AUGS).filter(k => k !== 'encore'), rand).slice(0, 3);
  const foe = L.foeDeck({region:region.name, stage, mode:'draft'}, rand);
  return {day, region:region.name, stage, foeId:region.road[stage].id, level:'normal', perks, rounds, augs, foe, seed:hash(day + ' duel') || 1};
}
// le deck du joueur tel qu'il entre en duel
function myDeck(state) {
  const deck = state.picks.map(id => ({id, ...(state.aug?.id === id && {aug:state.aug.key})}));
  deck.perk = state.perk;
  return deck;
}
function score(g) {
  const lanes = [0, 1, 2].map(i => g.leader(i)), sum = p => [0, 1, 2].reduce((s, i) => s + g.total(p, i), 0);
  return {won:g.s.winner === 0 ? 1 : g.s.winner === 1 ? 0 : .5, lanes:lanes.filter(l => l === 0).length, mine:sum(0), theirs:sum(1)};
}
// jours d'affilée avec un résultat, en comptant à rebours depuis `day`
function streak(log, day) {
  const d = new Date(day + 'T12:00:00');
  let n = 0;
  if (!log[day]) d.setDate(d.getDate() - 1);
  while (log[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
PT.DailyRules = {PICKS, CURVE, dayKey, hash, seeded, challenge, myDeck, score, streak};

// ---------- écrans ----------
PT.Daily = ui => {
  const {$, esc, store, screen, sheet, closeModal, toast, ART, startMatch, resumeMatch, kit, cardHTML, typeTags, talentLines} = ui;
  const {icon} = PT;
  let chosen = null, moving = false, aug = null;

  const fresh = (day, log = {}) => ({v:1, day, perk:null, picks:[], aug:null, match:null, result:null, log});
  // la tentative du jour ; un nouveau jour repart de zéro mais garde l'historique
  function load() {
    const s = store.get('daily', null), day = dayKey();
    if (s?.v !== 1) return fresh(day);
    return s.day === day && s.picks.every(id => CARDS[id]) ? s : fresh(day, s.log);
  }
  const save = s => store.set('daily', s);
  const update = change => { const s = load(); change(s); save(s); return s; };
  const frDay = day => new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'}).replace(/\b1\b/, '1er');

  const head = (title, small = '') => `<div class="lg-top"><button class="btn back" data-go="league">‹ Les Ligues</button></div><div class="lg-head"><h2>${title}</h2><span class="muted">${small}</span></div>`;
  function show(html) { ui.tab('league'); $('#sub').textContent = 'Défi du jour'; screen(`<div class="panel league">${html}</div>`); }

  function open() {
    const s = load(), c = challenge(s.day);
    save(s); chosen = null; aug = null;
    if (s.result && !s.match) return done(s, c);
    if (!s.perk) return perk(s, c);
    if (s.picks.length < PICKS) return draft(s, c);
    if (!s.aug) return augment(s, c);
    ready(s, c);
  }
  function perk(s, c) {
    show(`${head('Défi du jour', frDay(s.day))}
      <div class="dyintro">${Trainers.face(Trainers.get(c.foeId), ART)}<p>Aujourd'hui tu affrontes <b>${Trainers.get(c.foeId).name}</b> (${c.region}). Les tirages, l'adversaire et les lieux sont les mêmes pour tout le monde. Seul le premier résultat compte.</p></div>
      <h3>Ton avantage</h3>${kit.picks(c.perks, PT.PERKS, 'perk', 'perk', 'dy')}`);
    kit.deal();
  }
  function draft(s, c, deal = true) {
    const n = s.picks.length, three = c.rounds[n];
    chosen = null;
    show(`${head(`Draft · ${n + 1}/${PICKS}`, 'Coût ' + CURVE[n])}
      <div class="dbar"><i style="width:${n / PICKS * 100}%"></i></div>
      <div class="picks3">${three.map((id, i) => `<div class="pick3">${kit.owned({id}, `data-dy="look" data-i="${i}"`)}</div>`).join('')}</div>
      <div class="pickinfo"><p class="muted">Touche une carte pour la lire.</p></div>
      <h3>Ton deck <small>${n}/${PICKS}</small></h3><div class="dstrip">${s.picks.map(id => kit.owned({id})).join('')}${'<i></i>'.repeat(PICKS - n)}</div>`);
    if (deal) kit.dealCards();
  }
  function augment(s, c) {
    const deck = s.picks.map(id => ({id}));
    if (aug) {
      const a = PT.AUGS[aug];
      return show(`${head('Ton amélioration')}<div class="lg-head2" style="--c:${a.color}">${kit.medal(a)}<div><h2>${a.name}</h2><p>${a.text}</p></div></div>
        <p class="muted">Touche le Pokémon qui la reçoit.</p>
        <div class="lg-deck">${deck.map(e => `<div class="slot ${a.ok(CARDS[e.id]) ? '' : 'no'}">${kit.owned(e, 'data-dy="target"')}</div>`).join('')}</div>
        <button class="link" data-dy="unaug">Choisir une autre amélioration</button>`);
    }
    const usable = c.augs.filter(k => s.picks.some(id => PT.AUGS[k].ok(CARDS[id])));
    show(`${head('Ton amélioration')}<p class="muted">Une seule, pour une seule carte.</p>${kit.picks(usable.length ? usable : ['pow2'], PT.AUGS, 'aug', 'aug', 'dy')}`);
    kit.deal();
  }
  function ready(s, c) {
    const t = Trainers.get(c.foeId);
    show(`${head('Défi du jour', frDay(s.day))}
      <div class="lg-next" style="--c:${Trainers.color(t)}">${Trainers.face(t, ART)}<div><small>${c.region}</small><b>${t.name}</b><small>${t.title}</small>
        <span class="aces">${t.team.slice(0, 4).map(id => `<img src="${ART(id)}" alt="${CARDS[id].name}" loading="lazy">`).join('')}</span></div></div>
      <button class="btn primary big" data-dy="fight">${icon('battle')} ${s.match ? 'Reprendre le duel' : s.result ? 'Rejouer pour t\'entraîner' : 'Relever le défi'}</button>
      ${kit.perkLine(s)}<h3>Ton deck</h3><div class="lg-deck">${myDeck(s).map(e => `<div class="slot">${kit.owned(e)}</div>`).join('')}</div>`);
  }
  const verdict = r => r.won === 1 ? 'Victoire' : r.won ? 'Égalité' : 'Défaite';
  const summary = (day, r) => `PokéTriade · Défi du ${day}\n${verdict(r)} · ${r.lanes} lieu${r.lanes > 1 ? 'x' : ''} sur 3 · ${r.mine} PC contre ${r.theirs}`;
  function done(s, c) {
    const r = s.result, days = Object.keys(s.log).sort().reverse().slice(0, 7), run = streak(s.log, s.day);
    show(`${head('Défi du jour', frDay(s.day))}
      <div class="dyscore ${r.won === 1 ? 'good' : r.won ? 'even' : 'bad'}"><b>${verdict(r)}</b>
        <span><em>${r.lanes}/3</em>lieux</span><span><em>${r.mine}</em>tes PC</span><span><em>${r.theirs}</em>ses PC</span></div>
      <p class="center">Contre ${Trainers.get(c.foeId).name} · ${run} jour${run > 1 ? 's' : ''} d'affilée</p>
      <button class="btn primary big" data-dy="share">${icon('swap')} Partager mon résultat</button>
      <button class="btn big" data-dy="retry">Rejouer pour t'entraîner</button>
      <p class="muted">Un nouveau défi arrive chaque jour à minuit.</p>
      <h3>Tes derniers défis</h3><ol class="dylog">${days.map(d => `<li class="${s.log[d].won === 1 ? 'good' : s.log[d].won ? 'even' : 'bad'}"><span>${frDay(d)}</span><b>${verdict(s.log[d])} ${s.log[d].mine}–${s.log[d].theirs}</b></li>`).join('')}</ol>`);
  }

  function fight() {
    const s = load(), c = challenge(s.day);
    if (!s.perk || s.picks.length < PICKS || !s.aug) return open();
    if (s.match) return resumeMatch(s.match, c.level, 'daily');
    startMatch({foeId:c.foeId, as:'daily', level:c.level, game:PT.Game.create([myDeck(s), c.foe.map(e => ({...e}))], c.seed)});
  }

  // ---- le draft : lire puis prendre ----
  function look(i) {
    const s = load(), id = challenge(s.day).rounds[s.picks.length][i], cards = [...document.querySelectorAll('.pick3')];
    if (moving) return;
    if (chosen === i) return take(i);
    chosen = i;
    cards.forEach((p, k) => p.classList.toggle('on', k === i));
    document.querySelector('.picks3').classList.add('has');
    const box = document.querySelector('.pickinfo');
    box.innerHTML = `<h4>${esc(CARDS[id].name)}</h4><div>${typeTags(id)}</div>${talentLines(id).join('')}<button class="btn primary big" data-dy="take" data-i="${i}">Prendre</button>`;
    box.animate([{opacity:0, translate:'0 14px'}, {opacity:1, translate:'0 0'}], {duration:FX.ms(240), easing:'ease-out'});
    FX.sound('pick'); FX.buzz(10);
  }
  async function take(i) {
    if (moving) return;
    moving = true;
    const day = load().day, card = await kit.fly(i);
    moving = false;
    if (!card.isConnected) return;
    const s = update(s => { if (s.day === day && s.picks.length < PICKS) s.picks.push(challenge(day).rounds[s.picks.length][i]); });
    open();
    if (s.picks.length === PICKS) { FX.sound('win'); FX.confetti(); toast('Deck prêt !'); }
  }

  // ---- le Panthéon ----
  const hall = () => store.get('hall', []);
  function enshrine(run) {
    const entry = {day:dayKey(), region:run.region, mode:run.mode || 'classic', ...(run.perk && {perk:run.perk}), deck:run.deck.map(({id, aug, lv}) => ({id, ...(aug && {aug}), ...(lv && {lv})}))};
    store.set('hall', [entry, ...hall()].slice(0, HALL));
  }
  function pantheon() {
    const list = hall().filter(e => L.BY_NAME[e.region] && e.deck.every(c => CARDS[c.id]));
    ui.tab('league'); $('#sub').textContent = 'Panthéon';
    screen(`<div class="panel league">${head('Panthéon', `${new Set(list.map(e => e.region)).size}/${L.REGIONS.length} Ligues`)}
      <div class="crowns">${L.REGIONS.map(R => { const n = list.filter(e => e.region === R.name).length, t = Trainers.get(R.road[R.road.length - 1].id);
        return `<div class="${n ? 'won' : ''}" style="--c:${Trainers.color(t)}">${Trainers.face(t, ART)}<b>${R.name}</b>${n ? `<em>×${n}</em>` : ''}</div>`; }).join('')}</div>
      ${list.length ? list.map(e => `<section class="fame"><h4>Ligue de ${e.region}<small>${e.mode === 'draft' ? 'Draft' : 'Classique'} · ${frDay(e.day)}</small></h4>
        ${e.perk ? kit.perkLine(e) : ''}<div class="lg-deck">${e.deck.map(c => `<div class="slot">${kit.owned(c)}</div>`).join('')}</div></section>`).join('')
        : '<p class="muted center">Remporte une Ligue pour graver ton équipe ici.</p>'}</div>`);
    kit.cascade('.crowns>div, .fame');
  }

  return {
    open, pantheon, enshrine,
    keep:data => update(s => { s.match = data; }),
    // fin d'un duel du jour : le premier résultat est le bon, les suivants ne sont que de l'entraînement
    record(g, forfeited) {
      update(s => {
        s.match = null;
        if (s.result) return;
        s.result = forfeited ? {won:0, lanes:0, mine:score(g).mine, theirs:score(g).theirs} : score(g);
        s.log[s.day] = s.result;
      });
    },
    // pour l'accueil et le choix de la Ligue
    status() { const s = load(); return s.result ? verdict(s.result) : s.match ? 'duel en cours' : s.perk ? 'draft en cours' : 'à relever'; },
    click(d, t) {
      FX.sound('pick');
      if (d.dy === 'open') return open();
      if (d.dy === 'hall') return pantheon();
      if (d.dy === 'fight') return fight();
      if (d.dy === 'look') return look(+d.i);
      if (d.dy === 'take') return take(+d.i);
      if (d.dy === 'perk') {
        if (moving) return;
        moving = true;
        return kit.celebrate(t, PT.PERKS[d.perk]).then(() => {
          moving = false;
          if (!t.isConnected) return;
          update(s => { s.perk ||= d.perk; });
          open();
        });
      }
      if (d.dy === 'aug') { aug = d.aug; const s = load(); return augment(s, challenge(s.day)); }
      if (d.dy === 'unaug') { aug = null; const s = load(); return augment(s, challenge(s.day)); }
      if (d.dy === 'target') {
        const id = +t.dataset.peek, key = aug;
        if (moving || !key) return;
        if (!PT.AUGS[key].ok(CARDS[id])) return toast('Cette amélioration ne convient pas à ce Pokémon.');
        moving = true;
        return kit.equip(t, PT.AUGS[key]).then(() => {
          moving = false;
          if (!t.isConnected) return;
          update(s => { s.aug = {key, id}; });
          open(); toast(`${CARDS[id].name} : ${PT.AUGS[key].name} !`);
        });
      }
      if (d.dy === 'retry') { const s = load(); return ready(s, challenge(s.day)); }
      if (d.dy === 'share') {
        const s = load(), text = `${summary(s.day, s.result)}\n${location.origin}${location.pathname}`;
        if (navigator.share) return navigator.share({text}).catch(() => {});
        return navigator.clipboard?.writeText(text).then(() => toast('Résultat copié !'), () => sheet(`<h3>Mon résultat</h3><p class="center">${esc(text)}</p><div class="row"><button class="btn" data-close>Fermer</button></div>`));
      }
    },
  };
};
})();
