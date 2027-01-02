// Méga-Évolutions : chacune a le bonus et l'effet du type qu'elle gagne (sinon de son premier type).
// Deux Méga d'un même Pokémon n'ont jamais le même effet.
(() => {
'use strict';
const others = (g,c) => g.allies(c).filter(x => x !== c);
const fx = (bonus, text, run, flags) => ({bonus, text, run, ...flags});
globalThis.MEGA_FX = {
  normal:   fx(7, 'Puissance brute : aucun autre effet, mais le plus gros bonus.'),
  feu:      fx(3, 'Sécheresse : -2 PC à chaque carte adverse ici.', (g,c) => g.foesHere(c).forEach(x => g.boost(x, -2))),
  eau:      fx(3, 'Déluge : rend leurs PC perdus à vos cartes en jeu et +1 PC aux autres ici.', (g,c) => { g.allies(c).forEach(x => g.heal(x)); g.alliesHere(c).forEach(x => g.boost(x, 1)); }),
  plante:   fx(3, 'Vive-Racine : +2 PC à vos autres cartes ici.', (g,c) => g.alliesHere(c).forEach(x => g.boost(x, 2))),
  electrik: fx(3, 'Dynamo : +2 Énergie au tour suivant.', (g,c) => g.addEnergy(c.p, 2)),
  glace:    fx(3, 'Blizzard : la carte adverse la plus forte ici perd 5 PC.', (g,c) => g.boost(g.strongest(g.foesHere(c)), -5)),
  combat:   fx(3, 'Poing Boost : vole 3 PC à la carte adverse la plus forte ici.', (g,c) => { const x = g.strongest(g.foesHere(c)); if (x) g.boost(c, -(g.boost(x, -3) || 0)); }),
  poison:   fx(3, 'Nuage Toxique : -1 PC à toutes les cartes adverses en jeu.', (g,c) => g.foes(c).forEach(x => g.boost(x, -1))),
  sol:      fx(4, 'Force Sable : chasse la carte adverse la plus faible ici vers un autre lieu.', (g,c) => g.push(g.weakest(g.foesHere(c)))),
  vol:      fx(4, 'Envol : peut désormais se déplacer à chaque tour.', null, {move:99}),
  psy:      fx(3, 'Prescience : piochez une carte, qui coûte 2 de moins.', (g,c) => { const [x] = g.draw(c.p, 1); if (x) g.cheapen(x, 2); }),
  insecte:  fx(3, 'Essaim : +2 PC aux cartes de votre main.', (g,c) => g.s.players[c.p].hand.forEach(x => g.boost(x, 2))),
  roche:    fx(5, 'Filtre : ses PC ne peuvent plus être réduits.', null, {guard:1}),
  spectre:  fx(3, 'Marque Ombre : efface le texte de toutes les cartes adverses ici.', (g,c) => g.foesHere(c).forEach(x => g.erase(x))),
  dragon:   fx(3, 'Draco-Météore : sur chaque lieu, la carte adverse la plus forte perd 2 PC.', (g,c) => [0,1,2].forEach(i => g.boost(g.strongest(g.side(1 - c.p, i)), -2))),
  tenebres: fx(4, 'Intimidation : la carte la plus chère de la main adverse perd 5 PC.', (g,c) => g.boost(g.dearest(g.s.players[1 - c.p].hand), -5)),
  acier:    fx(5, 'Blindage : ne peut plus être détruit ni déplacé.', null, {anchor:1}),
  fee:      fx(3, 'Peau Féerique : +1 PC à toutes vos autres cartes en jeu.', (g,c) => others(g,c).forEach(x => g.boost(x, 1))),
  survoltage: fx(3, 'Survoltage : la prochaine carte que vous jouez gagne +5 PC.', (g,c) => g.prepare(c.p, {n:5})),
  fauchage:   fx(2, 'Fauchage : détruit la carte adverse la plus faible ici.', (g,c) => g.destroy(g.weakest(g.foesHere(c)))),
  aura:       fx(4, 'Aura : +1 PC à vos autres cartes par carte encore dans votre main (max 4).', (g,c) => { const n = Math.min(4, g.s.players[c.p].hand.length); others(g,c).forEach(x => g.boost(x, n)); })
};
// numéro de la forme Méga : effet
globalThis.MEGA_OF = {10033:'plante', 10034:'dragon', 10035:'feu', 10036:'eau', 10037:'psy', 10038:'spectre', 10039:'normal', 10040:'vol', 10041:'tenebres', 10042:'roche', 10043:'combat', 10044:'psy', 10045:'dragon', 10046:'insecte', 10047:'insecte', 10048:'tenebres', 10049:'roche', 10050:'feu', 10051:'psy', 10052:'acier', 10053:'acier', 10054:'combat', 10055:'electrik', 10056:'spectre', 10057:'tenebres', 10058:'dragon', 10059:'combat', 10060:'plante', 10062:'dragon', 10063:'dragon', 10064:'eau', 10065:'dragon', 10066:'tenebres', 10067:'fee', 10068:'psy', 10069:'fee', 10070:'eau', 10071:'eau', 10072:'acier', 10073:'normal', 10074:'glace', 10075:'roche', 10076:'acier', 10079:'dragon', 10087:'feu', 10088:'combat', 10089:'dragon', 10090:'insecte', 10278:'vol', 10279:'plante', 10280:'eau', 10281:'dragon', 10282:'fee', 10283:'dragon', 10284:'acier', 10285:'glace', 10286:'feu', 10287:'sol', 10288:'insecte', 10289:'tenebres', 10290:'electrik', 10291:'spectre', 10292:'plante', 10293:'feu', 10294:'eau', 10295:'feu', 10297:'tenebres', 10298:'combat', 10299:'poison', 10300:'combat', 10301:'dragon', 10302:'normal', 10303:'combat', 10304:'electrik', 10305:'survoltage', 10306:'acier', 10307:'spectre', 10308:'combat', 10309:'fauchage', 10310:'aura', 10311:'feu', 10312:'tenebres', 10313:'sol', 10314:'psy', 10315:'combat', 10316:'acier', 10317:'acier', 10319:'electrik', 10320:'plante', 10321:'roche', 10322:'dragon', 10325:'dragon'};
})();
