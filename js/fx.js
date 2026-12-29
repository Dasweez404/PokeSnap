// Effets : particules, textes flottants, secousses, bannières et sons synthétisés.
(() => {
'use strict';
const cv = document.querySelector('#fx'), ctx = cv.getContext('2d'), banner = document.querySelector('#banner');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let parts = [], running = false, last = 0;
const FX = {speed:1, muted:false, novib:false, low:false};

const ms = t => calm ? 1 : t / FX.speed;
const wait = t => new Promise(r => setTimeout(r, ms(t)));
const center = el => { const r = el.getBoundingClientRect(); return {x:r.left + r.width / 2, y:r.top + r.height / 2, w:r.width}; };

function resize() {
  const d = devicePixelRatio || 1;
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', resize); resize();

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000) * FX.speed; last = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => (p.t += dt) < p.life);
  for (const p of parts) {
    if (p.t < 0) continue;
    const k = p.t / p.life;
    ctx.globalAlpha = 1 - k * k;
    ctx.fillStyle = ctx.strokeStyle = p.color;
    if (p.ring) {
      ctx.lineWidth = 6 * (1 - k);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - (1 - k) ** 3), 0, 7); ctx.stroke();
      continue;
    }
    if (p.zap) { zap(p, k); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    if (typeof p.shape === 'string') SHAPES[p.shape](p.size * (1 - k * .35), k);
    else if (p.shape) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    else { ctx.beginPath(); ctx.arc(0, 0, p.size / 2 * (1 - k * .5), 0, 7); ctx.fill(); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(frame); else running = false;
}
// ---- formes des particules (tracées à l'origine, déjà tournées) ----
const path = (pts, close = true) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (close) ctx.closePath(); };
const star = (s, n, inner) => { path(Array.from({length:n * 2}, (_, i) => { const a = i * Math.PI / n, r = i % 2 ? s * inner : s; return [Math.cos(a) * r, Math.sin(a) * r]; })); ctx.fill(); };
const SHAPES = {
  flame:s => { ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .8, -s * .1, s * .45, s * .5); ctx.quadraticCurveTo(0, s, -s * .45, s * .5); ctx.quadraticCurveTo(-s * .8, -s * .1, 0, -s); ctx.fill(); },
  drop:s => { ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .9, s * .2, 0, s * .7); ctx.quadraticCurveTo(-s * .9, s * .2, 0, -s); ctx.fill(); },
  leaf:s => { ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .9, s, 0); ctx.quadraticCurveTo(0, s * .9, -s, 0); ctx.fill(); },
  bubble:s => { ctx.lineWidth = Math.max(1, s * .22); ctx.beginPath(); ctx.arc(0, 0, s * .7, 0, 7); ctx.stroke(); },
  hoop:(s, k) => { ctx.lineWidth = Math.max(1, s * .2); ctx.beginPath(); ctx.ellipse(0, 0, s * (.5 + k), s * (.3 + k * .6), 0, 0, 7); ctx.stroke(); },
  rock:s => { path([[-s * .7, -s * .2], [-s * .2, -s * .7], [s * .6, -s * .4], [s * .7, s * .3], [0, s * .7], [-s * .6, s * .4]]); ctx.fill(); },
  shard:s => { path([[0, -s], [s * .28, 0], [0, s], [-s * .28, 0]]); ctx.fill(); },
  flake:s => { ctx.lineWidth = Math.max(1, s * .2); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; path([[Math.cos(a) * s, Math.sin(a) * s], [-Math.cos(a) * s, -Math.sin(a) * s]], false); ctx.stroke(); } },
  star:s => star(s, 5, .45),
  sparkle:s => star(s * 1.2, 4, .22),
  spark:s => ctx.fillRect(-s, -s * .14, s * 2, s * .28),
  arc:s => { ctx.lineWidth = Math.max(1, s * .28); ctx.beginPath(); ctx.arc(0, 0, s, -.9, .9); ctx.stroke(); },
  swirl:s => { ctx.lineWidth = Math.max(1, s * .3); ctx.beginPath(); ctx.arc(0, 0, s * .7, 0, 4.2); ctx.stroke(); },
  wisp:s => { ctx.beginPath(); ctx.arc(0, 0, s * .55, 0, 7); ctx.fill(); ctx.globalAlpha *= .5; path([[-s * .5, 0], [0, s * 1.7], [s * .5, 0]]); ctx.fill(); },
  zed:s => { ctx.lineWidth = Math.max(2, s * .26); path([[-s * .5, -s * .5], [s * .5, -s * .5], [-s * .5, s * .5], [s * .5, s * .5]], false); ctx.stroke(); },
};
// éclair : ligne brisée qui se redessine à chaque image
function zap(p, k) {
  const {from, to} = p.zap, dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  for (const [w, c] of [[7 * (1 - k), p.color], [2.5 * (1 - k), '#fff']]) {
    ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(from.x, from.y);
    for (let i = 1; i < 8; i++) { const j = (Math.random() - .5) * 26; ctx.lineTo(from.x + dx * i / 8 + nx * j, from.y + dy * i / 8 + ny * j); }
    ctx.lineTo(to.x, to.y); ctx.stroke();
  }
}
// type -> forme, couleurs, façon de voyager
const STYLE = {
  0:{shape:'sparkle', c:['#ffd84d','#fff']}, 1:{shape:'star', c:['#fff','#d8d6b0']}, 2:{shape:'spark', c:['#ffb199','#e8453c'], straight:true},
  3:{shape:'arc', c:['#fff','#c9b8ff']}, 4:{shape:'bubble', c:['#c56ad0','#8b2f9a'], g:-120}, 5:{shape:'rock', c:['#e2bf65','#a9813a'], g:600},
  6:{shape:'rock', c:['#c9b45c','#8a7a2e'], g:600}, 7:{shape:'leaf', c:['#c4d62a','#7f8c12'], swarm:true}, 8:{shape:'wisp', c:['#a98ad9','#5b4483'], g:-160},
  9:{shape:'shard', c:['#eef2ff','#9a9ac0'], straight:true}, 10:{shape:'flame', c:['#ffd14d','#ff7a2f','#e8332b'], g:-260}, 11:{shape:'drop', c:['#bfe0ff','#4f86f0'], g:420},
  12:{shape:'leaf', c:['#9be06a','#3f9a3a'], g:90}, 13:{shape:'spark', c:['#ffe45c','#fff'], bolt:true}, 14:{shape:'hoop', c:['#ff9ec0','#f2457f']},
  15:{shape:'flake', c:['#e6fbff','#7fd4d8']}, 16:{shape:'swirl', c:['#9a7bff','#4a1fd6']}, 17:{shape:'shard', c:['#8f7a6c','#2b221f']},
  18:{shape:'sparkle', c:['#ffd3ef','#e37bb8'], g:-60},
};
const pickOf = a => a[Math.floor(Math.random() * a.length)];
function add(p) {
  if (calm || FX.low) return;
  parts.push({t:0, vx:0, vy:0, g:0, a:0, va:0, life:.6, size:6, ...p});
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}
FX.burst = (x, y, color, n = 16, o = {}) => {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, v = (o.power || 220) * (.3 + Math.random());
    add({x, y, color:Array.isArray(color) ? color[i % color.length] : color, vx:Math.cos(a) * v, vy:Math.sin(a) * v - (o.lift || 40),
      g:o.g ?? 500, size:4 + Math.random() * (o.size || 7), life:.4 + Math.random() * (o.life || .5), shape:o.shape, va:Math.random() * 14 - 7});
  }
};
FX.ring = (x, y, color, size = 60) => add({x, y, color, size, ring:true, life:.5});
// éclats aux couleurs et aux formes d'un type
function spray(at, type, n, power = 150, size = 9) {
  const s = STYLE[type] || STYLE[0];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, v = power * (.3 + Math.random());
    add({x:at.x, y:at.y, color:pickOf(s.c), shape:s.shape, size:size * (.6 + Math.random() * .8), vx:Math.cos(a) * v, vy:Math.sin(a) * v,
      g:s.g ?? 120, a:Math.random() * 6, va:Math.random() * 8 - 4, life:.35 + Math.random() * .4});
  }
}
// la carte qui agit : un halo de son type
FX.cast = (at, type) => { const s = STYLE[type] || STYLE[0]; FX.ring(at.x, at.y, s.c[0], at.w * 1.1); spray(at, type, 10, 110, 8); };
// l'effet voyage jusqu'à sa cible, à la manière du type ; résout à l'impact
FX.attack = (from, to, type) => new Promise(resolve => {
  if (calm || FX.low) return resolve();
  const s = STYLE[type] || STYLE[0];
  const land = () => { FX.ring(to.x, to.y, s.c[s.c.length - 1], to.w * .9); spray(to, type, 14, 190, 10); resolve(); };
  if (s.bolt) { add({zap:{from, to}, color:s.c[0], life:.26}); add({x:0, y:0, color:'transparent', life:0}); return setTimeout(land, ms(170)); }
  const dur = ms(s.straight ? 220 : 340), start = performance.now(), lift = s.straight ? 0 : 36 + Math.random() * 44;
  const dir = Math.atan2(to.y - from.y, to.x - from.x);
  let last = 0;
  const step = now => {
    const k = Math.max(0, Math.min(1, (now - start) / dur));
    const x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * lift;
    if (now - last > 12) {
      last = now;
      const j = s.swarm ? 26 : 6;
      add({x:x + (Math.random() - .5) * j, y:y + (Math.random() - .5) * j, color:pickOf(s.c), shape:s.shape, size:s.shape === 'hoop' ? 13 : 11,
        a:s.straight || s.shape === 'arc' ? dir : Math.random() * 6, va:s.straight ? 0 : 6, life:.24});
      add({x, y, color:s.c[0], size:9, life:.14});
    }
    if (k < 1) requestAnimationFrame(step); else land();
  };
  requestAnimationFrame(step);
});
// un statut qui s'abat sur une carte
FX.status = (x, y, w, kind) => {
  const s = {poison:{shape:'bubble', c:['#c56ad0','#8b2f9a']}, burn:{shape:'flame', c:['#ffd14d','#ff7a2f']},
    sleep:{shape:'zed', c:['#bfe0ff','#5aa7e8']}, freeze:{shape:'flake', c:['#e6fbff','#59c8d8']}}[kind];
  if (!s) return;
  for (let i = 0; i < 9; i++) add({x:x + (Math.random() - .5) * w, y:y + (Math.random() - .2) * w * .8, t:-i * .05, color:pickOf(s.c), shape:s.shape,
    size:6 + Math.random() * 8, vy:-40 - Math.random() * 50, vx:(Math.random() - .5) * 30, a:s.shape === 'zed' ? 0 : Math.random() * 6, va:s.shape === 'zed' ? 0 : 2, life:.8});
};
FX.confetti = () => {
  for (let i = 0; i < 160; i++) add({x:Math.random() * innerWidth, y:-20, t:-Math.random(), color:['#ffd84d','#e0323f','#2980ef','#3fa129','#ef70ef'][i % 5],
    vx:Math.random() * 120 - 60, vy:80 + Math.random() * 180, g:90, size:8 + Math.random() * 7, life:3, shape:1, va:Math.random() * 12 - 6});
};
// Projectile en cloche, avec traînée ; résout quand il touche sa cible.
FX.shot = (from, to, color) => new Promise(resolve => {
  if (calm || FX.low) return resolve();
  const dur = ms(300), start = performance.now(), lift = 40 + Math.random() * 40;
  const step = now => {
    const k = Math.max(0, Math.min(1, (now - start) / dur));
    const x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * lift;
    add({x, y, color, size:14, life:.22});
    add({x:x + Math.random() * 8 - 4, y:y + Math.random() * 8 - 4, color:'#fff', size:6, life:.16});
    if (k < 1) requestAnimationFrame(step); else resolve();
  };
  requestAnimationFrame(step);
});
FX.float = (x, y, text, cls = '') => {
  const el = document.createElement('div');
  el.className = 'float ' + cls; el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  document.body.append(el);
  el.animate([{transform:'translate(-50%,-50%) scale(.3)', opacity:0}, {transform:'translate(-50%,-90%) scale(1.35)', opacity:1, offset:.2},
    {transform:'translate(-50%,-110%) scale(1)', opacity:1, offset:.7}, {transform:'translate(-50%,-190%) scale(.9)', opacity:0}],
    {duration:ms(1100) || 600, easing:'ease-out'}).onfinish = () => el.remove();
};
FX.shake = (power = 6) => {
  if (calm || FX.low) return;
  document.querySelector('#app').animate([0,1,-1,.7,-.5,.2,0].map((k, i) => ({transform:`translate(${k * power}px,${(i % 2 ? 1 : -1) * k * power * .5}px)`})), {duration:ms(320)});
};
FX.flash = color => {
  if (calm || FX.low) return;
  const el = document.createElement('div');
  el.className = 'flash'; el.style.background = `radial-gradient(circle,#fff,${color} 55%,transparent 80%)`;
  document.body.append(el);
  el.animate([{opacity:0}, {opacity:.9, offset:.25}, {opacity:0}], {duration:ms(700)}).onfinish = () => el.remove();
};
FX.banner = async (title, sub = '', t = 750) => {
  banner.innerHTML = `<div><b></b><small></small></div>`;
  banner.querySelector('b').textContent = title; banner.querySelector('small').textContent = sub;
  const box = banner.firstChild;
  const anim = box.animate([{transform:'translateX(-110%) skewX(-12deg)'}, {transform:'translateX(0) skewX(0)', offset:.2},
    {transform:'translateX(3%)', offset:.8}, {transform:'translateX(110%) skewX(-12deg)'}], {duration:ms(t + 450) || 500, easing:'cubic-bezier(.3,.7,.4,1)', fill:'forwards'});
  await anim.finished.catch(() => {});
  if (banner.firstChild === box) banner.innerHTML = '';
};

