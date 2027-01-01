// Menus : accueil, collection et decks, options, règles.
(() => {
'use strict';
const {CARDS, TYPES, A, Bot, textOf} = PT;
const MAX_DECKS = 6, SIZE = 12;

PT.Menu = ui => {
  const {$, app, esc, store, el, cardHTML, sheet, closeModal, screen, details, ART, SPRING} = ui;
  const {icon} = PT;
  const valid = ids => [...new Set(ids)].filter(id => CARDS[id]).slice(0, SIZE);
  let decks = store.get('decks', null) || [{name:'Mon deck', ids:store.get('deck', [])}];
  decks = decks.map(d => ({name:String(d.name), ids:valid(d.ids || [])}));
  if (!decks.length) decks = [{name:'Mon deck', ids:[]}];
  let active = Math.min(store.get('active', 0), decks.length - 1);
  const deck = () => decks[active];
  const save = () => { store.set('decks', decks); store.set('active', active); };
  // la recherche et les filtres sont gardés d'une visite à l'autre
  const kept = store.get('filter', {});
  const filter = {q:'', gen:'', tag:'', sort:'num', desc:false, ...kept, types:new Set(kept.types), costs:new Set(kept.costs)};
  let limit = 60, watcher;
  const tab = name => { document.body.dataset.tab = name; store.set('tab', name); };

  // ---------- profil : ton nom, ton partenaire, la couleur de ton carnet ----------
  const INKS = {rouge:['#e0323f','#a91d31'], ocean:['#1f7ac2','#155384'], foret:['#2f8a4c','#1d5c32'], violet:['#8049b8','#553080'], rose:['#d9477f','#9c2b59']};
  let me = {name:'Dresseur', partner:25, ink:'rouge', ...store.get('me', {})};
  if (!DEX.some(r => r[0] === me.partner) && me.partner !== 25) me.partner = 25;
  const applyInk = () => { const [a, b] = INKS[me.ink] || INKS.rouge; document.documentElement.style.setProperty('--red', a); document.documentElement.style.setProperty('--red2', b); };
  applyInk();
  function editProfile() {
    sheet(`<h3>Mon carnet</h3><img class="me-sticker big" id="pf-img" src="${ART(me.partner)}" alt="">
      <label class="field">Mon nom<input id="pf-name" maxlength="14" value="${esc(me.name)}"></label>
      <label class="field">Mon partenaire<input id="pf-search" type="search" placeholder="Tape un nom (Ronflex, Mew…)"></label><div id="pf-list" class="picks"></div>
      <div class="inks">${Object.entries(INKS).map(([k, c]) => `<button data-ink="${k}" class="${k === me.ink ? 'on' : ''}" style="background:${c[0]}" aria-label="Couleur ${k}"></button>`).join('')}</div>
      <div class="row"><button class="btn primary" data-go="saveprofile">C'est moi !</button></div>`);
  }
  const keepName = () => { me.name = $('#pf-name')?.value.trim().slice(0, 14) || me.name; store.set('me', me); };

  // ---------- accueil ----------
  const LEVEL = {facile:'Facile', normal:'Normal', expert:'Expert'};
  const stats = () => store.get('stats', {win:0, lose:0, draw:0, streak:0});
  function oppoCard(pick) {
    if (pick === 'random') return `<button class="oppo" data-go="foes" style="--c:#8a93a8"><span class="face"><span class="dice">${icon('dice')}</span></span>
      <span class="id"><b>Au hasard</b><small>Un des ${Object.keys(Trainers.LIST).length} dresseurs, révélé au duel</small></span><span class="end"><i>${icon('swap')}</i></span></button>`;
    const t = Trainers.get(pick);
    return `<button class="oppo" data-go="foes" style="--c:${Trainers.color(t)}">${Trainers.face(t, ART)}
      <span class="id"><b>${t.name}</b><small>${t.title} · ${t.region}</small><span class="aces">${t.team.slice(0, 4).map(id => `<img src="${ART(id)}" alt="${CARDS[id].name}" loading="lazy">`).join('')}</span></span>
      <span class="end"><em class="lvl ${t.level}">${LEVEL[t.level]}</em><i>${icon('swap')}</i></span></button>`;
  }
  function home() {
    tab('home');
    $('#sub').textContent = 'Duel de cartes';
    const ids = deck().ids.length >= 5 ? deck().ids : DEX.map(r => r[0]);
    const fan = ids.slice().sort(() => Math.random() - .5).slice(0, 3);
    const s = stats(), ready = deck().ids.length === SIZE, pick = ui.chosen();
    const sv = ui.saved(), on = sv && !sv.state.over, live = ui.duelInfo(), lg = ui.league();
    screen(`<div class="home"><div class="home-a">
      <button class="hello" data-go="profile"><img class="me-sticker" src="${ART(me.partner)}" alt=""><span><small>Le carnet de</small><b>${esc(me.name)}</b></span><i>${icon('pencil')}</i></button>
      <section class="hero"><div class="fan">${fan.map((id, i) => cardHTML(id, {attr:`data-peek="${id}"`, style:`--k:${i - 1}`})).join('')}</div></section>
      </div><div class="home-b">
      <div class="fights">
        ${on ? `<button class="playbtn resume" data-go="resume"><b>REPRENDRE</b><small>Tour ${sv.state.turn}/${PT.TURNS} contre ${Trainers.get(sv.foe).name}</small></button>
          <p class="under"><button class="link" data-go="play">Nouvelle</button><button class="link" data-go="askabandon">Abandonner</button></p>`
        : `<button class="playbtn" data-go="play"><b>COMBATTRE</b><small>${pick === 'random' ? 'dresseur au hasard' : 'contre ' + Trainers.get(pick).name}</small></button><p class="under"></p>`}
        ${live ? `<button class="playbtn online" data-go="duelresume"><b>DUEL</b><small>Reprendre, tour ${live.turn}/${PT.TURNS} contre ${esc(live.name)}</small></button>
          <p class="under"><button class="link" data-go="askduel">Abandonner</button></p>`
        : `<button class="playbtn online" data-go="online"><b>DUEL</b><small>en ligne, à deux</small></button><p class="under"></p>`}
      <button class="playbtn league-btn" data-go="league"><b>LIGUE</b><small>${lg ? `${lg.region} ${lg.stage}/${lg.total}` : 'neuf régions'}</small></button>
      </div>
      <div class="lg-extras">${ui.extras()}</div>
      <h2 class="row2">Ton adversaire${pick === 'random' ? '' : `<button class="link" data-foe="random">${icon('dice')} Au hasard</button>`}</h2>${oppoCard(pick)}
      <h2>Ton deck</h2>
      <button class="deckcard" data-go="deck"><span class="dk-head"><b>${esc(deck().name)}</b><span class="${ready ? 'ok' : 'warn'}">${ready ? 'Prêt' : deck().ids.length + '/12'}</span></span>
        <span class="minis">${Array.from({length:SIZE}, (_, i) => deck().ids[i] ? `<img src="${ART(deck().ids[i])}" alt="" loading="lazy">` : '<u></u>').join('')}</span>
        ${ready ? '' : '<small>Deck incomplet : un deck aléatoire sera utilisé.</small>'}</button>
      <p class="record"><span><b>${s.win}</b> victoires</span><span><b>${s.lose}</b> défaites</span><span><b>${s.streak}</b> d'affilée</span></p></div></div>`);
  }

  // ---------- choix de l'adversaire ----------
  // Deux filtres croisés. Sans région choisie on range par région, sinon par rôle.
  let {region = 'all', cat = 'all'} = store.get('picker', {}), who = '';
  const ORDER = Object.keys(Trainers.CATS);
  const chips = (key, current, list) => `<div class="chips scroll">${list.map(([k, l]) => `<button class="chip ${k === current ? 'on' : ''}" data-${key}="${k}">${l}</button>`).join('')}</div>`;
  function foes() {
    sheet(`<div class="dh"><h2>Adversaire</h2><button class="x" data-close aria-label="Fermer">${icon('cross')}</button></div>
      <div class="dbody"><button class="btn random ${ui.chosen() === 'random' ? 'on' : ''}" data-foe="random">${icon('dice')} Au hasard</button>
      <div class="searchrow"><input id="foe-q" type="search" placeholder="Nom, région, Pokémon…" value="${esc(who)}"></div>
      ${chips('freg', region, [['all', 'Toutes les régions'], ...Trainers.REGIONS.map(r => [r, r])])}
      ${chips('fcat', cat, [['all', 'Tous'], ...Object.entries(Trainers.CATS)])}
      <div class="foes" id="foes"></div>
      <p class="credit">Sprites des dresseurs : Pokémon Showdown, dont des dessins de ${Trainers.ARTISTS}.</p></div>`, 'drawer picker');
    foeGrid();
  }
  function foeGrid() {
    store.set('picker', {region, cat});
    const words = norm(who).split(/\s+/).filter(Boolean), pick = ui.chosen(), byRole = region !== 'all';
    const list = Object.values(Trainers.LIST).filter(t => (cat === 'all' || t.cat === cat) && (region === 'all' || t.region === region) &&
        words.every(w => norm([t.name, t.title, t.region, Trainers.CATS[t.cat], ...t.names].join(' ')).includes(w)))
      .sort((a, b) => (byRole ? 0 : Trainers.REGIONS.indexOf(a.region) - Trainers.REGIONS.indexOf(b.region)) || ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat));
    const group = t => byRole ? Trainers.CATS[t.cat] : t.region;
    let last = null;
    $('#foes').innerHTML = list.map((t, i) => {
      const head = group(t) === last ? '' : `<h4>${last = group(t)}<small>${list.filter(x => group(x) === last).length}</small></h4>`;
      return `${head}<button class="foe-tile ${t.id === pick ? 'on' : ''}" data-foe="${t.id}" style="--c:${Trainers.color(t)};--d:${Math.min(i, 18) * 18}ms">${Trainers.face(t, ART)}<b>${t.name}</b><small>${t.title}</small></button>`;
    }).join('') || '<p class="none">Aucun dresseur ne correspond.</p>';
  }

  function rules() {
    const kw = (k, text) => `<p class="talent"><b class="kw ${k}">${Talents.WHEN[k][0]}</b> ${text}</p>`;
    sheet(`<h3>Règles</h3>
    ${document.body.classList.contains('ingame') ? '' : `<button class="btn primary big" data-go="lesson">${icon('play')} Partie guidée</button>`}
    <p>6 tours, 3 lieux (révélés aux tours 1 à 3). Au tour N vous avez N Énergie et vous piochez 1 carte.</p>
    <p>Faites glisser une carte sous un lieu, dans votre moitié. Maintenez le doigt sur une carte ou un lieu pour lire son effet.</p>
    <p>Les deux camps jouent en même temps ; le camp en tête révèle en premier. Après le tour 6, gagnez 2 lieux sur 3. En cas d'égalité, le total de PC départage.</p>
    <h4>Les PC</h4>
    <p>Les PC (points de combat) ne sont pas des points de vie : ils montent et descendent, même sous zéro, et personne n'est éliminé pour autant.</p>
    <p>Seuls les effets qui le disent <b>détruisent</b> une carte (elle quitte la partie) ou la <b>défaussent</b> (elle quitte la main). D'autres cartes savent en tirer profit.</p>
    <p>D'autres <b>doublent</b> les PC d'un lieu, <b>rejouent</b> des effets ou renforcent les cartes encore dans la pioche : la collection les range par catégorie.</p>
    <h4>Quand un talent se déclenche</h4>
    ${kw('A', 'au moment où la carte est révélée.')}
    ${kw('T', 'tant que la carte est en jeu.')}
    ${kw('F', 'à la fin de chaque tour.')}
    ${kw('O', 'une seule fois, dès que sa condition est remplie.')}
    ${kw('P', 'quand vous jouez un autre Pokémon sur son lieu.')}
    ${kw('E', 'quand l\'adversaire joue un Pokémon sur son lieu.')}
    ${kw('M', 'quand elle change de lieu.')}
    ${kw('R', 'la première fois qu\'elle perd des PC.')}
    ${kw('D', 'quand elle est détruite.')}
    ${kw('X', 'quand elle est défaussée.')}
    ${kw('H', 'à chaque fin de tour, tant qu\'elle est dans votre main.')}
    ${kw('Z', 'juste avant le décompte final.')}
    <h4>Statuts</h4>
    <p class="stline"><u class="st poison"></u><b>Poison</b> : -1 PC à chaque fin de tour (Poison et Acier immunisés).</p>
    <p class="stline"><u class="st burn"></u><b>Brûlure</b> : -2 PC (Feu immunisé).</p>
    <p class="stline"><u class="st freeze"></u><b>Gel</b> : les PC ne peuvent plus augmenter, jusqu'à la fin du tour suivant (Glace immunisée).</p>
    <p class="stline"><u class="st sleep"></u><b>Sommeil</b> : aucun talent jusqu'à la fin du tour suivant.</p>
    <p><b>Méga-Évolution :</b> une par partie, sur un de vos Pokémon.</p>
    <p><b>Lieux :</b> chacun indique sa catégorie (révélation, continu, objectif, énergie, cumul, événement ou règle).</p>
    <p>Touchez une carte posée pour voir d'où viennent ses PC.</p>
    <h4>La Ligue</h4>
    <p>Une aventure par région. Vous partez avec un partenaire et onze Pokémon modestes ; chaque victoire permet d'en capturer un ou d'en entraîner un. Trois vies, dont une rendue à mi-parcours et après le dernier badge.</p>
    <p><b>Draft :</b> un avantage au départ, puis huit cartes choisies une sur trois. Les quatre premières victoires en ajoutent une ; ensuite, capturez un Pokémon ou améliorez une carte.</p>
    <div class="row"><button class="btn primary" data-close>Compris</button></div>`);
  }

  // ---------- options ----------
  const choice = (key, current, list) => `<div class="seg">${list.map(([v, label]) => `<button data-opt="${key}" data-val="${v}" class="${String(current) === String(v) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  // réglages rapides, proposés aussi dans la pause
  const quickOptions = () => `<div class="opt"><b>Sons</b>${choice('muted', FX.muted, [[false, 'Activés'], [true, 'Coupés']])}</div>
    <div class="opt"><b>Vitesse des animations</b>${choice('speed', FX.speed, [[1, 'Normale'], [2.2, 'Rapide'], [3.2, 'Éclair']])}</div>`;
  function options() {
    tab('options');
    $('#sub').textContent = 'Options';
    screen(`<div class="panel"><button class="btn back" data-go="home">‹ Accueil</button>
      <div class="opt"><b>Sons</b>${choice('muted', FX.muted, [[false, 'Activés'], [true, 'Coupés']])}</div>
      <div class="opt"><b>Vibrations</b>${choice('novib', FX.novib, [[false, 'Oui'], [true, 'Non']])}</div>
      <div class="opt"><b>Vitesse des animations</b>${choice('speed', FX.speed, [[1, 'Normale'], [2.2, 'Rapide'], [3.2, 'Éclair']])}</div>
      <div class="opt"><b>Niveau du bot</b>${choice('diff', store.get('diff', 'auto'), [['auto', 'Celui du dresseur'], ['facile', 'Facile'], ['normal', 'Normal'], ['expert', 'Expert']])}</div>
      <div class="opt zoomopt"><b>Zoom des Pokémon sur les cartes <output id="zoomv">${store.get('zoom', 100)} %</output></b>
        <div class="zoomrow"><input type="range" id="zoom" min="80" max="180" step="5" value="${store.get('zoom', 100)}" aria-label="Zoom des Pokémon">
          <div class="zoomdemo">${[6, 94, 143].map(id => cardHTML(id)).join('')}</div></div>
        <small>Sans effet sur les full art ni sur tes images importées.</small></div>
      <div class="opt"><b>Activer le full art</b>${choice('full', store.get('full', false), [[true, 'Oui'], [false, 'Non']])}</div>
      <div class="opt"><b>Effets visuels</b>${choice('low', FX.low, [[false, 'Complets'], [true, 'Légers']])}</div>
      <div class="opt"><b>Gyroscope (les cartes suivent le téléphone)</b>${choice('gyro', FX.gyro, [[true, 'Oui'], [false, 'Non']])}</div>
      <div class="opt"><b>Thème</b>${choice('dark', document.documentElement.dataset.theme === 'dark', [[false, 'Clair'], [true, 'Sombre']])}</div>
      ${Cloud.row()}
      <button class="btn" data-go="resetstats">Remettre les statistiques à zéro</button>
      <p class="credit">Artworks des Pokémon : PokéAPI. Sprites des dresseurs : Pokémon Showdown, dont des dessins de ${Trainers.ARTISTS}.</p></div>`);
  }
  // le zoom ne touche que l'artwork de base : le CSS écarte le full art et les images importées
  const setZoom = percent => document.documentElement.style.setProperty('--zoom', percent / 100);
  setZoom(store.get('zoom', 100));
  function setOption(key, val) {
    const v = val === 'true' ? true : val === 'false' ? false : isNaN(+val) ? val : +val;
    if (key === 'dark') document.documentElement.dataset.theme = v ? 'dark' : '';
    else if (key !== 'diff' && key !== 'full') FX[key] = v;
    store.set(key, v);
    if (key === 'gyro') FX.setGyro(v);
    document.querySelectorAll(`[data-opt="${key}"]`).forEach(b => b.classList.toggle('on', b.dataset.val === val));
    $('#mute').innerHTML = icon(FX.muted ? 'mute' : 'sound');
    FX.sound('pick'); if (key === 'novib') FX.buzz(40);
  }

  // ---------- collection et decks ----------
  const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const index = new Map();   // texte cherchable par carte, calculé une fois
  const haystack = c => {
    if (!index.has(c.id)) index.set(c.id, norm([c.name, c.id, A[c.id].name, ...c.types.map(t => TYPES[t][0]), ...textOf(c.id).map(l => l.when + ' ' + l.text),
      c.form ? c.form.text : '', c.megas.length ? 'méga' : ''].join(' ')));
    return index.get(c.id);
  };
  const SORTS = {num:['Numéro', c => c.id, null], name:['Nom', c => c.name, null], cost:['Coût', c => c.cost, c => 'Coût ' + c.cost],
    power:['PC', c => c.power, c => c.power + ' PC'], type:['Type', c => c.types[0], c => TYPES[c.types[0]][0]], gen:['Génération', c => c.gen, c => 'Génération ' + c.gen]};
  const TAGS = {'':'Toutes', deck:'Dans le deck', mega:'Méga possible', form:'Formes', leg:'Légendaires et fabuleux',
    k_A:'Arrivée', k_T:'Continu', k_F:'Fin de tour', k_O:'Objectif', k_P:'Renfort', k_E:'Embuscade', k_M:'Mouvement', k_R:'Riposte', k_H:'En main',
    destroy:'Destruction', discard:'Défausse', move:'Déplacement', twice:'Doubler et rejouer', later:'Deck et prochaine carte'};
  // familles de stratégies, lues dans les talents eux-mêmes
  const PLAN = {destroy:q => ['sacrifie','mange','boom','detruit','ranime','renait'].includes(q.verb) || q.per === 'det' || q.cond === 'detruit' || q.when === 'D',
    discard:q => ['defausse','jette'].includes(q.verb) || q.per === 'def' || q.when === 'X',
    move:q => ['rallie','fuit','souffle','attire'].includes(q.verb) || q.per === 'dep' || q.when === 'M',
    twice:q => ['double','echo','ampli','gonfle','turbo','rejoue','rejouetous'].includes(q.verb),
    later:q => ['D','haut'].includes(q.target) || ['forge','turbo','appel'].includes(q.verb)};
  function matches() {
    const words = norm(filter.q).split(/\s+/).filter(Boolean);
    const tag = {'':() => true, deck:c => deck().ids.includes(c.id), mega:c => c.megas.length, form:c => c.form || c.id === 351, leg:c => c.legend,
      ...Object.fromEntries(Object.entries(PLAN).map(([k, test]) => [k, c => A[c.id].list.some(test)]))}[filter.tag]
      || (c => A[c.id].list.some(q => q.when === filter.tag.slice(2)));
    const key = SORTS[filter.sort][1], dir = filter.desc ? -1 : 1;
    return Object.values(CARDS).filter(c => words.every(w => haystack(c).includes(w)) && tag(c) &&
      (!filter.types.size || c.types.some(t => filter.types.has(t))) && (!filter.costs.size || filter.costs.has(c.cost)) && (!filter.gen || c.gen === +filter.gen))
      .sort((a, b) => dir * (typeof key(a) === 'string' ? key(a).localeCompare(key(b), 'fr') : key(a) - key(b)) || a.cost - b.cost || a.id - b.id);
  }
  function collection() {
    tab('deck');
    $('#sub').textContent = 'Collection et decks';
    const opt = (v, l, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`;
    screen(`<div class="deckbar" id="deckbar"></div>
      <div class="toolbar"><div class="searchrow"><input id="f-q" type="search" placeholder="Nom, type, effet (ex. brûle, pioche)" value="${esc(filter.q)}"></div>
        <div class="searchrow"><select id="f-sort" aria-label="Trier par">${Object.entries(SORTS).map(([k, s]) => opt(k, 'Tri : ' + s[0], filter.sort)).join('')}</select>
          <button class="btn" data-go="dir" aria-label="Inverser l'ordre">${filter.desc ? '↓' : '↑'}</button>
          <select id="f-tag" aria-label="Catégorie">${Object.entries(TAGS).map(([k, l]) => opt(k, l, filter.tag)).join('')}</select>
          <select id="f-gen" aria-label="Génération">${opt('', 'Gén.', filter.gen)}${[1,2,3,4,5,6,7,8,9].map(n => opt(n, 'Gén. ' + n, filter.gen)).join('')}</select></div>
        <div class="chips">${[1,2,3,4,5,6].map(n => `<button class="chip cost ${filter.costs.has(n) ? 'on' : ''}" data-cost="${n}" aria-label="Coût ${n}">${n}</button>`).join('')}</div>
        <div class="chips scroll">${Object.entries(TYPES).map(([k, t]) => `<button class="chip ${filter.types.has(+k) ? 'on' : ''}" style="--c:${t[1]}" data-type="${k}">${t[0]}</button>`).join('')}</div>
        <div class="count"><span id="count"></span><button class="link" data-go="resetfilters">Effacer les filtres</button></div></div>
      <div class="grid" id="grid"></div><div id="more"></div>`);
    deckbar(); grid();
  }
  function deckbar(added) {
    const d = deck(), ids = d.ids.slice().sort((a, b) => CARDS[a].cost - CARDS[b].cost);
    const curve = [1,2,3,4,5,6].map(n => ids.filter(id => CARDS[id].cost === n).length), top = Math.max(1, ...curve);
    const avg = ids.length ? (ids.reduce((s, id) => s + CARDS[id].cost, 0) / ids.length).toFixed(1) : '0';
    $('#deckbar').innerHTML = `<div class="decktabs">${decks.map((x, i) => `<button class="${i === active ? 'on' : ''}" data-deck="${i}">${esc(x.name)}</button>`).join('')}
        ${decks.length < MAX_DECKS ? '<button data-go="newdeck" aria-label="Nouveau deck">＋</button>' : ''}</div>
      <div class="slots">${ids.map(id => cardHTML(id, {attr:`data-rm="${id}"`})).join('')}${'<div class="empty"></div>'.repeat(SIZE - ids.length)}</div>
      <div class="deckinfo"><div class="curve" title="Répartition des coûts">${curve.map((n, i) => `<span><i style="height:${n / top * 100}%"></i><small>${i + 1}</small></span>`).join('')}</div>
        <div class="nums"><b>${ids.length}/12</b><small>coût moyen ${avg}<br>${ids.filter(id => CARDS[id].megas.length).length} méga possibles</small></div>
        <button class="btn primary ${ids.length === SIZE ? 'pulse' : ''}" data-go="play" ${ids.length === SIZE ? '' : 'disabled'}>Jouer</button></div>
      <div class="deckactions"><button class="auto" data-go="builder">${icon('wand')} Créer un deck auto</button><button data-go="complete" ${ids.length === SIZE ? 'disabled' : ''}>${icon('wand')} Compléter</button><button data-go="random">${icon('dice')} Aléatoire</button>
        <button data-go="rename">${icon('pencil')} Renommer</button><button data-go="clear">${icon('cross')} Vider</button>${decks.length > 1 ? `<button data-go="deletedeck" aria-label="Supprimer le deck">${icon('trash')}</button>` : ''}</div>`;
    $('#deckbar').querySelectorAll('[data-rm]').forEach((c, i) => {
      if (added === 'all' || +c.dataset.rm === added)
        c.animate([{transform:'scale(1.7) rotate(9deg)', opacity:0}, {transform:'none', opacity:1}], {duration:FX.ms(380), delay:added === 'all' ? FX.ms(i * 45) : 0, easing:SPRING, fill:'backwards'});
    });
  }
  const tile = (c, i) => {
    const inDeck = deck().ids.includes(c.id);
    return `<div class="tile ${inDeck ? 'picked' : ''} ${i < 24 ? 'in' : ''}" style="--d:${i * 16}ms">${cardHTML(c.id, {attr:`data-id="${c.id}"`})}
      <button class="quick" data-toggle="${c.id}" aria-label="${inDeck ? 'Retirer' : 'Ajouter'} ${esc(c.name)}">${icon(inDeck ? 'check' : 'plus')}</button></div>`;
  };
  function grid(keep) {
    store.set('filter', {...filter, types:[...filter.types], costs:[...filter.costs]});
    const list = matches(), group = SORTS[filter.sort][2];
    if (!keep) limit = 60;
    let last = null, html = '';
    list.slice(0, limit).forEach((c, i) => {
      if (group && group(c) !== last) { last = group(c); html += `<h3 class="group">${last}<small>${list.filter(x => group(x) === last).length}</small></h3>`; }
      html += tile(c, keep ? 99 : i);
    });
    $('#grid').innerHTML = html || '<p class="none">Aucun Pokémon ne correspond.</p>';
    $('#count').textContent = `${list.length} carte${list.length > 1 ? 's' : ''}`;
    watcher?.disconnect();
    if (list.length > limit) {                 // la suite se charge en approchant du bas
      watcher = new IntersectionObserver(es => { if (es[0].isIntersecting && $('#grid')) { limit += 60; grid(true); } }, {rootMargin:'600px'});
      watcher.observe($('#more'));
    }
  }
  function mark() {
    $('#grid').querySelectorAll('.tile').forEach(t => {
      const b = t.querySelector('.quick'), on = deck().ids.includes(+b.dataset.toggle);
      if (t.classList.contains('picked') !== on) b.innerHTML = icon(on ? 'check' : 'plus');
      t.classList.toggle('picked', on);
    });
  }
  function toggle(id, from) {
    const d = deck();
    if (d.ids.includes(id)) { d.ids = d.ids.filter(x => x !== id); delete d.auto; save(); deckbar(); mark(); return FX.sound('pick'); }
    if (d.ids.length >= SIZE) { FX.sound('no'); ui.toast('Deck complet : retirez d\'abord une carte.'); return; }
    const src = from && FX.center(from);
    d.ids.push(id); delete d.auto; save(); deckbar(); mark(); FX.sound('drop'); FX.buzz(15);
    const slot = $(`#deckbar [data-rm="${id}"]`);
    if (!src || !slot) return;
    const to = FX.center(slot);             // la carte vole de la grille jusqu'à son emplacement
    slot.animate([{transform:`translate(${src.x - to.x}px,${src.y - to.y}px) scale(${src.w / to.w}) rotate(12deg)`, zIndex:30}, {transform:'none', zIndex:30}], {duration:FX.ms(430), easing:SPRING});
    setTimeout(() => { FX.ring(to.x, to.y, '#ffd84d', to.w); FX.burst(to.x, to.y, '#ffd84d', 10); }, FX.ms(330));
    if (d.ids.length === SIZE) setTimeout(() => { FX.sound('win'); ui.toast('Deck prêt !'); }, FX.ms(420));
  }
  function setIds(ids, added) { deck().ids = valid(ids); delete deck().auto; save(); deckbar(added); mark(); }

  // ---------- deck tout fait, par style de jeu ou par type ----------
  const when = key => c => A[c.id].list.some(q => q.when === key), plan = key => c => A[c.id].list.some(PLAN[key]);
  const STYLES = {
    destroy:['Destruction', 'Sacrifier, mordre, faire renaître', plan('destroy')],
    discard:['Défausse', 'Jeter des cartes pour en profiter', plan('discard')],
    move:['Déplacement', 'Changer de lieu au bon moment', plan('move')],
    twice:['Doubler et rejouer', 'Multiplier les PC et les talents', plan('twice')],
    later:['Deck renforcé', 'Préparer les prochaines cartes', plan('later')],
    arrive:['Arrivées', 'Un effet dès la pose', when('A')],
    ongoing:['Effets continus', 'Actifs tant qu\'ils restent', when('T')],
    endturn:['Fins de tour', 'Grossir tour après tour', when('F')],
    mega:['Méga-Évolutions', 'Que des candidats à la Méga', c => c.megas.length > 0],
    swarm:['Nuée', 'Petits coûts, partout et vite', c => c.cost <= 3, {1:4, 2:4, 3:4}],
    giants:['Colosses', 'Les grosses cartes en fin de partie', c => c.cost >= 4, {1:2, 2:2, 3:2, 4:3, 5:2, 6:1}],
  };
  const theme = key => /^t\d+$/.test(key) ? [TYPES[key.slice(1)][0], '', c => c.types.includes(+key.slice(1))] : STYLES[key];
  function builder() {
    sheet(`<div class="dh"><h2>Créer un deck</h2><button class="x" data-close aria-label="Fermer">${icon('cross')}</button></div>
      <div class="dbody"><h4>Par style de jeu</h4><div class="styles">${Object.entries(STYLES).map(([k, s]) => `<button data-auto="${k}"><b>${s[0]}</b><small>${s[1]}</small></button>`).join('')}</div>
      <h4>Par type</h4><div class="chips">${Object.entries(TYPES).map(([k, t]) => `<button class="chip" style="--c:${t[1]}" data-auto="t${k}">${t[0]}</button>`).join('')}</div></div>`, 'drawer');
  }
  // un deck déjà rempli à la main n'est pas écrasé : on en ouvre un nouveau, tant qu'il reste de la place
  function autoDeck(key) {
    const [name, , test, curve] = theme(key);
    if (deck().ids.length && !deck().auto && decks.length < MAX_DECKS) { decks.push({name:'Deck ' + (decks.length + 1), ids:[]}); active = decks.length - 1; }
    const d = deck();
    if (d.auto || /^(Mon deck|Deck \d+)$/.test(d.name)) d.name = name;
    d.ids = valid(Bot.themeDeck(test, Math.random, curve)); d.auto = key;
    save(); closeModal(); deckbar('all'); grid(); FX.sound('up');
    ui.toast(`${name} : ${d.ids.filter(id => test(CARDS[id])).length} cartes sur 12 dans le thème`);
  }
  function complete() {
    const ids = deck().ids.slice();
    for (let tries = 0; ids.length < SIZE && tries < 20; tries++)
      for (const id of Bot.buildDeck()) if (ids.length < SIZE && !ids.includes(id)) ids.push(id);
    setIds(ids, 'all'); FX.sound('up');
  }
  function rename() {
    sheet(`<h3>Nom du deck</h3><input id="deckname" maxlength="18" value="${esc(deck().name)}"><div class="row"><button class="btn primary" data-go="savename">Valider</button><button class="btn" data-close>Annuler</button></div>`);
    $('#deckname').select();
  }

  // ---------- clics et saisies ----------
  function click(d, t) {
    if (d.opt) return setOption(d.opt, d.val), true;
    if (d.partner) { keepName(); me.partner = +d.partner; store.set('me', me); $('#pf-img').src = ART(me.partner); FX.sound('drop'); return true; }
    if (d.ink) { keepName(); me.ink = d.ink; store.set('me', me); applyInk(); document.querySelectorAll('[data-ink]').forEach(b => b.classList.toggle('on', b === t)); FX.sound('pick'); return true; }
    if (d.foe) { ui.setFoe(d.foe); FX.sound('drop'); FX.buzz(15); closeModal(); home(); return true; }
    if (d.fcat || d.freg) {
      const key = d.fcat ? 'fcat' : 'freg';
      if (d.fcat) cat = d.fcat; else region = d.freg;
      document.querySelectorAll(`[data-${key}]`).forEach(b => b.classList.toggle('on', b === t)); foeGrid(); FX.sound('pick'); return true;
    }
    if (d.auto) return autoDeck(d.auto), true;
    if (d.peek) return details(+d.peek), true;
    if (d.deck !== undefined) { active = +d.deck; save(); deckbar('all'); grid(); FX.sound('pick'); return true; }
    if (d.rm) return toggle(+d.rm), true;
    if (d.toggle) { const from = modal() ? null : t.closest('.tile'); closeModal(); return toggle(+d.toggle, from), true; }
    if (d.id) {
      const id = +d.id, has = deck().ids.includes(id);
      const list = matches().map(c => c.id), at = list.indexOf(id), nav = at < 0 ? [] : [list[at - 1], list[at + 1]];
      return details(id, {nav, buttons:`<button class="btn primary" data-toggle="${id}" ${!has && deck().ids.length >= SIZE ? 'disabled' : ''}>${has ? 'Retirer du deck' : 'Ajouter au deck'}</button>`}), true;
    }
    if (d.cost || d.type) {
      const set = d.cost ? filter.costs : filter.types, v = +(d.cost || d.type);
      set.has(v) ? set.delete(v) : set.add(v);
      t.classList.toggle('on', set.has(v)); grid(); FX.sound('pick'); return true;
    }
    const go = {
      home, deck:collection, options, rules, profile:editProfile, foes,
      saveprofile:() => { keepName(); closeModal(); home(); },
      random:() => { setIds(Bot.buildDeck(), 'all'); FX.sound('up'); }, clear:() => setIds([]), complete, rename,
      builder, savename:() => { deck().name = $('#deckname').value.trim().slice(0, 18) || deck().name; save(); closeModal(); deckbar(); },
      newdeck:() => { decks.push({name:'Deck ' + (decks.length + 1), ids:[]}); active = decks.length - 1; save(); deckbar(); grid(); FX.sound('up'); },
      deletedeck:() => sheet(`<h3>Supprimer « ${esc(deck().name)} » ?</h3><div class="row"><button class="btn primary" data-go="confirmdelete">Supprimer</button><button class="btn" data-close>Annuler</button></div>`),
      confirmdelete:() => { decks.splice(active, 1); active = Math.max(0, active - 1); save(); closeModal(); deckbar('all'); grid(); },
      dir:() => { filter.desc = !filter.desc; t.textContent = filter.desc ? '↓' : '↑'; grid(); },
      resetfilters:() => { Object.assign(filter, {q:'', gen:'', tag:''}); filter.types.clear(); filter.costs.clear(); collection(); },
      resetstats:() => { store.set('stats', {win:0, lose:0, draw:0, streak:0}); ui.toast('Statistiques remises à zéro.'); },
    }[d.go];
    if (!go) return false;
    if (['home','deck','options'].includes(d.go)) { closeModal(); FX.sound('pick'); }
    go();
    return true;
  }
  const modal = () => !$('#modal').hidden;
  function input(e) {
    if (e.target.id === 'zoom') { setZoom(+e.target.value); store.set('zoom', +e.target.value); $('#zoomv').textContent = e.target.value + ' %'; return; }
    const k = e.target.id?.startsWith('f-') && e.target.id.slice(2);
    if (k) { filter[k] = e.target.value; grid(); }
    if (e.target.id === 'foe-q') { who = e.target.value; foeGrid(); }
    if (e.target.id === 'pf-search') {
      const q = norm(e.target.value.trim());
      $('#pf-list').innerHTML = q ? Object.values(CARDS).filter(c => norm(c.name).includes(q)).slice(0, 8)
        .map(c => `<button data-partner="${c.id}" aria-label="${esc(c.name)}"><img src="${ART(c.id)}" alt=""><small>${esc(c.name)}</small></button>`).join('') : '';
    }
  }
  function record(winner) {
    const s = stats();
    s[winner === 0 ? 'win' : winner === 1 ? 'lose' : 'draw']++;
    s.streak = winner === 0 ? s.streak + 1 : 0;
    store.set('stats', s);
  }
  // au chargement : retour à l'écran qu'on avait quitté
  const restore = () => ({deck:collection, options, league:ui.openLeague}[store.get('tab', 'home')] || home)();
  const setName = name => { if (name?.trim()) { me.name = name.trim().slice(0, 14); store.set('me', me); } };
  return {home, restore, click, input, record, stats, quickOptions, setName, deckIds:() => deck().ids, deckName:() => deck().name, profile:() => me};
};
})();
