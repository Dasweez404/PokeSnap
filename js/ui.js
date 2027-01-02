(() => {
'use strict';
const {CARDS, TYPES, A, Game, Bot, textOf, icon} = PT;
const LOCS_ = PT.LOCS;
const $ = s => document.querySelector(s);
const ART = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('pt_' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pt_' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  del(k) { try { localStorage.removeItem('pt_' + k); } catch { /* stockage indisponible */ } },
};
const app = $('#app'), modal = $('#modal');
const SPRING = 'cubic-bezier(.22,1.3,.36,1)';
// adversaire : « random » par défaut, ou le dresseur choisi à l'accueil ; `foe` est celui de la partie en cours
const chosen = () => store.get('opponent', 'random');
let foe = Trainers.get(chosen());
// au hasard, sans retomber sur les derniers affrontés
function draw1() {
  const recent = store.get('recent', []), all = Object.keys(Trainers.LIST), pool = all.filter(id => !recent.includes(id));
  const id = pool[Math.floor(Math.random() * pool.length)] || all[0];
  store.set('recent', [id, ...recent].slice(0, 25));
  return id;
}
// duel ordinaire, duel de Ligue ou partie guidée : chacun a sa sauvegarde et sa fin
let mode = 'normal', stageLevel = 'normal', league, daily;
// les deux entrées à côté de la Ligue : le Défi du jour et le Panthéon
const extras = () => `<button data-dy="open"><b>Défi du jour</b><small>${daily.status()}</small></button><button data-dy="hall"><b>Panthéon</b><small>tes équipes sacrées</small></button>`;
// le réglage « Niveau du bot » l'emporte ; sinon celui du dresseur, ou de l'étape dans la Ligue
const botLevel = () => {
  if (mode === 'lesson') return 'facile';
  const d = store.get('diff', 'auto');
  return d !== 'auto' ? d : mode === 'league' || mode === 'daily' ? stageLevel : foe.level;
};
const face = (t, mood) => Trainers.face(t, ART, mood);
// partie en cours
let game = null, view = null, staged = [], megaPick = null, shifts = [], acts = [], selected = null, megaMode = false, busy = false, run = 0;
let nodes = new Map();              // u -> élément de carte, conservé d'un état à l'autre
let downs = new Set(), hiddenLane = null, foeStaged = [];   // cartes face cachée, lieu pas encore retourné
// duel en ligne : la table montre-t-elle un duel, est-ce que j'attends l'autre, a-t-il déjà joué
let duel, online = false, waiting = false, theyDone = false;
const rivalOf = o => ({id:'online', name:o.name, title:'Dresseur en ligne', region:'', cat:'rival', sprites:[], team:[o.partner], type:CARDS[o.partner]?.types[0] || 13, level:'expert'});
FX.speed = store.get('speed', 1);
FX.muted = store.get('muted', false);
FX.novib = store.get('novib', false);
FX.low = store.get('low', false);
FX.gyro = store.get('gyro', true);
let menu;

// ---------- la famille d'une carte ----------
// Tout ce qu'elle fait venir, devient ou installe : lu dans son texte, complété pour les noms collectifs.
const tokensLike = re => Object.keys(PT.TOKENS).filter(n => re.test(n));
const ARROWS = tokensLike(/^Flèche /), BOREAL = tokensLike(/^Sort Boréal/);
const MORE_KIN = {'Arceus':tokensLike(/^Gemme /), 'Deoxys':tokensLike(/^Pierre de Deoxys/), 'Éthernatos':tokensLike(/^Rituel /), 'Étouraptor':tokensLike(/^Outil Escroco/),
  'Cacturne':ARROWS, 'Archéduc de Hisui':ARROWS, 'Lançargot':['Flèche Acide (Cacturne)'], 'Feunard d\'Alola':BOREAL, 'Clamiral':BOREAL, 'Dracolosse':['Sort Boréal (Omnipotence)'],
  'Métamorph':['Reflet Métamorph'], 'Carmadura':['Charbambin'], 'Granbull':['Bouclier de l\'Âme (Tarsal)'], 'Crapustule':['Fusion Kyurem'], 'Pondralugon':['Fusion Kyurem'],
  'Ogerpon':['Bouclier de l\'Âme (Tarsal)', 'Flamme Funécire', 'Orbe de Qulbutoké', 'Sort Boréal (Omnipotence)']};
let mentions;                                     // [nom, élément], du plus long au plus court
function related(key) {
  if (!mentions) {
    const found = new Map(PT.LOCS.map(l => [l.name, {type:'place', key:l.name}]));
    for (const c of Object.values(CARDS)) found.set(c.name, {type:'card', key:c.id});
    for (const n of Object.keys(PT.TOKENS)) if (/^\p{Lu}/u.test(n)) found.set(n, {type:'token', key:n});
    mentions = [...found].sort((a, b) => b[0].length - a[0].length);
  }
  const me = infoOf(key).name || key, at = [];
  let text = textOf(abKey(key)).map(l => l.text).join(' ');
  for (const [name, item] of mentions) {
    if (!text.includes(name)) continue;
    const re = new RegExp(`(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=s?(?![\\p{L}]))`, 'gu'), i = text.search(re);
    if (i < 0) continue;
    text = text.replace(re, m => ' '.repeat(m.length));        // « Plume Électhor » ne compte pas aussi pour « Électhor »
    if (name !== me || item.type === 'token') at.push([i, item]);
  }
  const out = at.sort((a, b) => a[0] - b[0]).map(x => x[1]);
  for (const n of MORE_KIN[me] || []) if (!out.some(x => x.key === n)) out.push({type:'token', key:n});
  const form = CARDS[key]?.form;
  if (form) out.push({type:'form', key, form});
  return out.filter(x => !(x.type === 'token' && x.key === key));
}
// une page de la fiche : l'image, le nom, le texte
function kinPage(item) {
  if (item.type === 'place') {
    const l = PT.LOCS.find(x => x.name === item.key);
    return `<div class="stage place-stage" style="background-image:${Scenes.scene(l.name)}"></div><h3>${esc(l.name)}</h3><div><span class="kintag">Emplacement · ${PT.KINDS[l.kind][1]}</span></div><p>${esc(l.text)}</p>`;
  }
  const d = infoOf(item.key), f = item.form, pid = f?.pid || d.pid || item.key, power = d.power + (f?.bonus || 0), [t1, t2] = colors(item.key);
  const name = f ? `${d.name} · ${f.name}` : d.name;
  return `<div class="stage card-art ${fullCls(item.key)}" style="--h1:${t1};--h2:${t2};--art:url(${ART(pid)})"><em></em><div class="pic"><img src="${artOf(item.key, pid)}" data-pid="${pid}" alt="${esc(name)}" draggable="false"><s></s></div>
    <b class="cost">${d.cost}</b><b class="pow ${power < 0 ? 'neg' : ''}">${power}</b></div><h3>${esc(name)}</h3><div>${typeTags(item.key)}</div>
    ${f ? `<p><b>Forme :</b> ${esc(f.text)}</p>` : talentLines(item.key).join('') || '<p class="muted">Aucune capacité.</p>'}`;
}
// la carte d'abord, puis sa famille : les flèches posées sur les côtés de l'image font défiler
function withKin(key, first) {
  const kin = key ? related(key) : [];
  if (!kin.length) return first;
  const pages = [first, ...kin.map(kinPage)], arrow = (d, label, sign) => `<button class="kinarrow ${d < 0 ? 'prev' : 'next'}" data-kin="${d}" aria-label="${label}">${sign}</button>`;
  return pages.map((html, i) => {
    const bar = arrow(-1, 'Précédente', '‹') + arrow(1, 'Suivante', '›') + `<span class="kincount">${i + 1}/${pages.length}</span>`;
    return `<div class="kinpage"${i ? ' hidden' : ''}>${html.replace(/(<div class="stage[^>]*>)/, '$1' + bar)}</div>`;
  }).join('');
}
function turnKin(step) {
  const pages = [...modal.querySelectorAll('.kinpage')], at = pages.findIndex(p => !p.hidden), to = (at + step + pages.length) % pages.length;
  pages[at].hidden = true; pages[to].hidden = false;
  pages[to].animate([{opacity:0, transform:`translateX(${step * 40}px)`}, {opacity:1, transform:'none'}], {duration:FX.ms(220), easing:'ease-out'});
  FX.sound('pick'); FX.buzz(8);
}
// à l'appui long, la famille en miniature sous la carte
function kinRow(key) {
  const kin = related(key);
  if (!kin.length) return '';
  const mini = x => x.type === 'place' ? `<span class="kinplace">${esc(x.key)}</span>` : cardHTML(x.key, x.form ? {pid:x.form.pid, name:x.form.name, power:infoOf(x.key).power + x.form.bonus} : {});
  return `<div class="kinrow"><b>→</b>${kin.slice(0, 6).map(mini).join('')}${kin.length > 6 ? `<em>+${kin.length - 6}</em>` : ''}</div>`;
}

// ---------- cartes ----------
// Pleine illustration : un paysage du type remplit la carte, le Pokémon se détache devant.
const look = id => store.get('looks', {})[id] || 0;       // variante choisie, carte par carte
const deco = (id, v = look(id)) => Scenes.backdrop(infoOf(id).types, colors(id), CARDS[id] ? id : infoOf(id).pid, v);
const fullCls = id => store.get('full', false) ? `full ${deco(id)} ` : '';
// image importée par le joueur : elle ne vaut que pour la forme de base
const custom = (id, pid) => pid === id ? PT.Pics.get(id) : null;
const artOf = (id, pid) => custom(id, pid) || ART(pid);
const ownCls = (id, pid) => custom(id, pid) ? 'own ' : '';
function applyPic(id) {
  const own = !!PT.Pics.get(id);
  for (const n of document.querySelectorAll(`[data-mon="${id}"]`)) {
    const img = n.querySelector('.pic img');
    if (+img.dataset.pid !== id) continue;
    img.src = artOf(id, id);
    n.classList.toggle('own', own);
  }
  const remove = $(`[data-unpic="${id}"]`);
  if (remove) { remove.hidden = !own; $(`[data-pic="${id}"]`).textContent = own ? 'Changer mon image' : 'Importer une image'; }
}
function setLook(id, v) {
  store.set('looks', {...store.get('looks', {}), [id]:v});
  for (const n of document.querySelectorAll(`[data-mon="${id}"]`)) n.className = n.className.replace(/\bdeco-\S+/, deco(id, v));
  for (const b of document.querySelectorAll('.looks button')) b.setAttribute('aria-pressed', +b.dataset.look === v);
  FX.sound('pick');
}
const ICONS = {1:'⭐',2:'🥊',3:'🪶',4:'🧪',5:'⛰️',6:'🪨',7:'🐛',8:'👻',9:'⚙️',10:'🔥',11:'💧',12:'🌿',13:'⚡',14:'🔮',15:'❄️',16:'🐉',17:'🌑',18:'✨'};
const tagsFor = types => types.map(t => `<span class="tag" style="background:${TYPES[t][1]}">${ICONS[t]} ${TYPES[t][0]}</span>`).join('');
const typeTags = id => tagsFor(infoOf(id).types);
// une carte se désigne par son numéro, une invocation par son nom
const infoOf = k => CARDS[k] || PT.TOKENS[k];
const abKey = k => CARDS[k] ? k : 't:' + k;
const refOf = c => c.tok || c.id;
const label = k => A[abKey(k)]?.name || (CARDS[k] ? '' : 'Invoqué');
const BALL_TEXT = '<p>Joue-la sur un lieu où tu as un Pokémon : elle fusionne avec lui et lui donne +1 PC.</p>';
const cardText = (g, c) => {
  if (c.tok === 'ball') return BALL_TEXT;
  const k = g.key(c), ab = g.ability(c), lines = k ? textOf(CARDS[k] ? +k : k) : [];
  const peek = ab.peek && c.lane >= 0 && !c.p ? `<p class="talent">${esc(ab.peek(g, c))}</p>` : '';
  return (lines.map(l => `<p class="talent"><b class="kw ${l.key}">${l.when}</b>${l.hint ? `<em>${l.hint}</em>` : ''} ${esc(l.text)}</p>`).join('') || '<p class="muted">Aucune capacité.</p>')
    + (c.ab !== undefined ? `<p class="muted">${c.ab ? 'Texte copié.' : 'Texte effacé.'}</p>` : '') + (c.fl.hidden ? '<p class="muted">Face cachée : se dévoile à la fin de la partie.</p>' : '') + peek;
};
const KIND = {reveal:'Révélation', cont:'Continu', energy:'Énergie', time:'Événement', rule:'Règle'};
const colors = id => { const t = infoOf(id).types; return [TYPES[t[0]][1], TYPES[t[1] || t[0]][1]]; };
const augTag = a => PT.AUGS[a] ? `<u class="boon" style="--c:${PT.AUGS[a].color}">${PT.itemIcon(PT.AUGS[a])}<em>${PT.AUGS[a].name}</em></u>` : '';
const augLine = a => PT.AUGS[a] ? `<p class="boonline" style="--c:${PT.AUGS[a].color}"><b>${PT.itemIcon(PT.AUGS[a])}${PT.AUGS[a].name}</b> ${PT.AUGS[a].text}</p>` : '';
function cardHTML(id, o = {}) {
  const d = infoOf(id), pid = o.pid ?? d.pid ?? id, pow = o.power ?? d.power, [t1, t2] = colors(id);
  return `<button class="card ${d.legend ? 'legend ' : ''}${fullCls(id)}${ownCls(id, pid)}${o.cls || ''}" ${o.attr || ''} data-mon="${id}" style="--h1:${t1};--h2:${t2};--art:url(${ART(pid)});${o.style || ''}" aria-label="${esc(o.name || d.name)}, coût ${d.cost}, ${pow} PC">
    <em></em><div class="pic"><img src="${artOf(id, pid)}" data-pid="${pid}" alt="" loading="lazy" draggable="false"><s></s></div><b class="cost">${o.cost ?? d.cost}</b><b class="pow ${trend(pow, o.base ?? d.power)}">${pow}</b>
    <i></i>${augTag(o.aug)}<span><strong>${esc(o.name || d.name)}</strong><small>${esc(label(id))}</small></span></button>`;
}
const trend = (pow, base) => (pow > base ? 'up' : pow < base ? 'down' : '') + (pow < 0 ? ' neg' : '');
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

let closing = null;                        // fiche en train de se refermer
function sheet(html, cls = '') {
  closing?.cancel(); closing = null; modal.style.pointerEvents = '';
  modal.innerHTML = `<div class="sheet ${cls}">${html}</div>`;
  modal.hidden = false;
  modal.animate([{opacity:0}, {opacity:1}], {duration:FX.ms(180)});
  modal.firstChild.animate([{transform:'translateY(60px) scale(.85)', opacity:0}, {transform:'none', opacity:1}], {duration:FX.ms(360), easing:SPRING});
}
function closeModal() {
  if (modal.hidden || closing) return;
  const fade = closing = modal.animate([{opacity:1}, {opacity:0}], {duration:FX.ms(170), easing:'ease-in', fill:'forwards'});
  modal.style.pointerEvents = 'none';
  modal.firstChild?.animate([{transform:'none'}, {transform:'translateY(45px) scale(.94)'}], {duration:FX.ms(170), easing:'ease-in', fill:'forwards'});
  fade.onfinish = () => { if (closing !== fade) return; modal.hidden = true; fade.cancel(); closing = null; modal.style.pointerEvents = ''; };
}
// d'où viennent les PC d'une carte : base, entraînement, talents, lieu, statuts
function breakdown(g, c) {
  const rows = g.explain(c);
  if (rows.length < 2) return '';
  const signed = n => (n > 0 ? '+' : '') + n;
  return `<dl class="why">${rows.map(([why, n], i) => `<dt>${esc(why)}</dt><dd class="${!i ? '' : n > 0 ? 'good' : 'bad'}">${i ? signed(n) : n}</dd>`).join('')}
    <dt class="tot">Total</dt><dd class="tot">${rows.reduce((s, r) => s + r[1], 0)}</dd></dl>`;
}
// chaque talent : son déclencheur en pastille, quand il part, puis son effet
const talentLines = id => textOf(abKey(id)).map(l => `<p class="talent"><b class="kw ${l.key}">${l.when}</b>${l.hint ? `<em>${l.hint}</em>` : ''} ${esc(l.text)}</p>`);
function details(id, opts = {}) {
  const d = CARDS[id];
  const tags = typeTags(id);
  const lines = [...talentLines(id)];
  if (!lines.length) lines.push('<p class="muted">Aucune capacité.</p>');
  if (d.form) lines.push(`<p><b>Forme :</b> ${esc(d.form.text)}</p>`);
  for (const m of d.megas) lines.push(`<p><b>${esc(m.name)} :</b> +${m.bonus} PC. ${esc(m.text)}</p>`);
  const card = opts.card || {}, pid = card.pid ?? id, pow = card.power ?? d.power, [t1, t2] = colors(id);
  const [prev, next] = opts.nav || [];
  const looks = !store.get('full', false) ? '' : `<div class="looks" role="group" aria-label="Variante de la carte">${Scenes.LOOKS.map((name, i) =>
    `<button class="${deco(id, i)}" data-look="${i}" data-card="${id}" aria-pressed="${i === look(id)}"><i></i>${name}</button>`).join('')}</div>`;
  sheet(`<div class="dh"><h2><span>#${String(id).padStart(4, '0')}</span>${esc(card.name || d.name)}</h2><button class="x" data-close aria-label="Fermer">${icon('cross')}</button></div>
    <div class="dbody">${withKin(id, `<div class="stage card-art ${fullCls(id)}${ownCls(id, pid)}${d.legend ? 'legend' : ''}" data-mon="${id}" style="--h1:${t1};--h2:${t2};--art:url(${ART(pid)})"><em></em>
        <div class="pic"><img src="${artOf(id, pid)}" data-pid="${pid}" alt="${esc(card.name || d.name)}" draggable="false"><s></s></div>
        <b class="cost" title="Coût en Énergie">${d.cost}</b><b class="pow ${trend(pow, card.base ?? d.power)}" title="PC">${pow}</b></div>
      <h3>${esc(card.name || d.name)}</h3><div>${tags}</div>${looks}
      ${!$('#deckbar') ? '' : `<div class="picrow"><button class="btn" data-pic="${id}">${PT.Pics.get(id) ? 'Changer mon image' : 'Importer une image'}</button><button class="btn" data-unpic="${id}"${PT.Pics.get(id) ? '' : ' hidden'}>Retirer mon image</button>
        <input type="file" id="picfile" data-for="${id}" accept="image/*" hidden></div>`}${lines.join('')}${opts.extra || ''}`)}
      <div class="row">${prev ? `<button class="btn" data-id="${prev}" aria-label="Carte précédente">←</button>` : ''}${opts.buttons || ''}${next ? `<button class="btn" data-id="${next}" aria-label="Carte suivante">→</button>` : ''}</div></div>`, 'drawer');
}

// ---------- écrans ----------
// Volet coloré qui découvre le nouvel écran (entrée et sortie de partie).
function wipe() {
  if (FX.calm) return;
  const n = el('<div class="wipe"><i></i><i></i></div>');
  document.body.append(n);
  n.firstChild.animate([{transform:'skewX(-14deg) translateX(0)'}, {transform:'skewX(-14deg) translateX(-130%)'}], {duration:FX.ms(520), easing:'cubic-bezier(.7,0,.3,1)', fill:'forwards'});
  n.lastChild.animate([{transform:'skewX(-14deg) translateX(0)'}, {transform:'skewX(-14deg) translateX(130%)'}], {duration:FX.ms(520), easing:'cubic-bezier(.7,0,.3,1)', fill:'forwards'})
    .finished.catch(() => {}).then(() => n.remove());
}
const overlays = () => document.querySelectorAll('.bigplace, .showcase, .cutin, .vs, .ghost-card').forEach(n => n.remove());
function screen(html) {
  const leaving = !!game;
  if (game?.s.over) online ? duel.leave() : mode === 'normal' && store.del('save');     // partie finie et quittée : plus rien à reprendre
  run++; game = null; online = waiting = false; mode = 'normal'; hidePeek(); overlays();
  document.body.classList.remove('ingame');
  Juice.swap(app, html, leaving);
  scrollTo({top:0, behavior:'instant'});
  if (leaving) wipe();
}

// ---------- sauvegarde : rien ne se perd quand on recharge la page ----------
function persist(more = {}) {
  if (!game || mode === 'lesson') return;                          // la partie guidée ne se garde pas
  if (online) return duel.draft({plays:staged, mega:megaPick});    // le duel a sa propre sauvegarde
  const data = {v:1, foe:foe.id, state:game.s, staged, megaPick, shifts, acts, ...more};
  mode === 'league' ? league.keep(data) : mode === 'daily' ? daily.keep(data) : store.set('save', data);
}
function saved() {
  const sv = store.get('save', null), st = sv?.state;
  const sound = sv?.v === 1 && st?.plays && st.lanes?.length === 3 && st.players?.length === 2 &&
    [...st.players.flatMap(p => [p.deck, p.hand, p.det, p.disc]), ...st.lanes.flatMap(l => l.cards)].every(a => Array.isArray(a) && a.every(c => c.tok ? PT.TOKENS[c.tok] : CARDS[c.id]));
  return sound ? sv : null;
}

// ---------- plateau ----------
const mine = () => game.s.players[0];
const handCard = u => mine().hand.find(c => c.u === u);
const energyLeft = () => mine().energy - staged.reduce((s, m) => s + game.cost(handCard(m.u)), 0);
const canDrop = (c, i) => game.cost(c) <= energyLeft() && game.canPlay(0, c, i, staged.filter(m => m.lane === i && !game.ability(handCard(m.u) || c).skill).length, staged.length);

function skeleton() {
  app.innerHTML = `<div class="table">
    <div class="foe"><div class="plate meid"><img src="${ART(menu.profile().partner)}" alt=""><b>${esc(menu.profile().name)}</b><small class="perk" id="perk"></small></div>
      <div class="clock"><span class="turn" id="turn"></span><span class="pips" id="pips"></span></div>
      <div class="plate them"><button class="avatar" id="avatar" data-go="taunt" aria-label="${foe.name}"></button>
        <div class="who"><b>${foe.name}</b><div class="foehand" id="foehand"></div><span id="foeinfo"></span></div></div></div>
    <div class="bubble" id="bubble"></div>
    <div class="lostlink">Adversaire hors ligne, reconnexion…</div>
    <div class="board">${[0,1,2].map(i => `<div class="lane">
      <div class="cards top" id="top${i}"></div>
      <button class="place hidden" data-lane="${i}" id="place${i}"><span class="score" id="foescore${i}">0</span>
        <span class="info" id="info${i}"></span><span class="score" id="myscore${i}">0</span><span class="plus" id="plus${i}"></span></button>
      <div class="cards mine" id="bot${i}" data-lane="${i}"></div></div>`).join('')}</div>
    <div class="me"><div class="hand" id="hand"></div>
      <div class="hintrow"><span class="lanesmeter" id="meter" title="Lieux : qui mène"></span><span class="hint" id="hint"></span>
        <button class="journal" data-go="log">${icon('log')}<span id="deckcount"></span></button>
        <button class="ib" data-go="speed" id="speed" aria-label="Vitesse des animations"></button></div>
      <div class="actions"><button class="ib" data-go="pause" aria-label="Pause et options">${icon('pause')}</button><div class="energy" id="energy"><b><s class="bolt"></s><span></span></b><span class="orbs"></span></div>
        <button class="ib" data-go="undo" id="undo" aria-label="Reprendre les cartes posées">${icon('undo')}</button>
        <button class="btn gold" data-go="mega" id="megabtn"></button><button class="btn primary" data-go="end" id="endbtn"></button></div></div></div>`;
}
// orbes d'énergie : pleines = disponibles, creuses = engagées par les cartes posées
function energy(total, left) {
  $('#energy b span').textContent = left;
  const orbs = $('#energy .orbs'), n = Math.min(10, Math.max(total, left, 0));
  while (orbs.children.length < n) orbs.append(document.createElement('u'));
  while (orbs.children.length > n) orbs.lastChild.remove();
  [...orbs.children].forEach((u, i) => u.classList.toggle('on', i < left));
}
function cardNode(c) {
  let n = nodes.get(c.u);
  if (n && n.dataset.ref !== String(refOf(c))) { const old = n; n = el(cardHTML(refOf(c), {attr:`data-u="${c.u}"`})); n.dataset.ref = refOf(c); old.replaceWith(n); nodes.set(c.u, n); }
  if (!n) { n = el(cardHTML(refOf(c), {attr:`data-u="${c.u}"`})); n.style.setProperty('--tilt', ((c.u * 37) % 9 - 4) * .8 + 'deg'); n.dataset.ref = refOf(c); nodes.set(c.u, n); }
  return n;
}
// Met à jour le contenu d'une carte et renvoie ce qui a changé.
// le rond rebondit quand sa valeur change
const rebound = e => e.animate([{scale:1}, {scale:1.35, offset:.3}, {scale:.9, offset:.6}, {scale:1.08, offset:.8}, {scale:1}], {duration:FX.ms(440), easing:'ease-out'});
function paint(n, g, c, {cls = '', mega = null, cost = null} = {}) {
  const d = g.card(c), form = c.lane >= 0 ? g.formOf(c) : null, m = c.mega || mega, pid = m?.pid || form?.pid || d.pid || c.id, ref = refOf(c);
  const power = c.lane >= 0 ? g.power(c) : g.base(c) + c.mod;
  const shown = cost ?? d.cost, before = n._ || {power, pid, cost:shown};
  n._ = {power, pid, cost:shown};
  n.className = `card ${fullCls(ref)}${ownCls(ref, pid)}${cls}${d.legend ? ' legend' : ''}${c.tok ? ' token' : ''}${m ? ' mega' : ''}${c.fl.hidden ? ' veiled' : ''}`;
  const img = n.querySelector('img');
  const src = artOf(ref, pid);
  if (img.getAttribute('src') !== src) { img.src = src; n.style.setProperty('--art', `url(${ART(pid)})`); }
  img.dataset.pid = pid;
  img.loading = 'eager';
  const k = n.querySelector('.cost');
  k.textContent = shown;
  if (shown !== before.cost) rebound(k);
  const p = n.querySelector('.pow');
  p.textContent = power;
  p.className = 'pow ' + trend(power, g.base(c));
  if (power !== before.power) rebound(p);
  n.querySelector('span strong').textContent = m?.name || d.name;
  n.querySelector('span small').textContent = c.tok === 'ball' ? 'Fusion' : g.ability(c).name || (c.tok ? 'Invoqué' : '');
  if (downs.has(c.u) || (c.fl.hidden && c.p)) n.classList.add('facedown');
  n.classList.toggle('ball', c.tok === 'ball');
  n.classList.toggle('moving', shifts.some(m => m.u === c.u) || acts.includes(c.u));
  if (c.aug && !n.querySelector('.boon')) n.querySelector('i').insertAdjacentHTML('afterend', augTag(c.aug));
  return {delta:power - before.power, formed:pid !== before.pid ? form?.name || m?.name : null};
}
function place(container, list) {      // réordonne sans recréer les nœuds
  list.forEach((n, i) => { if (container.children[i] !== n) container.insertBefore(n, container.children[i] || null); });
  while (container.children.length > list.length) container.lastChild.remove();
}
function setText(id, value, bump = true) {
  const e = $(id);
  if (e.textContent === String(value)) return false;
  e.textContent = value;
  if (bump) e.animate([{transform:'scale(1.7)'}, {transform:'scale(1)'}], {duration:FX.ms(360), easing:SPRING});
  return true;
}

// Tout changement de score d'un lieu se voit : chiffre qui saute, écart flottant, étincelles.
function score(id, value, p) {
  const e = $(id), before = e._ ?? +e.textContent;
  if (before === value) return;
  e._ = value;
  const d = value - before, at = FX.center(e), t0 = performance.now(), dur = FX.ms(420);
  const tick = now => {
    if (e._ !== value) return;
    const k = Math.min(1, Math.max(0, (now - t0) / dur));
    e.textContent = Math.round(before + d * k);
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  e.animate([{transform:'scale(2.1) rotate(' + (d > 0 ? -12 : 12) + 'deg)'}, {transform:'scale(.85)', offset:.7}, {transform:'scale(1)'}], {duration:FX.ms(480), easing:SPRING});
  FX.float(at.x + at.w * .9, at.y, (d > 0 ? '+' : '') + d, (d > 0) !== !!p ? 'good total' : 'bad total');
  FX.burst(at.x, at.y, p ? '#ff6b78' : '#6dffa8', Math.min(18, 4 + Math.abs(d) * 2), {g:d > 0 ? -200 : 500, power:130});
}

// Dessine l'état `g` et anime le passage depuis l'affichage précédent (technique FLIP).
function draw(g, ev = {}) {
  view = g;
  const s = g.s, planning = !busy && g === game;
  const old = new Map();
  for (const [u, n] of nodes) if (n.isConnected) old.set(u, {...FX.center(n), ow:n.offsetWidth});
  const changes = [], lanes = [0,1,2].map(() => [[], []]), hand = [];
  for (let i = 0; i < 3; i++) for (const p of [0,1]) for (const c of g.side(p, i)) {
    const n = cardNode(c);
    const picked = megaPick?.u === c.u;
    changes.push({c, n, ...paint(n, g, c, {cls:p ? 'foecard' : picked ? 'staged' : megaMode && g.card(c).megas.length ? 'megable' : '', mega:picked ? CARDS[c.id].megas[megaPick.i] : null})});
    lanes[i][p].push(n);
  }
  for (const m of foeStaged) {          // cartes adverses posées, pas encore retournées
    const c = s.players[1].hand.find(x => x.u === m.u);
    if (!c) continue;
    const n = cardNode(c);
    paint(n, g, c, {cls:'foecard facedown'});
    n.dataset.zone = 'foe'; lanes[m.lane][1].push(n);
  }
  for (const c of s.players[0].hand) {
    const move = staged.find(m => m.u === c.u), n = cardNode(c);   // reste posée jusqu'à sa révélation
    const mega = move && megaPick?.u === c.u ? CARDS[c.id].megas[megaPick.i] : null;
    const oldCost = n.dataset.was;
    const diff = paint(n, g, c, {cost:g.cost(c), mega, cls:move ? 'staged' + (megaMode && g.card(c).megas.length ? ' megable' : '')
      : 'inhand' + (selected === c.u ? ' sel' : '') + (planning && g.cost(c) > energyLeft() ? ' dim' : planning && !s.over ? ' ready' : '')});
    if (!move && n.isConnected) changes.push({c, n, ...diff, cheaper:oldCost !== undefined && g.cost(c) < +oldCost});
    n.dataset.was = g.cost(c);
    if (move) n.dataset.zone = 'staged'; else { n.dataset.zone = 'hand'; hand.push(n); }
  }
  for (const m of staged) if (s.players[0].hand.some(c => c.u === m.u)) lanes[m.lane][0].push(nodes.get(m.u));
  for (let i = 0; i < 3; i++) {
    $('#top' + i).classList.toggle('five', g.cap(i) > 4); $('#bot' + i).classList.toggle('five', g.cap(i) > 4);
    for (const p of [0,1]) for (const n of lanes[i][p]) n.dataset.zone = p ? 'foe' : !s.over && staged.some(m => m.u === +n.dataset.u) && g.s.players[0].hand.some(c => c.u === +n.dataset.u) ? 'staged' : 'board';
    place($('#top' + i), lanes[i][1]); place($('#bot' + i), lanes[i][0]);
    const l = hiddenLane === i ? null : g.loc(i), box = $('#place' + i), me = g.total(0, i), them = g.total(1, i);
    const peek = !l && g.s.lanes[i].peek && !g.s.lanes[i].open ? LOCS_[g.s.lanes[i].loc].name : null;
    $('#info' + i).innerHTML = l ? `<i class="kind">${KIND[l.kind]}</i><strong>${esc(l.name)}</strong><small>${esc(l.text)}</small>${l.track ? `<span class="tracks"><b class="them">${l.track(g, i, 1)}</b><b class="mine">${l.track(g, i, 0)}</b></span>` : ''}`
      : `<em>?</em><strong>${peek ? esc(peek) : g.s.lanes[i].open ? 'Lieu détruit' : 'Lieu caché'}</strong><small>Tour ${i + 1}</small>`;
    box.classList.toggle('hidden', !l);
    box.style.setProperty('--loc', l ? l.color : '#b9ad97');
    box.style.setProperty('--scene', l ? Scenes.scene(l.name) : 'none');
    const lead = g.leader(i);
    box.classList.toggle('winning', lead === 0); box.classList.toggle('losing', lead === 1);
    $('#bot' + i).classList.toggle('target', planning && !!selected && canDrop(handCard(selected), i));
    score('#myscore' + i, me, 0); score('#foescore' + i, them, 1);
    $('#myscore' + i).classList.toggle('neg', me < 0); $('#foescore' + i).classList.toggle('neg', them < 0);
    for (const [id, p] of [['#myscore', 0], ['#foescore', 1]]) { const x = g.times(p, i); $(id + i).dataset.times = x > 1 ? '×' + x : ''; }
    // ce que les cartes posées vont apporter (PC inscrits, avant les talents)
    const coming = planning ? staged.filter(m => m.lane === i && handCard(m.u)) : [];
    $('#plus' + i).textContent = coming.length ? '+' + coming.reduce((sum, m) => { const c = handCard(m.u); return sum + g.base(c) + c.mod + (megaPick?.u === c.u ? CARDS[c.id].megas[megaPick.i].bonus : 0); }, 0) : '';
  }
  hand.forEach((n, i) => n.style.setProperty('--k', i - (hand.length - 1) / 2));
  place($('#hand'), hand);

  const other = s.players[1];
  foeInfo(other);
  const perk = PT.PERKS[s.players[0].perk], tag = $('#perk');
  if (tag.dataset.v !== (perk?.name || '')) { tag.dataset.v = perk?.name || ''; tag.style.setProperty('--c', perk?.color || ''); tag.innerHTML = perk ? PT.itemIcon(perk) + perk.name : ''; }
  $('.table').classList.toggle('offline', online && !s.over && !duel.online());
  $('#foehand').innerHTML = '<u></u>'.repeat(other.hand.length);
  setText('#turn', `Tour ${s.turn}/${s.max}`);
  if ($('#pips').children.length !== s.max) $('#pips').innerHTML = '<i></i>'.repeat(s.max);
  [...$('#pips').children].forEach((n, i) => { n.className = i + 1 < s.turn || s.over ? 'done' : i + 1 === s.turn ? 'now' : ''; });
  $('.table').classList.toggle('final', s.turn === s.max && !s.over);
  const speed = $('#speed');
  if (speed.dataset.v !== String(FX.speed)) { speed.dataset.v = FX.speed; speed.innerHTML = icon(FX.speed > 1 ? 'fast' : 'play'); }
  const leads = [0,1,2].map(i => g.leader(i)), meter = leads.map(l => l === 0 ? 'win' : l === 1 ? 'lose' : 'tie').join();
  if ($('#meter').dataset.v !== meter) {
    $('#meter').dataset.v = meter;
    $('#meter').innerHTML = leads.map(l => `<i class="${l === 0 ? 'win' : l === 1 ? 'lose' : ''}"></i>`).join('') +
      `<b>${leads.filter(l => l === 0).length}–${leads.filter(l => l === 1).length}</b>`;
  }
  $('#deckcount').textContent = `Pioche ${s.players[0].deck.length}`;
  const left = planning ? energyLeft() : s.players[0].energy;
  energy(s.players[0].energy, left);
  const ready = s.players[0].prep?.map(w => w.x2 ? 'PC doublés' : w.n ? `+${w.n} PC` : 'effet en attente').join(', ');     // préparé pour le prochain Pokémon
  $('#hint').textContent = s.over ? 'Partie terminée' : waiting ? `En attente de ${foe.name}…` : !planning ? 'Révélation…' : megaMode ? 'Touchez le Pokémon à méga-évoluer' : selected ? 'Touchez une case allumée' : staged.length ? 'Fin de tour pour révéler' : ready ? `Prochaine carte : ${ready}` : 'Glissez une carte sous un lieu';
  const me = s.players[0], mb = $('#megabtn'), eb = $('#endbtn');
  const canMega = !me.mega && [...g.board(0), ...me.hand.filter(c => staged.some(m => m.u === c.u))].some(c => g.card(c).megas.length);
  mb.textContent = me.mega ? 'Méga utilisée' : megaPick ? 'Annuler' : 'Méga';
  mb.disabled = !planning || !canMega || s.over;
  mb.classList.toggle('on', megaMode); mb.classList.toggle('pulse', planning && canMega && !megaPick && !s.over);
  $('#undo').disabled = !planning || s.over || !staged.length;
  eb.textContent = s.over ? (online ? 'Revanche' : mode === 'normal' ? 'Rejouer' : 'Continuer') : waiting ? 'En attente' : busy ? '…' : 'Fin de tour';
  eb.dataset.go = s.over ? (online ? 'rematch' : mode === 'normal' ? 'play' : 'after') : 'end';
  eb.disabled = busy;
  eb.classList.toggle('busy', busy && !s.over);
  eb.classList.toggle('waiting', waiting);
  const idle = planning && !s.over && !me.hand.some(c => !staged.some(m => m.u === c.u) && [0,1,2].some(i => canDrop(c, i)));
  eb.classList.toggle('pulse', idle);
  if (planning && !s.over) persist();
  if (mode === 'lesson') PT.Coach.update($('.table'), g, {planning:planning && !s.over, staged:staged.length, canMega:canMega && !megaPick, megaMode, megaPick:!!megaPick});
  animate(old, changes, ev);
}

function foeInfo(other) {
  const n = $('#foeinfo');
  if (!n) return;
  n.textContent = `${other.hand.length} en main · ${online && theyDone ? 'a terminé !' : other.mega ? 'Méga utilisée' : 'Méga prête'}`;
  n.classList.toggle('ready', online && theyDone);
}

function animate(old, changes, ev) {
  // déplacements : chaque carte glisse depuis son ancienne place
  for (const [u, n] of nodes) {
    if (!n.isConnected) continue;
    const from = old.get(u);
    if (from) {
      const to = FX.center(n), dx = from.x - to.x, dy = from.y - to.y, k = from.ow / (n.offsetWidth || 1);
      if (Math.abs(dx) + Math.abs(dy) > 2 || Math.abs(k - 1) > .03)
        n.animate([{transform:`translate(${dx}px,${dy}px) scale(${k})`, zIndex:20}, {transform:'none', zIndex:20}], {duration:FX.ms(420), easing:SPRING});
    } else if (n.dataset.zone === 'foe') {
      const a = FX.center($('#foehand')), b = FX.center(n);
      n.animate([{transform:`translate(${a.x - b.x}px,${a.y - b.y}px) scale(.4) rotate(-18deg)`, zIndex:20}, {transform:'translateY(-14px) scale(1.3)', zIndex:20, offset:.65}, {transform:'none', zIndex:20}], {duration:FX.ms(520), easing:'ease-in-out'});
    } else {                             // pioche : la carte arrive de dos puis se retourne
      n.classList.add('facedown');
      n.animate([{transform:'translate(40vw,30px) rotate(20deg) scale(.8)'}, {transform:'translateY(-22px) scale(1.15)', offset:.55}, {transform:'translateY(-22px) scale(1.15)'}], {duration:FX.ms(700), easing:'ease-out'})
        .finished.catch(() => {}).then(() => flip(n, () => n.classList.remove('facedown'), '#59d4ff'));
    }
  }
  // disparitions : une carte détruite vole en éclats, une carte défaussée tombe de la main
  for (const [u, from] of old) {
    const n = nodes.get(u);
    if (n.isConnected) continue;
    const gone = view.s.players.flatMap(pl => pl.det).find(c => c.u === u);
    const tossed = !gone && view.s.players.flatMap(pl => pl.disc).find(c => c.u === u);
    if (!gone && !tossed) continue;          // parti ailleurs (main, pioche) : ni éclats ni annonce
    const id = (gone || tossed).id;
    const ghost = n.cloneNode(true);
    ghost.classList.add('ghost-card');
    Object.assign(ghost.style, {left:from.x - from.ow / 2 + 'px', top:from.y - from.ow * .7 + 'px', width:from.ow + 'px'});
    document.body.append(ghost);
    if (tossed) {
      ghost.animate([{transform:'none'}, {transform:'translateY(-40px) rotate(-10deg) scale(1.15)', offset:.3}, {transform:'translateY(160px) rotate(55deg) scale(.6)', opacity:0}],
        {duration:FX.ms(700) || 1, easing:'ease-in'}).onfinish = () => ghost.remove();
      FX.float(from.x, from.y - from.ow * .8, 'Défaussé', 'name'); FX.sound('down');
      continue;
    }
    ghost.animate([{transform:'none', filter:'brightness(1)'}, {transform:'scale(1.3) rotate(-8deg)', filter:'brightness(4)', offset:.3}, {transform:'scale(0) rotate(40deg)', filter:'brightness(1)', opacity:0}], {duration:FX.ms(520) || 1, easing:'ease-in'}).onfinish = () => ghost.remove();
    FX.burst(from.x, from.y, id ? [...colors(id), '#fff'] : '#fff', 28, {shape:1, power:300});
    FX.float(from.x, from.y, 'Détruit !', 'bad ko');
    FX.sound('ko'); FX.shake(8); FX.buzz(60);
  }
  // nombres flottants et changements de forme
  for (const {n, delta, formed, cheaper} of changes) {
    if (!n.isConnected || n.classList.contains('facedown')) continue;
    const at = FX.center(n);
    if (delta && ev.type !== 'play') {
      FX.float(at.x, at.y, (delta > 0 ? '+' : '') + delta, delta > 0 ? 'good' : 'bad');
      FX.burst(at.x, at.y, delta > 0 ? '#5dff9b' : '#ff5060', 8, {g:delta > 0 ? -250 : 600, power:110});
      n.animate(delta > 0 ? [{scale:'1'}, {scale:'1.22'}, {scale:'1'}] : [0,-7,7,-5,4,0].map(x => ({translate:x + 'px 0'})), {duration:FX.ms(380)});
    }
    if (cheaper) { FX.float(at.x, at.y - at.w * .6, 'Coût réduit', 'name'); FX.ring(at.x, at.y, '#59d4ff', at.w); }
    if (formed) { FX.float(at.x, at.y - at.w * .7, 'Forme ' + formed, 'name'); FX.ring(at.x, at.y, '#fff', at.w * 1.4); FX.burst(at.x, at.y, '#ffd84d', 20); n.animate([{transform:'rotateY(0)'}, {transform:'rotateY(360deg)', filter:'brightness(2.5)', offset:.6}, {transform:'rotateY(360deg)'}], {duration:FX.ms(600)}); }
  }
}

// ---------- le dresseur adverse ----------
function emote(mood, back = true) {
  const a = $('#avatar');
  if (!a) return;
  if (!a.firstElementChild) a.innerHTML = face(foe);
  const f = a.firstElementChild;
  f.classList.remove('idle', 'happy', 'angry', 'wow'); void f.offsetWidth; f.classList.add(mood);
  clearTimeout(emote.timer);
  if (back && mood !== 'idle') emote.timer = setTimeout(() => emote('idle'), 2600);
}
function talk(kind, mood, keep = false) {
  if (online) return emote(mood, !keep);
  bubble(Trainers.line(foe, kind), mood, keep);
}
function bubble(text, mood, keep = false) {
  const b = $('#bubble');
  if (!b) return;
  emote(mood, !keep);
  b.textContent = text;
  b.classList.add('on');
  b.animate([{transform:'scale(.4)', opacity:0}, {transform:'scale(1)', opacity:1}], {duration:FX.ms(300), easing:SPRING});
  $('#avatar').animate([{scale:'1'}, {scale:'1.25', rotate:'-8deg'}, {scale:'1'}], {duration:FX.ms(400), easing:SPRING});
  clearTimeout(talk.timer);
  talk.timer = setTimeout(() => b.classList.remove('on'), 2400);
}

// ---------- déroulement ----------
function toast(text) {
  const t = $('#toast');
  t.textContent = text; t.classList.add('on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('on'), 1700);
}
function refuse(text, node) {
  FX.sound('no'); FX.buzz(30); toast(text);
  node?.animate([0,-9,8,-6,4,0].map(x => ({translate:x + 'px 0'})), {duration:FX.ms(320)});
}
// Met la table en place pour `game` (nouvelle partie ou reprise).
function enterTable() {
  staged = []; megaPick = null; shifts = []; acts = []; selected = null; megaMode = false; nodes = new Map();
  downs = new Set(); hiddenLane = null; foeStaged = [];
  overlays();
  $('#sub').textContent = (online ? 'Duel contre ' : 'Combat contre ') + foe.name;
  waiting = theyDone = false;
  document.body.classList.add('ingame');
  skeleton();
  scrollTo(0, 0);
  emote('idle');
}
function start() {
  closeModal();
  run++; online = false; mode = 'normal';
  const pick = chosen(), surprise = pick === 'random';
  foe = Trainers.get(surprise ? draw1() : pick);
  const mineIds = menu.deckIds();
  game = Game.create([mineIds.length === 12 ? mineIds.slice() : Bot.buildDeck(), Bot.buildDeck(Math.random, {core:foe.team, type:foe.type})]);
  enterTable();
  persist();
  busy = true;
  intro(run, surprise);
}
// remet la table telle qu'on l'avait laissée
function restore(sv) {
  foe = Trainers.get(sv.foe);
  if (!sv.state.plays) throw new Error('partie d\'avant la mise à jour');
  game = new Game(sv.state);
  enterTable();
  const inHand = new Set(game.s.players[0].hand.map(c => c.u));
  staged = (sv.staged || []).filter(m => inHand.has(m.u));
  megaPick = sv.megaPick || null;
  shifts = sv.shifts || []; acts = sv.acts || [];
  busy = false;
  wipe(); draw(game);
  if (game.s.over) result(); else toast(`Partie reprise au tour ${game.s.turn}`);
}
function resume() {
  const sv = saved();
  if (!sv) return menu.home();
  closeModal();
  run++; online = false; mode = 'normal';
  try {
    restore(sv);
  } catch (err) {
    console.error(err);
    store.del('save'); game = null; menu.home(); toast('Sauvegarde illisible : partie effacée.');
  }
}
// un duel de Ligue ou la partie guidée : mêmes règles, mais leurs propres decks
function startMatch({foeId, level, decks, game:ready, as = 'league'}) {
  closeModal(); run++; online = false; mode = as; stageLevel = level;
  foe = Trainers.get(foeId);
  game = ready || Game.create(decks);
  enterTable(); persist();
  busy = true;
  intro(run, false);
}
function resumeMatch(sv, level, as = 'league') {
  closeModal(); run++; online = false; mode = as; stageLevel = level;
  try {
    restore(sv);
  } catch (err) {
    console.error(err);
    const owner = as === 'daily' ? daily : league;
    owner.keep(null); game = null; owner.open(); toast('Duel illisible : à rejouer.');
  }
}
const startLesson = () => startMatch({foeId:PT.Coach.foe, game:PT.Coach.setup(), as:'lesson'});
// Écran de duel : les deux camps arrivent de chaque côté. Un toucher le passe.
const vsCard = t => `${face(t)}<div><b>${esc(t.name)}</b><small>${esc(t.title)}${t.region ? ' · ' + t.region : ''}</small>
  <span class="aces">${t.sprites.length ? t.team.slice(0, 3).map(id => `<img src="${ART(id)}" alt="">`).join('') : ''}</span></div>`;
// adversaire au hasard : les visages défilent de plus en plus lentement avant de s'arrêter
async function roulette(half) {
  if (FX.calm) return;
  const all = Object.values(Trainers.LIST), reel = Array.from({length:10}, () => all[Math.floor(Math.random() * all.length)]);
  const loaded = [...reel, foe].flatMap(t => t.sprites).map(s => Object.assign(new Image(), {src:Trainers.sprite(s)}).decode().catch(() => {}));
  await Promise.race([Promise.all(loaded), FX.wait(700)]);
  half.classList.add('spinning');
  for (let i = 0, pause = 55; i < reel.length && half.isConnected; i++, pause *= 1.17) {
    half.style.setProperty('--c', Trainers.color(reel[i])); half.innerHTML = vsCard(reel[i]);
    FX.sound('pick');
    await FX.wait(pause);
  }
  half.classList.remove('spinning');
  half.style.setProperty('--c', Trainers.color(foe)); half.innerHTML = vsCard(foe);
}
async function versus(surprise) {
  const me = menu.profile();
  const n = el(`<div class="vs">
    <div class="half them" style="--c:${surprise ? '#8a93a8' : Trainers.color(foe)}">${surprise ? '' : vsCard(foe)}</div>
    <strong>VS</strong>
    <div class="half us"><img class="partner-art" src="${ART(me.partner)}" alt=""><div><b>${esc(me.name)}</b><small>${esc(mode === 'league' ? 'Deck d\'aventure' : mode === 'daily' ? 'Deck du jour' : mode === 'lesson' ? 'Deck d\'entraînement' : menu.deckName())}</small></div></div><h3 class="vs-title">${mode === 'league' ? 'Ligue Pokémon' : mode === 'lesson' ? 'Partie guidée' : online ? 'Duel en ligne' : 'Combat'}</h3></div>`);
  document.body.append(n);
  const [them, vs, us] = n.children, move = (node, from, delay = 0) => node.animate([{transform:from, opacity:0}, {transform:'none', opacity:1}], {duration:FX.ms(420), delay:FX.ms(delay), easing:SPRING, fill:'backwards'});
  move(them, 'translateX(-100%)'); move(us, 'translateX(100%)', 90); move(vs, 'scale(4) rotate(-30deg)', 330);
  FX.sound('turn');
  let skipped = false;
  const skip = new Promise(r => n.addEventListener('pointerdown', () => { skipped = true; r(); }, {once:true}));
  if (surprise) await Promise.race([roulette(them), skip]);
  if (skipped) { them.classList.remove('spinning'); them.innerHTML = vsCard(foe); them.style.setProperty('--c', Trainers.color(foe)); }
  const impact = setTimeout(() => { FX.sound('big'); FX.shake(10); FX.burst(innerWidth / 2, innerHeight / 2, ['#ffd84d', '#fff', Trainers.color(foe)], 40, {power:380}); }, FX.ms(560));
  await Promise.race([FX.wait(surprise ? 1500 : 2100), skip]);
  clearTimeout(impact);
  await n.animate([{opacity:1, transform:'none'}, {opacity:0, transform:'scale(1.12)'}], {duration:FX.ms(260), easing:'ease-in', fill:'forwards'}).finished.catch(() => {});
  n.remove();
}
async function intro(token, surprise) {
  hiddenLane = 0;
  draw(game);
  await versus(surprise);
  if (token !== run) return;
  await showLane(game, 0);
  if (token !== run) return;
  busy = false; draw(game);
  talk('intro', 'happy');
}
// Retournement 3D d'une carte : `swap` change la face visible à mi-course.
async function flip(n, swap, color) {
  const half = (from, to) => n.animate([from, to], {duration:FX.ms(240), easing:'ease-in-out', fill:'forwards'}).finished.catch(() => {});
  await half({transform:'perspective(500px) rotateY(0) scale(1)'}, {transform:'perspective(500px) rotateY(90deg) scale(1.35) translateY(-8px)'});
  swap();
  await half({transform:'perspective(500px) rotateY(-90deg) scale(1.35) translateY(-8px)'}, {transform:'perspective(500px) rotateY(0) scale(1.15)'});
  n.getAnimations().forEach(a => a.cancel());
  const at = FX.center(n);
  FX.ring(at.x, at.y, color, at.w); FX.sound('pick');
}
// La carte posée de dos grandit au centre, se retourne, puis file se poser à sa place.
async function showcase(n, c, ev) {
  const token = run, from = FX.center(n), name = c.mega?.name;
  const big = el(cardHTML(refOf(c), {cls:'showcase facedown', name, pid:c.mega?.pid, power:view.base(c) + c.mod, base:view.base(c)}));
  document.body.append(big);
  n.style.visibility = 'hidden';
  const done = () => { big.remove(); downs.delete(ev.u); n.classList.remove('facedown'); n.style.visibility = ''; };
  const dx = from.x - innerWidth / 2, dy = from.y - innerHeight / 2, small = from.w / big.offsetWidth;
  const at = 'translate(-50%,-50%) ';
  const play = (frames, duration, easing = 'ease-in-out') => big.animate(frames.map(t => ({transform:at + t})), {duration:FX.ms(duration), easing, fill:'forwards'}).finished.catch(() => {});
  await play([`translate(${dx}px,${dy}px) scale(${small})`, 'scale(1.05) rotate(-4deg)'], 300, 'cubic-bezier(.2,.8,.3,1)');
  await FX.wait(160);
  await play(['scale(1.05) rotate(-4deg) perspective(800px) rotateY(0)', 'scale(1.18) rotate(0) perspective(800px) rotateY(90deg)'], 230, 'ease-in');
  if (token !== run) return done();
  big.classList.remove('facedown');
  FX.sound('reveal');
  await play(['scale(1.18) perspective(800px) rotateY(-90deg)', 'scale(1) perspective(800px) rotateY(0)'], 260, 'ease-out');
  FX.burst(innerWidth / 2, innerHeight / 2, [...colors(refOf(c)), '#fff'], 26, {power:300});
  FX.float(innerWidth / 2, innerHeight / 2 + big.offsetHeight * .62, ev.p ? `${foe.name} joue` : 'Vous jouez', 'name');
  await FX.wait(620);
  await play(['scale(1)', `translate(${dx}px,${dy}px) scale(${small})`], 250, 'cubic-bezier(.6,0,.9,.6)');
  done();
}
// Un lieu se retourne en grand au centre de l'écran, puis file à sa place.
async function showLane(g, i, ev) {
  const token = run;
  hiddenLane = i; draw(g, ev);
  const l = g.loc(i), box = $('#place' + i);
  const big = el(`<div class="bigplace back" style="--loc:${l.color}"><em>?</em><strong>Lieu ${i + 1}</strong></div>`);
  document.body.append(big);
  FX.sound('turn');
  const at0 = 'translate(-50%,-50%) perspective(700px) ';
  const play = (frames, duration, easing = 'ease-in-out') => big.animate(frames.map(([t, o = 1]) => ({transform:at0 + t, opacity:o})),
    {duration:FX.ms(duration), easing, fill:'forwards'}).finished.catch(() => {});
  await play([['scale(.3) rotate(-14deg)', 0], ['scale(1) rotate(-2deg)']], 320);
  await play([['scale(1) rotate(-2deg)'], ['scale(1.1) rotateY(90deg)']], 230, 'ease-in');
  if (token !== run) return big.remove();
  big.className = 'bigplace front';
  big.style.setProperty('--scene', Scenes.scene(l.name));
  big.innerHTML = `<div class="scene"></div><strong>${esc(l.name)}</strong><b>${PT.KINDS[l.kind][1]}</b><small>${esc(l.text)}</small>`;
  await play([['scale(1.1) rotateY(-90deg)'], ['scale(1) rotate(1.5deg)']], 270, 'ease-out');
  if (token !== run) return big.remove();
  FX.sound('reveal'); FX.burst(innerWidth / 2, innerHeight / 2, [l.color, '#ffd84d', '#fff'], 36, {power:320});
  await FX.wait(900);
  const to = FX.center(box);
  await play([['scale(1) rotate(1.5deg)'], [`translate(${to.x - innerWidth / 2}px,${to.y - innerHeight / 2}px) scale(${to.w / big.offsetWidth})`]], 340, 'cubic-bezier(.6,0,.9,.6)');
  big.remove();
  if (token !== run) return;
  hiddenLane = null; draw(g, ev);
  const at = FX.center(box);
  box.animate([{scale:'1.25'}, {scale:'.95', offset:.6}, {scale:'1'}], {duration:FX.ms(340)});
  FX.ring(at.x, at.y, '#ffd84d', at.w); FX.burst(at.x, at.y, '#ffd84d', 16); FX.sound('play'); FX.shake(5);
}

async function endTurn() {
  busy = true; selected = null; megaMode = false;
  // copie de l'état d'avant le tour : l'écran part de là, la partie réelle avance d'un coup
  const before = new Game(JSON.parse(JSON.stringify(game.s)));
  const moves = staged.slice(), mega = megaPick, moved = shifts.slice(), acted = acts.slice(), token = run;
  waiting = online;
  draw(before);                            // boutons verrouillés dès le premier instant
  if (online) return duelTurn(before, moves, duel.commit({plays:moves, mega, moves:moved, acts:acted}), true);
  await new Promise(r => setTimeout(r, 30));            // le temps d'afficher avant que le bot réfléchisse
  if (token !== run) return;
  const bot = Bot.plan(game, 1, botLevel());            // le bot ne voit pas vos cartes en attente
  const frames = [];
  game.hook = (ev, state) => frames.push({ev, state});
  game.endTurn([{plays:moves, mega, moves:moved, acts:acted}, bot]);
  delete game.hook;
  // le tour est joué : on l'écrit tout de suite, recharger pendant l'animation ne perd rien
  shifts = []; acts = [];
  persist({staged:[], megaPick:null, shifts:[], acts:[]});
  if (game.s.over && mode !== 'lesson') { menu.record(game.s.winner); if (mode === 'league') league.record(game.s.winner); if (mode === 'daily') daily.record(game); }
  await faceDown(moves);
  await playOut(before, moves, bot.plays, frames, token);
}
// mes cartes se retournent, face cachée jusqu'à la révélation
async function faceDown(moves) {
  downs = new Set(moves.map(m => m.u));
  for (const m of moves) { const n = nodes.get(m.u); if (n) await flip(n, () => n.classList.add('facedown'), '#59d4ff'); }
}
// En ligne : mes cartes attendent que l'adversaire ait joué, puis le tour se déroule.
async function duelTurn(before, moves, turnDone, flipThem) {
  const token = run;
  if (flipThem) await faceDown(moves);
  else { downs = new Set(moves.map(m => m.u)); draw(before); }
  const out = await turnDone;
  if (token !== run) return;
  waiting = theyDone = false;
  game = duel.view();
  await playOut(before, moves, out.plays, out.frames, token);
}
async function playOut(before, moves, theirs, frames, token) {
  // l'adversaire pose à son tour ses cartes, de dos : on les voit avant la révélation
  if (token !== run) return;
  let prev = before;
  for (const m of theirs) { foeStaged.push(m); draw(prev); FX.sound('drop'); await FX.wait(260); }
  if (theirs.length || moves.length) await FX.wait(650);
  for (const {ev, state} of frames) {
    if (token !== run) return;
    const g = new Game(state);
    await step(ev, g, prev);
    prev = g;
  }
  if (token !== run) return;
  staged = []; megaPick = null; shifts = []; acts = []; downs.clear(); foeStaged = [];
  busy = false; draw(game);
  if (game.s.over) result();
}
// Bandeau d'annonce : le sceau du type, le nom du talent et son déclencheur.
async function cutIn(id, p, when) {
  if (FX.low || FX.calm || !CARDS[id]) return;
  const [t1, t2] = colors(id);
  const n = el(`<div class="cutin ${p ? 'them' : ''}" style="--h1:${t1};--h2:${t2}"><s></s><i class="sigil">${TYPES[CARDS[id].types[0]][0]}</i>
    <div><small>${esc(CARDS[id].name)} · ${Talents.WHEN[when || 'A'][0]}</small><b>${esc(label(id))}</b></div></div>`);
  document.body.append(n);
  FX.sound('big');
  const dir = p ? -1 : 1;
  await n.animate([{transform:`translateX(${-110 * dir}%)`}, {transform:'translateX(0)', offset:.22}, {transform:`translateX(${3 * dir}%)`, offset:.8}, {transform:`translateX(${115 * dir}%)`}],
    {duration:FX.ms(1150), easing:'cubic-bezier(.25,.7,.35,1)'}).finished.catch(() => {});
  n.remove();
}
// Les cartes pas encore révélées restent en main, affichées à leur lieu : on les y laisse.
async function step(ev, g, prev) {
  const token = run;
  if (ev.type === 'play') {
    const c = g.side(ev.p, ev.lane).find(x => x.u === ev.u);
    // La table reste sur l'état d'avant, la carte de dos à sa place : ses PC ne comptent pas encore.
    downs.add(ev.u);
    let n = nodes.get(ev.u);
    await FX.wait(300);
    if (token !== run) return;
    if (n?.isConnected) await showcase(n, c, ev);
    if (token !== run) return;
    // retournée : elle entre en jeu, et c'est seulement maintenant que le lieu la compte
    staged = staged.filter(m => m.u !== ev.u);
    foeStaged = foeStaged.filter(m => m.u !== ev.u);
    downs.delete(ev.u);
    draw(g, ev);
    n = nodes.get(ev.u);
    if (!n?.isConnected) return;
    const big = infoOf(refOf(c)).cost >= 5 || infoOf(refOf(c)).legend;
    const slam = n.animate([{transform:`scale(${big ? 2.1 : 1.45})`, zIndex:30}, {transform:'scale(.9)', offset:.7}, {transform:'none'}], {duration:FX.ms(big ? 480 : 300), easing:'cubic-bezier(.5,0,.8,.4)'});
    await slam.finished.catch(() => {});
    const at = FX.center(n);
    FX.ring(at.x, at.y, colors(refOf(c))[0], at.w * (big ? 2.4 : 1.4));
    FX.burst(at.x, at.y + at.w * .5, [...colors(refOf(c)), '#fff'], big ? 34 : 12, {power:big ? 320 : 180});
    FX.sound(big ? 'big' : 'play'); FX.buzz(big ? 45 : 15);
    if (big) FX.shake(9);
    if (big && ev.p) talk('big', 'happy');
    await FX.wait(big ? 420 : 180);
  } else if (ev.type === 'ability' || ev.type === 'loc') {
    const all = x => x.board(0).concat(x.board(1));
    const before = new Map(all(prev).map(c => [c.u, [prev.power(c), c.lane, JSON.stringify(c.fl.hidden || c.ab)]]));
    const hit = all(g).filter(c => { const b = before.get(c.u); return !b || b[0] !== g.power(c) || b[1] !== c.lane || b[2] !== JSON.stringify(c.fl.hidden || c.ab); });
    const gone = [...before.keys()].filter(u => !all(g).some(c => c.u === u));
    const stored = l => l.reduce((t, c) => t + c.mod, 0);      // PC inscrits sur des cartes pas encore jouées
    const drewOrGained = [0,1].some(p => { const a = prev.s.players[p], b = g.s.players[p];
      return a.hand.length !== b.hand.length || a.next !== b.next || a.tossed !== b.tossed || a.deck.length !== b.deck.length
        || stored(a.deck) !== stored(b.deck) || stored(a.hand) !== stored(b.hand) || (a.prep?.length || 0) !== (b.prep?.length || 0); });
    if (ev.goal !== undefined) { const at = FX.center($('#place' + ev.lane)); FX.float(at.x, at.y + (ev.goal ? -50 : 50), 'Objectif !', 'good'); FX.burst(at.x, at.y, '#ffd84d', 30); FX.sound('win'); }
    if (!hit.length && !gone.length && !drewOrGained && ev.goal === undefined) return;
    const src = ev.type === 'ability' ? nodes.get(ev.u) : $('#place' + ev.lane);
    const who = ev.type === 'ability' && all(g).concat(g.s.players.flatMap(pl => [...pl.det, ...pl.hand])).find(c => c.u === ev.u);
    if (ev.type === 'loc' && hit.length && src) { const at = FX.center(src); FX.float(at.x, at.y - 40, g.loc(ev.lane).name, 'name'); }
    if (src?.isConnected) {
      const at = FX.center(src), id = who?.id;
      // les grosses cartes annoncent leur talent en grand
      if (id && !ev.label && ev.when !== 'F' && (CARDS[id].cost >= 5 || CARDS[id].legend)) await cutIn(id, ev.p ?? who.p, ev.when);
      if (token !== run) return;
      if (id) { FX.float(at.x, at.y - at.w * .5, ev.label || label(id), 'name'); if (ev.when && ev.when !== 'A') FX.float(at.x, at.y + at.w * .9, Talents.WHEN[ev.when][0], 'kwfloat'); }
      src.animate([{scale:'1'}, {scale:'1.2', filter:'brightness(1.7)'}, {scale:'1'}], {duration:FX.ms(360)});
      FX.sound('pick');
      await FX.wait(260);
      const type = id ? CARDS[id].types[0] : 0;
      if (type) FX.cast(FX.center(src), type);
      const targets = [...hit.map(c => c.u), ...gone].filter(u => u !== ev.u && nodes.get(u)?.isConnected);
      if (targets.length) await Promise.all(targets.map((u, i) => FX.wait(i * 60).then(() => nodes.get(u)?.isConnected && FX.attack(FX.center(src), FX.center(nodes.get(u)), type))));
    }
    if (token !== run) return;
    const down = hit.some(c => before.has(c.u) && g.power(c) < before.get(c.u)[0]);
    if (hit.some(c => before.has(c.u) && c.lane !== before.get(c.u)[1])) FX.sound('move');
    else if (hit.length) FX.sound(down ? 'down' : 'up');
    draw(g, ev);
    for (const p of [0,1]) {
      const a = prev.s.players[p], b = g.s.players[p], at = FX.center($(p ? '#foehand' : '#energy'));
      if (b.next > a.next) FX.float(at.x + (p ? 30 : 0), at.y, `+${b.next - a.next} Énergie au prochain tour`, 'name');
      if (b.hand.length > a.hand.length) FX.float(at.x + 40, at.y + (p ? 16 : -34), `+${b.hand.length - a.hand.length} carte`, 'good');
      if (p && b.tossed > a.tossed) FX.float(at.x + 40, at.y + 16, 'Défausse', 'name');
      const pile = stored(b.deck) - stored(a.deck), held = b.hand.length === a.hand.length ? stored(b.hand) - stored(a.hand) : 0;
      const spot = FX.center($(p ? '#foehand' : '#deckcount'));
      if (pile > 0) FX.float(spot.x + (p ? 40 : -30), spot.y + (p ? 18 : -22), `+${pile} PC dans ${p ? 'sa' : 'la'} pioche`, 'good');
      if (held > 0) FX.float(at.x + 40, at.y + (p ? 30 : -48), `+${held} PC en main`, 'good');
      const w = (b.prep?.length || 0) > (a.prep?.length || 0) && b.prep.at(-1);
      if (w) FX.float(spot.x, spot.y + (p ? 34 : -44), `Prochain : ${w.x2 ? 'PC doublés' : '+' + w.n + ' PC'}`, 'name');
    }
    const lost = p => gone.some(u => prev.board(p).some(c => c.u === u));
    if (lost(1)) talk('hurt', 'wow'); else if (lost(0)) talk('gloat', 'happy');
    else if (down && hit.some(c => c.p === 1 && g.power(c) < (before.get(c.u)?.[0] ?? 0))) emote('angry');
    await FX.wait(480);
  } else if (ev.type === 'skill') {
    staged = staged.filter(m => m.u !== ev.u); foeStaged = foeStaged.filter(m => m.u !== ev.u); downs.delete(ev.u);
    const at = FX.center($('#place' + ev.lane));
    FX.float(at.x, at.y + (ev.p ? -40 : 40), `${infoOf(ev.ref).name} !`, 'name'); FX.ring(at.x, at.y, colors(ev.ref)[0], 90); FX.sound('big');
    draw(g, ev);
    await FX.wait(520);
  } else if (ev.type === 'mega') {
    if (megaPick?.u === ev.u) megaPick = null;
    const n = nodes.get(ev.u);
    FX.sound('mega'); FX.buzz([30, 40, 90]);
    if (g.board(1).some(c => c.u === ev.u)) talk('mega', 'angry'); else emote('wow');
    if (n?.isConnected) {
      const at = FX.center(n);
      for (let k = 0; k < 3; k++) setTimeout(() => FX.ring(at.x, at.y, ['#ff5de1','#5de1ff','#ffd84d'][k], 150), FX.ms(k * 140));
      await n.animate([{transform:'none'}, {transform:'scale(1.9) rotateY(720deg)', filter:'brightness(3) saturate(2)'}], {duration:FX.ms(800), easing:'ease-in', fill:'forwards'}).finished.catch(() => {});
      n.getAnimations().forEach(a => a.cancel());
      if (token !== run) return;
      FX.flash('#ff8ae8'); FX.shake(12); FX.burst(at.x, at.y, ['#ff5de1','#5de1ff','#ffd84d','#fff'], 60, {power:420, shape:1});
    }
    draw(g, ev);
    await FX.wait(750);
  } else if (ev.type === 'reveal') {
    await showLane(g, ev.lane, ev);
  } else if (ev.type === 'turn') {
    FX.sound('turn');
    await FX.banner('Tour ' + ev.turn, ev.turn === g.s.max ? 'Dernier tour !' : `${g.s.players[0].energy} Énergie`, 600);
    if (token === run) draw(g, ev);
  } else if (ev.type === 'tick') {
    draw(g, ev); await FX.wait(250);
  }
}

// score des lieux déjà révélés
const lanesScore = g => [0,1,2].filter(i => g.loc(i)).map(i => `<p class="score-row ${['win','lose','tie'][g.leader(i) < 0 ? 2 : g.leader(i)]}">${esc(g.loc(i).name)}<b>${g.total(0, i)} – ${g.total(1, i)}</b></p>`).join('');
async function result(forfeited = false) {
  const g = game, token = run, w = g.s.winner;
  await FX.wait(300);
  for (let i = 0; i < 3 && !forfeited; i++) {       // sur abandon, pas de décompte
    if (token !== run) return;
    const box = $('#place' + i), lead = g.leader(i), at = FX.center(box);
    box.animate([{scale:'1'}, {scale:'1.15'}, {scale:'1'}], {duration:FX.ms(450), easing:SPRING});
    FX.float(at.x, at.y, lead === 0 ? 'Gagné' : lead === 1 ? 'Perdu' : 'Égalité', lead === 0 ? 'good' : lead === 1 ? 'bad' : 'name');
    FX.sound(lead === 0 ? 'up' : 'down');
    if (lead === 0) FX.burst(at.x, at.y, '#ffd84d', 24);
    await FX.wait(600);
  }
  if (token !== run) return;
  const mood = w === 1 ? 'happy' : w === 0 ? 'wow' : 'idle', kind = w === 1 ? 'win' : w === 0 ? 'lose' : 'draw';
  talk(kind, mood, true);
  const rows = lanesScore(g);
  const streak = menu.stats().streak;
  const said = online ? `<q>${forfeited ? esc(foe.name) + ' a abandonné.' : 'Bien joué à vous deux !'}</q>` : `<q>${esc($('#bubble').textContent)}</q>`;
  const adventure = mode === 'league' ? league.current() : null;
  const again = mode === 'daily' ? '<button class="btn primary pulse" data-dy="open">Voir mon résultat</button>'
    : mode === 'lesson' ? '<button class="btn primary pulse" data-go="league">Découvrir la Ligue</button><button class="btn" data-go="lesson">Recommencer</button>'
    : adventure ? `<button class="btn primary pulse" data-lg="reward">${adventure.over === 'won' ? 'Voir mon sacre' : adventure.over ? 'Voir le bilan' : adventure.reward ? 'Choisir ma récompense' : 'Retenter ma chance'}</button>`
    : !online ? '<button class="btn primary pulse" data-go="play">Rejouer</button><button class="btn" data-go="foes">Autre adversaire</button>'
    : duel.current() ? `<button class="btn primary pulse" data-go="rematch">${duel.asked() ? 'Accepter la revanche' : 'Revanche'}</button>` : '';
  sheet(`<h2 class="verdict ${w === 0 ? 'good' : w === 1 ? 'bad' : 'even'}">${w === 0 ? 'Victoire !' : w === 1 ? 'Défaite' : 'Égalité'}</h2>
    <div class="versus">${face(foe, mood)}${said}<img class="me-sticker" src="${ART(menu.profile().partner)}" alt=""></div>${rows}
    ${adventure ? `<p class="streak">Ligue de ${adventure.region} : ${adventure.lives} vie${adventure.lives > 1 ? 's' : ''} restante${adventure.lives > 1 ? 's' : ''}</p>`
      : mode === 'lesson' ? '<p class="center">Tu connais l\'essentiel. Les règles complètes restent dans l\'onglet Règles.</p>' : streak > 1 ? `<p class="streak">${streak} victoires d'affilée</p>` : ''}
    <div class="row">${again}</div>
    <div class="row"><button class="btn" data-close>Voir le plateau</button><button class="btn" data-go="log">Journal</button><button class="btn" data-go="home">Accueil</button></div>`, 'end');
  if (w === 0) { FX.sound('win'); FX.confetti(); } else if (w === 1) FX.sound('lose');
}

// ---------- pause, journal, abandon ----------
function pause() {
  const over = game.s.over;
  sheet(`<h3>Pause</h3><p class="center">Tour ${view.s.turn}/${view.s.max} contre ${esc(foe.name)}</p>
    <div class="menulist">
      <button class="btn primary" data-close>${icon('play')} Reprendre</button>
      <button class="btn" data-go="log">${icon('log')} Journal de la partie</button>
      <button class="btn" data-go="rules">${icon('book')} Règles</button>
      <button class="btn" data-go="leave">${icon('exit')} ${over ? 'Accueil' : online ? 'Accueil (le duel reste ouvert)' : mode === 'lesson' ? 'Quitter la partie guidée' : 'Accueil (la partie est gardée)'}</button>
      ${over || mode === 'lesson' ? '' : `<button class="btn danger" data-go="${online ? 'askduel' : 'askabandon'}">${icon('flag')} Abandonner</button>`}
    </div>${menu.quickOptions()}`, 'pause');
}
function journal() {
  const turns = new Map();
  for (const e of view.s.log) turns.set(e.n, [...(turns.get(e.n) || []), e]);
  sheet(`<div class="dh"><h2>Journal</h2><button class="x" data-close aria-label="Fermer">${icon('cross')}</button></div>
    <div class="dbody log">${[...turns].reverse().map(([n, list]) => `<h4>Tour ${n}</h4>${list.map(e => `<p class="${e.p === 0 ? 'mine' : e.p === 1 ? 'them' : ''}">${esc(e.p === 1 && e.other ? e.other : e.t)}</p>`).join('')}`).join('')}</div>`, 'drawer');
}
function askAbandon() {
  sheet(`<h3>Abandonner la partie ?</h3><p class="center">${mode === 'league' ? 'Elle comptera comme une défaite et te coûtera une vie.' : 'Elle comptera comme une défaite.'}</p>
    <div class="row"><button class="btn danger" data-go="abandon">${icon('flag')} Abandonner</button><button class="btn" data-close>Continuer à jouer</button></div>`);
}
// efface la partie en cours ; elle compte comme perdue si elle n'était pas finie
function forfeit() {
  const sv = saved();
  store.del('save');
  if (!sv || sv.state.over) return null;
  menu.record(1);
  return Trainers.get(sv.foe);
}
function abandon() {
  if (game && mode === 'daily') {
    menu.record(1); daily.record(game, true);
    game = null; closeModal(); wipe(); FX.sound('lose');
    return daily.open();
  }
  if (game && mode === 'league') {
    menu.record(1); league.record(1);
    game = null; closeModal(); wipe(); FX.sound('lose');
    return league.open();
  }
  const t = forfeit();
  game = null;                             // sinon l'écran suivant croirait quitter une partie finie
  closeModal(); wipe(); menu.home();
  if (!t) return;
  FX.sound('lose');
  sheet(`<div class="versus">${face(t, 'happy')}<q>${esc(Trainers.line(t, 'win'))}</q></div><h3>Partie abandonnée</h3>
    <div class="row"><button class="btn primary" data-go="play">Nouvelle partie</button><button class="btn" data-close>Fermer</button></div>`);
}
// « Jouer » quand une partie attend : on demande avant de l'écraser
function play() {
  const sv = saved();
  if (!sv || sv.state.over) return start();
  sheet(`<h3>Une partie est en cours</h3><p class="center">Tour ${sv.state.turn}/${sv.state.max || PT.TURNS} contre ${esc(Trainers.get(sv.foe).name)}.</p>
    <div class="row"><button class="btn primary" data-go="resume">Reprendre</button><button class="btn" data-go="newgame">Nouvelle partie</button></div>
    <p class="center muted">Une nouvelle partie compte la précédente comme une défaite.</p>`);
}
function offerResume(sv) {
  const t = Trainers.get(sv.foe), g = new Game(sv.state);
  const rows = lanesScore(g);
  sheet(`<div class="versus">${face(t)}<q>${esc(t.name)} t'attend.</q></div><h3>Reprendre la partie ?</h3><p class="center">Tour ${g.s.turn}/${g.s.max}</p>${rows}
    <div class="row"><button class="btn primary pulse" data-go="resume">Reprendre</button><button class="btn danger" data-go="askabandon">Abandonner</button></div>
    <div class="row"><button class="link" data-close>Plus tard</button></div>`);
}

// ---------- duel en ligne ----------
const myDeck = () => menu.deckIds().length === 12 ? menu.deckIds().slice() : Bot.buildDeck();
const cleanCode = text => text.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 5);
const roomLink = code => `${location.origin}${location.pathname}?duel=${code}`;
function saveName() { menu.setName($('#duel-name')?.value); return menu.profile(); }

// Affiche la table du duel : première manche (avec l'écran VS) ou reprise.
function openDuel(fresh) {
  const d = duel.current();
  if (!d) return;
  closeModal(); run++; online = true;
  foe = rivalOf(d.opp);
  game = d.view;
  enterTable();
  theyDone = duel.ready();
  if (fresh) { busy = true; return intro(run); }
  const draft = duel.draft(), inHand = new Set(game.s.players[0].hand.map(c => c.u));
  staged = draft.plays.filter(m => inHand.has(m.u)); megaPick = draft.mega;
  busy = waiting = draft.committed && !game.s.over;
  wipe(); draw(game);
  if (game.s.over) return result();
  if (waiting) duelTurn(game, staged.slice(), duel.waiting(), false);
}
function lobby(code = '') {
  const d = duel.current();
  if (!code && d && !d.over) return openDuel(false);
  const me = menu.profile();
  sheet(`<div class="dh"><h2>Duel en ligne</h2><button class="x" data-close aria-label="Fermer">${icon('cross')}</button></div>
    <div class="dbody">
      <label class="field">Mon nom<input id="duel-name" maxlength="14" value="${esc(me.name)}" autocomplete="nickname"></label>
      <p class="muted center">Deck : <b>${menu.deckIds().length === 12 ? esc(menu.deckName()) : 'aléatoire (le deck actif est incomplet)'}</b></p>
      ${code ? `<input type="hidden" id="duel-code" value="${code}"><button class="btn primary big" data-go="join">${icon('battle')} Rejoindre le salon ${code}</button>`
      : `<button class="btn primary big" data-go="host">${icon('plus')} Créer un salon</button>
        <p class="or">ou rejoindre avec un code</p>
        <div class="joinrow"><input id="duel-code" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn" data-go="join">Rejoindre</button></div>`}
      ${d && !d.over ? `<p class="warnline">Rejoindre abandonne le duel en cours contre ${esc(d.opp.name)}.</p>` : ''}
      <p class="credit">Les deux appareils se parlent en direct : chacun peut voir l'adresse IP de l'autre. Jouez avec des personnes que vous connaissez.</p>
    </div>`, 'drawer lobby');
}
function roomSheet(code) {
  sheet(`<h3>Ton salon</h3><p class="roomcode" id="roomcode">${roomLetters(code)}</p>
    <p class="center">Envoie ce code, ou le lien, à ton adversaire. Garde cette page ouverte.</p>
    <div class="row"><button class="btn primary" data-go="share">Envoyer le lien</button></div>
    <p class="wait" id="lobby-state">Ouverture du salon…</p>
    <div class="row"><button class="link" data-close>Annuler</button></div>`, 'lobby');
}
const roomLetters = code => [...code].map((c, i) => `<b style="--d:${i * 70}ms">${c}</b>`).join('');
function joinSheet(code) {
  sheet(`<h3>Salon ${code}</h3><p class="wait">Recherche de ton adversaire…</p><div class="row"><button class="link" data-close>Annuler</button></div>`, 'lobby');
}
function hostRoom() {
  const me = saveName(), d = duel.current();
  if (d && !d.over) return;
  roomSheet(duel.host(me, myDeck()));
  FX.sound('up');
}
function joinRoom() {
  const code = cleanCode($('#duel-code').value);
  if (code.length !== 5) return refuse('Le code fait 5 caractères.', $('#duel-code'));
  const me = saveName(), d = duel.current();
  if (d && !d.over) { if (duel.online()) menu.record(1); duel.forfeit(); }
  duel.join(code, me, myDeck());
  joinSheet(code);
  FX.sound('up');
}
function shareRoom() {
  const code = duel.lobby()?.code;
  if (!code) return;
  const url = roomLink(code), copy = () => navigator.clipboard.writeText(url).then(() => toast('Lien copié.'), () => toast(url));
  if (navigator.share) navigator.share({title:'PokéTriade', text:`Duel PokéTriade, salon ${code}`, url}).catch(err => { if (err.name !== 'AbortError') copy(); });
  else copy();
}
function askForfeit() {
  const d = duel.current();
  if (!d) return;
  sheet(`<h3>Abandonner le duel ?</h3><p class="center">${duel.online() ? `${esc(d.opp.name)} l'emporte, et la partie compte comme une défaite.` : `${esc(d.opp.name)} est hors ligne : le duel sera effacé, sans défaite.`}</p>
    <div class="row"><button class="btn danger" data-go="duelforfeit">${icon('flag')} Abandonner</button><button class="btn" data-close>Continuer à jouer</button></div>`);
}
function forfeitDuel() {
  const d = duel.current();
  if (d && !d.over && duel.online()) menu.record(1);
  duel.forfeit();
  game = null; online = waiting = false;
  closeModal(); wipe(); menu.home(); toast('Duel abandonné.');
}
// l'adversaire abandonne : la table se fige sur ma victoire
function theyForfeit() {
  run++;
  busy = waiting = theyDone = false; staged = []; megaPick = null; downs.clear(); foeStaged = []; hiddenLane = null;
  overlays(); closeModal();
  game.s.over = true; game.s.winner = 0;
  draw(game); result(true);
}
function offerDuel(d) {
  sheet(`<div class="versus">${face(rivalOf(d.opp))}<q>Ton duel contre ${esc(d.opp.name)} n'est pas fini.</q></div><h3>Reprendre le duel ?</h3><p class="center">Tour ${d.turn}/${PT.TURNS}</p>
    <div class="row"><button class="btn primary pulse" data-go="duelresume">Reprendre</button><button class="btn danger" data-go="askduel">Abandonner</button></div>
    <div class="row"><button class="link" data-close>Plus tard</button></div>`);
}
const duelEvents = {
  listening(code) {
    const state = $('#lobby-state');
    if (!state) return;
    if ($('#roomcode').textContent !== code) $('#roomcode').innerHTML = roomLetters(code);
    state.textContent = 'En attente de ton adversaire…';
  },
  start() { openDuel(true); },
  reset() { if (online) openDuel(false); },
  link(up) {
    if (!online || !game || game.s.over) return;
    $('.table').classList.toggle('offline', !up);
    toast(up ? `${foe.name} est connecté.` : `${foe.name} est hors ligne.`);
  },
  theirReady() {
    if (!online) return toast('Ton adversaire a terminé son tour.');
    theyDone = true; foeInfo(game.s.players[1]);
    bubble('Tour terminé !', 'happy'); FX.sound('pick'); FX.buzz(20);
  },
  turn(view) {
    if (view.s.over) menu.record(view.s.winner);
    if (!online) toast('Le tour est joué : reprends le duel.');
  },
  forfeit(who, over) {
    if (!over) menu.record(0);
    if (!online) { closeModal(); toast(`${who.name} a abandonné le duel.`); return menu.home(); }
    if (over) return gone(who);
    theyForfeit();
  },
  gone(who) { gone(who); },
  rematch() {
    toast('Ton adversaire propose une revanche.');
    const b = modal.querySelector('[data-go=rematch]');
    if (b) b.textContent = 'Accepter la revanche';
  },
  error(reason) {
    if (online) return toast(reason);
    sheet(`<h3>Connexion impossible</h3><p class="center">${esc(reason)}</p><div class="row"><button class="btn primary" data-go="online">Réessayer</button><button class="btn" data-close>Fermer</button></div>`);
  },
};
// l'adversaire a quitté une partie terminée : plus de revanche possible
function gone(who) {
  toast(`${who.name} a quitté le duel.`);
  modal.querySelectorAll('[data-go=rematch]').forEach(b => b.remove());
  const eb = $('#endbtn');
  if (online && eb?.dataset.go === 'rematch') { eb.textContent = 'Accueil'; eb.dataset.go = 'leave'; }
}
// fermer le salon à la main l'annule
function dismiss() {
  if (modal.querySelector('.sheet.lobby')) duel.cancel();
  closeModal();
}

// ---------- actions du joueur ----------
function stage(u, lane) {
  const c = handCard(u);
  staged = staged.filter(m => m.u !== u);
  if (!canDrop(c, lane)) return refuse(game.cost(c) > energyLeft() ? 'Pas assez d\'Énergie.' : 'Ce lieu est fermé ou complet.', nodes.get(u)), draw(game);
  staged.push({u, lane}); selected = null;
  draw(game);
  FX.sound('drop'); FX.buzz(15);
  // l'anneau part quand la carte a fini de glisser, sur sa nouvelle place
  setTimeout(() => { const n = nodes.get(u); if (n?.isConnected) { const at = FX.center(n); FX.ring(at.x, at.y, colors(refOf(c))[0], at.w); } }, FX.ms(300));
}
function unstage(u) {
  staged = staged.filter(m => m.u !== u);
  if (megaPick?.u === u) megaPick = null;
  FX.sound('pick'); draw(game);
}
// « Agile » : le déplacement est noté, il a lieu à la fin du tour
function shift(u, lane) {
  const c = game.board(0).find(x => x.u === u);
  shifts = shifts.filter(m => m.u !== u);
  if (c && game.canMove(c, lane)) { shifts.push({u, lane}); FX.sound('drop'); toast(`${game.name(c)} ira sur ${game.loc(lane)?.name || `le lieu ${lane + 1}`} à la fin du tour.`); }
  draw(game); persist();
}
function moveButtons(u) {
  const c = game.board(0).find(x => x.u === u);
  if (!c) return '';
  const act = game.canActivate(c) ? `<button class="btn gold" data-act="${u}">${acts.includes(u) ? 'Annuler l\'activation' : 'Activer'}</button>` : '';
  return act + [0,1,2].filter(i => game.canMove(c, i)).map(i => `<button class="btn primary" data-shift="${u}:${i}">Déplacer vers ${esc(game.loc(i)?.name || `le lieu ${i + 1}`)}</button>`).join('');
}
function chooseMega(u) {
  const c = handCard(u) || game.board(0).find(x => x.u === u);
  const megas = game.card(c).megas;
  if (!megas.length) return refuse(`${game.name(c)} n'a pas de Méga-Évolution.`, nodes.get(u));
  megaMode = false;
  const pick = i => { megaPick = {u, i}; FX.sound('up'); draw(game); const at = FX.center(nodes.get(u)); FX.ring(at.x, at.y, '#ffd84d', at.w * 1.5); FX.burst(at.x, at.y, '#ffd84d', 18); };
  if (megas.length === 1) return pick(0);
  draw(game);
  sheet(`<h3>Quelle Méga-Évolution ?</h3><div class="row">${megas.map((m, i) => `<button class="btn gold" data-mega="${u}:${i}">${esc(m.name)}</button>`).join('')}</div>${megas.map(m => `<p><b>${esc(m.name)} :</b> +${m.bonus} PC. ${esc(m.text)}</p>`).join('')}`);
}
function inspect(u, buttons) {
  const g = view, c = g.board(0).concat(g.board(1), g.s.players[0].hand).find(x => x.u === u);
  if (!c) return;
  if (c.tok || c.ab !== undefined || c.fl.hidden) return sheet(`<div class="dh"><h2>${esc(g.name(c))}</h2><button class="x" data-close aria-label="Fermer">${icon('cross')}</button></div>
    <div class="dbody">${withKin(c.fl.hidden && c.p ? null : g.key(c) && (CARDS[g.key(c)] ? +g.key(c) : g.key(c)), `<div class="stage card-art" style="--h1:${colors(refOf(c))[0]};--h2:${colors(refOf(c))[1]};--art:url(${ART(g.card(c).pid || c.id)})"><em></em><div class="pic"><img src="${artOf(refOf(c), g.card(c).pid || c.id)}" alt="" draggable="false"><s></s></div><b class="cost">${g.card(c).cost}</b><b class="pow">${g.value(c)}</b></div>
      <div>${tagsFor(g.typesOf(c))}</div>${cardText(g, c)}${breakdown(g, c)}`)}${buttons ? `<div class="row">${buttons}</div>` : ''}</div>`, 'drawer');
  const f = c.lane >= 0 ? g.formOf(c) : null;
  details(c.id, {card:{power:c.lane >= 0 ? g.power(c) : g.base(c) + c.mod, base:g.base(c), pid:c.mega?.pid || f?.pid, name:c.mega?.name},
    buttons, extra:breakdown(g, c) + (g.ability(c).peek && c.lane >= 0 && !c.p ? `<p>${esc(g.ability(c).peek(g, c))}</p>` : '') + (f ? `<p>Forme active : <b>${esc(f.name)}</b></p>` : '')});
}
function tapCard(n) {
  const u = +n.dataset.u, zone = n.dataset.zone;
  if (busy || game.s.over) return inspect(u);
  if (megaMode && (zone === 'staged' || zone === 'board')) return chooseMega(u);
  if (zone === 'staged') return inspect(u, `<button class="btn primary" data-unstage="${u}">Reprendre en main</button>`);
  if (zone !== 'hand') return inspect(u, zone === 'board' ? moveButtons(u) : '');
  if (megaMode) return refuse('Posez d\'abord la carte, puis méga-évoluez-la.', n);
  if (selected === u) return inspect(u);
  selected = u; FX.sound('pick'); draw(game);
}

// ---------- appui long : la carte en grand avec son effet, tant qu'on maintient ----------
let press = null, peekBox = null;
function hidePeek() {
  clearTimeout(press?.timer);
  peekBox?.remove(); peekBox = null;
}
function showPeek(target) {
  let html;
  if (target.matches('.place')) {
    const l = view && hiddenLane !== +target.dataset.lane && view.loc(+target.dataset.lane);
    if (!l) return;
    html = `<div class="peektext"><div class="locart" style="background-image:${Scenes.scene(l.name)}"></div><h3>${esc(l.name)}</h3><p><b>${PT.KINDS[l.kind][1]}</b></p><p>${esc(l.text)}</p></div>`;
  } else {
    const u = +target.dataset.u, c = u && game && view.board(0).concat(view.board(1), view.s.players[0].hand).find(x => x.u === u);
    const id = c ? refOf(c) : +(target.dataset.id || target.dataset.rm || target.dataset.peek);
    if (!id || target.classList.contains('facedown')) return;
    const d = c ? view.card(c) : CARDS[id], form = c && c.lane >= 0 ? view.formOf(c) : null;
    const base = c ? view.base(c) : d.power + (+target.dataset.lv || 0);      // `lv` : deck d'aventure entraîné
    const power = !c ? base : c.lane >= 0 ? view.power(c) : base + c.mod;
    const art = c?.tok ? {pid:d.pid, name:d.name, base, cost:d.cost} : {pid:c?.mega?.pid || form?.pid, name:c?.mega?.name, base};
    const aug = c ? c.aug : target.dataset.aug;
    html = cardHTML(id, {power, aug, cost:c ? view.cost(c) : CARDS[id].cost - ({cost1:1, cost2:2}[aug] || 0), ...art}) + kinRow(id) + `<div class="peektext"><h3>${esc(c?.mega?.name || d.name)}</h3><div class="types">${tagsFor(d.types)}</div>
      ${c ? cardText(view, c) : talentLines(id).join('')}
      ${form ? `<p><b>Forme ${esc(form.name)}</b> active</p>` : d.form ? `<p><b>Forme :</b> ${esc(d.form.text)}</p>` : ''}
      ${augLine(aug)}${c ? breakdown(view, c) : base > d.power ? `<p class="good">+${base - d.power} PC d'entraînement</p>` : ''}</div>`;
  }
  hidePeek();
  peekBox = el(`<div class="peek">${html}</div>`);
  document.body.append(peekBox);
  peekBox.animate([{opacity:0, transform:'translate(-50%,8%) scale(.7) perspective(700px) rotateY(-50deg)'}, {opacity:1, transform:'translate(-50%,0)'}], {duration:FX.ms(300), easing:SPRING});
  FX.sound('pick'); FX.buzz(12);
}
addEventListener('pointerdown', e => {
  const target = e.target.closest('#app .card, #app .place');
  if (!target || e.button) return;
  press = {x:e.clientX, y:e.clientY, shown:false};
  press.timer = setTimeout(() => { showPeek(target); press.shown = !!peekBox; }, 340);
});
addEventListener('pointermove', e => {
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9) hidePeek();
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => {
  if (!press) return;
  if (press.shown) { swallow = true; setTimeout(() => { swallow = false; }, 60); }
  hidePeek(); press = null;
});
addEventListener('contextmenu', e => { if (e.target.closest('.card, .place')) e.preventDefault(); });

// glisser-déposer
let drag = null, swallow = false;
addEventListener('pointerdown', e => {
  const n = e.target.closest('.card[data-u]');
  swallow = false;
  if (!n || !game || busy || game.s.over || e.button) return;
  const agile = n.dataset.zone === 'board' && game.board(0).some(c => c.u === +n.dataset.u && [0,1,2].some(i => game.canMove(c, i)));
  if (!agile && !['hand','staged'].includes(n.dataset.zone)) return;
  drag = {n, u:+n.dataset.u, x:e.clientX, y:e.clientY, px:e.clientX, ghost:null, lane:null};
});
addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
    drag.w = drag.n.offsetWidth;
    drag.ghost = drag.n.cloneNode(true);
    drag.ghost.className = 'card drag';
    drag.ghost.style.width = drag.w * 1.15 + 'px';
    document.body.append(drag.ghost);
    drag.n.style.opacity = .25;
    FX.sound('pick');
    const c = handCard(drag.u), was = staged.find(m => m.u === drag.u), placed = game.board(0).find(x => x.u === drag.u);
    staged = staged.filter(m => m !== was);
    [0,1,2].forEach(i => $('#bot' + i).classList.toggle('target', c ? canDrop(c, i) : game.canMove(placed, i)));
    if (was) staged.push(was);
  }
  const lean = Math.max(-18, Math.min(18, (e.clientX - drag.px) * 1.4));
  drag.px = e.clientX;
  const pitch = Math.max(-25, Math.min(25, (e.clientY - (drag.py ?? e.clientY)) * 1.6));
  drag.py = e.clientY;
  drag.ghost.style.transform = `translate(${e.clientX - drag.w * .57}px,${e.clientY - drag.w * 1.3}px) perspective(500px) rotateY(${lean * 1.8}deg) rotateX(${-pitch}deg) rotate(${lean * .4}deg)`;
  drag.ghost.style.setProperty('--px', (lean / 18).toFixed(2));
  if (Math.random() < .35) FX.burst(e.clientX, e.clientY - drag.w * .6, colors((handCard(drag.u) || game.board(0).find(x => x.u === drag.u)).id)[0], 1, {power:40, g:120});
  const lane = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cards.mine');
  if (lane !== drag.lane) { drag.lane?.classList.remove('over'); lane?.classList.add('over'); drag.lane = lane; }
});
function endDrag(e) {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.ghost) return;
  swallow = true;
  d.lane?.classList.remove('over');
  const from = d.ghost.getBoundingClientRect();
  d.ghost.remove(); d.n.style.opacity = '';
  if (e.type === 'pointerup' && d.n.dataset.zone === 'board') d.lane ? shift(d.u, +d.lane.dataset.lane) : draw(game);
  else if (e.type === 'pointerup' && d.lane) stage(d.u, +d.lane.dataset.lane);
  else if (d.n.dataset.zone === 'staged' && e.type === 'pointerup') unstage(d.u);
  else draw(game);
  const to = FX.center(d.n);
  d.n.getAnimations().forEach(a => a.cancel());
  d.n.animate([{transform:`translate(${from.left + from.width / 2 - to.x}px,${from.top + from.height / 2 - to.y}px) scale(1.15)`, zIndex:20}, {transform:'none', zIndex:20}], {duration:FX.ms(380), easing:SPRING});
}
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

function toggleMute() {
  FX.muted = !FX.muted; store.set('muted', FX.muted);
  $('#mute').innerHTML = icon(FX.muted ? 'mute' : 'sound');
  FX.sound('pick');
}
document.addEventListener('click', e => {
  if (swallow) { swallow = false; return; }
  if (e.target === modal) return modal.querySelector('.wait') ? undefined : dismiss();
  const t = e.target.closest('button, .cards.mine');
  if (!t) return;
  const d = t.dataset;
  if (t.id === 'theme') {
    const dark = document.documentElement.dataset.theme !== 'dark';
    Juice.theme(t, () => document.documentElement.dataset.theme = dark ? 'dark' : '');
    return store.set('dark', dark);
  }
  if (t.id === 'mute' || d.go === 'mute') return toggleMute();
  if ('close' in d) return dismiss();
  if (d.kin) return turnKin(+d.kin);
  if (d.look !== undefined) return setLook(+d.card, +d.look);
  if (d.pic !== undefined) return $('#picfile').click();
  if (d.unpic !== undefined) return PT.Pics.remove(+d.unpic).then(() => applyPic(+d.unpic), () => toast('Impossible de retirer l\'image.'));
  if (d.go === 'online') return lobby();
  if (d.go === 'host') return hostRoom();
  if (d.go === 'join') return joinRoom();
  if (d.go === 'share') return shareRoom();
  if (d.go === 'duelresume') { duel.resume(); return openDuel(false); }
  if (d.go === 'askduel') return askForfeit();
  if (d.go === 'duelforfeit') return forfeitDuel();
  if (d.go === 'rematch') {
    duel.rematch(myDeck());
    if (duel.current()?.over) { t.textContent = 'Revanche proposée…'; toast('En attente de sa réponse.'); }
    return;
  }
  if (d.go === 'play') return play();
  if (d.go === 'resume') return resume();
  if (d.go === 'newgame') { forfeit(); return start(); }
  if (d.go === 'askabandon') return askAbandon();
  if (d.go === 'abandon') return abandon();
  if (d.lg) { if (t.closest('#modal')) closeModal(); return league.click(d, t); }
  if (d.dy) { if (t.closest('#modal')) closeModal(); return daily.click(d, t); }
  if (d.go === 'league') { closeModal(); wipe(); return league.regions(); }
  if (d.go === 'lesson') return startLesson();
  if (d.go === 'after') return mode === 'league' ? league.open() : mode === 'daily' ? daily.open() : menu.home();
  if (menu.click(d, t)) return;
  if (!game) return;
  if (d.go === 'pause') return pause();
  if (d.go === 'log') return journal();
  if (d.act) { const u = +d.act; acts = acts.includes(u) ? acts.filter(x => x !== u) : [...acts, u]; closeModal(); FX.sound('up'); draw(game); return persist(); }
  if (d.go === 'leave') { closeModal(); return menu.home(); }
  if (d.go === 'taunt') return online ? emote('happy') : talk('intro', 'happy');
  if (d.go === 'speed') { FX.speed = FX.speed > 1 ? 1 : 2.2; store.set('speed', FX.speed); t.dataset.v = FX.speed; t.innerHTML = icon(FX.speed > 1 ? 'fast' : 'play'); return toast(FX.speed > 1 ? 'Animations rapides' : 'Animations normales'); }
  if (d.mega) { const [u, i] = d.mega.split(':').map(Number); megaPick = {u, i}; closeModal(); FX.sound('up'); return draw(game); }
  if (d.unstage) { closeModal(); return unstage(+d.unstage); }
  if (d.u) return tapCard(t);
  if (d.peek) return details(+d.peek);
  if (busy) return;
  if (d.go === 'end') return endTurn();
  if (d.shift) { const [u, lane] = d.shift.split(':').map(Number); closeModal(); return shift(u, lane); }
  if (d.go === 'undo') { staged = []; megaPick = null; shifts = []; acts = []; megaMode = false; selected = null; FX.sound('pick'); return draw(game); }
  if (d.go === 'mega') { if (megaPick) megaPick = null; else megaMode = !megaMode; selected = null; FX.sound('pick'); return draw(game); }
  if (t.matches('.cards')) return selected ? stage(selected, +d.lane) : undefined;
  if (d.lane !== undefined) {
    if (selected) return refuse('Posez la carte dans votre moitié, sous le lieu.', $('#bot' + d.lane));
    const l = view.loc(+d.lane);
    if (l) sheet(`<div class="locart" style="background-image:${Scenes.scene(l.name)}"></div><h3>${esc(l.name)}</h3><p><b>${PT.KINDS[l.kind][1]}</b></p><p>${esc(l.text)}</p><div class="row"><button class="btn" data-close>Fermer</button></div>`);
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'duel-code') e.target.value = cleanCode(e.target.value);
  menu.input(e);
});
document.addEventListener('change', e => {
  const input = e.target;
  if (input.id !== 'picfile' || !input.files[0]) return;
  const id = +input.dataset.for;
  const file = input.files[0];
  input.value = '';
  Crop.open(file, CARDS[id])
    .then(cut => cut && PT.Pics.set(id, cut).then(() => { applyPic(id); FX.sound('drop'); }))
    .catch(() => toast('Image illisible, ou stockage indisponible.'));
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'duel-code') joinRoom(); });
$('#mute').innerHTML = icon(FX.muted ? 'mute' : 'sound');
if (store.get('dark', false)) document.documentElement.dataset.theme = 'dark';
menu = PT.Menu({$, app, esc, store, el, cardHTML, sheet, closeModal, screen, details, toast, ART, SPRING,
  saved, chosen, setFoe:id => { store.set('opponent', id); if (id !== 'random') foe = Trainers.get(id); },
  league:() => league.summary(), openLeague:() => league.open(), extras:() => extras(),
  duelInfo:() => { const d = duel.current(); return d && !d.over ? {name:d.opp.name, turn:d.turn} : null; }});