// ---- sons ----
let audio;
function tone(freq, {to = freq, dur = .12, type = 'triangle', gain = .12, delay = 0} = {}) {
  if (FX.muted) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch { /* pas d'audio */ }
}
const SOUNDS = {
  tap:() => tone(640, {to:420, dur:.045, type:'sine', gain:.09}),
  swish:() => tone(240, {to:720, dur:.12, type:'sine', gain:.05}),
  pick:() => tone(520, {to:760, dur:.07}),
  drop:() => { tone(220, {to:90, dur:.16, type:'sine', gain:.25}); tone(900, {to:500, dur:.05, gain:.06}); },
  no:() => tone(160, {to:110, dur:.18, type:'square', gain:.07}),
  play:() => tone(180, {to:60, dur:.2, type:'sine', gain:.3}),
  big:() => { tone(120, {to:35, dur:.45, type:'sawtooth', gain:.2}); tone(60, {dur:.4, type:'sine', gain:.3}); },
  up:() => [0,1,2].forEach(i => tone(440 * 1.26 ** i, {dur:.09, delay:i * .05, gain:.08})),
  down:() => tone(330, {to:120, dur:.22, type:'sawtooth', gain:.09}),
  ko:() => { tone(600, {to:40, dur:.4, type:'sawtooth', gain:.14}); tone(90, {to:30, dur:.35, type:'square', gain:.12}); },
  move:() => tone(300, {to:900, dur:.2, type:'sine', gain:.08}),
  reveal:() => [392,523,659].forEach((f, i) => tone(f, {dur:.18, delay:i * .07, gain:.08})),
  turn:() => { tone(330, {dur:.1}); tone(495, {dur:.18, delay:.09}); },
  mega:() => [262,330,392,523,659,784,1047].forEach((f, i) => tone(f, {dur:.3, delay:i * .06, type:'sawtooth', gain:.07})),
  win:() => [523,659,784,1047,784,1047].forEach((f, i) => tone(f, {dur:.25, delay:i * .13, gain:.13})),
  lose:() => [392,349,311,262].forEach((f, i) => tone(f, {dur:.35, delay:i * .2, gain:.11})),
};
FX.sound = name => SOUNDS[name]?.();
FX.buzz = p => { if (!FX.novib) navigator.vibrate?.(p); };
// ---- relief : les cartes s'inclinent avec le téléphone, ou sous la souris ----
// --px et --py vont de -1 à 1 ; le CSS en tire l'inclinaison, le reflet et le décalage de l'illustration.
const root = document.documentElement, clamp = v => Math.max(-1, Math.min(1, v));
let base = null, goal = {x:0, y:0}, now = {x:0, y:0}, ticking = false, asked = false, hovered = null;
const paintTilt = (el, x, y) => { el.style.setProperty('--px', x.toFixed(3)); el.style.setProperty('--py', y.toFixed(3)); };
function follow() {
  now.x += (goal.x - now.x) * .14; now.y += (goal.y - now.y) * .14;
  paintTilt(root, now.x, now.y);
  ticking = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > .004;
  if (ticking) requestAnimationFrame(follow);
}
function orient(e) {
  if (e.gamma == null || e.beta == null || FX.gyro === false || calm) return;
  base ||= {b:e.beta, g:e.gamma};
  const g = (e.gamma - base.g) / 24, b = (e.beta - base.b) / 24, turn = ((screen.orientation?.angle ?? globalThis.orientation ?? 0) + 360) % 360;
  const [x, y] = turn === 90 ? [b, -g] : turn === 270 ? [-b, g] : turn === 180 ? [-g, -b] : [g, b];
  goal = {x:clamp(x), y:clamp(y)};
  base.b += (e.beta - base.b) * .004; base.g += (e.gamma - base.g) * .004;   // la position de repos suit la main
  root.classList.add('gyro');
  if (!ticking) { ticking = true; requestAnimationFrame(follow); }
}
addEventListener('deviceorientation', orient);
globalThis.screen?.orientation?.addEventListener?.('change', () => { base = null; });
// iOS n'envoie l'orientation qu'après une autorisation demandée sur un toucher.
addEventListener('click', () => {
  if (asked || FX.gyro === false) return;
  asked = true;
  globalThis.DeviceOrientationEvent?.requestPermission?.().catch(() => {});
}, true);
FX.setGyro = on => {
  base = null;
  if (!on) { root.classList.remove('gyro'); goal = now = {x:0, y:0}; paintTilt(root, 0, 0); } else asked = false;
};
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || calm) return;
  const card = e.target.closest?.('.card:not(.drag)') || null;
  if (hovered && hovered !== card) { hovered.style.removeProperty('--px'); hovered.style.removeProperty('--py'); }
  hovered = card;
  if (card) { const r = card.getBoundingClientRect(); paintTilt(card, clamp((e.clientX - r.left) / r.width * 2 - 1), clamp((e.clientY - r.top) / r.height * 2 - 1)); }
});

Object.assign(FX, {ms, wait, center, calm});
globalThis.FX = FX;
})();
