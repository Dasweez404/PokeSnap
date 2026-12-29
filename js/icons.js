// Icônes de l'interface : des traits simples qui prennent la couleur du texte.
(() => {
'use strict';
const PATHS = {
  home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  cards:'<rect x="9" y="3" width="11" height="16" rx="2"/><path d="M6 6L4 7a2 2 0 0 0-1 2.6L7 20a2 2 0 0 0 2.5 1l2-.7"/>',
  battle:'<path d="M4 4l11 11M4 4h5M4 4v5M20 4L9 15M20 4h-5M20 4v5M6 14l4 4M18 14l-4 4M7 17l-3 3M17 17l3 3"/>',
  gear:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  book:'<path d="M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0 0 4h14v-4"/>',
  sound:'<path d="M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>',
  mute:'<path d="M4 9h4l5-4v14l-5-4H4zM17 9.5l5 5M22 9.5l-5 5"/>',
  theme:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  pause:'<path d="M9 5v14M15 5v14"/>',
  play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  fast:'<path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="currentColor"/>',
  undo:'<path d="M8 4L4 8l4 4M4 8h10a6 6 0 0 1 0 12H8"/>',
  log:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  pencil:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>',
  check:'<path d="M4 12l5 5L20 6"/>',
  heart:'<path d="M12 20s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.2-8 11-8 11z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  wand:'<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
  dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
  cross:'<path d="M6 6l12 12M18 6L6 18"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  flag:'<path d="M5 21V4M5 4h12l-2.5 4.5L17 13H5"/>',
  exit:'<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  swap:'<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
};
const icon = name => `<svg class="ic ic-${name}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] || ''}</svg>`;
// les boutons écrits dans la page reçoivent leur dessin ici
for (const n of globalThis.document?.querySelectorAll('[data-icon]') || []) n.innerHTML = icon(n.dataset.icon);
globalThis.PT && (PT.icon = icon);
})();