league = PT.League({$, esc, store, sheet, closeModal, screen, cardHTML, talentLines, typeTags, toast, ART, startMatch, resumeMatch,
  extras:() => extras(), enshrine:run => daily.enshrine(run),
  tab:name => { document.body.dataset.tab = name; store.set('tab', name); }});
daily = PT.Daily({$, esc, store, sheet, closeModal, screen, cardHTML, talentLines, typeTags, toast, ART, startMatch, resumeMatch, kit:league.kit,
  tab:name => { document.body.dataset.tab = name; store.set('tab', name); }});
duel = PT.Duel({store, on:duelEvents});
PT.Pics.load().then(ids => ids.forEach(applyPic));
Cloud.init({sheet, closeModal, toast, esc, refresh:() => document.body.dataset.tab === 'options' && !game && menu.click({go:'options'})});
// au chargement : on revient où on était, et on propose de reprendre ce qui a été interrompu
const invite = cleanCode(new URLSearchParams(location.search).get('duel') || '');
if (invite) history.replaceState(null, '', location.pathname);
const sv = saved(), room = duel.lobby(), match = duel.current();
duel.resume();
if (sv?.state.over) resume();
else menu.restore();
if (invite.length === 5 && invite !== (match?.code ?? room?.code)) lobby(invite);
else if (room) room.role === 'host' ? roomSheet(room.code) : joinSheet(room.code);
else if (match) match.over ? openDuel(false) : offerDuel(match);
else if (sv && !sv.state.over) offerResume(sv);
})();
