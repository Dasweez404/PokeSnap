// Les trois dresseurs adverses : personnages originaux, dessinés en SVG.
(() => {
'use strict';
const LINE = '#1b1d25';
const EYES = {
  idle:`<g class="eyes"><ellipse cx="47" cy="60" rx="4" ry="5.5"/><ellipse cx="73" cy="60" rx="4" ry="5.5"/></g>`,
  happy:`<g fill="none" stroke="${LINE}" stroke-width="3.5" stroke-linecap="round"><path d="M42 61q5-7 10 0M68 61q5-7 10 0"/></g>`,
  angry:`<g class="eyes"><ellipse cx="47" cy="62" rx="4" ry="4"/><ellipse cx="73" cy="62" rx="4" ry="4"/></g><path d="M39 49l15 7M81 49l-15 7" stroke="${LINE}" stroke-width="3.5" stroke-linecap="round"/>`,
  wow:`<g fill="#fff" stroke="${LINE}" stroke-width="3"><circle cx="47" cy="60" r="6.5"/><circle cx="73" cy="60" r="6.5"/></g><circle cx="47" cy="60" r="2.2"/><circle cx="73" cy="60" r="2.2"/>`,
};
const MOUTH = {
  idle:`<path d="M52 76q8 5 16 0" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`,
  happy:`<path d="M49 73q11 17 22 0z" fill="#8c2f3a" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"/>`,
  angry:`<path d="M51 79q9-7 18 0" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`,
  wow:`<ellipse cx="60" cy="77" rx="5" ry="6.5" fill="#8c2f3a" stroke="${LINE}" stroke-width="2.5"/>`,
};

const LIST = {
  facile:{name:'Nino', title:'La recrue', color:'#3fa129', skin:'#f6c9a0', hair:'#7a4524', coat:'#4fb53a',
    back:'',
    front:`<path d="M29 50q2-30 31-30t31 30q-14-9-20-8t-12-4q-8 10-30 12z" fill="#7a4524" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M30 38q3-26 30-26t30 26q-30-9-60 0z" fill="#ffd84d" stroke="${LINE}" stroke-width="3"/><path d="M62 30q25-5 40 9-18 3-34-1z" fill="#ffb703" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
      <g fill="#c9775a" opacity=".6"><circle cx="39" cy="71" r="1.8"/><circle cx="44" cy="73" r="1.8"/><circle cx="76" cy="73" r="1.8"/><circle cx="81" cy="71" r="1.8"/></g>`,
    say:{intro:['C\'est ma première vraie partie !','Sois sympa, hein ?'], big:['Regarde ça !','Mon préféré !'], mega:['Ouaaah, il brille !'],
      hurt:['Hé ! C\'est pas juste !','Oh non…'], gloat:['J\'ai réussi !','Trop fort !'], win:['J\'ai gagné ?! J\'ai gagné !'], lose:['On rejoue ? S\'il te plaît !'], draw:['Égalité ? Ça compte ?']}},
  normal:{name:'Salomé', title:'L\'exploratrice', color:'#2980ef', skin:'#c98a63', hair:'#23304f', coat:'#2f7fd0',
    back:`<path d="M24 62q-6-48 36-48t36 48q10 20 6 40-16-6-18-24H36q-2 18-18 24-4-20 6-40z" fill="#23304f" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>`,
    front:`<path d="M30 52q0-34 30-34t30 34q-20-2-30-18-10 16-30 18z" fill="#23304f" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M31 36q29-12 58 0" fill="none" stroke="#ff8a3d" stroke-width="7" stroke-linecap="round"/><circle cx="34" cy="73" r="3.5" fill="#ffd84d" stroke="${LINE}" stroke-width="1.5"/><circle cx="86" cy="73" r="3.5" fill="#ffd84d" stroke="${LINE}" stroke-width="1.5"/>`,
    say:{intro:['J\'ai exploré des coins pires que ça.','Voyons ton équipe.'], big:['Voilà du renfort.','Essaie de suivre.'], mega:['Il est temps d\'évoluer !'],
      hurt:['Bien vu.','Ça, je ne l\'avais pas prévu.'], gloat:['Terrain conquis.','Comme prévu.'], win:['Belle balade, merci !'], lose:['Tu m\'as semée. Bravo.'], draw:['Personne ne s\'est perdu.']}},
  expert:{name:'Orso', title:'Le vétéran', color:'#7b3fb8', skin:'#e8b48f', hair:'#d9dbe4', coat:'#4b2a78',
    back:'',
    front:`<path d="M30 54q-6-36 30-38t30 38l-9-16-9 5-8-12-12 12-10-5z" fill="#d9dbe4" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M36 72q4 26 24 27t24-27q-10 10-16 5t-8 1q-2-6-8-1t-16-5z" fill="#d9dbe4" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M38 50l17 2M82 50l-17 2" stroke="#d9dbe4" stroke-width="5" stroke-linecap="round"/>`,
    say:{intro:['Montre-moi ce que tu vaux.','J\'ai tout mon temps.'], big:['Contemple.','Le moment est venu.'], mega:['Voici ma vraie force !'],
      hurt:['Hmm. Audacieux.','Intéressant.'], gloat:['Trop prévisible.','Tu hésites.'], win:['Reviens quand tu seras prêt.'], lose:['Enfin un adversaire.'], draw:['Nous nous reverrons.']}},
};

function svg(level, mood = 'idle') {
  const t = LIST[level] || LIST.expert;
  return `<svg class="trainer ${mood}" viewBox="0 0 120 120" role="img" aria-label="${t.name}">
    <circle cx="60" cy="60" r="58" fill="${t.color}"/><circle cx="60" cy="60" r="44" fill="#fff" opacity=".18"/>
    <g class="bust">${t.back}
    <path d="M18 120q4-30 42-30t42 30z" fill="${t.coat}" stroke="${LINE}" stroke-width="3"/><path d="M46 92l14 18 14-18" fill="#fff" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
    <g class="head"><ellipse cx="60" cy="58" rx="30" ry="34" fill="${t.skin}" stroke="${LINE}" stroke-width="3"/>
      ${t.front}${EYES[mood]}${MOUTH[mood]}</g></g></svg>`;
}
const line = (level, kind) => { const a = (LIST[level] || LIST.expert).say[kind]; return a[Math.floor(Math.random() * a.length)]; };
globalThis.Trainers = {LIST, svg, line};
})();
