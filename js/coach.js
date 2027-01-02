// La partie guidée : un vrai duel, avec des cartes et des lieux choisis pour apprendre, et un conseil à chaque tour.
(() => {
'use strict';
const {LOCS, Game} = PT;
// dans l'ordre de la pioche (les quatre premières sont la main de départ)
const MINE = [53, 107, 26, 162, 181, 199, 34, 210, 186, 15, 178, 119];
const THEIRS = [166, 201, 225, 85, 119, 178, 237, 272, 130, 15, 162, 53];
const PLACES = ['Bourg Palette', 'Dojo de Safrania', 'Forge de Motorby'];

function setup() {
  const g = Game.create([MINE.slice(), THEIRS.slice()], 7);
  PLACES.forEach((name, i) => Object.assign(g.s.lanes[i], {loc:LOCS.findIndex(l => l.name === name), cards:[[], []], fl:{}}));
  g.s.players.forEach((pl, p) => {
    const all = [...pl.hand, ...pl.deck];
    const order = (p ? THEIRS : MINE).map(id => all.find(c => c.id === id));
    for (const c of order) { c.mod = 0; c.off = 0; delete c.log; }
    Object.assign(pl, {hand:order.slice(0, 4), deck:order.slice(4).reverse(), energy:1, next:0});
  });
  g.s.log = [];
  return g;
}

// ce qu'il faut savoir maintenant : [conseil, ce qu'il faut toucher]
function advice(g, {staged, canMega, megaMode}) {
  const turn = g.s.turn, placed = staged > 0;
  if (turn === 1) return placed ? ['Bien. Appuie sur «\u00a0Fin\u00a0de\u00a0tour\u00a0» : les deux camps révèlent en même temps.', 'end']
    : ['Glisse une carte sous un lieu, dans ta moitié. En haut à gauche : son coût en Énergie.', 'drop'];
  if (turn === 2) return placed ? ['Fin de tour. Chaque tour te donne une Énergie de plus et une carte.', 'end']
    : ['Garde le doigt appuyé sur une carte de ta main : tu lis son talent. Ensuite, pose-la.', 'drop'];
  if (turn === 3) return ['Chaque lieu a sa règle. Il faut mener dans 2 lieux sur 3 à la fin du tour 6.', placed ? 'end' : 'drop'];
  if (turn === 4) {
    if (megaMode) return ['Touche le Pokémon à faire Méga-Évoluer.', ''];
    if (canMega) return ['Une Méga-Évolution par partie : +4 PC. Touche «\u00a0Méga\u00a0», puis Raichu.', 'mega'];
    return ['Le chiffre en haut à droite d\'une carte, ce sont ses PC. Ceux d\'un lieu s\'additionnent.', placed ? 'end' : 'drop'];
  }
  if (turn === 5) return ['Touche une carte posée pour voir d\'où viennent ses PC. À 0\u00a0PC, elle reste en jeu.', placed ? 'end' : 'drop'];
  return ['Dernier tour ! Renforce les lieux serrés : deux sur trois suffisent.', placed ? 'end' : 'drop'];
}

PT.Coach = {
  setup,
  foe:'aurore-sinnoh',
  // affiche (ou met à jour) le conseil sur la table
  update(table, g, info) {
    let box = table.querySelector('.coach');
    table.dataset.coach = '';
    table.classList.add('lesson');
    if (!info.planning || g.s.over) { if (box) box.style.visibility = 'hidden'; return; }
    if (!box) { box = document.createElement('div'); box.className = 'coach'; box.setAttribute('role', 'status'); table.querySelector('.foe').after(box); }
    const [text, aim] = advice(g, info);
    table.dataset.coach = aim;
    box.style.visibility = '';
    if (box.dataset.text === text) return;
    box.dataset.text = text;
    box.innerHTML = `<small>Partie guidée · tour ${g.s.turn}/${PT.TURNS}</small><p></p>`;
    box.querySelector('p').textContent = text;
    box.animate([{transform:'scale(.85)', opacity:0}, {transform:'none', opacity:1}], {duration:FX.ms(280), easing:'cubic-bezier(.22,1.3,.36,1)'});
  },
};
})();
