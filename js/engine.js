// Moteur : l'état est un objet JSON pur, donc facile à cloner pour le bot.
(() => {
'use strict';
const {CARDS, LOCS, A, STRONG, TOKENS} = PT;
const PLAIN = {name:'', list:[]};   // carte sans talent (ou texte effacé)
const BALL = 'ball';     // la Poké Ball du « Sac Sans Fond » est une invocation
const HAND_MAX = 7, TURNS = 6;
// Draft. Une « amélioration » est portée par une carte (`aug`) en plus de son talent ;
// un « avantage » est choisi au départ de l'aventure et vaut pour tout le camp (`perk`).
const when = w => d => A[d.key].list.some(q => q.when === w);
const any = () => true, costs = n => d => d.cost >= n;
const AUGS = {
  double:{name:'Amplification', text:'Son talent d\'Arrivée ou continu compte double.', ok:d => when('A')(d) || when('T')(d)},
  topdeck:{name:'Héritage', text:'Arrivée : gagne les PC de la carte au-dessus de ton deck.', ok:any},
  six:{name:'Cour des Grands', text:'+2 PC par carte de coût 6 dans ton deck.', ok:any},
  phenix:{name:'Phénix', text:'La première fois qu\'il est détruit, renaît sur un autre lieu avec +2 PC.', ok:any},
  festin:{name:'Festin', text:'Arrivée : détruit ton allié le plus faible et gagne +5 PC.', ok:any},
  encore:{name:'Second Service', text:'Son effet de fin de tour se répète.', ok:when('F')},
  crowd:{name:'Salle Comble', text:'+2 PC par côté de lieu complet, le tien comme celui d\'en face.', ok:any},
  fresh:{name:'Prime Fraîcheur', text:'Coûte 2 de moins pendant le tour où tu la pioches.', ok:costs(1)},
  squad:{name:'Esprit d\'Équipe', text:'+1 PC par allié sur son lieu.', ok:any},
  boomerang:{name:'Boomerang', text:'Détruit, il revient dans ta main.', ok:any},
  twice:{name:'Double Entrée', text:'Son effet d\'Arrivée se déclenche deux fois.', ok:when('A')},
  recruit:{name:'Recruteur', text:'Arrivée : pioche une carte, qui coûte 2 de moins.', ok:any},
  hunter:{name:'Chasseur', text:'Arrivée : détruit la carte adverse la moins chère.', ok:any, rare:true},
  surplus:{name:'Surcroissance', text:'Chaque fois qu\'il gagne des PC, il en gagne 1 de plus.', ok:any},
  mobile:{name:'Agile', text:'Tu peux le déplacer une fois par tour.', ok:any},
  nest:{name:'Fratrie', text:'Coûte 1 de moins par allié créé pendant la partie.', ok:costs(1)},
  rent:{name:'Dynamo', text:'Fin de tour : si tu mènes sur son lieu, +1 Énergie au tour suivant.', ok:any},
  opener:{name:'En Première Ligne', text:'Toujours dans ta main de départ.', ok:any},
  combo:{name:'Coup de Chance', text:'Joué au tour où tu le pioches : +3 Énergie au tour suivant.', ok:any},
  shift:{name:'Architecte', text:'Arrivée : remplace son lieu par un autre.', ok:any},
  dancer:{name:'Élan', text:'Chaque fois qu\'il change de lieu, +3 PC.', ok:any},
  recall:{name:'Repli Tactique', text:'Arrivée : renvoie ton allié le plus faible en main, avec -1 en coût et +3 PC.', ok:any},
  cost1:{name:'Léger', text:'Coûte 1 de moins.', ok:costs(1)},
  cost2:{name:'Poids Plume', text:'Coûte 2 de moins.', ok:costs(3), rare:true},
  pow2:{name:'Vigueur', text:'+2 PC.', ok:any},
  pow3:{name:'Colosse', text:'+3 PC.', ok:any, rare:true},
};
const PERKS = {
  petits:{name:'Petits mais Costauds', text:'Tes cartes de coût 4 ou moins coûtent 1 de moins et ont +2 PC.'},
  montee:{name:'Montée en Puissance', text:'Tes Pokémon dont les PC ont augmenté ont +2 PC de plus.'},
  nurserie:{name:'Nurserie', text:'Tes alliés créés ont +3 PC.'},
  cordee:{name:'Premier de Cordée', text:'Début de tour : la carte la plus à gauche de ta main coûte 1 de moins.'},
  vents:{name:'Vents Porteurs', text:'+2 PC à chacun de tes Pokémon qui change de lieu.'},
  cadeau:{name:'Paquet Cadeau', text:'Début de partie : une carte de coût 3 et une de coût 4 coûtent 2 de moins.'},
  duo:{name:'Duo de Choc', text:'La 2e carte que tu joues à chaque tour a +3 PC.'},
  centrale:{name:'Centrale Électrique', text:'À partir du tour 3, +1 Énergie à chaque tour.'},
  rampe:{name:'Feux de la Rampe', text:'+4 PC sur chaque lieu où tu as une carte à effet d\'Arrivée.'},
  sac:{name:'Sac Sans Fond', text:'Chaque tour, une Poké Ball gratuite : jouée sur un allié, elle fusionne avec lui et lui donne +1 PC.'},
  regime:{name:'Plein Régime', text:'Quand tu dépenses toute ton Énergie, un de tes Pokémon gagne +2 PC.'},
  rappel:{name:'Rappel sur Scène', text:'Au tour 5, relance les effets d\'Arrivée de 3 de tes Pokémon.'},
  champion:{name:'Loi du Plus Fort', text:'Fin de tour : si tu as la carte la plus puissante, ta prochaine pioche coûte 1 de moins et a +1 PC.'},
  distorsion:{name:'Monde Distorsion', text:'Au tour 5, le coût et les PC des cartes en main s\'échangent.'},
};
// Les PC ne sont pas des points de vie : ils montent et descendent (même sous zéro).
// Seuls les effets qui le disent détruisent une carte.

class Game {
  constructor(state) { this.s = state; this.busy = new Set(); }

  static create(decks, seed = Date.now()) {
    const s = {seed:seed >>> 0 || 1, turn:0, max:TURNS, uid:0, destroyed:0, over:false, winner:null, log:[], plays:[], before:[], limits:[], players:[], lanes:[]};
    const g = new Game(s);
    for (const l of g.shuffle(LOCS.map((_, i) => i)).slice(0, 3)) s.lanes.push({loc:l, open:false, fl:{}, cards:[[], []]});
    // det : détruits ; disc : défaussées ; bonus : Énergie max en plus ; horde : niveau de la Horde
    s.players = decks.map((d, p) => ({deck:g.shuffle(d.map(e => e.id ? g.make(e.id, p, e.lv, e.aug) : g.make(e, p))), hand:[], det:[], disc:[], used:[],
      lost:0, tossed:0, moves:0, energy:0, next:0, bonus:0, horde:0, full:0, idle:0, mega:false, made:0, played:0, ...(d.perk && {perk:d.perk}),
      six:d.filter(e => CARDS[e.id || e].cost === 6).length}));
    for (const pl of s.players) {
      for (const c of pl.deck) c.fl.own = 1;                       // « a commencé dans le deck »
      const rank = c => c.aug === 'opener' || g.ability(c).opener ? 2 : g.ability(c).drawAt ? 0 : 1;
      pl.deck.sort((a, b) => rank(a) - rank(b));                   // en haut du deck : dans la main de départ
      if (pl.perk === 'cadeau') for (const cost of [3, 4]) { const c = g.pick(pl.deck.filter(x => CARDS[x.id].cost === cost)); if (c) c.off += 2; }
    }
    for (const pl of s.players) for (const c of pl.deck.slice()) { const ab = g.ability(c); if (ab.start && pl.deck.includes(c)) g.as(g.name(c), () => ab.start(g, c)); }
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
  // `who` : numéro de carte ou nom d'invocation ; `lv` : PC permanents (Ligue)
  make(who, p, lv, aug) {
    const tok = typeof who === 'string' ? who : null;
    return {u:++this.s.uid, id:tok ? 0 : who, ...(tok && {tok}), p, lane:-1, mod:0, fl:{}, off:0, mega:null, ...(lv && {lv}), ...(aug && {aug})};
  }
  perk(p) { return this.s.players[p].perk; }
  // journal de la partie : texte, camp concerné (s'il y en a un), tour
  // `other` : ce que l'adversaire du camp `p` lit à la place (ce qui doit lui rester caché)
  say(t, p, other) { this.s.log.push({t, p, n:this.s.turn, ...(other && {other})}); }
  card(c) { return c.tok ? TOKENS[c.tok] : CARDS[c.id]; }
  name(c) { return c.mega ? c.mega.name : this.card(c).name; }
  typesOf(c) { return this.card(c).types; }
  // le texte peut avoir été copié (numéro ou invocation) ou effacé (0)
  key(c) { return c.ab !== undefined ? c.ab : c.tok ? 't:' + c.tok : c.id; }
  ability(c) { return A[this.key(c)] || PLAIN; }
  hasText(c) { const a = this.ability(c); return !!(a.list?.length); }
  kind(c, w) { return !!this.ability(c).list?.some(q => q.when === w); }
  // ---- coût ----
  cost(c) {
    let n = this.card(c).cost - c.off - this.discount(c);
    const ab = this.ability(c);
    if (ab.cost) n += ab.cost(this, c);
    for (const x of this.board(0).concat(this.board(1))) { const a = this.ability(x); if (a.costAura && !this.muted(x)) n += a.costAura(this, x, c); }
    for (let i = 0; i < 3; i++) { const l = this.loc(i); if (l?.cost) n += l.cost(this, c, i); }
    if (this.s.ceil?.turn >= this.s.turn) n = Math.min(n, this.s.ceil.max);
    return Math.max(0, n);
  }
  small(c) { return !c.tok && this.perk(c.p) === 'petits' && this.card(c).cost <= 4; }
  discount(c) {
    const a = c.aug;
    return (a === 'cost1' ? 1 : a === 'cost2' ? 2 : a === 'fresh' && c.fl.drawn === this.s.turn ? 2 : a === 'nest' ? this.s.players[c.p].made : 0)
      + (this.small(c) ? 1 : 0) + (c.fl.left === this.s.turn ? 1 : 0);
  }
  // fixe le coût ; le réduit (avec un plancher)
  setCost(c, n) { if (c) c.off = this.card(c).cost - this.discount(c) - n; }
  cheapen(c, n, min = 0) { if (c && n) c.off += n > 0 ? Math.max(0, Math.min(n, this.cost(c) - min)) : n; }

  // ---- ce que l'amélioration et l'avantage ajoutent, même dans la main ----
  extras(c) {
    const rows = [], add = (key, n) => n && rows.push([key, n]);
    add(AUGS[c.aug]?.name, c.aug === 'pow2' ? 2 : c.aug === 'pow3' ? 3 : c.aug === 'six' ? 2 * this.s.players[c.p].six : 0);
    if (this.small(c)) add(PERKS.petits.name, 2);
    return rows;
  }
  printed(c) { return c.base ?? this.card(c).power; }       // PC inscrits (un effet peut les refixer)
  base(c) { return this.printed(c) + (c.lv || 0) + this.extras(c).reduce((s, r) => s + r[1], 0); }
  value(c) { return c.lane >= 0 ? this.power(c) : this.base(c) + c.mod; }
  // ce qui ne vaut qu'en jeu
  inPlay(c) {
    const rows = [], perk = this.perk(c.p);
    if (c.aug === 'crowd') rows.push([AUGS.crowd.name, 2 * [0,1].reduce((s, p) => s + [0,1,2].filter(i => this.full(p, i)).length, 0)]);
    if (c.aug === 'squad') rows.push([AUGS.squad.name, this.alliesHere(c).length]);
    if (perk === 'montee' && c.mod > 0) rows.push([PERKS.montee.name, 2]);
    if (perk === 'nurserie' && c.fl.made) rows.push([PERKS.nurserie.name, 3]);
    return rows;
  }
  weakTo(c, atk) { return atk.some(a => (STRONG[a] || []).some(t => this.typesOf(c).includes(t))); }
  loc(i) { const l = this.s.lanes[i]; return l.open && !l.fl.off && !(this.s.calm >= this.s.turn) ? LOCS[l.loc] : null; }
  place_(i) { const l = this.s.lanes[i]; return l.open ? LOCS[l.loc] : null; }      // le lieu tel qu'il s'affiche
  cap(i) { return this.loc(i)?.cap ?? 4; }
  side(p, i) { return this.s.lanes[i].cards[p]; }
  here(i) { return [...this.side(0, i), ...this.side(1, i)]; }
  board(p) { return [0,1,2].flatMap(i => this.side(p, i)); }
  all() { return this.board(0).concat(this.board(1)); }
  full(p, i) { return this.side(p, i).length >= this.cap(i); }
  allies(c) { return this.board(c.p).filter(x => x !== c); }
  foes(c) { return this.board(1 - c.p); }
  alliesHere(c) { return c.lane < 0 ? [] : this.side(c.p, c.lane).filter(x => x !== c); }
  foesHere(c) { return c.lane < 0 ? [] : this.side(1 - c.p, c.lane).slice(); }
  otherLanes(i) { return [0,1,2].filter(x => x !== i); }
  freeLanes(p, not) { return [0,1,2].filter(i => i !== not && !this.full(p, i)); }
  strongest(list) { return list.reduce((b, c) => !b || this.value(c) > this.value(b) ? c : b, null); }
  weakest(list) { return list.reduce((b, c) => !b || this.value(c) < this.value(b) ? c : b, null); }
  dearest(list) { return list.reduce((b, c) => !b || this.cost(c) > this.cost(b) ? c : b, null); }
  cheapest(list) { return list.reduce((b, c) => !b || this.cost(c) < this.cost(b) ? c : b, null); }
  // « première ligne » : les deux premiers emplacements d'un camp à un lieu
  front(c) { return c.lane >= 0 && this.side(c.p, c.lane).indexOf(c) < 2; }

  // ---- puissance ----
  // un talent est éteint par le lieu ou par un effet adverse
  muted(c) {
    if (c.lane < 0) return false;
    if (c.fl.hidden || this.loc(c.lane)?.mute) return true;
    const k = 'q' + c.u;
    if (this.busy.has(k)) return false;
    this.busy.add(k);
    try { return this.side(1 - c.p, c.lane).some(x => this.ability(x).silence && !x.fl.hidden); } finally { this.busy.delete(k); }
  }
  // un effet continu est-il bloqué à ce lieu ?
  noCont(c) { return c.lane >= 0 && (!!this.loc(c.lane)?.noCont || this.side(1 - c.p, c.lane).some(x => this.ability(x).stops && !x.fl.hidden)); }
  formOf(c) {
    const d = c.tok ? null : CARDS[c.id];
    if (!d?.form || c.lane < 0 || c.mega || c.ab !== undefined) return null;
    const k = 'f' + c.u;
    if (this.busy.has(k)) return null;
    this.busy.add(k);
    try { return d.form.test(this, c) ? d.form : null; } finally { this.busy.delete(k); }
  }
  // somme des lignes d'`explain`, sans les construire
  power(c) {
    let v = this.base(c) + c.mod + (c.mega?.bonus || 0);
    if (c.lane < 0) return v;
    if (c.fl.hidden) return 0;
    const k = 'p' + c.u;
    if (this.busy.has(k)) return v;
    this.busy.add(k);
    try {
      this.bonuses(c, (why, n) => { v += n; });
    } finally { this.busy.delete(k); }
    return v;
  }
  bonuses(c, add) {
    const form = this.formOf(c);
    if (form) add('Forme ' + form.name, form.bonus);
    for (const [why, n] of this.inPlay(c)) add(why, n);
    const l = this.loc(c.lane);
    if (l?.power) add(l.name, l.power(this, c));
    const ab = this.ability(c);
    const cont = (src, why, n) => {
      if (!n) return;
      add(why, n);
      const x = this.amplifier(src);
      if (x) add(this.name(x), n);
      if (src.aug === 'double') add(AUGS.double.name, n * (x ? 2 : 1));
    };
    if (ab.self && !this.muted(c) && !this.noCont(c)) cont(c, 'Son talent', ab.self(this, c));
    for (const src of this.all()) {
      const a = this.ability(src);
      if (a.aura && src !== c && !this.muted(src) && !this.noCont(src)) cont(src, this.name(src), a.aura(this, src, c));
    }
  }
  // « amplificateur » : un autre Pokémon de son côté double les effets continus de `c`
  amplifier(c) { return c.lane < 0 ? undefined : this.side(c.p, c.lane).find(x => x !== c && this.ability(x).ampli && !this.muted(x)); }
  amp(c) { return (this.amplifier(c) ? 2 : 1) * (c.aug === 'double' ? 2 : 1); }
  // Détail des PC pour le joueur : [origine, valeur]. Même calcul que power().
  explain(c) {
    if (c.lane >= 0 && c.fl.hidden) return [['Face cachée', 0]];
    const rows = [['Base', this.printed(c)]];
    const add = (why, n) => { if (!n) return; const e = rows.find(r => r[0] === why); if (e) e[1] += n; else rows.push([why, n]); };
    add(c.p ? 'Niveau du dresseur' : 'Entraînement', c.lv);
    for (const [why, n] of this.extras(c)) add(why, n);
    add('Méga-Évolution', c.mega?.bonus || 0);
    for (const [why, n] of c.log || []) add(why === this.name(c) ? 'Son talent' : why, n);
    if (c.lane < 0) return rows;
    const k = 'p' + c.u;
    this.busy.add(k);
    try { this.bonuses(c, add); } finally { this.busy.delete(k); }
    return rows;
  }
  // « vos PC ici sont doublés » : par porteur (quadruplés s'il est lui-même amplifié)
  times(p, i) { return this.side(p, i).reduce((m, c) => this.ability(c).double && !this.muted(c) && !this.noCont(c) ? m * 2 ** this.amp(c) : m, 1); }
  // PC donnés à un lieu plutôt qu'à une carte
  spot(p, i) {
    let v = this.perk(p) === 'rampe' && this.side(p, i).some(c => !c.tok && this.kind(c, 'A')) ? 4 : 0;
    const l = this.loc(i);
    if (l?.lane) v += l.lane(this, p, i);
    for (const j of this.otherLanes(i)) { const far = this.loc(j); if (far?.spread) v += far.spread(this, p, j); }
    for (const c of this.all()) { const a = this.ability(c); if (a.lane && !this.muted(c) && !this.noCont(c)) v += a.lane(this, c, p, i) * this.amp(c); }
    return v;
  }
  own(p, i) { return this.side(p, i).reduce((s, c) => s + this.power(c), 0) * this.times(p, i); }
  total(p, i) {
    const k = 't' + p + i;
    if (this.busy.has(k)) return this.side(p, i).reduce((s, c) => s + this.base(c) + c.mod, 0);
    this.busy.add(k);
    try { return this.own(p, i) + this.spot(p, i); } finally { this.busy.delete(k); }
  }
  winning(p, i) { return this.leader(i) === p; }
  losing(p, i) { return this.leader(i) === 1 - p; }
  // sens du lieu : -1 quand le plus petit total l'emporte (les deux camps doivent y être)
  sense(i) { return this.loc(i)?.reverse && this.side(0, i).length && this.side(1, i).length ? -1 : 1; }
  leader(i) { if (this.loc(i)?.void) return -1; const d = (this.total(0, i) - this.total(1, i)) * this.sense(i); return d > 0 ? 0 : d < 0 ? 1 : -1; }
  lanesLed(p) { return [0,1,2].filter(i => this.winning(p, i)).length; }

  // ---- PC ----
  // qui agit en ce moment (carte, lieu) : sert au détail des PC
  as(why, fn) { const before = this.why; this.why = why; try { return fn(); } finally { this.why = before; } }
  // tout changement permanent passe ici : c.mod et le total de c.log restent égaux
  shift(c, n) {
    if (!n || !c) return;
    if (n > 0 && c.aug === 'surplus') n++;
    c.mod += n;
    const why = this.why || 'Effet', log = (c.log ||= []), e = log.find(x => x[0] === why);
    if (!e) log.push([why, n]); else if (!(e[1] += n)) log.splice(log.indexOf(e), 1);
  }
  // seule porte d'entrée des gains et pertes de PC
  boost(c, n) {
    if (!c || !n) return 0;
    if (n < 0 && this.sturdy(c)) return 0;
    if (n < 0 && c.lane >= 0 && (c.id === 778 || c.id === 875) && !c.fl.busted && c.ab === undefined) { c.fl.busted = 1; return 0; }
    for (const x of this.all()) { const a = this.ability(x); if (a.factor && !this.muted(x)) n = a.factor(this, x, c, n); }
    if (this.ability(c).twiceGain && n > 0) n *= 2;
    if (!n) return 0;
    this.shift(c, n);
    if (n < 0) this.hurt(c);
    else { const ab = this.ability(c); if (ab.boosted && !c.fl.boosting) { c.fl.boosting = 1; this.as(this.name(c), () => ab.boosted(this, c, n)); delete c.fl.boosting; } }
    return n;
  }
  setPower(c, n) { if (c) this.shift(c, n - this.base(c) - c.mod); }
  heal(c) { if (c) this.as('Soin', () => this.shift(c, Math.max(0, -c.mod))); }
  // une copie garde les gains et les pertes de l'original, avec leur détail
  copyStats(to, from) { if (!to || !from) return; to.mod = from.mod; if (from.log) to.log = from.log.map(e => [...e]); else delete to.log; if (from.base !== undefined) to.base = from.base; }
  sturdy(c) {
    if (c.lane < 0) return false;
    if (c.mega?.guard || this.loc(c.lane)?.safe || (this.ability(c).sturdy && !this.muted(c))) return true;
    return this.side(c.p, c.lane).some(x => this.ability(x).shield && !this.muted(x));
  }
  // Riposte : la première fois qu'un Pokémon en jeu perd des PC
  hurt(c) { if (c.lane < 0 || c.fl.hurt) return; const ab = this.ability(c); if (ab.hurt && !this.muted(c)) { c.fl.hurt = 1; this.as(this.name(c), () => ab.hurt(this, c)); } }
  weakened() { return this.all().filter(c => c.mod < 0).length; }

  // ---- protections ----
  guarded(kind, c) {
    const own = this.ability(c);
    if (own[kind] && c.lane >= 0 && !this.muted(c) && own[kind](this, c, c)) return true;
    return this.all().some(x => x !== c && this.ability(x)[kind] && !this.muted(x) && this.ability(x)[kind](this, x, c));
  }
  protected(c) {
    if (c.mega?.anchor || (this.ability(c).anchor && !this.muted(c))) return true;
    return c.lane >= 0 && this.side(c.p, c.lane).some(x => this.ability(x).protect && !this.muted(x));
  }
  indestructible(c) { return this.protected(c) || this.guarded('keep', c) || (c.lane >= 0 && !!this.loc(c.lane)?.safe) || (c.lane >= 0 && !!this.loc(c.lane)?.keep); }
  stuck(c) { return this.protected(c) || this.guarded('still', c); }

  // ---- cartes qui apparaissent ----
  // pioche ; `test` : la première carte du deck qui convient
  draw(p, n, test) {
    const pl = this.s.players[p], got = [];
    if (this.all().some(x => this.ability(x).noDraw?.(this, x, p)) || pl.hand.some(x => this.ability(x).blockDraw)) return got;
    while (n-- > 0 && pl.hand.length < HAND_MAX) {
      // « Forêt Blanche » : on pioche dans le deck d'en face
      const from = [0,1,2].some(l => this.loc(l)?.crossed) ? this.s.players[1 - p].deck : pl.deck;
      let i = from.length - 1;
      if (test) while (i >= 0 && !test(from[i])) i--;
      if (i < 0) break;
      const [c] = from.splice(i, 1);
      c.fl.drawn = this.s.turn;                       // la main de départ (tour 0) ne compte pas
      if (pl.evil && (pl.marked || 0) < (A[pl.evil].band || 6)) { c.fl.evil = 1; pl.marked = (pl.marked || 0) + 1; }
      this.hold(c, p); got.push(c);
      if (pl.blessed) { delete pl.blessed; c.off++; this.as(PERKS.champion.name, () => this.shift(c, 1)); }
      const ab = this.ability(c);
      if (ab.drawn) this.as(this.name(c), () => ab.drawn(this, c));
      for (const x of this.all()) { const a = this.ability(x); if (a.onDraw && x.p === p && !this.muted(x)) this.as(this.name(x), () => a.onDraw(this, x, c)); }
    }
    return got;
  }
  // met une carte (déjà créée) en main
  hold(c, p) { const pl = this.s.players[p]; c.p = p; c.lane = -1; pl.hand.push(c); return c; }
  // crée une carte dans une main : elle n'a pas commencé dans le deck
  give(p, who, mods) {
    const pl = this.s.players[p];
    if (who === null || who === undefined || pl.hand.length >= HAND_MAX) return null;
    const c = this.hold(this.make(who, p), p);
    c.fl.made = 1; pl.made++;
    if (mods) this.mold(c, mods);
    this.received(c);
    return c;
  }
  // une carte arrive en main sans venir du deck
  received(c) { for (const x of this.all()) { const a = this.ability(x); if (a.onGet && x.p === c.p && !this.muted(x)) this.as(this.name(x), () => a.onGet(this, x, c)); } }
  mold(c, {cost, power, plus, less, ab}) {
    if (cost !== undefined) this.setCost(c, cost);
    if (less) this.cheapen(c, less);
    if (power !== undefined) this.setPower(c, power);
    if (plus) this.boost(c, plus);
    if (ab !== undefined) c.ab = ab;
    return c;
  }
  // glisse une carte dans un deck, au hasard
  shuffleIn(p, who, mods) {
    const pl = this.s.players[p], c = typeof who === 'object' ? who : this.make(who, p);
    if (typeof who !== 'object') { c.fl.made = 1; this.s.players[p].made++; } else this.remove(c);
    c.p = p; c.lane = -1;
    if (mods) this.mold(c, mods);
    pl.deck.splice(Math.floor(this.rand() * (pl.deck.length + 1)), 0, c);
    return c;
  }
  // carte au hasard de la collection
  anyId(test) { return this.pick(Object.keys(CARDS).map(Number).filter(id => test(CARDS[id]))); }
  // la carte au-dessus du deck entre en jeu à côté de `src`, avec son effet d'Arrivée
  fromDeck(src) {
    const pl = this.s.players[src.p];
    if (src.lane < 0 || !pl.deck.length) return null;
    const x = this.summon(src.p, pl.deck[pl.deck.length - 1], src.lane);
    if (x && !this.ability(x).copycat) this.arrive(x);
    return x;
  }
  // bonus en attente pour la prochaine carte jouée
  prepare(p, what) { (this.s.players[p].prep ||= []).push({...what, why:this.why}); }
  addEnergy(p, n) { this.s.players[p].next += n; }
  energyNow(p, n) { const pl = this.s.players[p]; pl.energy = Math.max(0, pl.energy + n); }
  addMax(p, n) { this.s.players[p].bonus += n; }
  limit(p, turn, max) { this.s.limits.push({p, turn, max}); }
  maxPlays(p) {
    let max = 99;
    for (const l of this.s.limits) if (l.turn === this.s.turn && (l.p === p || l.p < 0)) max = Math.min(max, l.max);
    for (const x of this.all()) { const a = this.ability(x); if (a.maxPlays && !this.muted(x)) max = Math.min(max, a.maxPlays(this, x, p)); }
    return max;
  }

  // ---- déplacements ----
  remove(c) {
    if (c.lane >= 0) { const a = this.side(c.p, c.lane), i = a.indexOf(c); if (i >= 0) a.splice(i, 1); c.fl.lastLane = c.lane; }
    else { const pl = this.s.players[c.p]; for (const k of ['hand', 'deck', 'det', 'disc']) { const i = pl[k].indexOf(c); if (i >= 0) pl[k].splice(i, 1); } }
    c.lane = -1;
  }
  place(c, p, i) {
    if (i === undefined || i === null || this.full(p, i) || this.loc(i)?.closed?.(this, c)) return false;
    this.remove(c);
    c.p = p; c.lane = i; this.side(p, i).push(c);
    return true;
  }
  // une carte entre en jeu sans être jouée (ni effet d'Arrivée, ni Renfort)
  summon(p, who, lane, mods) {
    if (lane === null || lane === undefined || this.full(p, lane) || who === null || who === undefined) return null;
    if (this.all().some(x => this.ability(x).noSummon?.(this, x, lane))) return null;
    const x = typeof who === 'object' ? who : this.make(who, p);
    const fresh = typeof who !== 'object';
    if (!this.place(x, p, lane)) return null;
    if (fresh) { x.fl.made = 1; this.s.players[p].made++; }
    if (mods) this.mold(x, mods);
    this.say(`${this.name(x)} entre en jeu.`, p);
    this.landed(x, lane);
    return x;
  }
  // toute carte qui se retrouve sur un lieu autrement qu'en étant jouée
  landed(c, i, from) { const l = this.loc(i); if (l?.landed) this.as(l.name, () => l.landed(this, c, i, from)); }
  move(c, to, free) {
    if (!c || c.lane < 0 || c.lane === to || !(to >= 0 && to <= 2) || this.full(c.p, to) || (!free && this.stuck(c))) return false;
    const from = c.lane;
    this.remove(c); c.lane = to; this.side(c.p, to).push(c);
    this.s.players[c.p].moves++;
    this.s.lastMoved = this.s.turn;
    c.fl.movedAt = this.s.turn;
    if (c.aug === 'dancer') this.as(AUGS.dancer.name, () => this.boost(c, 3));
    if (this.perk(c.p) === 'vents') this.as(PERKS.vents.name, () => this.boost(c, 2));
    const ab = this.ability(c);
    if (ab.moved && !this.muted(c)) this.as(this.name(c), () => ab.moved(this, c, from));
    for (const x of this.all()) { const a = this.ability(x); if (x !== c && a.seen && !this.muted(x)) this.as(this.name(x), () => a.seen(this, x, c, from)); }
    if (c.lane === to) this.landed(c, to, from);
    return true;
  }
  push(c) {
    if (!c || c.lane < 0 || this.stuck(c)) return false;
    const to = this.pick(this.freeLanes(c.p, c.lane));
    if (to === null) return false;
    this.say(`${this.name(c)} change de lieu.`, c.p);
    return this.move(c, to);
  }
  // change de camp
  defect(c, lane) {
    if (!c || c.lane < 0 || this.stuck(c)) return false;
    const to = 1 - c.p;
    lane ??= c.lane;
    if (this.full(to, lane)) lane = this.pick(this.freeLanes(to, lane));
    if (lane === null) return false;
    this.remove(c); c.p = to; c.lane = lane; this.side(to, lane).push(c);
    this.say(`${this.name(c)} change de camp.`, to);
    return true;
  }
  // retour en main
  bounce(c) {
    if (!c || this.s.players[c.p].hand.length >= HAND_MAX || this.stuck(c)) return false;
    this.remove(c);
    this.hold(c, c.p);
    const ab = this.ability(c);
    if (ab.returned) this.as(this.name(c), () => ab.returned(this, c));
    this.received(c);
    return true;
  }
  // `into` absorbe les PC de `c`, qui disparaît
  absorb(into, c) { if (!into || !c || into === c) return false; const n = Math.max(0, this.value(c)); this.remove(c); this.boost(into, n); return true; }
  // `c` devient une autre carte (même emplacement)
  become(c, who) {
    if (!c) return null;
    if (typeof who === 'string') { c.tok = who; c.id = 0; } else { c.id = who; delete c.tok; }
    c.mod = 0; delete c.log; delete c.ab; delete c.base; c.off = 0; c.mega = null;
    return c;
  }
  copyText(c, from) { if (c && from) c.ab = this.key(from); }
  erase(c) { if (c) c.ab = 0; }

  destroy(c) {
    if (!c || c.lane < 0 || this.indestructible(c)) return false;
    const ab = this.ability(c), quiet = this.muted(c), i = c.lane;
    this.remove(c);
    this.s.destroyed++;
    const pl = this.s.players[c.p];
    pl.lost++;
    pl.det.push(c);
    c.fl.diedAt = this.s.turn;
    (this.s.lanes[i].fl.dead ||= []).push(c.p);
    this.say(`${this.name(c)} est détruit.`, c.p);
    c.mega = null;
    if (ab.destroyed && !quiet) this.as(this.name(c), () => ab.destroyed(this, c, i));
    this.mourn(c, 'destroy', i);
    if (pl.det.includes(c)) this.survive(c, i);
    return true;
  }
  // les autres cartes réagissent à une destruction ou à une défausse
  mourn(c, how, lane) {
    for (const x of this.all()) { const a = this.ability(x); if (x !== c && a.onLoss && !this.muted(x)) this.as(this.name(x), () => a.onLoss(this, x, c, how, lane)); }
    for (const pl of this.s.players) for (const x of pl.hand.concat(pl.deck)) { const a = this.ability(x); if (x !== c && a.watch) this.as(this.name(x), () => a.watch(this, x, c, how, lane)); }
  }
  survive(c, from) {
    const pl = this.s.players[c.p];
    if (c.aug === 'phenix' && !c.fl.reborn) {
      const to = this.pick(this.freeLanes(c.p, from));
      if (to === null || !this.place(c, c.p, to)) return;
      c.fl.reborn = 1;
      this.as(AUGS.phenix.name, () => this.shift(c, 2));
      this.say(`${this.name(c)} renaît.`, c.p);
    } else if (c.aug === 'boomerang' && pl.hand.length < HAND_MAX) {
      pl.det = pl.det.filter(x => x !== c);
      this.hold(c, c.p);
      this.say(`${this.name(c)} revient en main.`, c.p);
    }
  }
  discard(c) {
    if (!c) return false;
    const pl = this.s.players[c.p], i = pl.hand.indexOf(c);
    if (i < 0 || this.guarded('hoard', c)) return false;
    pl.hand.splice(i, 1);
    pl.tossed++;
    pl.disc.push(c);
    this.say(`${this.name(c)} est défaussé.`, c.p);
    const ab = this.ability(c);
    if (ab.discarded) this.as(this.name(c), () => ab.discarded(this, c));
    this.mourn(c, 'discard', -1);
    return true;
  }

  // ---- lieux ----
  // remplace le lieu d'un emplacement (au hasard, ou celui qu'on nomme)
  changePlace(i, name) {
    const s = this.s, most = Math.max(this.side(0, i).length, this.side(1, i).length), used = s.lanes.map(l => l.loc);
    const to = name !== undefined ? LOCS.findIndex(l => l.name === name)
      : this.pick(LOCS.map((_, k) => k).filter(k => !used.includes(k) && (LOCS[k].cap ?? 4) >= most));
    if (to === null || to < 0) return false;
    const lane = s.lanes[i];
    lane.loc = to; lane.fl = {};
    if (!lane.open) return true;
    this.say(`Le lieu change : ${LOCS[to].name}.`);
    this.emit('reveal', {lane:i});
    if (LOCS[to].reveal) this.as(LOCS[to].name, () => LOCS[to].reveal(this, i));
    this.duration();
    return true;
  }
  rebuild(i) { return this.changePlace(i); }
  // toujours TURNS tours, sauf si un lieu présent sur la table dit le contraire
  duration() {
    const said = this.s.lanes.filter(l => l.open).map(l => LOCS[l.loc].turns).filter(n => n && (n > TURNS || this.s.turn <= n));
    this.s.max = said.length ? (said.some(n => n < TURNS) ? Math.min(...said) : Math.max(...said)) : TURNS;
  }

  // ---- jouer ----
  canPlay(p, c, i, pending = 0, total = 0) {
    const l = this.loc(i);
    if (c?.tok === 'ball') return this.side(p, i).length + pending > 0;        // il lui faut un allié à rejoindre
    if (c && this.s.plays.filter(q => q.p === p).length + total >= this.maxPlays(p)) return false;
    const free = c && this.ability(c).free;
    if (!(c && this.ability(c).skill) && this.side(p, i).length + pending >= this.cap(i)) return false;
    if (!c) return true;
    if (free || this.board(p).some(x => this.ability(x).anywhere && !this.muted(x))) return true;
    const ab = this.ability(c);
    if (l?.canPlay && !l.canPlay(this, c, i, p)) return false;
    if (this.otherLanes(i).some(j => this.loc(j)?.only?.(this) && !this.full(p, j))) return false;
    if (ab.can && !ab.can(this, c, i)) return false;
    const fl = this.s.lanes[i].fl;
    if (fl.flood && this.s.turn > fl.flood) return false;
    for (const x of this.all()) { const a = this.ability(x); if (a.forbid && !this.muted(x) && a.forbid(this, x, c, i, p)) return false; }
    return !(this.card(c).cost <= 2 && this.side(1 - p, i).some(x => this.ability(x).barrier && !this.muted(x)));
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
    for (const c of this.all()) {
      const ab = this.ability(c);
      if (!ab.ready || c.fl.done || c.lane < 0 || this.muted(c) || !ab.ready(this, c)) continue;
      c.fl.done = 1;
      this.trigger(c, ab.goal, 'O');
    }
  }
  // lance un talent et signale à l'interface qui agit
  trigger(c, fn, when, x) {
    const lane = c.lane;
    this.say(`${this.name(c)} active son talent.`, c.p);
    this.as(this.name(c), () => fn(this, c, x));
    this.emit('ability', {u:c.u, lane, when});
  }
  // l'effet d'Arrivée d'une carte, avec tout ce qui peut le doubler ou l'empêcher
  arrive(c) {
    const ab = this.ability(c), i = c.lane;
    if (!ab.arrive || i < 0 || (this.depth || 0) > 3 || this.muted(c) || this.loc(i)?.noArrive || this.all().some(x => this.ability(x).noArrive?.(this, x, c))) return;
    const twice = c.aug === 'twice' || c.aug === 'double' || this.loc(i)?.twice || this.side(c.p, i).some(x => x !== c && this.ability(x).echo && !this.muted(x))
      || this.board(c.p).some(x => x !== c && this.ability(x).echoes?.(this, x, c));
    this.depth = (this.depth || 0) + 1;
    try {
      this.trigger(c, ab.arrive, 'A');
      if (twice && c.lane >= 0 && !this.muted(c)) this.trigger(c, this.ability(c).arrive || ab.arrive, 'A');
    } finally { this.depth--; }
  }

  // ---- déroulement ----
  startTurn() {
    const s = this.s;
    s.turn++;
    s.before = s.plays; s.plays = [];
    s.limits = s.limits.filter(l => l.turn >= s.turn);
    if (s.turn <= 3) {
      const lane = s.lanes[s.turn - 1];
      lane.open = true;
      const l = LOCS[lane.loc];
      this.say(`Lieu révélé : ${l.name}.`);
      this.emit('reveal', {lane:s.turn - 1});
      if (l.reveal) { this.as(l.name, () => l.reveal(this, s.turn - 1)); this.emit('loc', {lane:s.turn - 1}); }
    }
    this.duration();
    s.players.forEach((pl, p) => {
      pl.unspentLast = pl.unspent || 0;
      pl.energy = Math.max(0, s.turn + pl.next + pl.bonus + (pl.perk === 'centrale' && s.turn >= 3 ? 1 : 0) + (pl.dragon && s.turn >= 3 ? 1 : 0)); pl.next = 0; pl.played = 0;
      for (const c of pl.deck.slice()) if (this.ability(c).drawAt === s.turn) { pl.deck.splice(pl.deck.indexOf(c), 1); pl.deck.push(c); }
      for (const c of this.draw(p, 1)) this.say(`Vous piochez ${this.name(c)}.`, p, 'L\'adversaire pioche une carte.');
      if (pl.perk === 'distorsion' && s.turn === 5) for (const c of pl.hand) this.twist(c);
      if (pl.perk === 'cordee' && pl.hand[0]) pl.hand[0].fl.left = s.turn;
      if (pl.perk === 'sac' && pl.hand.length < HAND_MAX && !pl.hand.some(c => c.tok === 'ball')) this.hold(this.make('ball', p), p);
    });
    for (let i = 0; i < 3; i++) if (this.loc(i)?.turn) this.as(this.loc(i).name, () => this.loc(i).turn(this, i));
    for (const c of this.all()) { const ab = this.ability(c); if (ab.turn && c.lane >= 0 && !this.muted(c)) this.trigger(c, ab.turn, 'F'); }
    for (const pl of s.players) for (const c of pl.hand.slice()) { const ab = this.ability(c); if (ab.heldTurn && pl.hand.includes(c)) this.as(this.name(c), () => ab.heldTurn(this, c)); }
    this.emit('turn', {turn:s.turn});
  }
  // le coût devient les PC, les PC deviennent le coût
  twist(c) {
    const cost = this.cost(c), power = Math.max(0, this.base(c) + c.mod);
    this.setCost(c, power);
    this.as(PERKS.distorsion.name, () => this.shift(c, cost - this.base(c) - c.mod - (c.aug === 'surplus' && cost > this.base(c) + c.mod ? 1 : 0)));
  }
  order() {
    let lanes = 0, pts = 0;
    for (let i = 0; i < 3; i++) { lanes += Math.sign(this.total(0, i) - this.total(1, i)); pts += this.total(0, i) - this.total(1, i); }
    const d = lanes || pts;
    const first = d > 0 ? 0 : d < 0 ? 1 : this.rand() < .5 ? 0 : 1;
    const late = p => this.board(p).some(x => this.ability(x).last && !this.muted(x));
    return late(first) && !late(1 - first) ? [1 - first, first] : [first, 1 - first];
  }
  // plan = {plays:[{u,lane}], mega:{u,i}|null, moves:[{u,lane}], acts:[u]}
  megaAllowed() { return ![0,1,2].some(i => this.loc(i)?.noMega?.(this)); }
  megaEvolve(p, m) {
    const pl = this.s.players[p];
    const c = m && !pl.mega && this.megaAllowed() && this.board(p).find(x => x.u === m.u);
    const form = c && this.card(c).megas[m.i || 0];
    if (!form) return false;
    pl.mega = true;
    this.s.megaTurn = this.s.turn;
    c.mega = form;
    this.say(`${form.name} ! Méga-Évolution, +${form.bonus} PC. ${form.text}`, p);
    this.emit('mega', {u:c.u, lane:c.lane});
    const run = MEGA_FX[form.fx].run;
    if (run) this.as(form.name, () => run(this, c));
    return true;
  }
  playCard(p, u, i) {
    const pl = this.s.players[p], c = pl.hand.find(x => x.u === u);
    if (!c) return false;
    const cost = this.cost(c);
    if (cost > pl.energy || !this.canPlay(p, c, i)) return false;
    const ab = this.ability(c);
    pl.energy -= cost;
    pl.hand.splice(pl.hand.indexOf(c), 1);
    if (c.tok === 'ball') return this.merge(c, i);
    const fresh = c.fl.drawn === this.s.turn;
    pl.played++;
    if (fresh) pl.quick = (pl.quick || 0) + 1;
    const record = {u:c.u, p, lane:i, id:c.id, cost, ...(c.tok && {tok:c.tok}), w:(ab.list || []).map(q => q.when).join('')};
    if (ab.skill) {                                     // Compétence : elle agit puis disparaît
      c.lane = -1; pl.used.push(c);
      this.s.plays.push(record);
      this.say(`${this.name(c)} est utilisé : ${this.loc(i)?.name ?? 'lieu caché'}.`, p);
      this.emit('skill', {u:c.u, p, lane:i, ref:c.tok || c.id});
      this.as(this.name(c), () => ab.skill(this, c, i));
      this.emit('tick');
      this.reactions(c, i);
      this.checkGoals();
      return true;
    }
    c.lane = i; this.side(p, i).push(c);
    c.fl.born = this.s.turn;
    this.s.plays.push(record);
    const waiting = pl.prep || [];       // ce que les cartes précédentes lui ont préparé
    delete pl.prep;
    for (const w of waiting) if (w.n) this.as(w.why, () => this.boost(c, w.n));
    this.say(`${this.name(c)} arrive : ${this.loc(i)?.name ?? 'lieu caché'}.`, p);
    if (pl.played === 2 && pl.perk === 'duo') this.as(PERKS.duo.name, () => this.boost(c, 3));
    if (fresh && c.aug === 'combo') this.addEnergy(p, 3);
    const l = this.loc(i);
    this.emit('play', {u:c.u, p, lane:i});
    if (ab.hidden || l?.hidden || this.board(p).some(x => x !== c && this.ability(x).veils?.(this, x, c)) || this.s.veil === this.s.turn) { c.fl.hidden = 1; this.emit('tick'); }
    if (l?.enter) { this.as(l.name, () => l.enter(this, c, i)); this.emit('loc', {lane:i}); }
    for (const j of this.otherLanes(i)) { const far = this.loc(j); if (far?.afar && c.lane === i) this.as(far.name, () => far.afar(this, c, j, i)); }
    if (c.lane >= 0 && !c.fl.hidden) this.arrive(c);
    if (c.aug && c.lane >= 0 && !this.muted(c)) this.arrival(c);
    for (const w of waiting) {                           // ce qui attendait la prochaine carte, après son effet
      if (w.x2 && c.lane >= 0) { this.as(w.why, () => this.boost(c, Math.max(0, this.power(c)))); this.emit('ability', {u:c.u, lane:c.lane, when:'A', label:'PC doublés !'}); }
      if (w.then && c.lane >= 0 && A[w.then]?.next) this.as(w.why, () => A[w.then].next(this, c, w));
    }
    this.reactions(c, i);
    this.corrupt(c);
    this.checkGoals();
    return true;
  }
  // les « maléfiques » : les premières cartes piochées (6, ou ability.band) fusionnent une fois toutes en jeu
  corrupt(c) {
    const pl = this.s.players[c.p];
    if (!pl.evil || !c.fl.evil || c.lane < 0) return;
    const band = this.board(c.p).filter(x => x.fl.evil);
    if (band.length < (A[pl.evil].band || 6)) return;
    const sum = band.reduce((s, x) => s + Math.max(0, this.value(x)), 0);
    for (const x of band) if (x !== c) this.remove(x);
    delete pl.evil;
    this.become(c, 'Fusion Kyurem');
    this.setPower(c, sum);
    this.say('Les maléfiques fusionnent !', c.p);
  }
  // Renfort, Embuscade et tout ce qui réagit à une carte jouée
  reactions(c, i) {
    for (const [side, hook, when] of [[c.p, 'ally', 'P'], [1 - c.p, 'foe', 'E']]) {
      for (const x of c.lane === i ? this.side(side, i).slice() : []) {
        const a = this.ability(x);
        if (x !== c && a[hook] && x.lane === i && !this.muted(x)) this.trigger(x, a[hook], when, c);
      }
    }
    for (const x of this.all()) {
      const a = this.ability(x);
      if (x !== c && a.played && x.lane >= 0 && !this.muted(x)) this.as(this.name(x), () => a.played(this, x, c, i));
    }
    for (const pl of this.s.players) for (const x of pl.hand.slice()) { const a = this.ability(x); if (a.heldPlayed) this.as(this.name(x), () => a.heldPlayed(this, x, c, i)); }
  }
  // les améliorations qui agissent à l'arrivée
  arrival(c) {
    const p = c.p, pl = this.s.players[p], lane = c.lane;
    const run = {
      topdeck:() => { const top = pl.deck[pl.deck.length - 1]; return top && this.boost(c, Math.max(0, this.base(top) + top.mod)); },
      festin:() => { const prey = this.weakest(this.allies(c)); return prey && this.destroy(prey) && this.boost(c, 5); },
      recruit:() => { const [x] = this.draw(p, 1); if (x) x.off += 2; return x; },
      hunter:() => this.destroy(this.cheapest(this.foes(c))),
      recall:() => { const x = this.weakest(this.allies(c)); if (!x || x.tok || !this.bounce(x)) return false; x.off++; this.shift(x, 3); return true; },
      shift:() => this.changePlace(lane),
    }[c.aug];
    if (!run) return;
    this.as(AUGS[c.aug].name, run) && this.emit('ability', {u:c.u, lane:c.lane, when:'A', label:AUGS[c.aug].name});
  }
  merge(ball, i) {
    const x = this.side(ball.p, i).at(-1);
    this.as(PERKS.sac.name, () => this.boost(x, 1));
    this.say(`La Poké Ball fusionne avec ${this.name(x)}.`, ball.p);
    this.emit('ability', {u:x.u, lane:i, when:'A', label:'Fusion !'});
    return true;
  }
  // ---- déplacements et activations choisis par le joueur ----
  canMove(c, to) {
    if (!c || c.lane < 0 || c.lane === to || this.full(c.p, to) || this.stuck(c)) return false;
    const m = Math.max(c.mega?.move || 0, this.muted(c) ? 0 : this.ability(c).move || 0);
    return c.aug === 'mobile' || m === 99 || (m > (c.fl.stepped || 0)) || c.fl.free === this.s.turn || this.loc(to)?.open?.(this, c) || this.s.lanes[to].fl.gate === this.s.turn
      || this.all().some(x => this.ability(x).lets?.(this, x, c, to) && !this.muted(x));
  }
  canActivate(c) { return !!(c && c.lane >= 0 && this.ability(c).activate && !c.fl.act && !this.muted(c)); }
  activate(c) {
    if (!this.canActivate(c)) return false;
    c.fl.act = 1;
    this.trigger(c, this.ability(c).activate, 'K');
    this.checkGoals();
    return true;
  }
  endTurn(plans, order = this.order()) {
    if (this.s.over) return;
    for (const p of order) {
      const plan = plans[p] || {};
      for (const u of plan.acts || []) this.activate(this.board(p).find(x => x.u === u));
      for (const m of plan.moves || []) {
        const c = this.board(p).find(x => x.u === m.u);
        if (c && this.canMove(c, m.lane)) { c.fl.stepped = (c.fl.stepped || 0) + 1; this.say(`${this.name(c)} change de lieu.`, p); this.move(c, m.lane); this.emit('tick'); }
      }
      for (const m of plan.plays || []) this.playCard(p, m.u, m.lane);
      this.megaEvolve(p, plan.mega);
    }
    const s = this.s;
    for (const p of order) {
      const pl = s.players[p];
      if (pl.perk === 'regime' && pl.played && !pl.energy) {
        const x = this.pick(this.board(p));
        if (x) { this.as(PERKS.regime.name, () => this.boost(x, 2)); this.emit('ability', {u:x.u, lane:x.lane, when:'F', label:PERKS.regime.name}); }
      }
      if (pl.perk === 'rappel' && s.turn === 5) {
        const again = this.shuffle(this.board(p).filter(c => this.ability(c).arrive && !this.ability(c).copycat)).slice(0, 3);
        for (const c of again) if (c.lane >= 0 && !this.muted(c)) this.trigger(c, this.ability(c).arrive, 'A');
      }
      pl.unspent = pl.energy;
      if (pl.energy) { pl.idle++; pl.wasted = (pl.wasted || 0) + 1; } else { pl.full++; pl.idle = 0; }
      if (pl.played >= 2) pl.doubles = (pl.doubles || 0) + 1;
    }
    // ce qui attend la fin du tour de pose, puis les effets de fin de tour
    for (const p of order) for (const c of this.board(p).slice()) { const ab = this.ability(c); if (ab.after && c.fl.born === s.turn && c.lane >= 0 && !this.muted(c)) this.trigger(c, ab.after, 'A'); }
    for (const p of order) for (const c of this.board(p).slice()) {
      const ab = this.ability(c);
      if (!ab.end || c.lane < 0 || this.muted(c)) continue;
      this.trigger(c, ab.end, 'F');
      if ((c.aug === 'encore' || this.board(p).some(x => this.ability(x).encore?.(this, x))) && c.lane >= 0 && !this.muted(c)) this.trigger(c, ab.end, 'F');
    }
    for (const p of order) for (const c of s.players[p].hand.slice()) { const ab = this.ability(c); if (ab.hand && s.players[p].hand.includes(c)) this.as(this.name(c), () => ab.hand(this, c)); }
    for (let i = 0; i < 3; i++) if (this.loc(i)?.end) { this.as(this.loc(i).name, () => this.loc(i).end(this, i)); this.emit('loc', {lane:i}); }
    this.checkGoals();
    for (const p of order) {
      for (const c of this.board(p)) if (c.aug === 'rent' && this.winning(p, c.lane)) this.addEnergy(p, 1);
      const best = side => Math.max(-Infinity, ...this.board(side).map(c => this.power(c)));
      if (this.perk(p) === 'champion' && best(p) > best(1 - p)) s.players[p].blessed = 1;
    }
    for (let i = 0; i < 3; i++) { const fl = s.lanes[i].fl, w = this.leader(i); fl.won = [0,1].map(p => w === p ? (fl.won?.[p] || 0) + 1 : 0); }
    this.duration();
    const last = s.turn >= s.max;
    if (last) {
      // les cartes face cachée se dévoilent
      for (const p of order) for (const c of this.board(p).slice()) if (c.fl.hidden) { delete c.fl.hidden; this.say(`${this.name(c)} se dévoile.`, p); this.arrive(c); this.emit('tick'); }
      for (const p of order) for (const c of this.board(p).slice()) {
        const ab = this.ability(c);
        if (ab.final && c.lane >= 0 && !this.muted(c)) this.trigger(c, ab.final, 'Z');
      }
      for (const p of order) for (const c of s.players[p].deck.concat(s.players[p].hand)) if (this.ability(c).leap) this.as(this.name(c), () => this.ability(c).leap(this, c));
    }
    this.emit('tick');
    if (s.sim) return;              // simulation du bot : ni pioche, ni lieu révélé, ni verdict
    if (last) this.finish(); else this.startTurn();
  }
  finish() {
    const s = this.s;
    let won = [0, 0], pts = [0, 0];
    for (let i = 0; i < 3; i++) {
      const w = this.leader(i);
      if (w >= 0) won[w]++;
      if (!this.loc(i)?.void) { pts[0] += this.total(0, i); pts[1] += this.total(1, i); }
    }
    s.over = true;
    s.winner = won[0] !== won[1] ? +(won[1] > won[0]) : pts[0] !== pts[1] ? +(pts[1] > pts[0]) : -1;
    this.emit('end');
  }
}
// l'objet des jeux qui représente chacun, et sa couleur
const dress = (set, list) => list.trim().split(/\s+/).forEach(x => { const [key, item, color] = x.split(':'); Object.assign(set[key], {item, color:'#' + color}); });
dress(AUGS, `double:life-orb:d6453d topdeck:exp-share:3f8fd8 six:master-ball:7a4fd6 phenix:sacred-ash:ee7a1f festin:leftovers:c2562f
  encore:metronome:5a6ac8 crowd:amulet-coin:c9971c fresh:oran-berry:3567c9 squad:friend-ball:2f9e5b boomerang:escape-rope:a9762f
  twice:choice-specs:4a63c9 recruit:dowsing-machine:2b8fa3 hunter:razor-claw:5b4a78 surplus:protein:d2477a mobile:bicycle:2f8fd0
  nest:oval-stone:8a8f99 rent:nugget:d19a13 opener:quick-ball:1d8ec2 combo:lucky-punch:e0567a shift:town-map:4c9a55 dancer:swift-wing:5f8fe0
  recall:heal-ball:d85a9a cost1:float-stone:7c93a8 cost2:air-balloon:d94b5c pow2:muscle-band:c98a1b pow3:macho-brace:a8541f`);
dress(PERKS, `petits:eviolite:7a4fd6 montee:rare-candy:3f7fe0 nurserie:lucky-egg:d99a2b cordee:quick-claw:c2562f vents:pretty-wing:4aa3c9
  cadeau:cherish-ball:d6453d duo:destiny-knot:d2477a centrale:thunder-stone:c9a014 rampe:shiny-stone:1fa78b sac:poke-ball:e33444
  regime:x-attack:e0662a rappel:poke-flute:4c9a55 champion:kings-rock:c9971c distorsion:griseous-orb:5b4a78`);

PT.Game = Game; PT.AUGS = AUGS; PT.PERKS = PERKS; PT.BALL = BALL;
PT.itemIcon = a => a ? `<img class="item" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${a.item}.png" alt="" draggable="false" onerror="this.style.visibility='hidden'">` : '';
PT.HAND_MAX = HAND_MAX; PT.TURNS = TURNS; 
})();
