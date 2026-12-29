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
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    if (p.shape) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    else { ctx.beginPath(); ctx.arc(0, 0, p.size / 2 * (1 - k * .5), 0, 7); ctx.fill(); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(frame); else running = false;
}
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
  goal = {x:clamp((e.gamma - base.g) / 24), y:clamp((e.beta - base.b) / 24)};
  base.b += (e.beta - base.b) * .004; base.g += (e.gamma - base.g) * .004;   // la position de repos suit la main
  root.classList.add('gyro');
  if (!ticking) { ticking = true; requestAnimationFrame(follow); }
}
addEventListener('deviceorientation', orient);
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
