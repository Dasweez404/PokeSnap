'use strict';
// Juice : transitions d'écran, retour au toucher, entrées en scène. Purement visuel, ne touche jamais à la partie.
const Juice = (() => {
  const SPRING = 'cubic-bezier(.2,1.4,.4,1)', OUT = 'cubic-bezier(.2,.8,.2,1)';
  const ORDER = {home:0, deck:1, league:2, options:3, rules:4};
  const still = () => FX.calm || FX.low;
  const play = (n, frames, o) => n?.animate(frames, {fill:'backwards', easing:OUT, ...o, duration:FX.ms(o.duration), delay:FX.ms(o.delay || 0)});
  // les éléments arrivent l'un après l'autre ; `translate` et `scale` laissent les `transform` du CSS tranquilles
  const cascade = (nodes, {y = 22, x = 0, step = 45, delay = 0, max = 16} = {}) => {
    if (still()) return;
    [...nodes].slice(0, max).forEach((n, i) => play(n, [{opacity:0, translate:`${x}px ${y}px`, scale:'.96'}, {opacity:1, translate:'0px 0px', scale:'1'}],
      {duration:380, delay:delay + i * step, easing:SPRING}));
  };

  // ---------- changement d'écran : l'ancien glisse dehors, le nouveau arrive du bon côté ----------
  let tab = 'home';
  const kind = root => root.firstElementChild?.className.split(' ')[0] || '';
  function swap(app, html, leaving) {
    const before = kind(app), next = document.body.dataset.tab || 'home';
    const dir = (ORDER[next] ?? 9) >= (ORDER[tab] ?? 9) ? 1 : -1;
    tab = next;
    document.querySelectorAll('.ghost-screen').forEach(n => n.remove());
    let ghost = null;
    if (!still() && !leaving && before) {
      const box = app.getBoundingClientRect();
      ghost = document.createElement('div');
      ghost.className = 'ghost-screen'; ghost.inert = true;
      const inner = document.createElement('div');
      inner.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px`;
      inner.append(...app.childNodes);
      ghost.append(inner);
    }
    app.innerHTML = html;
    if (before === kind(app)) return ghost?.remove();               // même écran redessiné : rien ne bouge
    if (ghost) {
      app.after(ghost);                                              // après #app : les sélecteurs trouvent d'abord le nouvel écran
      ghost.animate([{opacity:1, translate:'0px'}, {opacity:0, translate:`${-28 * dir}%`}], {duration:FX.ms(260), easing:'ease-in', fill:'forwards'})
        .finished.catch(() => {}).then(() => ghost.remove());
      FX.sound('swish');
    }
    if (still()) return;
    play(app, [{opacity:0, translate:`${22 * dir}% 0`}, {opacity:1, translate:'0% 0'}], {duration:320});
    const root = app.firstElementChild;
    if (!root) return;
    const blocks = root.classList.contains('home') ? root.querySelectorAll(':scope > * > *') : app.querySelectorAll(':scope > :not(.panel), :scope > .panel > *');
    cascade(blocks, {delay:80});
    cascade(app.querySelectorAll('.fan .card'), {y:60, step:90, delay:200});
  }

  // ---------- la table se met en place ----------
  function table() {
    const t = document.querySelector('.table');
    if (!t || still()) return;
    cascade(t.querySelectorAll('.plate.meid'), {x:-70, y:0});
    cascade(t.querySelectorAll('.plate.them'), {x:70, y:0, delay:80});
    cascade(t.querySelectorAll('.clock'), {y:-60, delay:140});
    cascade(t.querySelectorAll('.lane'), {y:46, step:110, delay:180});
    cascade(t.querySelectorAll('.hand, .hintrow, .actions'), {y:90, step:90, delay:420});
  }
  const pulse = (n, k = 1.25) => still() || n?.animate([{scale:'1'}, {scale:String(k)}, {scale:'1'}], {duration:FX.ms(420), easing:SPRING});
  function watchHud(t) {
    const see = (sel, fn) => { const n = t.querySelector(sel); if (n) new MutationObserver(fn).observe(n, {childList:true, characterData:true, subtree:true}); };
    const urge = () => t.querySelector('#endbtn')?.classList.toggle('urge', t.querySelector('#energy b span')?.textContent === '0' && t.querySelector('#endbtn').dataset.go === 'end');
    see('#turn', () => still() || t.querySelector('.clock').animate([{transform:'rotateY(0)'}, {transform:'rotateY(360deg)'}], {duration:FX.ms(620), easing:SPRING}));
    see('#energy b', () => { pulse(t.querySelector('#energy b')); urge(); });
    see('#endbtn', () => { pulse(t.querySelector('#endbtn'), 1.12); urge(); });
    see('#megabtn', () => pulse(t.querySelector('#megabtn'), 1.12));
    see('#foehand', () => pulse(t.querySelector('#foehand'), 1.2));
    see('#deckcount', () => pulse(t.querySelector('.journal'), 1.18));
  }

  // ---------- fiches : contenu en cascade, et on les referme en les tirant vers le bas ----------
  function sheetIn(sheet) {
    const rows = sheet.querySelector('.dbody') || sheet;
    cascade(rows.children, {y:16, step:35, delay:90, max:12});
    cascade(sheet.querySelectorAll('.foe-tile'), {y:18, step:25, delay:80, max:24});
  }
  let pull = null;
  addEventListener('pointerdown', e => {
    const head = e.target.closest('#modal .sheet > .dh, #modal .sheet > h2');
    if (head && !e.target.closest('button') && head.parentNode.querySelector('[data-close]')) pull = {sheet:head.parentNode, y:e.clientY, d:0};
  });
  addEventListener('pointermove', e => { if (pull) { pull.d = Math.max(0, e.clientY - pull.y); pull.sheet.style.translate = `0 ${pull.d}px`; } });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => {
    if (!pull) return;
    const {sheet, d} = pull; pull = null;
    if (d > 90) { sheet.querySelector('[data-close]').click(); return; }
    sheet.style.translate = '';
    if (d) sheet.animate([{translate:`0 ${d}px`}, {translate:'0 0'}], {duration:FX.ms(300), easing:SPRING});
  });

  // ---------- chaque toucher répond : onde, petit son, vibration ----------
  function ripple(n, x, y) {
    const r = n.getBoundingClientRect(), size = Math.hypot(r.width, r.height) * 2;
    const box = document.createElement('div');
    box.className = 'ripple';
    box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(n).borderRadius}`;
    const dot = document.createElement('i');
    dot.style.cssText = `left:${x - r.left - size / 2}px;top:${y - r.top - size / 2}px;width:${size}px;height:${size}px;background:${getComputedStyle(n).color}`;
    box.append(dot); document.body.append(box);
    dot.animate([{scale:'0', opacity:.28}, {scale:'1', opacity:0}], {duration:FX.ms(460), easing:OUT}).finished.catch(() => {}).then(() => box.remove());
  }
  addEventListener('pointerdown', e => {
    const n = e.target.closest('button');
    if (!n || n.disabled || still()) return;
    ripple(n, e.clientX, e.clientY);
  });
  // le petit « tic » ne joue que si l'action n'a pas déjà son propre son
  let heard = false;
  const sound = FX.sound;
  FX.sound = name => { heard = true; return sound(name); };
  addEventListener('click', e => {
    const n = e.target.closest('button');
    if (!n || n.disabled) return;
    heard = false;
    setTimeout(() => { if (!heard) { sound('tap'); FX.buzz(8); } }, 0);
  }, true);

  // ---------- thème : la nouvelle couleur s'étend depuis le bouton ----------
  function theme(button, apply) {
    if (still() || !document.startViewTransition) return apply();
    const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    document.startViewTransition(apply).ready.then(() => document.documentElement.animate(
      {clipPath:[`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`]},
      {duration:FX.ms(520), easing:'ease-in-out', pseudoElement:'::view-transition-new(root)'})).catch(() => {});
  }

  // ---------- ce qui apparaît s'anime tout seul ----------
  const added = (list, fn) => list.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && fn(n, m.target)));
  new MutationObserver(list => added(list, n => {
    if (n.matches('.table')) { watchHud(n); table(); }
  })).observe(document.getElementById('app'), {childList:true});
  new MutationObserver(list => added(list, n => n.matches('.sheet') && !still() && sheetIn(n))).observe(document.getElementById('modal'), {childList:true});
  new MutationObserver(list => list.forEach(m => m.removedNodes.forEach(n => n.classList?.contains('vs') && table()))).observe(document.body, {childList:true});

  return {swap, cascade, theme};
})();
