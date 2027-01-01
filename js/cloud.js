'use strict';
// Comptes : pseudo et mot de passe, et la progression qui suit d'un navigateur à l'autre (Firebase, par ses API web).
const Cloud = (() => {
  const cfg = globalThis.PT_CLOUD || {};
  const ready = !!(cfg.apiKey && cfg.projectId);
  // ce qui voyage avec le compte ; le reste (duel en cours, onglet) est propre à l'appareil
  const KEYS = ['me', 'decks', 'active', 'stats', 'league', 'save', 'opponent', 'diff', 'looks', 'recent',
    'dark', 'zoom', 'full', 'low', 'gyro', 'novib', 'muted', 'speed', 'daily', 'hall'];
  const META = 'pt_cloud';
  const meta = () => { try { return JSON.parse(localStorage.getItem(META)); } catch { return null; } };
  const keep = m => m ? localStorage.setItem(META, JSON.stringify(m)) : localStorage.removeItem(META);
  const snapshot = () => JSON.stringify(Object.fromEntries(KEYS.map(k => [k, localStorage.getItem('pt_' + k)]).filter(([, v]) => v !== null)));
  const empty = snap => {                                       // rien qu'on regretterait de perdre
    const s = JSON.parse(snap), read = k => { try { return JSON.parse(s[k]); } catch { return null; } };
    return !read('decks')?.some(d => d.ids.length) && !read('league') && !read('save') && !Object.values(read('stats') || {}).some(Boolean);
  };
  function apply(data) {
    const s = JSON.parse(data);
    for (const k of KEYS) typeof s[k] === 'string' ? localStorage.setItem('pt_' + k, s[k]) : localStorage.removeItem('pt_' + k);
  }

  // ---------- les appels ----------
  const MESSAGES = {EMAIL_EXISTS:'Ce pseudo est déjà pris.', INVALID_LOGIN_CREDENTIALS:'Pseudo ou mot de passe incorrect.',
    EMAIL_NOT_FOUND:'Pseudo ou mot de passe incorrect.', INVALID_PASSWORD:'Pseudo ou mot de passe incorrect.',
    WEAK_PASSWORD:'Mot de passe trop court : 6 caractères au moins.', TOO_MANY_ATTEMPTS_TRY_LATER:'Trop d\'essais : réessaie plus tard.'};
  async function call(url, options) {
    let res;
    try { res = await fetch(url, options); } catch { throw Object.assign(new Error('Pas de connexion.'), {code:'OFFLINE'}); }
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body;
    const code = String(body.error?.message || body.error?.status || res.status).split(' ')[0];
    throw Object.assign(new Error(MESSAGES[code] || 'Le serveur a refusé (' + code + ').'), {code, status:res.status, state:body.error?.status});
  }
  const json = body => ({method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)});
  // pas d'e-mail demandé : le pseudo sert d'identifiant, sur un domaine qui n'existe pas
  const address = pseudo => [...pseudo.trim().toLowerCase().normalize('NFC')].map(c => /[a-z0-9]/.test(c) ? c : '_' + c.codePointAt(0).toString(36) + '_').join('') + '@joueurs.poketriade.invalid';
  const auth = (action, pseudo, password) => call(`https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${cfg.apiKey}`,
    json({email:address(pseudo), password, returnSecureToken:true}));
  let token = null;                                             // {id, until} : le jeton d'accès, jamais enregistré
  async function access() {
    if (token && Date.now() < token.until) return token.id;
    const m = meta();
    const r = await call(`https://securetoken.googleapis.com/v1/token?key=${cfg.apiKey}`,
      {method:'POST', headers:{'content-type':'application/x-www-form-urlencoded'}, body:new URLSearchParams({grant_type:'refresh_token', refresh_token:m.refresh})});
    token = {id:r.id_token, until:Date.now() + (+r.expires_in - 120) * 1000};
    keep({...meta(), refresh:r.refresh_token});
    return token.id;
  }
  const doc = uid => `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/saves/${uid}`;
  async function fetchSave() {
    try {
      const r = await call(doc(meta().uid), {headers:{authorization:'Bearer ' + await access()}});
      return {data:r.fields.data.stringValue, rev:r.updateTime};
    } catch (e) { if (e.status === 404) return null; throw e; }
  }
  // écrit seulement si le compte n'a pas bougé depuis `rev` (null = pas encore de sauvegarde)
  async function writeSave(data, rev) {
    const check = rev ? 'currentDocument.updateTime=' + encodeURIComponent(rev) : 'currentDocument.exists=false';
    const r = await call(`${doc(meta().uid)}?${check}`, {method:'PATCH',
      headers:{'content-type':'application/json', authorization:'Bearer ' + await access()}, body:JSON.stringify({fields:{data:{stringValue:data}}})});
    keep({...meta(), rev:r.updateTime, snap:data});
  }

  // ---------- la synchronisation ----------
  let ui = null, busy = null, conflict = false;
  const take = remote => { apply(remote.data); keep({...meta(), rev:remote.rev, snap:remote.data}); location.reload(); };
  function choose(remote) {
    conflict = true;
    ui.sheet(`<h3>Deux progressions différentes</h3><p>Ton compte et cet appareil ne racontent pas la même chose. Laquelle garder ? L'autre sera remplacée.</p>
      <div class="menulist"><button class="btn primary" data-cloud="theirs">Celle du compte</button><button class="btn" data-cloud="mine">Celle de cet appareil</button></div>`);
    choose.remote = remote;
  }
  // `look` : va voir le compte (démarrage, retour sur la page) ; sinon on n'envoie que si quelque chose a changé ici
  function sync(look) {
    if (!ready || !meta() || conflict) return Promise.resolve();
    if (busy) return busy;
    const run = async () => {
      const m = meta(), local = snapshot(), changed = local !== m.snap;
      if (!look && !changed) return;
      const remote = await fetchSave();
      if (!remote) return writeSave(local, null);
      if (remote.data === local) return keep({...meta(), rev:remote.rev, snap:local});
      if (remote.rev === m.rev) return changed ? writeSave(local, remote.rev) : undefined;
      // le compte a changé ailleurs : en pleine partie on attend, on ne coupe pas le joueur
      if (document.body.classList.contains('ingame')) return;
      return changed && !empty(local) ? choose(remote) : take(remote);
    };
    return busy = run().catch(e => {
      if (['TOKEN_EXPIRED', 'USER_NOT_FOUND', 'USER_DISABLED', 'INVALID_REFRESH_TOKEN'].includes(e.code)) { keep(null); token = null; ui.toast('Reconnecte-toi à ton compte.'); }
      else if (e.code !== 'OFFLINE' && e.state !== 'FAILED_PRECONDITION') console.warn('compte :', e.message);
    }).finally(() => busy = null);
  }
  async function enter(action, pseudo, password) {
    const r = await auth(action, pseudo, password);
    keep({uid:r.localId, refresh:r.refreshToken, pseudo:pseudo.trim(), rev:null, snap:null});
    token = {id:r.idToken, until:Date.now() + (+r.expiresIn - 120) * 1000};
    const local = snapshot(), remote = await fetchSave();
    if (!remote) await writeSave(local, null);
    else if (remote.data === local || empty(local)) return take(remote);
    else return choose(remote);
    ui.closeModal(); ui.refresh(); ui.toast('Compte créé : ta progression est sauvegardée.');
  }

  // ---------- l'écran du compte ----------
  function panel() {
    const m = meta();
    if (m) return ui.sheet(`<h3>Connecté : ${ui.esc(m.pseudo)}</h3><p>Decks, Ligue, statistiques et réglages te suivent d'un navigateur à l'autre. Tes images importées restent sur cet appareil.</p>
      <div class="row"><button class="btn primary" data-close>Fermer</button><button class="btn" data-cloud="out">Se déconnecter</button></div>`);
    ui.sheet(`<h3>Mon compte</h3><form class="account">
      <label class="field">Pseudo<input id="acc-name" autocomplete="username" maxlength="20" required></label>
      <label class="field">Mot de passe<input id="acc-pass" type="password" autocomplete="current-password" minlength="6" required></label>
      <p class="accerr" role="alert"></p><p>Sans e-mail, un mot de passe oublié ne peut pas être récupéré. Choisis-en un que tu n'utilises pas ailleurs.</p>
      <div class="row"><button class="btn primary" data-cloud="signInWithPassword">Se connecter</button><button class="btn" data-cloud="signUp">Créer le compte</button></div>
      <button type="button" class="link" data-close>Annuler</button></form>`);
  }
  async function submit(action, button) {
    const name = document.getElementById('acc-name').value.trim(), pass = document.getElementById('acc-pass').value, err = document.querySelector('.accerr');
    if (name.length < 3) return err.textContent = 'Pseudo : 3 caractères au moins.';
    if (pass.length < 6) return err.textContent = 'Mot de passe : 6 caractères au moins.';
    err.textContent = ''; button.disabled = true;
    try { await enter(action, name, pass); }
    catch (e) { keep(null); token = null; err.textContent = e.message; }
    button.disabled = false;
  }
  function init(hooks) {
    ui = hooks;
    if (!ready) return;
    document.addEventListener('submit', e => { if (e.target.matches('.account')) e.preventDefault(); });
    document.addEventListener('click', async e => {
      const b = e.target.closest('[data-cloud]');
      if (!b) return;
      e.preventDefault();
      const what = b.dataset.cloud;
      if (what === 'open') return panel();
      if (what === 'out') { await sync(); keep(null); token = null; ui.closeModal(); ui.refresh(); return ui.toast('Déconnecté. La progression reste aussi sur cet appareil.'); }
      if (what === 'theirs') return take(choose.remote);
      if (what === 'mine') {
        conflict = false; ui.closeModal();
        return writeSave(snapshot(), choose.remote.rev).then(() => { ui.refresh(); ui.toast('Compte mis à jour.'); }, x => ui.toast(x.message));
      }
      submit(what, b);
    });
    addEventListener('visibilitychange', () => sync(document.visibilityState === 'visible'));
    setInterval(() => sync(), 5000);
    sync(true);
  }
  // la ligne « Compte » des options
  const row = () => !ready ? '' : `<div class="opt"><b>Compte</b><button class="btn" data-cloud="open">${meta() ? 'Connecté : ' + ui.esc(meta().pseudo) : 'Se connecter ou créer un compte'}</button></div>`;
  return {init, row, ready};
})();
