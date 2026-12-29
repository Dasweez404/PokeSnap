// Illustrations personnelles : une image choisie par le joueur remplace l'artwork d'une carte.
// Tout reste sur l'appareil (IndexedDB) : rien n'est envoyé ni publié.
(() => {
'use strict';
const urls = new Map();   // numéro de Pokémon -> adresse locale de son image
const MAX = 900;          // plus grand côté gardé, pour ménager la mémoire du téléphone

const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('pt_pics', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('pics');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function write(change) {
  const base = await open();
  return new Promise((ok, no) => {
    const t = base.transaction('pics', 'readwrite');
    change(t.objectStore('pics'));
    t.oncomplete = () => { base.close(); ok(); };
    t.onerror = t.onabort = () => { base.close(); no(t.error); };
  });
}
function drop(id) {
  if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
  urls.delete(id);
}
const keep = (id, blob) => { drop(id); urls.set(id, URL.createObjectURL(blob)); };

async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, MAX / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('image illisible')), 'image/webp', .86));
}

PT.Pics = {
  get: id => urls.get(id) || null,
  // images déjà importées, relues au démarrage
  async load() {
    try {
      const base = await open();
      await new Promise(ok => {
        const c = base.transaction('pics').objectStore('pics').openCursor();
        c.onsuccess = () => { const x = c.result; if (!x) return ok(); keep(x.key, x.value); x.continue(); };
        c.onerror = () => ok();
      });
      base.close();
    } catch { /* stockage indisponible : pas d'images importées */ }
    return [...urls.keys()];
  },
  async set(id, file) {
    const blob = await shrink(file);
    await write(s => s.put(blob, id));
    keep(id, blob);
  },
  async remove(id) {
    await write(s => s.delete(id));
    drop(id);
  },
};
})();
