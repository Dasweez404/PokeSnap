// Duel en ligne entre deux navigateurs, sans serveur de jeu.
// PeerJS met les deux joueurs en relation (WebRTC), puis ils se parlent en direct.
// Une partie tient en peu de chose : une graine, deux decks et la suite des coups joués. Chaque navigateur
// la rejoue lui-même : aucun état de jeu n'est reçu du réseau. L'hôte est le camp 0, l'invité le voit en miroir.
(() => {
'use strict';
const {CARDS, LOCS, Game} = PT;
const PREFIX = 'poketriade-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';     // sans I, O, 0 ni 1, qui se confondent
const CODE_LENGTH = 5;
const PING = 2000, SILENCE = 10000, REDIAL = 4000, TRIES = 4;

const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ALPHABET[b % ALPHABET.length]).join('');
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const copy = o => JSON.parse(JSON.stringify(o));

// deux pages qui n'ont pas le même moteur ou les mêmes cartes ne peuvent pas jouer ensemble
let version;
const rules = () => version ||= hash('duel 2' + Game.toString() + JSON.stringify(Object.values(CARDS).map(c => [c.id, c.cost, c.power, c.megas])) +
  LOCS.map(l => l.name + l.text).join() + Object.keys(CARDS).map(id => PT.textOf(+id).map(l => l.text).join()).join());

// ---------- tout ce qui vient du réseau est vérifié ----------
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const cleanName = s => String(s ?? '').replace(/[<>&"'`\\]/g, '').trim().slice(0, 14) || 'Dresseur';
const cleanPlayer = o => ({name:cleanName(o?.name), partner:int(o?.partner, 1, 20000) && Object.hasOwn(CARDS, o.partner) ? o.partner : 25});
const cleanDeck = d => Array.isArray(d) && d.length === 12 && new Set(d).size === 12 && d.every(id => int(id, 1, 20000) && Object.hasOwn(CARDS, id)) ? d.slice() : null;
const cleanPlan = p => ({
  plays:(Array.isArray(p?.plays) ? p.plays : []).slice(0, 12).filter(m => int(m?.u, 1, 1e6) && int(m.lane, 0, 2)).map(m => ({u:m.u, lane:m.lane})),
  mega:int(p?.mega?.u, 1, 1e6) && int(p.mega.i, 0, 3) ? {u:p.mega.u, i:p.mega.i} : null,
  moves:(Array.isArray(p?.moves) ? p.moves : []).slice(0, 12).filter(m => int(m?.u, 1, 1e6) && int(m.lane, 0, 2)).map(m => ({u:m.u, lane:m.lane})),
  acts:(Array.isArray(p?.acts) ? p.acts : []).slice(0, 12).filter(u => int(u, 1, 1e6)),
});
const cleanHistory = h => (Array.isArray(h) ? h : []).slice(0, PT.TURNS + 2).map(t => [cleanPlan(t?.[0]), cleanPlan(t?.[1])]);

// ---------- la partie vue par l'invité : les deux camps échangés ----------
function mirror(state) {
  const s = copy(state), swap = c => { c.p = 1 - c.p; };
  s.players.reverse();
  for (const pl of s.players) for (const list of [pl.deck, pl.hand, pl.det, pl.disc]) list.forEach(swap);
  for (const lane of s.lanes) {
    lane.cards.reverse(); lane.cards.forEach(list => list.forEach(swap));
    // les compteurs des lieux propres à un camp finissent par son numéro (goal0, fan1…)
    lane.fl = Object.fromEntries(Object.entries(lane.fl).map(([k, v]) => [k.replace(/[01]$/, d => 1 - d), v]));
  }
  if (s.winner === 0 || s.winner === 1) s.winner = 1 - s.winner;
  for (const e of s.log) if (e.p === 0 || e.p === 1) e.p = 1 - e.p;
  return s;
}
const mirrorFrame = ({ev, state}) => ({state:mirror(state), ev:{...ev, ...(ev.p !== undefined && {p:1 - ev.p}), ...(ev.goal !== undefined && {goal:1 - ev.goal})}});

function replay(sess) {
  const g = Game.create(sess.decks, sess.seed);
  for (const plans of sess.history) g.endTurn(plans);
  return g;
}

PT.Duel = ({store, on}) => {
  // chaque onglet garde sa propre partie ; le stockage durable sert quand on a fermé la page
  const KEY = 'pt_duel';
  const read = from => { try { return JSON.parse(from.getItem(KEY)); } catch { return null; } };
  let sess = null, game = null, peer = null, conn = null, up = false, seen = 0, dialed = 0, tries = 0, pending = null, waiters = [];

  function save() {
    try {
      if (sess) { const text = JSON.stringify(sess); sessionStorage.setItem(KEY, text); localStorage.setItem(KEY, text); }
      else { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); }
    } catch { /* stockage indisponible */ }
  }
  function load() {
    const s = read(sessionStorage) || read(localStorage);
    if (!s || !['host', 'guest'].includes(s.role) || !/^[A-Z2-9]{5}$/.test(s.code)) return null;
    const base = {...s, me:cleanPlayer(s.me), opp:cleanPlayer(s.opp), history:cleanHistory(s.history),
      mine:s.mine ? cleanPlan(s.mine) : null, theirs:s.theirs ? cleanPlan(s.theirs) : null, draft:s.draft ? cleanPlan(s.draft) : null};
    if (!s.seed) return cleanDeck(s.deck) ? base : null;          // salon pas encore rempli
    return int(s.seed, 1, 2 ** 32) && cleanDeck(s.decks?.[0]) && cleanDeck(s.decks?.[1]) ? base : null;
  }
  sess = load();
  if (sess?.seed) try { game = replay(sess); } catch (err) { console.error(err); sess = null; save(); }

  const side = () => sess.role === 'host' ? 0 : 1;
  const view = () => new Game(side() ? mirror(game.s) : copy(game.s));
  const send = msg => { if (conn?.open) try { conn.send(msg); } catch { /* le lien vient de tomber */ } };
  const checksum = () => hash(JSON.stringify([game.s.seed, game.s.turn, game.s.players, game.s.lanes]));
  const sendPlan = (plan, turn) => send({t:'plan', turn, plan, sum:turn === game.s.turn ? checksum() : undefined});

  // ---------- le tour ----------
  function resolve() {
    if (!game || game.s.over || !sess.mine || !sess.theirs) return;
    const plans = side() ? [sess.theirs, sess.mine] : [sess.mine, sess.theirs], theirs = sess.theirs;
    const frames = [];
    game.hook = (ev, state) => frames.push({ev, state});
    game.endTurn(plans);
    delete game.hook;
    sess.history.push(plans);
    sess.mine = sess.theirs = sess.draft = null;
    save();
    const out = {plays:theirs.plays, frames:side() ? frames.map(mirrorFrame) : frames};
    const waiting = waiters; waiters = [];
    on.turn(view(), waiting.length > 0);
    waiting.forEach(done => done(out));
  }

  function begin(decks) {                     // l'hôte lance une partie (première manche ou revanche)
    Object.assign(sess, {seed:crypto.getRandomValues(new Uint32Array(1))[0] || 1, decks, history:[], mine:null, theirs:null, draft:null, again:null, theyAsk:null, end:null});
    game = replay(sess);
    waiters = [];
    save(); sync(); on.start();
  }
  // ce que l'autre a pu manquer pendant une coupure : mon coup, ou ma demande de revanche
  function resend() {
    if (sess.mine) sendPlan(sess.mine, game.s.turn);
    if (sess.again && game.s.over) send({t:'again', deck:sess.again});
  }
  const sync = () => {
    send({t:'sync', seed:sess.seed, decks:sess.decks, history:sess.history, host:sess.me});
    resend();
  };

  // l'invité se range sur ce que dit l'hôte, sans perdre un tour que l'un des deux n'a pas reçu
  function adopt(msg) {
    const decks = [cleanDeck(msg.decks?.[0]), cleanDeck(msg.decks?.[1])];
    if (!int(msg.seed, 1, 2 ** 32) || !decks[0] || !decks[1]) return;
    const history = cleanHistory(msg.history), fresh = sess.seed !== msg.seed;
    sess.opp = cleanPlayer(msg.host);
    if (fresh) {
      Object.assign(sess, {seed:msg.seed, decks, history, mine:null, theirs:null, draft:null, again:null, theyAsk:null, end:null});
      game = replay(sess); waiters = [];
      save(); return on.start();
    }
    // j'ai joué, l'hôte a résolu pendant la coupure : je rejoue ce tour normalement
    const next = history[sess.history.length];
    if (next && sess.mine && history.length === sess.history.length + 1 && JSON.stringify(next[1]) === JSON.stringify(sess.mine)) {
      sess.theirs = next[0]; return resolve();
    }
    if (history.length > sess.history.length) {
      Object.assign(sess, {history, mine:null, theirs:null, draft:null});
      game = replay(sess); waiters = []; save(); on.reset();
    }
    // l'hôte n'avait pas reçu mon dernier coup : je le renvoie
    if (history.length < sess.history.length) sendPlan(sess.history[history.length][1], history.length + 1);
    resend();
  }

  // ---------- messages ----------
  function refuse(c, reason) {
    try { c.send({t:'refuse', reason}); } catch { /* déjà parti */ }
    setTimeout(() => c.close(), 500);
  }
  function hello(c, msg) {

    if (msg.v !== rules()) return refuse(c, 'version');
    const token = String(msg.token).slice(0, 40);
    if (sess.guest && sess.guest !== token) return refuse(c, 'full');
    const first = !sess.seed, deck = first && cleanDeck(msg.deck);
    if (first && !deck) return refuse(c, 'deck');
    const old = conn;
    conn = c; seen = Date.now(); sess.guest = token; sess.opp = cleanPlayer(msg);
    if (old && old !== c) old.close();
    link(true);
    if (first) return begin([sess.deck, deck]);
    save(); sync();
  }
  function receive(c, msg) {
    if (!sess || !msg || typeof msg !== 'object') return;
    if (msg.t === 'hello') return sess.role === 'host' ? hello(c, msg) : undefined;
    if (c !== conn) return;
    seen = Date.now();
    if (msg.t === 'sync' && sess.role === 'guest') return adopt(msg);
    if (msg.t === 'refuse') {
      const why = {version:'Vos deux jeux ne sont pas à la même version : rechargez la page des deux côtés.',
        full:'Ce salon a déjà deux joueurs.', deck:'Le deck envoyé n\'est pas valide.'}[msg.reason] || 'Le salon a refusé la connexion.';
      drop(); return on.error(why);
    }
    if (msg.t === 'plan' && game && !game.s.over && msg.turn === game.s.turn) {
      if (msg.sum !== undefined && msg.sum !== checksum()) return on.error('Les deux parties ne concordent plus : rechargez la page des deux côtés.');
      const news = !sess.theirs;
      sess.theirs = cleanPlan(msg.plan); save();
      if (news && !sess.mine) on.theirReady();
      return resolve();
    }
    if (msg.t === 'forfeit') { const t = sess.opp, over = !game || game.s.over; drop(); return on.forfeit(t, over); }
    if (msg.t === 'bye') { const t = sess.opp; drop(); return on.gone(t); }
    if (msg.t === 'again' && game?.s.over) {
      const deck = cleanDeck(msg.deck);
      if (!deck) return;
      sess.theyAsk = deck; save();
      if (sess.role === 'host' && sess.again) return begin([sess.again, deck]);
      return on.rematch();
    }
  }

  // ---------- connexion ----------
  function link(state) {
    if (up === state) return;
    up = state;
    if (up) tries = 0;
    on.link(up);
  }
  function lost(c) {
    if (c !== conn) return;
    conn = null; c.close(); link(false);
  }
  function watch(c) {
    c.on('data', msg => receive(c, msg));
    c.on('close', () => lost(c));
    c.on('error', () => lost(c));
  }
  function open(id) {
    const options = {debug:0, ...globalThis.PEER_OPTIONS};
    const p = id ? new Peer(id, options) : new Peer(options);
    p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed) p.reconnect(); }, 1500));
    return p;
  }
  function listen() {
    const p = peer = open(PREFIX + sess.code);
    p.on('open', () => { if (!sess) return; delete sess.fresh; save(); on.listening(sess.code); });
    p.on('connection', c => { if (peer === p) watch(c); });
    p.on('error', e => {
      if (peer !== p) return;
      if (e.type === 'unavailable-id') {      // après un rechargement, l'ancien nom met un moment à se libérer
        p.destroy(); peer = null;
        if (sess.fresh) sess.code = random(CODE_LENGTH);     // code déjà pris par quelqu'un d'autre
        setTimeout(() => { if (sess?.role === 'host' && !peer) listen(); }, sess.fresh ? 100 : 3000);
      } else if (sess.fresh && ['network', 'server-error', 'socket-error', 'browser-incompatible'].includes(e.type)) {
        // un salon déjà ouvert survit aux coupures (appli mise de côté) ; un salon jamais ouvert échoue
        drop(); on.error('Impossible de joindre le serveur de mise en relation. Vérifiez votre connexion.');
      }
    });
  }
  function connect() {
    if (!peer?.open || sess?.role !== 'guest' || up) return;
    pending?.close();
    const c = pending = peer.connect(PREFIX + sess.code, {reliable:true, serialization:'json'});
    c.on('open', () => {
      if (c !== pending || !sess) return;
      conn = c; pending = null; seen = Date.now(); link(true);
      send({t:'hello', v:rules(), token:sess.token, ...sess.me, deck:sess.deck});
    });
    watch(c);
  }
  function dial() {
    dialed = Date.now(); tries++;
    if (peer?.destroyed) peer = null;
    if (!peer) {
      const p = peer = open();
      p.on('open', () => { if (peer === p) connect(); });
      p.on('error', e => {
        if (peer !== p || !sess) return;
        if (e.type === 'peer-unavailable' && !sess.seed && tries >= TRIES) { drop(); on.error('Salon introuvable. Vérifiez le code, et que la page de votre adversaire est ouverte.'); }
      });
    } else if (peer.disconnected) peer.reconnect();      // « open » relancera l'appel
    else connect();
  }
  // veille : battement de cœur, reconnexion, et abandon d'une première connexion qui n'aboutit pas
  setInterval(() => {
    if (!sess) return;
    if (sess.role === 'host' && peer?.destroyed) { peer = null; return listen(); }
    if (up) {
      send({t:'ping'});
      if (Date.now() - seen > SILENCE) lost(conn);
    } else if (sess.role === 'guest' && Date.now() - dialed > REDIAL) {
      if (!sess.seed && tries >= TRIES * 2) { drop(); return on.error('Connexion impossible. Certains réseaux (entreprise, école) bloquent le jeu en direct.'); }
      dial();
    }
  }, PING);
  addEventListener('pagehide', () => peer?.destroy());
  addEventListener('pageshow', e => {                // page ressortie du cache du navigateur
    if (!e.persisted || !sess) return;
    peer = conn = pending = null; up = false;
    sess.role === 'host' ? listen() : dial();
  });
  // en revenant sur l'onglet : on reprend contact sans attendre
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !sess || !peer) return;
    if (peer.disconnected && !peer.destroyed) peer.reconnect();
    if (up) { seen = Date.now(); send({t:'ping'}); } else if (sess.role === 'guest') dial();
  });

  // ferme la connexion et oublie la partie
  function drop() {
    const p = peer;
    peer = conn = pending = null; sess = game = null; waiters = []; up = false; tries = 0;
    save();
    setTimeout(() => p?.destroy(), 400);      // le temps que le dernier message parte
  }

  return {
    mirror, cleanName,
    // partie en cours, ou null
    current:() => sess && game ? {code:sess.code, role:sess.role, opp:sess.opp, over:game.s.over, turn:game.s.turn, view:view()} : null,
    // salon ouvert, partie pas encore commencée
    lobby:() => sess && !game ? {code:sess.code, role:sess.role} : null,
    view, online:() => up,
    host(me, deck) {
      drop();
      sess = {role:'host', code:random(CODE_LENGTH), fresh:true, me:cleanPlayer(me), deck, opp:null, seed:0, history:[]};
      save(); listen();
      return sess.code;
    },
    join(code, me, deck) {
      drop();
      sess = {role:'guest', code, token:random(16), me:cleanPlayer(me), deck, opp:null, seed:0, history:[]};
      save(); dial();
    },
    // après un rechargement : on reprend sa place
    resume() {
      if (!sess || peer) return;
      sess.role === 'host' ? listen() : dial();
    },
    cancel() { if (sess && !sess.seed) drop(); },
    // mes cartes posées mais pas encore validées
    draft(plan) {
      if (!sess) return {plays:[], mega:null, committed:false};
      if (plan === undefined) return sess.mine ? {...sess.mine, committed:true} : {...(sess.draft || {plays:[], mega:null}), committed:false};
      sess.draft = plan; save();
    },
    ready:() => !!sess?.theirs,
    // je valide mon tour ; la promesse se résout quand les deux ont joué
    commit(plan) {
      sess.mine = cleanPlan(plan); sess.draft = null; save();
      const done = new Promise(r => waiters.push(r));
      sendPlan(sess.mine, game.s.turn);
      resolve();
      return done;
    },
    waiting:() => new Promise(r => waiters.push(r)),
    rematch(deck) {
      if (!sess || !game) return;
      sess.again = deck; save();
      send({t:'again', deck});
      if (sess.role === 'host' && sess.theyAsk) begin([deck, sess.theyAsk]);
    },
    asked:() => !!sess?.theyAsk,
    forfeit() { send({t:'forfeit'}); drop(); },
    leave() { send({t:'bye'}); drop(); },
  };
};
PT.Duel.mirror = mirror;
PT.Duel.replay = replay;
})();
