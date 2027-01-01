// Moteur : l'état est un objet JSON pur, donc facile à cloner pour le bot.
(() => {
'use strict';
const {CARDS, LOCS, A, STRONG, CASTFORM, TOKENS} = PT;
const PLAIN = {name:'', list:[]};   // talent d'un invoqué : aucun
const HAND_MAX = 7, TURNS = 6, MEGA_BONUS = 4;
// Bonus de draft : portés par la carte (`b`), ils ne viennent que de la Ligue en mode Draft.
const when = w => d => A[d.key].list.some(q => q.when === w);
const BOONS = {
  eco:{name:'Économe', text:'Coûte 1 Énergie de moins.', ok:d => d.cost >= 2},
  fort:{name:'Robuste', text:'+2 PC.', ok:() => true},
  solo:{name:'Solitaire', text:'PC de base doublés tant qu\'il est seul de ton camp sur son lieu.', ok:d => d.power >= 2},
  tard:{name:'Finisseur', text:'+4 PC s\'il est joué au tour 5 ou 6.', ok:d => d.cost >= 2},
  rappel:{name:'Revanche', text:'Effet d\'Arrivée doublé si tu es mené sur le lieu où il arrive.', ok:when('A')},
  acharne:{name:'Acharné', text:'Effet de fin de tour doublé si tu mènes sur son lieu.', ok:when('F')},
};
// Les PC ne sont pas des points de vie : ils montent et descendent (même sous zéro).
// Seuls les effets qui le disent détruisent une carte.

class Game {
  constructor(state) { this.s = state; this.busy = new Set(); }

  static create(decks, seed = Date.now()) {
    const s = {seed:seed >>> 0 || 1, turn:0, uid:0, destroyed:0, over:false, winner:null, log:[], players:[], lanes:[]};
    const g = new Game(s);
    for (const l of g.shuffle(LOCS.map((_, i) => i)).slice(0, 3)) s.lanes.push({loc:l, open:false, fl:{}, cards:[[], []]});
    // det : Pokémon détruits ; disc : cartes défaussées ; lost, tossed, moves : compteurs de la partie
    s.players = decks.map((d, p) => ({deck:g.shuffle(d.map(e => e.id ? g.make(e.id, p, e.lv, e.b) : g.make(e, p))), hand:[], det:[], disc:[], lost:0, tossed:0, moves:0, energy:0, next:0, mega:false}));
    g.draw(0, 3); g.draw(1, 3);
    g.startTurn();
    return g;
  }
  clone(seed) {
    const s = JSON.parse(JSON.stringify({...this.s, log:[]}));
    if (seed !== undefined) s.seed = seed >>> 0 || 1;
    return new Game(s);
  }

  // L'interface pose `hook` pour rejouer le tour étape par étape ; les copies du bot n'en ont pas.
  emit(type, data = {}) { if (this.hook) this.hook({type, ...data}, JSON.parse(JSON.stringify(this.s))); }

  // ---- outils ----
  rand() { let x = this.s.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.s.seed = x >>> 0; return this.s.seed / 4294967296; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  pick(a) { return a.length ? a[Math.floor(this.rand() * a.length)] : null; }
  // `lv` : PC permanents (entraînement dans la Ligue, niveau du dresseur adverse)
  make(id, p, lv, b) { return {u:++this.s.uid, id, p, lane:-1, mod:0, st:{}, fl:{}, off:0, mega:null, ...(lv && {lv}), ...(b && {b})}; }
  // journal de la partie : texte, camp concerné (s'il y en a un), tour
  // `other` : ce que l'adversaire du camp `p` lit à la place (ce qui doit lui rester caché)
  say(t, p, other) { this.s.log.push({t, p, n:this.s.turn, ...(other && {other})}); }
  // un invoqué (`tok`) garde le numéro de celui qui l'a appelé, mais a sa propre fiche
  card(c) { return c.tok ? TOKENS[c.tok] : CARDS[c.id]; }
  name(c) { return c.mega ? c.mega.name : this.card(c).name; }
  typesOf(c) { return this.card(c).types; }
  ability(c) { return c.tok ? PLAIN : A[CARDS[c.id].key]; }
  cost(c) { return Math.max(0, this.card(c).cost - c.off - (c.b === 'eco' ? 1 : 0)); }
  base(c) { return this.card(c).power + (c.lv || 0) + (c.b === 'fort' ? 2 : 0); }
  // les bonus qui ne valent qu'en jeu
  boonPower(c) { return c.b === 'solo' && this.side(c.p, c.lane).length === 1 ? this.card(c).power : c.b === 'tard' && c.fl.late ? 4 : 0; }
  weakTo(c, atk) { return atk.some(a => (STRONG[a] || []).some(t => this.typesOf(c).includes(t))); }
  loc(i) { return this.s.lanes[i].open ? LOCS[this.s.lanes[i].loc] : null; }
  cap(i) { return this.loc(i)?.cap ?? 4; }
  side(p, i) { return this.s.lanes[i].cards[p]; }
  here(i) { return [...this.side(0, i), ...this.side(1, i)]; }
  board(p) { return [0,1,2].flatMap(i => this.side(p, i)); }
  full(p, i) { return this.side(p, i).length >= this.cap(i); }
  allies(c) { return this.board(c.p).filter(x => x !== c); }
  foes(c) { return this.board(1 - c.p); }
  alliesHere(c) { return c.lane < 0 ? [] : this.side(c.p, c.lane).filter(x => x !== c); }
  foesHere(c) { return c.lane < 0 ? [] : this.side(1 - c.p, c.lane).slice(); }
  otherLanes(i) { return [0,1,2].filter(x => x !== i); }
  strongest(list) { return list.reduce((b, c) => !b || this.power(c) > this.power(b) ? c : b, null); }
  weakest(list) { return list.reduce((b, c) => !b || this.power(c) < this.power(b) ? c : b, null); }

  // ---- puissance ----
  dormant(c) { return !!(c.lane >= 0 && this.loc(c.lane)?.mute) || (!!c.st.sleep && !this.ability(c).sleepProof); }
  // un talent est éteint par le lieu, par le sommeil ou par un « silence » adverse
  muted(c) { return this.dormant(c) || (c.lane >= 0 && this.side(1 - c.p, c.lane).some(x => this.ability(x).silence && !this.dormant(x))); }
  formOf(c) {
    const d = this.card(c);
    if (c.lane < 0 || c.mega) return null;
    if (c.id === 351) {
      const w = CASTFORM[this.loc(c.lane)?.weather];
      return w ? {pid:w[0], name:w[1], bonus:4} : null;
    }
    const f = d.form;
    if (!f) return null;
    const k = 'f' + c.u;
    if (this.busy.has(k)) return null;
    this.busy.add(k);
    try { return f.test(this, c) ? f : null; } finally { this.busy.delete(k); }
  }
  // PC sans les effets qui dépendent du score du lieu (évite la récursion)
  power(c) {
    let v = this.base(c) + c.mod + (c.mega ? MEGA_BONUS : 0);
    if (c.lane < 0) return v;
    const form = this.formOf(c);
    if (form) v += form.bonus;
    v += this.boonPower(c);
    const l = this.loc(c.lane);
    if (l?.power) v += l.power(this, c);
    const ab = this.ability(c);
    if (ab.self && !this.muted(c)) {
      const k = 's' + c.u;
      if (!this.busy.has(k)) { this.busy.add(k); try { v += ab.self(this, c) * this.amp(c); } finally { this.busy.delete(k); } }
    }
    for (const src of this.board(0).concat(this.board(1))) {
      const a = this.ability(src);
      if (a.aura && src !== c && !this.muted(src)) v += a.aura(this, src, c) * this.amp(src);
    }
    return v;
  }
  // « amplificateur » : un autre Pokémon de son côté double les effets continus de `c`
  amplifier(c) { return c.lane < 0 ? undefined : this.side(c.p, c.lane).find(x => x !== c && this.ability(x).ampli && !this.muted(x)); }
  amp(c) { return this.amplifier(c) ? 2 : 1; }
  // Détail des PC pour le joueur : [origine, valeur]. Même calcul que power(), ligne par ligne.
  explain(c) {
    const rows = [['Base', this.card(c).power]];
    const add = (why, n) => { if (!n) return; const e = rows.find(r => r[0] === why); if (e) e[1] += n; else rows.push([why, n]); };
    add(c.p ? 'Niveau du dresseur' : 'Entraînement', c.lv);
    add('Bonus ' + BOONS.fort.name, c.b === 'fort' ? 2 : 0);
    add('Méga-Évolution', c.mega ? MEGA_BONUS : 0);
    for (const [why, n] of c.log || []) add(why === this.name(c) ? 'Son talent' : why, n);
    if (c.lane < 0) return rows;
    const form = this.formOf(c);
    if (form) add('Forme ' + form.name, form.bonus);
    if (c.b) add('Bonus ' + BOONS[c.b].name, this.boonPower(c));
    const l = this.loc(c.lane);
    if (l?.power) add(l.name, l.power(this, c));
    const ab = this.ability(c);
    const cont = (src, why, n) => { add(why, n); const x = n && this.amplifier(src); if (x) add(this.name(x), n); };
    if (ab.self && !this.muted(c)) cont(c, 'Son talent', ab.self(this, c));
    for (const src of this.board(0).concat(this.board(1))) {
      const a = this.ability(src);
      if (a.aura && src !== c && !this.muted(src)) cont(src, this.name(src), a.aura(this, src, c));
    }
    return rows;
  }
  // « vos PC ici sont doublés » : par porteur (quadruplés s'il est lui-même amplifié)
  times(p, i) { return this.side(p, i).reduce((m, c) => this.ability(c).double && !this.muted(c) ? m * 2 ** this.amp(c) : m, 1); }
  total(p, i) { return this.side(p, i).reduce((s, c) => s + this.power(c), 0) * this.times(p, i); }
  winning(p, i) { return this.leader(i) === p; }
  losing(p, i) { return this.leader(i) === 1 - p; }
  // sens du lieu : -1 quand le plus petit total l'emporte (les deux camps doivent y être)
  sense(i) { return this.loc(i)?.reverse && this.side(0, i).length && this.side(1, i).length ? -1 : 1; }
  leader(i) { const d = (this.total(0, i) - this.total(1, i)) * this.sense(i); return d > 0 ? 0 : d < 0 ? 1 : -1; }

  // ---- actions ----
  // qui agit en ce moment (carte, lieu, statut) : sert au détail des PC
  as(why, fn) { const before = this.why; this.why = why; try { return fn(); } finally { this.why = before; } }
  // tout changement permanent passe ici : c.mod et le total de c.log restent égaux
  shift(c, n) {
    if (!n) return;
    c.mod += n;
    const why = this.why || 'Effet', log = (c.log ||= []), e = log.find(x => x[0] === why);
    if (!e) log.push([why, n]); else if (!(e[1] += n)) log.splice(log.indexOf(e), 1);
  }
  // seule porte d'entrée des gains et pertes de PC
  boost(c, n) {
    if (!c || !n) return 0;
    if (n > 0) { if (c.st.freeze) return 0; this.shift(c, n); return n; }
    if (this.sturdy(c)) return 0;
    if (c.lane >= 0 && (c.id === 778 || c.id === 875) && !c.fl.busted) { c.fl.busted = 1; return 0; }
    this.shift(c, n);
    this.hurt(c);
    return n;
  }
  sturdy(c) {
    if (c.lane < 0) return false;
    if (this.loc(c.lane)?.safe || (this.ability(c).sturdy && !this.muted(c))) return true;
    return this.side(c.p, c.lane).some(x => this.ability(x).shield && !this.muted(x));
  }
  // Riposte : la première fois qu'un Pokémon en jeu perd des PC
  hurt(c) { if (c.lane < 0 || c.fl.hurt) return; const ab = this.ability(c); if (ab.hurt && !this.muted(c)) { c.fl.hurt = 1; this.as(this.name(c), () => ab.hurt(this, c)); } }
  weakened() { return this.board(0).concat(this.board(1)).filter(c => c.mod < 0).length; }
  hasStatus(c) { return !!(c.st.poison || c.st.burn || c.st.sleep || c.st.freeze); }
  immune(c) {
    if (c.mega || this.ability(c).immune) return true;
    return c.lane >= 0 && this.side(c.p, c.lane).some(x => this.ability(x).guard && !this.muted(x));
  }
  poison(c) { if (c && !this.immune(c) && !this.typesOf(c).some(t => t === 4 || t === 9)) c.st.poison = 1; }
  burn(c) { if (c && !c.st.burn && !this.immune(c) && !this.typesOf(c).includes(10)) { c.st.burn = 1; this.as('Brûlure', () => this.boost(c, -2)); } }
  sleep(c) { if (c && !this.immune(c)) c.st.sleep = 2; }
  freeze(c) { if (c && !this.immune(c) && !this.typesOf(c).includes(15)) c.st.freeze = 2; }
  cure(c) { if (!c) return; if (c.st.burn) this.as('Brûlure', () => this.shift(c, 2)); c.st = {}; }
  heal(c) { if (!c) return; this.cure(c); this.as('Soin', () => this.shift(c, Math.max(0, -c.mod))); }
  draw(p, n) {
    const pl = this.s.players[p], got = [];
    while (n-- > 0 && pl.deck.length && pl.hand.length < HAND_MAX) { const c = pl.deck.pop(); pl.hand.push(c); got.push(c); }
    return got;
  }
  give(p, id) { const pl = this.s.players[p]; if (pl.hand.length >= HAND_MAX) return null; const c = this.make(id, p); pl.hand.push(c); return c; }
  addEnergy(p, n) { this.s.players[p].next += n; }
  cheapen(c, n) { if (c) c.off += n; }
  remove(c) {
    if (c.lane >= 0) { const a = this.side(c.p, c.lane), i = a.indexOf(c); if (i >= 0) a.splice(i, 1); c.fl.lastLane = c.lane; }
    c.lane = -1;
  }
  place(c, p, i) {
    if (i === undefined || i === null || this.full(p, i)) return false;
    const pl = this.s.players[p];
    pl.det = pl.det.filter(x => x !== c);
    pl.disc = pl.disc.filter(x => x !== c);
    c.lane = i; this.side(p, i).push(c);
    return true;
  }
  // Invocation : un allié arrive sans être joué (ni effet d'Arrivée, ni Renfort)
  summon(src, who, lane) {
    if (lane === null || lane === undefined || this.full(src.p, lane)) return null;
    const x = this.make(who.id ?? src.id, src.p);
    if (who.tok) x.tok = who.tok;
    this.place(x, src.p, lane);
    this.say(`${this.name(x)} répond à l'appel de ${this.name(src)}.`, src.p);
    return x;
  }
  // la carte au-dessus du deck entre en jeu à côté de `src`, avec son effet d'Arrivée
  fromDeck(src) {
    const pl = this.s.players[src.p];
    if (src.lane < 0 || !pl.deck.length || this.full(src.p, src.lane)) return null;
    const x = pl.deck.pop();
    this.place(x, src.p, src.lane);
    this.say(`${this.name(x)} sort du deck à l'appel de ${this.name(src)}.`, src.p);
    const ab = this.ability(x);
    if (ab.arrive && !ab.copycat && !this.muted(x)) this.trigger(x, ab.arrive, 'A');
    return x;
  }
  // bonus en attente pour le prochain Pokémon joué
  prepare(p, what) { (this.s.players[p].prep ||= []).push({...what, why:this.why}); }
  protected(c) { if (this.ability(c).anchor && !this.muted(c)) return true; return c.lane >= 0 && this.side(c.p, c.lane).some(x => this.ability(x).protect && !this.muted(x)); }
  stuck(c) { return this.protected(c); }
  // déplacement d'un lieu à un autre
  move(c, to) {
    if (!c || c.lane < 0 || c.lane === to || this.full(c.p, to)) return false;
    this.remove(c); this.place(c, c.p, to);
    this.s.players[c.p].moves++;
    const ab = this.ability(c);
    if (ab.moved && !this.muted(c)) this.as(this.name(c), () => ab.moved(this, c));
    return true;
  }
  push(c) {
    if (!c || c.lane < 0 || this.stuck(c)) return false;
    const to = this.pick(this.otherLanes(c.lane).filter(i => !this.full(c.p, i)));
    if (to === null) return false;
    this.say(`${this.name(c)} change de lieu.`, c.p);
    return this.move(c, to);
  }
  destroy(c) {
    if (!c || c.lane < 0 || this.loc(c.lane)?.safe || this.protected(c)) return false;
    const ab = this.ability(c), quiet = this.muted(c);
    this.remove(c);
    this.s.destroyed++;
    const pl = this.s.players[c.p];
    pl.lost++;
    pl.det.push(c);
    this.say(`${this.name(c)} est détruit.`, c.p);
    c.st = {};
    c.mega = null;
    if (ab.destroyed && !quiet) this.as(this.name(c), () => ab.destroyed(this, c));
    return true;
  }
  discard(c) {
    if (!c) return false;
    const pl = this.s.players[c.p], i = pl.hand.indexOf(c);
    if (i < 0) return false;
    pl.hand.splice(i, 1);
    pl.tossed++;
    pl.disc.push(c);
    this.say(`${this.name(c)} est défaussé.`, c.p);
    const ab = this.ability(c);
    if (ab.discarded) this.as(this.name(c), () => ab.discarded(this, c));
    return true;
  }
  canPlay(p, c, i, pending = 0) {
    const l = this.loc(i);
    if (this.side(p, i).length + pending >= this.cap(i) || (l?.canPlay && !l.canPlay(this, c))) return false;
    return !(c && CARDS[c.id].cost <= 2 && this.side(1 - p, i).some(x => this.ability(x).barrier && !this.muted(x)));
  }

  // Objectifs : ceux des lieux (une fois par camp), puis ceux des cartes (une fois par carte).
  checkGoals() {
    for (let i = 0; i < 3; i++) {
      const goal = this.loc(i)?.goal, fl = this.s.lanes[i].fl;
      if (!goal) continue;
      for (const p of [0,1]) {
        if (fl['goal' + p] || goal.progress(this, p, i) < goal.need) continue;
        fl['goal' + p] = 1;
        this.say(`Objectif rempli : ${this.loc(i).name}.`, p);
        this.as(this.loc(i).name, () => goal.reward(this, p, i));
        this.emit('loc', {lane:i, goal:p});
      }
    }
    for (const c of this.board(0).concat(this.board(1))) {
      const ab = this.ability(c);
      if (!ab.ready || c.fl.done || c.lane < 0 || this.muted(c) || !ab.ready(this, c)) continue;
      c.fl.done = 1;
      this.trigger(c, ab.goal, 'O');
    }
  }
  // lance un talent et signale à l'interface qui agit
  trigger(c, fn, when, x) {
    const lane = c.lane;
    this.say(`${this.name(c)} active « ${this.ability(c).name} ».`, c.p);
    this.as(this.name(c), () => fn(this, c, x));
    this.emit('ability', {u:c.u, lane, when});
  }

  // ---- déroulement ----
  startTurn() {
    const s = this.s;
    s.turn++;
    if (s.turn <= 3) {
      const lane = s.lanes[s.turn - 1];
      lane.open = true;
      const l = LOCS[lane.loc];
      this.say(`Lieu révélé : ${l.name}.`);
      this.emit('reveal', {lane:s.turn - 1});
      if (l.reveal) { this.as(l.name, () => l.reveal(this, s.turn - 1)); this.emit('loc', {lane:s.turn - 1}); }
    }
    s.players.forEach((pl, p) => {
      pl.energy = s.turn + pl.next; pl.next = 0;
      for (const c of this.draw(p, 1)) this.say(`Vous piochez ${CARDS[c.id].name}.`, p, 'L\'adversaire pioche une carte.');
    });
    this.emit('turn', {turn:s.turn});
  }
  order() {
    let lanes = 0, pts = 0;
    for (let i = 0; i < 3; i++) { lanes += Math.sign(this.total(0, i) - this.total(1, i)); pts += this.total(0, i) - this.total(1, i); }
    const d = lanes || pts;
    const first = d > 0 ? 0 : d < 0 ? 1 : this.rand() < .5 ? 0 : 1;
    return [first, 1 - first];
  }
  // plan = {plays:[{u,lane}], mega:{u,i}|null}
  megaEvolve(p, m) {
    const pl = this.s.players[p];
    const c = m && !pl.mega && this.board(p).find(x => x.u === m.u);
    const form = c && this.card(c).megas[m.i || 0];
    if (!form) return false;
    pl.mega = true;
    this.cure(c);
    c.mega = form;
    this.say(`${form.name} ! Méga-Évolution, +${MEGA_BONUS} PC.`, p);
    this.emit('mega', {u:c.u, lane:c.lane});
    return true;
  }
  playCard(p, u, i) {
    const pl = this.s.players[p], k = pl.hand.findIndex(c => c.u === u);
    if (k < 0) return false;
    const c = pl.hand[k];
    if (this.cost(c) > pl.energy || !this.canPlay(p, c, i)) return false;
    pl.energy -= this.cost(c);
    pl.hand.splice(k, 1);
    const behind = this.leader(i) === 1 - p;                 // avant qu'il ne pose ses PC
    if (this.s.turn >= 5) c.fl.late = 1;
    this.side(p, i).filter(x => x.id === 964).forEach(x => { x.fl.joined = 1; });
    this.place(c, p, i);
    const waiting = pl.prep || [];       // ce que les cartes précédentes lui ont préparé
    delete pl.prep;
    for (const w of waiting) if (w.n) this.as(w.why, () => this.boost(c, w.n));
    this.say(`${CARDS[c.id].name} arrive : ${this.loc(i)?.name ?? 'lieu caché'}.`, p);
    const l = this.loc(i);
    this.emit('play', {u:c.u, p, lane:i});
    if (l?.enter) { this.as(l.name, () => l.enter(this, c, i)); this.emit('loc', {lane:i}); }
    const ab = this.ability(c);
    if (ab.arrive && c.lane >= 0 && !this.muted(c)) {
      const twice = (c.b === 'rappel' && behind) || this.alliesHere(c).some(x => this.ability(x).echo && !this.muted(x));
      this.trigger(c, ab.arrive, 'A');
      if (twice && c.lane >= 0 && !this.muted(c)) this.trigger(c, ab.arrive, 'A');
    }
    for (const w of waiting) if (w.x2 && c.lane >= 0) {     // doublé après son effet d'Arrivée
      this.as(w.why, () => this.boost(c, Math.max(0, this.power(c))));
      this.emit('ability', {u:c.u, lane:c.lane, when:'A', label:'PC doublés !'});
    }
    // Renfort (mes autres Pokémon ici) puis Embuscade (ceux d'en face)
    for (const [side, hook, when] of [[p, 'ally', 'P'], [1 - p, 'foe', 'E']]) {
      for (const x of c.lane === i ? this.side(side, i).slice() : []) {
        const a = this.ability(x);
        if (x !== c && a[hook] && x.lane === i && !this.muted(x)) this.trigger(x, a[hook], when, c);
      }
    }
    this.checkGoals();
    return true;
  }
  endTurn(plans, order = this.order()) {
    if (this.s.over) return;
    for (const p of order) {
      const plan = plans[p] || {};
      for (const m of plan.plays || []) this.playCard(p, m.u, m.lane);
      this.megaEvolve(p, plan.mega);
    }
    for (const p of order) for (const c of this.board(p).slice()) {
      const ab = this.ability(c);
      if (!ab.end || c.lane < 0 || this.muted(c)) continue;
      this.trigger(c, ab.end, 'F');
      if (c.b === 'acharne' && c.lane >= 0 && this.winning(p, c.lane) && !this.muted(c)) this.trigger(c, ab.end, 'F');
    }
    for (const p of order) for (const c of this.s.players[p].hand.slice()) this.as(this.name(c), () => this.ability(c).hand?.(this, c));
    for (let i = 0; i < 3; i++) if (this.loc(i)?.end) { this.as(this.loc(i).name, () => this.loc(i).end(this, i)); this.emit('loc', {lane:i}); }
    for (const c of this.board(0).concat(this.board(1))) {
      if (c.st.poison) this.as('Poison', () => this.boost(c, -1));
      for (const k of ['sleep', 'freeze']) if (c.st[k] && !--c.st[k]) delete c.st[k];
    }
    this.checkGoals();
    const last = this.s.turn >= TURNS;
    if (last) for (const p of order) for (const c of this.board(p).slice()) {
      const ab = this.ability(c);
      if (ab.final && c.lane >= 0 && !this.muted(c)) this.trigger(c, ab.final, 'Z');
    }
    this.emit('tick');
    if (this.s.sim) return;              // simulation du bot : ni pioche, ni lieu révélé, ni verdict
    if (last) this.finish(); else this.startTurn();
  }
  finish() {
    const s = this.s;
    let won = [0, 0], pts = [0, 0];
    for (let i = 0; i < 3; i++) {
      const w = this.leader(i);
      if (w >= 0) won[w]++;
      pts[0] += this.total(0, i); pts[1] += this.total(1, i);
    }
    s.over = true;
    s.winner = won[0] !== won[1] ? +(won[1] > won[0]) : pts[0] !== pts[1] ? +(pts[1] > pts[0]) : -1;
    this.emit('end');
  }
}
PT.Game = Game; PT.BOONS = BOONS;
PT.HAND_MAX = HAND_MAX; PT.TURNS = TURNS; PT.MEGA_BONUS = MEGA_BONUS;
})();
