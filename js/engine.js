// Moteur : l'état est un objet JSON pur, donc facile à cloner pour le bot.
(() => {
'use strict';
const {CARDS, LOCS, A, STRONG, CASTFORM} = PT;
const HAND_MAX = 7, TURNS = 6, MEGA_BONUS = 4;

class Game {
  constructor(state) { this.s = state; this.busy = new Set(); }

  static create(decks, seed = Date.now()) {
    const s = {seed:seed >>> 0 || 1, turn:0, uid:0, koCount:0, over:false, winner:null, log:[], players:[], lanes:[]};
    const g = new Game(s);
    for (const l of g.shuffle(LOCS.map((_, i) => i)).slice(0, 3)) s.lanes.push({loc:l, open:false, fl:{}, cards:[[], []]});
    s.players = decks.map((d, p) => ({deck:g.shuffle(d.map(id => g.make(id, p))), hand:[], ko:[], energy:0, next:0, mega:false}));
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
  make(id, p) { return {u:++this.s.uid, id, p, lane:-1, mod:0, st:{}, fl:{}, disc:0, mega:null}; }
  say(t) { this.s.log.push(t); }
  card(c) { return CARDS[c.id]; }
  name(c) { return c.mega ? c.mega.name : CARDS[c.id].name; }
  typesOf(c) { return CARDS[c.id].types; }
  ability(c) { return A[CARDS[c.id].key]; }
  cost(c) { return Math.max(0, CARDS[c.id].cost - c.disc); }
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
  muted(c) { return !!(c.lane >= 0 && this.loc(c.lane)?.mute) || (!!c.st.sleep && !this.ability(c).sleepProof); }
  formOf(c) {
    const d = CARDS[c.id];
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
    let v = CARDS[c.id].power + c.mod + (c.mega ? MEGA_BONUS : 0);
    if (c.lane < 0) return v;
    const form = this.formOf(c);
    if (form) v += form.bonus;
    const l = this.loc(c.lane);
    if (l?.power) v += l.power(this, c);
    const ab = this.ability(c);
    if (ab.self && !this.muted(c)) {
      const k = 's' + c.u;
      if (!this.busy.has(k)) { this.busy.add(k); try { v += ab.self(this, c); } finally { this.busy.delete(k); } }
    }
    for (const src of this.board(0).concat(this.board(1))) {
      const a = this.ability(src);
      if (a.aura && src !== c && !this.muted(src)) v += a.aura(this, src, c);
    }
    return v;
  }
  total(p, i) { return this.side(p, i).reduce((s, c) => s + this.power(c), 0); }
  winning(p, i) { return this.leader(i) === p; }
  losing(p, i) { return this.leader(i) === 1 - p; }
  // sens du lieu : -1 quand le plus petit total l'emporte (les deux camps doivent y être)
  sense(i) { return this.loc(i)?.reverse && this.side(0, i).length && this.side(1, i).length ? -1 : 1; }
  leader(i) { const d = (this.total(0, i) - this.total(1, i)) * this.sense(i); return d > 0 ? 0 : d < 0 ? 1 : -1; }

  // ---- actions ----
  boost(c, n) { if (c && n) { c.mod += n; if (n < 0) this.hurt(c); } }
  // Riposte : la première fois qu'un Pokémon en jeu perd des PC
  hurt(c) { if (c.lane < 0 || c.fl.hurt) return; const ab = this.ability(c); if (ab.ko) { c.fl.hurt = 1; ab.ko(this, c); } }
  weakened() { return this.board(0).concat(this.board(1)).filter(c => c.mod < 0).length; }
  attack(c, n) {
    if (!c || c.lane < 0 || this.loc(c.lane)?.noKo || this.protected(c)) return;
    this.boost(c, -n);
    if (c.lane >= 0 && this.power(c) <= 0) this.ko(c);
  }
  hasStatus(c) { return !!(c.st.poison || c.st.burn || c.st.sleep); }
  immune(c) {
    if (c.mega || this.ability(c).immune) return true;
    return c.lane >= 0 && this.side(c.p, c.lane).some(x => this.ability(x).guard && !this.muted(x));
  }
  poison(c) { if (c && !this.immune(c) && !this.typesOf(c).some(t => t === 4 || t === 9)) c.st.poison = 1; }
  burn(c) { if (c && !c.st.burn && !this.immune(c) && !this.typesOf(c).includes(10)) { c.st.burn = 1; this.boost(c, -2); } }
  sleep(c) { if (c && !this.immune(c)) c.st.sleep = 2; }
  cure(c) { if (!c) return; if (c.st.burn) c.mod += 2; c.st = {}; }
  draw(p, n) {
    const pl = this.s.players[p], got = [];
    while (n-- > 0 && pl.deck.length && pl.hand.length < HAND_MAX) { const c = pl.deck.pop(); pl.hand.push(c); got.push(c); }
    return got;
  }
  addEnergy(p, n) { this.s.players[p].next += n; }
  cheapen(c, n) { if (c) c.disc += n; }
  remove(c) {
    if (c.lane >= 0) { const a = this.side(c.p, c.lane), i = a.indexOf(c); if (i >= 0) a.splice(i, 1); c.fl.lastLane = c.lane; }
    c.lane = -1;
  }
  toHand(c) {
    const pl = this.s.players[c.p];
    if (pl.hand.length >= HAND_MAX) return;   // main pleine : reste K.O.
    pl.ko = pl.ko.filter(x => x !== c);
    pl.hand.push(c);
    c.st = {};
  }
  place(c, p, i) {
    if (i === undefined || this.full(p, i)) return false;
    const pl = this.s.players[p];
    pl.ko = pl.ko.filter(x => x !== c);
    c.lane = i; this.side(p, i).push(c);
    return true;
  }
  protected(c) { if (this.ability(c).anchor && !this.muted(c)) return true; return c.lane >= 0 && this.side(c.p, c.lane).some(x => this.ability(x).protect && !this.muted(x)); }
  push(c) {
    if (!c || c.lane < 0 || this.protected(c)) return false;
    const to = this.pick(this.otherLanes(c.lane).filter(i => !this.full(c.p, i)));
    if (to === null) return false;
    this.remove(c); this.place(c, c.p, to);
    this.say(`💨 ${this.name(c)} est soufflé vers un autre lieu.`);
    return true;
  }
  ko(c) {
    if (!c || c.lane < 0 || this.loc(c.lane)?.noKo || this.protected(c)) return false;
    if ((c.id === 778 || c.id === 875) && !c.fl.busted) { c.fl.busted = 1; return false; }
    this.remove(c);
    this.s.koCount++;
    this.s.players[c.p].ko.push(c);
    this.say(`💥 ${this.name(c)} est K.O. !`);
    const ab = this.ability(c);
    c.st = {};
    c.mega = null;
    if (ab.ko && !c.fl.hurt) { c.fl.hurt = 1; ab.ko(this, c); }
    return true;
  }
  canPlay(p, c, i, pending = 0) {
    const l = this.loc(i);
    return this.side(p, i).length + pending < this.cap(i) && (!l?.canPlay || l.canPlay(this, c));
  }

  // Objectifs de lieu : chaque camp peut remplir chacun une seule fois.
  checkGoals() {
    for (let i = 0; i < 3; i++) {
      const goal = this.loc(i)?.goal, fl = this.s.lanes[i].fl;
      if (!goal) continue;
      for (const p of [0,1]) {
        if (fl['goal' + p] || goal.progress(this, p, i) < goal.need) continue;
        fl['goal' + p] = 1;
        this.say(`🎯 ${p ? '🔴' : '🔵'} Objectif rempli : ${this.loc(i).name} !`);
        goal.reward(this, p, i);
        this.emit('loc', {lane:i, goal:p});
      }
    }
  }

  // ---- déroulement ----
  startTurn() {
    const s = this.s;
    s.turn++;
    if (s.turn <= 3) {
      const lane = s.lanes[s.turn - 1];
      lane.open = true;
      const l = LOCS[lane.loc];
      this.say(`${l.emoji} Lieu révélé : ${l.name}.`);
      this.emit('reveal', {lane:s.turn - 1});
      if (l.reveal) { l.reveal(this, s.turn - 1); this.emit('loc', {lane:s.turn - 1}); }
    }
    s.players.forEach((pl, p) => { pl.energy = s.turn + pl.next; pl.next = 0; this.draw(p, 1); });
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
    const form = c && CARDS[c.id].megas[m.i || 0];
    if (!form) return false;
    pl.mega = true;
    this.cure(c);
    c.mega = form;
    this.say(`🧬 ${form.name} ! Méga-Évolution (+${MEGA_BONUS} PC).`);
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
    this.side(p, i).filter(x => x.id === 964).forEach(x => { x.fl.joined = 1; });
    this.place(c, p, i);
    this.say(`${p ? '🔴' : '🔵'} ${CARDS[c.id].name} arrive (${this.loc(i)?.name ?? 'lieu inconnu'}).`);
    const l = this.loc(i);
    this.emit('play', {u:c.u, p, lane:i});
    if (l?.enter) { l.enter(this, c, i); this.emit('loc', {lane:i}); }
    const ab = this.ability(c);
    if (ab.arrive && c.lane >= 0 && !this.muted(c)) { const from = c.lane; ab.arrive(this, c); this.emit('ability', {u:c.u, lane:from}); }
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
      if (ab.end && c.lane >= 0 && !this.muted(c)) { ab.end(this, c); this.emit('ability', {u:c.u, lane:c.lane}); }
    }
    for (let i = 0; i < 3; i++) if (this.loc(i)?.end) { this.loc(i).end(this, i); this.emit('loc', {lane:i}); }
    for (const c of this.board(0).concat(this.board(1))) {
      if (c.st.poison) this.boost(c, -1);
      if (c.st.sleep && !--c.st.sleep) delete c.st.sleep;
    }
    this.checkGoals();
    this.emit('tick');
    if (this.s.sim) return;              // simulation du bot : ni pioche, ni lieu révélé, ni verdict
    if (this.s.turn >= TURNS) this.finish(); else this.startTurn();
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
PT.Game = Game;
PT.HAND_MAX = HAND_MAX; PT.TURNS = TURNS; PT.MEGA_BONUS = MEGA_BONUS;
})();
