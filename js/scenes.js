// Décors des lieux : paysages vectoriels composés ici, un par famille de terrain.
(() => {
'use strict';
const W = 200, H = 120;
// suite pseudo-aléatoire stable : un même lieu a toujours le même décor
const rng = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const poly = (pts, fill, o = 1) => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" opacity="${o}"/>`;
const circle = (x, y, r, fill, o = 1) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" opacity="${o}"/>`;
const rect = (x, y, w, h, fill, o = 1) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" opacity="${o}"/>`;
const path = (d, fill, o = 1) => `<path d="${d}" fill="${fill}" opacity="${o}"/>`;
const many = (n, f) => Array.from({length:n}, (_, i) => f(i)).join('');
// ligne de crêtes
const ridge = (r, base, amp, n, fill, o) => poly([[0, H], [0, base], ...Array.from({length:n}, (_, i) => [(i + .5) * W / n + (r() - .5) * 18, base - (i % 2 ? amp * .35 : amp) * (.6 + r() * .5)]), [W, base], [W, H]], fill, o);
const hills = (y, amp, fill, phase = 0) => path(`M0 ${H}V${y} C ${40 + phase} ${y - amp} ${80 + phase} ${y + amp * .4} ${120 + phase} ${y - amp * .3} S 180 ${y - amp} ${W} ${y} V${H}Z`, fill);
const clouds = (r, n, o) => many(n, () => { const x = r() * W, y = 8 + r() * 30, s = 6 + r() * 7; return circle(x, y, s, '#fff', o) + circle(x + s, y + 2, s * .8, '#fff', o) + circle(x - s, y + 3, s * .7, '#fff', o); });
const stars = (r, n) => many(n, () => circle(r() * W, r() * 70, .5 + r() * 1.1, '#fff', .5 + r() * .5));
const pine = (x, y, s, fill) => poly([[x, y - s * 2.2], [x + s * .8, y - s * .9], [x + s * .35, y - s * .95], [x + s, y], [x - s, y], [x - s * .35, y - s * .95], [x - s * .8, y - s * .9]], fill);
const waves = (y, fill, o) => path(`M0 ${H}V${y}${many(8, i => ` q12.5 ${i % 2 ? 6 : -6} 25 0`)}V${H}Z`, fill, o);

const BIOMES = {
  town:{sky:['#8fd0ff', '#e8f6ff'], draw:r => clouds(r, 3, .9) + hills(84, 20, '#7cc46a') + many(5, i => { const x = 14 + i * 40 + r() * 8, y = 88 + r() * 8; return rect(x, y, 18, 16, '#fff3dd') + poly([[x - 3, y], [x + 9, y - 11], [x + 21, y]], i % 2 ? '#d9605a' : '#5a8ed9') + rect(x + 7, y + 7, 5, 9, '#8a5a3a'); }) + hills(108, 8, '#59a84e', 20)},
  forest:{sky:['#a8d8a0', '#e6f5d0'], draw:r => many(9, i => pine(i * 25 + r() * 10, 84 + r() * 8, 11 + r() * 5, '#5c9a5a')) + many(8, i => pine(i * 28 + 6 + r() * 10, 104 + r() * 8, 14 + r() * 6, '#2f6b3f')) + hills(112, 6, '#245233')},
  mountain:{sky:['#7fb7ef', '#dcefff'], draw:r => clouds(r, 2, .8) + ridge(r, 92, 66, 5, '#8d93ad') + ridge(r, 104, 44, 7, '#6b708c') + hills(112, 8, '#4f7a58')},
  snow:{sky:['#9fc6ee', '#eef7ff'], draw:r => ridge(r, 96, 70, 5, '#b7cbe6') + ridge(r, 106, 46, 6, '#dfeaf8') + hills(110, 10, '#fff') + many(40, () => circle(r() * W, r() * H, .7 + r() * 1.2, '#fff', .9))},
  night:{sky:['#1d2150', '#5b4b8c'], draw:r => stars(r, 40) + circle(152, 28, 16, '#fff6c8') + circle(160, 24, 14, '#2c2b63') + ridge(r, 100, 40, 6, '#2a2650') + hills(108, 12, '#191636')},
  tower:{sky:['#2b2342', '#8a6f9e'], draw:r => stars(r, 25) + circle(40, 26, 13, '#e9e2ff', .9) + rect(86, 30, 28, 90, '#1c1730') + many(5, i => poly([[76, 34 + i * 18], [100, 20 + i * 18], [124, 34 + i * 18]], '#2a2245') + rect(96, 36 + i * 18, 8, 9, '#ffdf8a', r() > .4 ? .9 : .15)) + hills(108, 10, '#151026') + many(5, () => circle(r() * W, 60 + r() * 45, 3 + r() * 3, '#cdbcf5', .35))},
  city:{sky:['#f7b267', '#fbe0b0'], draw:r => many(9, i => { const h = 30 + r() * 40; return rect(i * 23, H - h - 14, 19, h + 14, '#6a5a86', .85); }) + many(7, i => { const x = i * 30 + 3, h = 22 + r() * 36; return rect(x, H - h, 24, h, '#2f2a4a') + many(6, k => rect(x + 4 + (k % 2) * 11, H - h + 5 + (k >> 1) * 9, 5, 4, '#ffe08a', r() > .35 ? 1 : .15)); })},
  plant:{sky:['#44506b', '#c7b08a'], draw:r => many(4, i => rect(22 + i * 44, 56 - (i % 2) * 14, 13, 64 + (i % 2) * 14, '#3a3a4e') + circle(29 + i * 44, 44 - (i % 2) * 14, 8 + r() * 4, '#d8d4e0', .55) + circle(38 + i * 44, 34 - (i % 2) * 14, 7, '#d8d4e0', .35)) + rect(0, 96, W, 24, '#2b2b3a') + poly([[104, 22], [90, 58], [101, 58], [92, 88], [120, 46], [106, 46], [118, 22]], '#ffe04a')},
  volcano:{sky:['#5a2a3a', '#f08a4b'], draw:r => poly([[34, H], [84, 40], [118, 40], [176, H]], '#3b2430') + poly([[84, 40], [93, 52], [99, 44], [108, 60], [113, 46], [118, 40]], '#ff8b2f') + many(16, () => circle(70 + r() * 62, 6 + r() * 34, 1 + r() * 2.4, r() > .5 ? '#ffb648' : '#ff5a2a')) + hills(108, 10, '#241620') + waves(114, '#ff6a2a', .9)},
  sea:{sky:['#8ad4ff', '#d9f4ff'], draw:r => clouds(r, 3, .9) + circle(164, 26, 12, '#ffe58a') + waves(66, '#58b4e8', 1) + waves(82, '#3a8fd0', 1) + waves(100, '#2b6fb4', 1) + many(12, () => rect(r() * W, 72 + r() * 40, 9, 1.6, '#fff', .55))},
  lake:{sky:['#f2a7a0', '#ffe3c2'], draw:r => ridge(r, 70, 34, 6, '#8a6b86') + rect(0, 70, W, 50, '#7aa8d0') + many(14, () => rect(r() * W, 74 + r() * 42, 14, 1.8, '#fff', .45)) + many(5, () => pine(r() * W, 74, 6, '#4f5f55'))},
  desert:{sky:['#ffcf77', '#fff0cc'], draw:r => circle(46, 30, 15, '#fff2a8') + hills(78, 22, '#e8b765', -10) + hills(96, 18, '#d99a48', 24) + hills(112, 12, '#c07f36') + rect(150, 62, 7, 34, '#4f8a4a') + rect(142, 70, 6, 14, '#4f8a4a') + rect(159, 66, 6, 16, '#4f8a4a')},
  sky:{sky:['#4f8fe0', '#bfe4ff'], draw:r => clouds(r, 6, .85) + poly([[76, H], [86, 56], [114, 56], [124, H]], '#e8e4d4') + many(4, i => rect(80 - i, 66 + i * 14, 40 + i * 2, 4, '#c9c3ae')) + poly([[84, 56], [100, 36], [116, 56]], '#d9b04a') + clouds(rng(7), 3, .95).replace(/cy="/g, 'data-y="').replace(/data-y="([\d.]+)"/g, (_, y) => `cy="${(+y + 72).toFixed(1)}"`)},
  cave:{sky:['#2a2438', '#6b5a70'], draw:r => many(9, i => poly([[i * 25 - 4, 0], [i * 25 + 10 + r() * 8, 0], [i * 25 + 4, 18 + r() * 34]], '#171221')) + ridge(r, 108, 34, 6, '#1f1930') + many(8, () => { const x = 16 + r() * 170, y = 82 + r() * 30, s = 5 + r() * 9; return poly([[x, y - s * 1.6], [x + s * .5, y - s * .5], [x + s * .3, y + s * .4], [x - s * .3, y + s * .4], [x - s * .5, y - s * .5]], r() > .5 ? '#7fe3ff' : '#c99bff', .9); })},
  marsh:{sky:['#8a9a6a', '#d9d8a8'], draw:r => hills(78, 14, '#66764a') + rect(0, 88, W, 32, '#6a4f7a') + many(9, () => circle(r() * W, 92 + r() * 24, 1.5 + r() * 4, '#c07fd0', .7)) + many(24, () => { const x = r() * W, y = 84 + r() * 30; return rect(x, y - 12 - r() * 8, 1.6, 16, '#3f4f2c'); })},
  ruins:{sky:['#e7b98a', '#fbe9cf'], draw:r => ridge(r, 90, 28, 6, '#b9a184') + many(5, i => { const h = 30 + r() * 38, x = 14 + i * 40; return rect(x, H - 16 - h, 13, h, '#8c7a66') + rect(x - 3, H - 20 - h, 19, 6, '#a8947c') + rect(x + 3, H - 12 - h, 2, h - 6, '#00000033'); }) + hills(110, 7, '#7a684f')},
  temple:{sky:['#6a4f9c', '#f3b7a0'], draw:r => stars(r, 18) + poly([[40, 66], [100, 30], [160, 66]], '#e8e0f0') + rect(46, 66, 108, 8, '#cfc4dd') + many(6, i => rect(52 + i * 19, 74, 8, 34, '#e8e0f0')) + rect(38, 108, 124, 12, '#b5a7c8') + circle(100, 52, 6, '#ffd86a')},
  stadium:{sky:['#24305c', '#8a7ad0'], draw:r => many(2, i => rect(18 + i * 158, 18, 4, 60, '#dcdcf0') + rect(10 + i * 158, 10, 20, 11, '#fff6c0')) + path('M0 66 Q100 36 200 66 V120 H0Z', '#4a3f70') + many(70, () => circle(r() * W, 62 + r() * 20, 1.3, ['#ff7a7a', '#ffd84d', '#7ad0ff', '#fff'][r() * 4 | 0], .9)) + path('M0 92 Q100 76 200 92 V120 H0Z', '#4fae5a') + path('M62 102 Q100 92 138 102 Q100 116 62 102Z', '#ffffff', .35)},
  casino:{sky:['#3a1346', '#c2465a'], draw:r => stars(r, 30) + many(4, i => { const x = 12 + i * 50, h = 40 + r() * 30; return rect(x, H - h, 32, h, '#22102e') + rect(x + 3, H - h + 4, 26, 7, ['#ffd84d', '#5de1ff', '#ff5de1', '#7dff9b'][i]) + many(6, k => rect(x + 6 + (k % 2) * 14, H - h + 17 + (k >> 1) * 9, 6, 4, '#ffe9a0', .8)); }) + many(10, () => circle(r() * W, r() * 50, 2 + r() * 2, '#ffd84d', .8))},
  meteor:{sky:['#161a3a', '#7a4f86'], draw:r => stars(r, 50) + many(3, i => poly([[70 + i * 50, 8 + i * 10], [44 + i * 50, 34 + i * 12], [48 + i * 50, 37 + i * 12]], '#ffcf8a', .8) + circle(45 + i * 50, 37 + i * 12, 4, '#fff1c8')) + ridge(r, 104, 30, 6, '#3a2b48') + hills(110, 8, '#261a33') + path('M70 112 Q100 96 130 112Z', '#1a1124')},
  void:{sky:['#1a0f33', '#6b3fa0'], draw:r => stars(r, 30) + many(8, () => { const x = r() * W, y = 14 + r() * 92, s = 7 + r() * 14; return poly([[x - s, y], [x - s * .2, y - s * .4], [x + s, y - s * .1], [x + s * .2, y + s * .8]], '#2b1a4a') + poly([[x - s, y], [x - s * .2, y - s * .4], [x + s, y - s * .1]], '#9a7bd0', .8); })},
  field:{sky:['#9bd4ff', '#fff2c4'], draw:r => clouds(r, 3, .9) + ridge(r, 80, 30, 5, '#8fa86a') + hills(92, 14, '#e0b94a') + hills(108, 9, '#c99a2e', 26) + many(40, () => rect(r() * W, 96 + r() * 22, 1.4, 7, '#8a6a1e', .8))},
  storm:{sky:['#4a5a7a', '#c5d6e6'], draw:r => clouds(r, 5, .7) + many(30, () => path(`M${(r() * W).toFixed(1)} ${(20 + r() * 70).toFixed(1)}q14 -5 28 0`, 'none').replace('fill="none"', 'fill="none" stroke="#fff" stroke-width="1.6"')) + ridge(r, 110, 30, 6, '#5f6f86') + hills(114, 6, '#dfe8f2')},
  dojo:{sky:['#f3c98a', '#fdebc8'], draw:() => rect(0, 92, W, 28, '#b8854a') + many(9, i => rect(i * 24, 92, 1.4, 28, '#8a5f30')) + rect(20, 30, 8, 62, '#8a3b2e') + rect(172, 30, 8, 62, '#8a3b2e') + rect(8, 24, 184, 10, '#a8463a') + rect(30, 40, 140, 6, '#8a3b2e') + circle(100, 66, 18, '#d9483b', .8)},
  dragon:{sky:['#1c2a5c', '#6fb0c8'], draw:r => stars(r, 14) + ridge(r, 70, 40, 4, '#2c3a66') + path('M0 0H38Q52 40 34 70T44 120H0Z', '#1a2240') + path('M200 0H160Q146 46 166 74T154 120H200Z', '#1a2240') + waves(92, '#3f7fb8', 1) + waves(106, '#2d5f94', 1)},
};

Object.assign(BIOMES, {
  meadow:{sky:['#c4ec9f'], draw:r => clouds(r, 2, .8) + hills(62, 18, '#8fca5a') + hills(84, 14, '#6aad45', 30) + many(26, () => { const x = r() * W, y = 66 + r() * 50, s = 5 + r() * 9;
    return path(`M${x.toFixed(1)} ${y.toFixed(1)}q${s.toFixed(1)} ${(-s).toFixed(1)} ${(s * 2).toFixed(1)} 0q${(-s).toFixed(1)} ${s.toFixed(1)} ${(-s * 2).toFixed(1)} 0Z`, '#3f8a3a', .75); })},
  mind:{sky:['#f7a8c8'], draw:r => many(7, i => circle(100, 52, 128 - i * 17, ['#f48bb8', '#c86bb0', '#f7a8c8'][i % 3])) + many(22, () => circle(r() * W, r() * H, .8 + r() * 2.2, '#fff', .8))},
  bloom:{sky:['#f9cbe3'], draw:r => clouds(r, 3, .85) + hills(80, 18, '#d98ab6') + hills(100, 12, '#bd6da0', 20) + many(20, () => { const x = r() * W, y = 72 + r() * 44, s = 1.6 + r() * 2.4;
    return many(5, i => circle(x + Math.cos(i * 1.257) * s, y + Math.sin(i * 1.257) * s, s * .8, '#fff')) + circle(x, y, s * .7, '#ffd84d'); }) + stars(r, 16)},
  // les deux suivants prennent les couleurs des types
  prism:{draw:(r, c1, c2) => many(18, i => { const a = i * Math.PI / 9, z = a + Math.PI / 9, far = 190;
      return poly([[100, 52], [100 + Math.cos(a) * far, 52 + Math.sin(a) * far], [100 + Math.cos(z) * far, 52 + Math.sin(z) * far]], i % 2 ? c2 : '#fff', i % 2 ? .8 : .3); })
    + many(18, () => { const x = r() * W, y = r() * H, s = 4 + r() * 9; return poly([[x, y - s], [x + s * .6, y], [x, y + s], [x - s * .6, y]], '#fff', .25 + r() * .45); })},
  print:{sky:['#f3e7cc'], draw:(r, c1, c2) => circle(100, 46, 34, c1, .9) + ridge(r, 86, 34, 5, c2, .55) + waves(84, '#2f3e5c', .9) + waves(96, '#46587d', 1) + waves(108, '#2f3e5c', 1)
    + many(22, () => circle(r() * W, r() * 70, .6 + r(), '#2f3e5c', .35))},
});

const BY_PLACE = {
  'Bourg Palette':'town', 'Forêt de Jade':'forest', 'Mont Sélénite':'night', 'Tour Pokémon':'tower', 'Centrale de Kanto':'plant', 'Île Cramoisie':'volcano', 'Casino de Céladopole':'casino', 'Plateau Indigo':'stadium',
  'Bourg Geon':'town', 'Puits Ramoloss':'cave', 'Dojo d\'Irisia':'dojo', 'Ruines d\'Alpha':'ruins', 'Lac Colère':'lake', 'Antre du Dragon':'dragon', 'Tour Carillon':'temple',
  'Sources de Vermilava':'mountain', 'Atalanopolis':'sea', 'Pilier Céleste':'sky', 'Site Météore':'meteor', 'Mérouville':'city',
  'Mont Couronné':'snow', 'Île de Fer':'cave', 'Grand Marais':'marsh', 'Monde Distorsion':'void', 'Lac Savoir':'lake', 'Colonnes Lances':'temple',
  'Méanville':'casino', 'Désert Délassant':'desert', 'Grotte Électrolithe':'cave', 'Mont Foré':'mountain', 'Volucité':'city',
  'Illumis':'city', 'Tour Maîtrise':'tower', 'Grotte Coda':'cave', 'Château de Combat':'ruins', 'Flusselles':'field',
  'Mont Lanakila':'snow', 'Jungle Sombrefange':'forest', 'Paradis Æther':'sky', 'Canyon de Poni':'desert', 'Colline Clapotis':'plant',
  'Terres Sauvages':'field', 'Stade de Winscor':'stadium', 'Motorby':'plant', 'Kickenham':'stadium', 'Corrifey':'forest',
  'Rusti-Cité':'town', 'Plaines Obsidiennes':'field', 'Terres Immaculées':'storm', 'Temple de Sinnoh':'temple',
  'Mesaledo':'city', 'Zone Zéro':'meteor', 'Forteresse Star':'night', 'Grotte des Voleurs':'cave',
};

const image = (biome, seed, c1, c2) => {
  const b = BIOMES[biome];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="${b.sky ? b.sky[0] : c1}"/>${b.draw(rng(seed), c1, c2)}</svg>`;
  return `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
};
const cache = new Map();
// image CSS du décor d'un lieu
function scene(name) {
  if (!cache.has(name)) cache.set(name, image(BY_PLACE[name] || 'field', [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1));
  return cache.get(name);
}

// paysages derrière les Pokémon sur les cartes en pleine illustration : selon le type, trois variantes chacun
const BY_TYPE = {1:['field', 'town'], 2:['dojo', 'stadium'], 3:['sky'], 4:['marsh'], 5:['desert'], 6:['mountain', 'cave'], 7:['meadow', 'forest'],
  8:['tower', 'void'], 9:['plant', 'city'], 10:['volcano'], 11:['sea', 'lake'], 12:['forest', 'meadow'], 13:['storm', 'plant'], 14:['mind', 'void'],
  15:['snow'], 16:['dragon', 'meteor'], 17:['night'], 18:['bloom', 'temple']};
// les variantes au choix d'une carte : son terrain, un autre décor, la nuit, un prisme et une estampe
const LOOKS = ['Terrain', 'Ailleurs', 'Nuit', 'Prisme', 'Estampe'];
const rules = new Set();
let style;
// nom de la classe qui pose le décor (--deco) ; la règle est écrite à la première demande
function backdrop(types, colors, id, look = 0) {
  const [a, b = a] = types, v = id % 3, home = BY_TYPE[a][v % BY_TYPE[a].length];
  const away = [b !== a && BY_TYPE[b][0], ...BY_TYPE[a], 'field'].find(x => x && x !== home);
  const night = ['night', 'meteor', 'tower'].find(x => x !== home && x !== away);
  const biome = [home, away, night, 'prism', 'print'][look] || home;
  const tinted = biome === 'prism' || biome === 'print';
  const key = `deco-${biome}-${tinted ? `${a}-${b}` : v}`;
  if (!rules.has(key)) {
    rules.add(key);
    style ||= document.head.appendChild(document.createElement('style'));
    style.append(`.${key}{--deco:${image(biome, a * 97 + v * 13 + 5, ...colors)}}`);
  }
  return key;
}
globalThis.Scenes = {scene, backdrop, LOOKS, BIOMES, BY_PLACE};
})();
