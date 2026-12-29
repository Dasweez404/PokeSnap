(() => {
'use strict';
const {CARDS, TYPES, LOCS, A, WHEN, Game, Bot, textOf, CASTFORM} = PT;
const $ = s => document.querySelector(s);
const ART = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('pt_' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pt_' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const app = $('#app'), modal = $('#modal');
let deck = store.get('deck', []).filter(id => CARDS[id]);
let level = store.get('level', 'expert');
let game = null, staged = [], megaPick = null, selected = null, megaMode = false, busy = false, seen = new Set();
let filter = {q:'', type:'', cost:'', gen:'', mega:''};

// ---------- cartes ----------
function cardHTML(id, o = {}) {
  const d = CARDS[id], pid = o.pid ?? id, pow = o.power ?? d.power;
  const trend = pow > d.power ? 'up' : pow < d.power ? 'down' : '';
  return `<button class="card ${o.cls || ''}" ${o.attr || ''} style="--t1:${TYPES[d.types[0]][1]};--t2:${TYPES[d.types[1] || d.types[0]][1]}" aria-label="${esc(o.name || d.name)}, coût ${d.cost}, ${pow} PC">
    <img src="${ART(pid)}" alt="" loading="lazy"><b class="cost">${o.cost ?? d.cost}</b><b class="pow ${trend}">${pow}</b>
    ${o.status ? `<i>${o.status}</i>` : ''}<span>${esc(o.name || d.name)}</span></button>`;
}
function boardCard(g, c, extra = '') {
  const f = g.formOf(c), m = c.mega;
  const st = (c.st.poison ? '☠️' : '') + (c.st.burn ? '🔥' : '') + (c.st.sleep ? '💤' : '');
  const fresh = !seen.has(c.u + ':' + (m?.pid || f?.pid || 0));
  return cardHTML(c.id, {power:g.power(c), pid:m?.pid || f?.pid, name:m?.name, status:st, cls:(m ? 'mega ' : '') + (fresh ? 'new ' : '') + extra,
    attr:`data-u="${c.u}"`});
}
function sheet(html) {
  modal.innerHTML = `<div class="sheet">${html}</div>`;
  modal.hidden = false;
}
const closeModal = () => { modal.hidden = true; };
function details(id, opts = {}) {
  const d = CARDS[id], a = A[d.key];
  const tags = d.types.map(t => `<span class="tag" style="background:${TYPES[t][1]}">${TYPES[t][0]}</span>`).join('');
  const lines = [a.when !== 'none' ? `<p><b>${WHEN[a.when]} :</b> ${esc(textOf(id))}</p>` : `<p>Pas de talent, mais beaucoup de PC.</p>`];
  if (id === 351) lines.push(`<p><b>Forme :</b> suit la météo du lieu (Feu, Eau ou Glace), +4 PC.</p>`);
  if (d.form) lines.push(`<p><b>Forme :</b> ${esc(d.form.text)}</p>`);
  if (d.megas.length) lines.push(`<p><b>Méga-Évolution :</b> +${PT.MEGA_BONUS} PC, soigne et immunise contre les statuts.</p>`);
  sheet(`${cardHTML(id, opts.card)}<h3>${esc(opts.card?.name || d.name)}</h3><div>${tags}</div>${lines.join('')}${opts.extra || ''}
    <div class="row">${opts.buttons || ''}<button class="btn" data-close>Fermer</button></div>`);
}

// ---------- accueil ----------
function home() {
  game = null;
  $('#sub').textContent = 'Duel de cartes';
  const trio = [...'xxx'].map(() => DEX[Math.floor(Math.random() * DEX.length)][0]);
  app.innerHTML = `<div class="home"><div class="trio">${trio.map(i => `<img src="${ART(i)}" alt="">`).join('')}</div>
    <button class="btn primary" data-go="play">⚔️ Combattre le bot</button>
    <label>Niveau du bot <select id="level">${['facile','normal','expert'].map(l => `<option ${l === level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <button class="btn gold" data-go="deck">🎴 Mon deck (${deck.length}/12)</button>
    <button class="btn" data-go="rules">📖 Règles</button>
    <small>${DEX.length} cartes, toutes débloquées</small></div>`;
}
function rules() {
  sheet(`<h3>Règles</h3>
  <p>6 tours, 3 lieux (révélés aux tours 1 à 3). Au tour N vous avez N Énergie et vous piochez 1 carte.</p>
  <p>Les deux camps jouent en même temps. Le camp en tête révèle ses cartes en premier.</p>
  <p>Après le tour 6, gagnez 2 lieux sur 3. En cas d'égalité, le total de PC départage.</p>
  <p><b>Méga-Évolution :</b> une par partie, sur un de vos Pokémon.</p>
  <p><b>☠️ Poison :</b> -1 PC par tour (Poison et Acier immunisés).<br><b>🔥 Brûlure :</b> -2 PC (Feu immunisé).<br><b>💤 Sommeil :</b> aucun talent (arrivée, aura, fin de tour) jusqu\'à la fin du tour suivant.</p>
  <div class="row"><button class="btn" data-close>Fermer</button></div>`);
}

// ---------- collection et deck ----------
function collection() {
  $('#sub').textContent = 'Collection et deck';
  const opt = (v, l, cur) => `<option value="${v}" ${String(v) === cur ? 'selected' : ''}>${l}</option>`;
  app.innerHTML = `<div class="deckbar" id="deckbar"></div><div class="filters">
    <input id="f-q" placeholder="🔍 Nom ou numéro" value="${esc(filter.q)}">
    <select id="f-type">${opt('', 'Tous types', filter.type)}${Object.entries(TYPES).map(([k, t]) => opt(k, t[0], filter.type)).join('')}</select>
    <select id="f-cost">${opt('', 'Tous coûts', filter.cost)}${[1,2,3,4,5,6].map(n => opt(n, 'Coût ' + n, filter.cost)).join('')}</select>
    <select id="f-gen">${opt('', 'Toutes gén.', filter.gen)}${[1,2,3,4,5,6,7,8,9].map(n => opt(n, 'Gén. ' + n, filter.gen)).join('')}</select>
    <select id="f-mega">${opt('', 'Toutes', filter.mega)}${opt('mega', 'Méga possible', filter.mega)}${opt('form', 'Formes', filter.mega)}${opt('leg', 'Légendaires et fabuleux', filter.mega)}</select>
    </div><div class="grid" id="grid"></div>`;
  deckbar(); grid();
}
function deckbar() {
  const slots = deck.slice().sort((a, b) => CARDS[a].cost - CARDS[b].cost).map(id => cardHTML(id, {attr:`data-rm="${id}"`}));
  while (slots.length < 12) slots.push('<div class="empty"></div>');
  $('#deckbar').innerHTML = `<div class="slots">${slots.join('')}</div><div class="row"><b>${deck.length}/12</b>
    <span><button class="btn" data-go="random">🎲 Aléatoire</button> <button class="btn" data-go="clear">Vider</button>
    <button class="btn primary" data-go="play" ${deck.length === 12 ? '' : 'disabled'}>Jouer</button></span></div>`;
}
function grid() {
  const q = filter.q.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const list = DEX.map(r => CARDS[r[0]]).filter(c =>
    (!q || c.name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').includes(q) || String(c.id) === q) &&
    (!filter.type || c.types.includes(+filter.type)) && (!filter.cost || c.cost === +filter.cost) &&
    (!filter.gen || c.gen === +filter.gen) &&
    (!filter.mega || (filter.mega === 'mega' ? c.megas.length : filter.mega === 'form' ? c.form || c.id === 351 : c.legend)));
  $('#grid').innerHTML = list.map(c => cardHTML(c.id, {attr:`data-id="${c.id}"`, cls:deck.includes(c.id) ? 'dim' : ''})).join('') || '<p>Aucun Pokémon ne correspond.</p>';
}
function setDeck(next) {
  deck = next; store.set('deck', deck);
  deckbar(); grid();
}

// ---------- partie ----------
function start() {
  const mine = deck.length === 12 ? deck : Bot.buildDeck();
  game = Game.create([mine, Bot.buildDeck()]);
  staged = []; megaPick = null; selected = null; megaMode = false; busy = false; seen = new Set();
  $('#sub').textContent = 'Combat · bot ' + level;
  render();
  toast(game.s.log);
}
const handCard = u => game.s.players[0].hand.find(c => c.u === u);
const energyLeft = () => game.s.players[0].energy - staged.reduce((s, m) => s + game.cost(handCard(m.u)), 0);
const canDrop = (c, i) => game.cost(c) <= energyLeft() && game.canPlay(0, c, i, staged.filter(m => m.lane === i).length);

function render() {
  const g = game, s = g.s, [me, foe] = s.players;
  const lanes = [0,1,2].map(i => {
    const lane = s.lanes[i], l = g.loc(i), mine = g.total(0, i), theirs = g.total(1, i);
    const pend = staged.filter(m => m.lane === i).map(m => {
      const c = handCard(m.u), mega = megaPick?.u === m.u ? CARDS[c.id].megas[megaPick.i] : null;
      return cardHTML(c.id, {cost:g.cost(c), power:CARDS[c.id].power + c.mod, cls:'staged' + (mega ? ' mega' : ''), attr:`data-staged="${c.u}"`});
    });
    const five = g.cap(i) > 4 ? ' five' : '';
    const target = selected && canDrop(handCard(selected), i) ? ' target' : '';
    return `<div class="lane"><div class="cards top${five}">${g.side(1, i).map(c => boardCard(g, c)).join('')}</div>
      <button class="place${target}" data-lane="${i}"><div class="score ${theirs > mine ? 'lead' : ''}">${theirs}</div>
      <div><strong>${l ? l.emoji + ' ' + esc(l.name) : '❔ Lieu caché'}</strong><small>${l ? esc(l.text) : 'Révélé au tour ' + (i + 1)}</small></div>
      <div class="score ${mine > theirs ? 'lead' : ''}">${mine}</div></button>
      <div class="cards${five}">${g.side(0, i).map(c => boardCard(g, c, megaPick?.u === c.u ? 'staged mega' : megaMode && CARDS[c.id].megas.length ? 'sel' : '')).join('')}${pend.join('')}</div></div>`;
  });
  const hand = me.hand.filter(c => !staged.some(m => m.u === c.u));
  const canMega = !me.mega && [...g.board(0), ...staged.map(m => handCard(m.u))].some(c => CARDS[c.id].megas.length);
  app.innerHTML = `<div class="foe"><span>🤖 Bot : ${foe.hand.length} cartes · ${foe.mega ? 'Méga utilisée' : 'Méga disponible'}</span><span>Tour ${s.turn}/${PT.TURNS}</span></div>
    <div class="board">${lanes.join('')}</div>
    <div class="me"><div class="hand">${hand.map(c => cardHTML(c.id, {cost:g.cost(c), power:CARDS[c.id].power + c.mod, attr:`data-hand="${c.u}"`,
        cls:(selected === c.u ? 'sel' : '') + (g.cost(c) > energyLeft() ? ' dim' : '')})).join('')}</div>
      <div class="hint">${s.over ? '' : megaMode ? 'Touchez le Pokémon à méga-évoluer.' : selected ? 'Touchez un lieu pour jouer. Touchez encore la carte pour ses détails.' : 'Touchez une carte puis un lieu.'}</div>
      <div class="actions"><span class="energy">⚡ ${energyLeft()}</span>
        <button class="btn gold ${megaMode ? 'on' : ''}" data-go="mega" ${canMega && !s.over ? '' : 'disabled'}>🧬 ${me.mega ? 'Méga utilisée' : megaPick ? 'Annuler Méga' : 'Méga'}</button>
        ${s.over ? '<button class="btn primary" data-go="play">Rejouer</button>' : `<button class="btn primary" data-go="end" ${busy ? 'disabled' : ''}>Fin de tour</button>`}</div></div>`;
  for (const c of [...g.board(0), ...g.board(1)]) seen.add(c.u + ':' + (c.mega?.pid || g.formOf(c)?.pid || 0));
}

let toastTimer;
function toast(lines, step = 900) {
  clearTimeout(toastTimer);
  const el = $('#toast'), queue = lines.slice();
  const next = () => {
    if (!queue.length) { el.classList.remove('on'); return; }
    el.textContent = queue.shift(); el.classList.add('on');
    toastTimer = setTimeout(next, step);
  };
  next();
}
function endTurn() {
  busy = true; selected = null; megaMode = false; render();
  setTimeout(() => {                       // laisse l'écran se redessiner avant le calcul du bot
    const bot = Bot.plan(game, 1, level);  // le bot ne voit pas vos cartes en attente
    const from = game.s.log.length;
    game.endTurn([{plays:staged, mega:megaPick}, bot]);
    staged = []; megaPick = null; busy = false;
    render();
    toast(game.s.log.slice(from));
    if (game.s.over) setTimeout(result, 1400);
  }, 30);
}
function result() {
  if (!game?.s.over) return;
  const w = game.s.winner;
  const rows = [0,1,2].map(i => `<p>${game.loc(i).emoji} ${esc(game.loc(i).name)} : <b>${game.total(0, i)}</b> – <b>${game.total(1, i)}</b></p>`).join('');
  sheet(`<h2>${w === 0 ? '🏆 Victoire !' : w === 1 ? '💀 Défaite' : '🤝 Égalité'}</h2>${rows}
    <div class="row"><button class="btn primary" data-go="play">Rejouer</button><button class="btn" data-close>Voir le plateau</button></div>`);
}

function chooseMega(u) {
  const c = handCard(u) || game.board(0).find(x => x.u === u);
  const megas = CARDS[c.id].megas;
  if (!megas.length) return toast([`${CARDS[c.id].name} n'a pas de Méga-Évolution.`], 1600);
  megaMode = false;
  if (megas.length === 1) { megaPick = {u, i:0}; return render(); }
  sheet(`<h3>Quelle Méga-Évolution ?</h3><div class="row">${megas.map((m, i) => `<button class="btn gold" data-mega="${u}:${i}">${esc(m.name)}</button>`).join('')}</div>`);
  render();
}
function inspect(u) {
  const c = game.board(0).concat(game.board(1)).find(x => x.u === u);
  if (!c) return;
  const f = game.formOf(c);
  details(c.id, {card:{power:game.power(c), pid:c.mega?.pid || f?.pid, name:c.mega?.name},
    extra:f ? `<p>✨ Forme active : <b>${esc(f.name)}</b></p>` : ''});
}

document.addEventListener('click', e => {
  if (e.target === modal) return closeModal();
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if ('close' in d) return closeModal();
  if (d.go === 'home') { closeModal(); return home(); }
  if (d.go === 'play') { closeModal(); return start(); }
  if (d.go === 'deck') return collection();
  if (d.go === 'rules') return rules();
  if (d.go === 'random') return setDeck(Bot.buildDeck());
  if (d.go === 'clear') return setDeck([]);
  if (d.go === 'end') return busy || endTurn();
  if (d.go === 'mega') {
    if (megaPick) megaPick = null; else megaMode = !megaMode;
    selected = null; return render();
  }
  if (d.mega) { const [u, i] = d.mega.split(':').map(Number); megaPick = {u, i}; closeModal(); return render(); }
  if (d.rm) return setDeck(deck.filter(id => id !== +d.rm));
  if (d.id) {
    const id = +d.id, has = deck.includes(id);
    return details(id, {buttons:`<button class="btn primary" data-toggle="${id}" ${!has && deck.length >= 12 ? 'disabled' : ''}>${has ? 'Retirer du deck' : 'Ajouter au deck'}</button>`});
  }
  if (d.toggle) { const id = +d.toggle; closeModal(); return setDeck(deck.includes(id) ? deck.filter(x => x !== id) : [...deck, id]); }
  if (!game || busy) return;
  if (d.hand) {
    const u = +d.hand;
    if (megaMode) return toast(['Placez d\'abord la carte, puis méga-évoluez-la.'], 1600);
    if (selected === u) { const c = handCard(u); return details(c.id); }
    selected = u; return render();
  }
  if (d.lane !== undefined && selected) {
    const i = +d.lane;
    if (!canDrop(handCard(selected), i)) return toast(['Impossible : pas assez d\'Énergie ou lieu fermé.'], 1600);
    staged.push({u:selected, lane:i}); selected = null; return render();
  }
  if (d.staged) {
    const u = +d.staged;
    if (megaMode) return chooseMega(u);
    staged = staged.filter(m => m.u !== u);
    if (megaPick?.u === u) megaPick = null;
    return render();
  }
  if (d.u) {
    const u = +d.u;
    if (megaMode && game.board(0).some(c => c.u === u)) return chooseMega(u);
    return inspect(u);
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'level') { level = e.target.value; store.set('level', level); return; }
  const k = e.target.id?.startsWith('f-') && e.target.id.slice(2);
  if (k) { filter[k] = e.target.value; grid(); }
});
$('#theme').onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : '';
  store.set('dark', dark);
};
if (store.get('dark', false)) document.documentElement.dataset.theme = 'dark';
home();
})();
