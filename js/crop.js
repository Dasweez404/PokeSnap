'use strict';
// Recadrage d'une image importée au format d'une carte (5:7) : glisser, pincer, molette ou curseur.
const Crop = (() => {
  const W = 640, H = 896, ZOOM = 5;
  async function open(file, info = {}) {
    const url = URL.createObjectURL(file), img = new Image();
    img.src = url;
    try { await img.decode(); } catch (e) { URL.revokeObjectURL(url); throw e; }
    const node = document.createElement('div');
    node.className = 'crop';
    node.innerHTML = `<div class="crop-box" role="dialog" aria-label="Recadrer l'image">
      <h3>Recadrer l'image</h3><p>Glisse pour déplacer, pince pour zoomer.</p>
      <div class="crop-frame"><img alt="" draggable="false"><b class="cost"></b><b class="pow"></b><span></span></div>
      <input type="range" min="0" max="1000" value="0" aria-label="Zoom">
      <div class="row"><button class="btn" data-crop="no">Annuler</button><button class="btn" data-crop="fit">Recentrer</button><button class="btn primary" data-crop="ok">Valider</button></div></div>`;
    const frame = node.querySelector('.crop-frame'), view = frame.querySelector('img'), range = node.querySelector('input');
    view.src = url;
    frame.querySelector('.cost').textContent = info.cost ?? '';
    frame.querySelector('.pow').textContent = info.power ?? '';
    frame.querySelector('span').textContent = info.name ?? '';
    document.body.append(node);
    FX.sound('pick');

    // k : zoom (1 = l'image couvre tout juste le cadre) ; x, y : coin de l'image dans le cadre
    let k = 1, x = 0, y = 0;
    const size = () => { const w = frame.clientWidth, h = frame.clientHeight, s = Math.max(w / img.naturalWidth, h / img.naturalHeight); return {w, h, s}; };
    const paint = () => {
      const {w, h, s} = size(), iw = img.naturalWidth * s * k, ih = img.naturalHeight * s * k;
      x = Math.min(0, Math.max(w - iw, x)); y = Math.min(0, Math.max(h - ih, y));      // le cadre reste toujours rempli
      view.style.width = iw + 'px'; view.style.height = ih + 'px';
      view.style.transform = `translate(${x}px,${y}px)`;
      range.value = Math.round(Math.log(k) / Math.log(ZOOM) * 1000);
    };
    const zoom = (next, cx, cy) => {                              // le point sous le doigt ne bouge pas
      next = Math.max(1, Math.min(ZOOM, next));
      x = cx - (cx - x) * next / k; y = cy - (cy - y) * next / k; k = next; paint();
    };
    const fit = () => { const {w, h, s} = size(); k = 1; x = (w - img.naturalWidth * s) / 2; y = (h - img.naturalHeight * s) / 2; paint(); };
    fit();

    const fingers = new Map();
    const local = e => { const r = frame.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; };
    const middle = () => { const [a, b] = [...fingers.values()]; return {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, d:Math.hypot(a.x - b.x, a.y - b.y) || 1}; };
    frame.addEventListener('pointerdown', e => { frame.setPointerCapture(e.pointerId); fingers.set(e.pointerId, local(e)); });
    frame.addEventListener('pointermove', e => {
      const was = fingers.get(e.pointerId);
      if (!was) return;
      const now = local(e);
      if (fingers.size === 1) { x += now.x - was.x; y += now.y - was.y; fingers.set(e.pointerId, now); return paint(); }
      const a = middle(); fingers.set(e.pointerId, now); const b = middle();
      x += b.x - a.x; y += b.y - a.y; zoom(k * b.d / a.d, b.x, b.y);
    });
    for (const type of ['pointerup', 'pointercancel']) frame.addEventListener(type, e => fingers.delete(e.pointerId));
    frame.addEventListener('wheel', e => { e.preventDefault(); const p = local(e); zoom(k * Math.exp(-e.deltaY / 400), p.x, p.y); }, {passive:false});
    range.addEventListener('input', () => { const {w, h} = size(); zoom(ZOOM ** (range.value / 1000), w / 2, h / 2); });
    addEventListener('resize', fit);

    // rend le morceau cadré, ou null si on annule
    return new Promise(done => {
      const close = blob => {
        removeEventListener('resize', fit); removeEventListener('keydown', key);
        node.remove(); URL.revokeObjectURL(url); done(blob);
      };
      const key = e => e.key === 'Escape' && close(null);
      addEventListener('keydown', key);
      node.addEventListener('click', e => {
        e.stopPropagation();
        const what = e.target.closest('[data-crop]')?.dataset.crop;
        if (what === 'no') close(null);
        else if (what === 'fit') fit();
        else if (what === 'ok') {
          const {w, s} = size(), per = 1 / (s * k);                  // pixels d'origine par pixel affiché
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          c.getContext('2d').drawImage(img, -x * per, -y * per, w * per, w * per * H / W, 0, 0, W, H);
          c.toBlob(close, 'image/webp', .9);
        }
      });
    });
  }
  return {open};
})();
