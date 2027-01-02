// Cartes sans effet dans le classeur : effets inventés pour le jeu, cohérents avec chaque Pokémon.
// X(nom, coût, PC, texte, effet) ; quand le classeur donne un coût et des PC, ce sont les siens qui comptent.
(() => {
'use strict';
const {E, me, hand, deck, top, mates, foes, b, self, pick, some, theirs, byU, dearest, strongest, weakest, freeLane, led, behind, alone, next,
  onFoeHere, cont, arr, end, act, skill, goal} = FXLIB;
const EXTRA = {};
const X = (name, k, p, text, def) => { EXTRA[name] = [k, p, text]; E(name, def); };
const lose = (g, x) => Math.max(0, -x.mod);

// ---- formes d'Alola ----
X('Rattatac d\'Alola', 3, 3, 'Arrivé : Dévore la première carte de votre deck et gagne 2 PC par point de son Coût.',
  arr((g,c) => { const y = top(deck(g,c)); if (y) { const n = 2 * g.cost(y); g.remove(y); self(g,c,n); } }));
X('Sablaireau d\'Alola', 3, 3, 'Continu : Hérisse ses pics de glace : +3 PC par carte adverse de coût 3 ou plus ici.',
  cont((g,c) => 3 * foes(g,c).filter(x => g.cost(x) >= 3).length));
X('Triopikeur d\'Alola', 3, 4, 'Arrivé : Creuse sous les autres lieux : +3 PC à votre carte la plus faible sur chacun.',
  arr((g,c) => [0,1,2].filter(i => i !== c.lane).forEach(i => g.boost(weakest(g, g.side(c.p, i)), 3))));
X('Persian d\'Alola', 3, 4, 'Arrivé : Son mépris retire 1 PC à chaque carte de la main adverse.',
  arr((g,c) => b(g, g.s.players[1 - c.p].hand, -1)));
X('Grolem d\'Alola', 5, 7, 'Arrivé : Tire au canon sur un autre lieu : la carte adverse la plus forte y perd 6 PC.',
  arr((g,c) => { const i = pick(g, [0,1,2].filter(i => i !== c.lane && g.side(1 - c.p, i).length)); if (i !== undefined && i !== null) g.boost(strongest(g, g.side(1 - c.p, i)), -6); }));
X('Grotadmorv d\'Alola', 4, 7, 'Continu : Ses cristaux toxiques empêchent les cartes adverses ici de gagner des PC.',
  {factor:(g,c,x,n) => n > 0 && x.p !== c.p && x.lane === c.lane ? 0 : n});
X('Noadkoko d\'Alola', 6, 10, 'Continu : Sa tête dépasse les nuages : sur chacun des autres lieux, +2 PC par carte que vous avez ici.',
  {lane:(g,c,p,i) => p === c.p && i !== c.lane && c.lane >= 0 ? 2 * g.side(p, c.lane).length : 0});
X('Ossatueur d\'Alola', 3, 4, 'Activation : Embrase la carte la plus faible de votre main (défaussée) et retire ses PC +3 à la carte adverse la plus forte ici.',
  act((g,c) => { const x = weakest(g, hand(g,c)); if (!x) return; const n = Math.max(0, g.value(x)) + 3; if (g.discard(x)) g.boost(strongest(g, foes(g,c)), -n); }));

// ---- formes de Galar ----
X('Galopa de Galar', 3, 4, 'Déplaçable une fois. En arrivant, rend leurs PC perdus à vos cartes du lieu et gagne +2 PC.',
  {move:1, moved:(g,c) => { mates(g,c).forEach(x => g.heal(x)); self(g,c,2); }});
X('Flagadoss de Galar', 4, 5, 'Activation : Tire son venin : la carte adverse la plus forte ici perd 2 PC par carte dans votre main.',
  act((g,c) => g.boost(strongest(g, foes(g,c)), -2 * hand(g,c).length)));
X('Smogogo de Galar', 4, 6, 'Arrivé : Son gaz purifiant dissipe tous les bonus de PC des cartes adverses ici.',
  arr((g,c) => foes(g,c).forEach(x => { if (x.mod > 0) g.boost(x, -x.mod); })));
X('Artikodin de Galar', 5, 7, 'Arrivé : Projette un double illusoire (sans texte, 5 PC) sur un autre lieu.',
  arr((g,c) => { const x = g.summon(c.p, c.tok || c.id, freeLane(g, c.p, c.lane), {power:5}); if (x) g.erase(x); }));
X('Électhor de Galar', 4, 6, 'Déplaçable à chaque tour. Son coup de patte retire 2 PC à la carte adverse la plus faible du lieu d\'arrivée.',
  {move:99, moved:(g,c) => g.boost(weakest(g, foes(g,c)), -2)});
X('Sulfura de Galar', 5, 6, 'Fin de tour : Son aura draine 1 PC à chaque carte adverse ici et il gagne autant.',
  end((g,c) => { let n = 0; foes(g,c).forEach(x => { n -= g.boost(x, -1) || 0; }); self(g,c,n); }));
X('Roigada de Galar', 3, 3, 'Arrivé : Prépare une décoction : votre prochaine carte jouée gagne 2 PC par point de son Coût.',
  {arrive:(g,c) => next(g,c), next:(g,x) => g.boost(x, 2 * g.cost(x))});
X('Darumacho de Galar', 4, 5, 'Objectif : Être mené sur ce lieu -> Entre en Transe et gagne +7 PC.',
  goal((g,c) => behind(g,c), (g,c) => self(g,c,7)));
X('Limonde de Galar', 3, 4, 'Continu : Piège caché : la première carte que l\'adversaire joue ici perd 5 PC.',
  onFoeHere((g,c,x) => { if (!c.fl.used) { c.fl.used = 1; g.boost(x, -5); } }));
X('Tutétékri', 4, 7, 'Activation : Réveille la malédiction : toutes les autres cartes ici, des deux camps, perdent 3 PC.',
  act((g,c) => b(g, [...mates(g,c), ...foes(g,c)], -3)));

// ---- formes de Hisui ----
X('Arcanin de Hisui', 5, 9, 'Arrivé : Son rugissement chasse la carte adverse la plus faible ici vers un autre lieu.',
  arr((g,c) => g.push(weakest(g, foes(g,c)))));
X('Électrode de Hisui', 2, 0, 'Compétence : Disperse ses graines : +2 PC à 3 cartes de votre main et +1 Énergie au prochain tour.',
  skill((g,c) => { b(g, some(g, hand(g,c), 3), 2); g.addEnergy(c.p, 1); }));
X('Typhlosion de Hisui', 4, 5, 'Arrivé : Lâche ses feux follets : 1 par carte détruite ou défaussée chez vous (max 8), chacun retirant 1 PC à un adversaire au hasard.',
  arr((g,c) => { for (let k = Math.min(8, me(g,c).lost + me(g,c).tossed); k > 0; k--) g.boost(pick(g, g.foes(c)), -1); }));
X('Fragilady de Hisui', 3, 5, 'Fin de tour : Danse de victoire : si vous menez ici, +2 PC à une carte de votre main.',
  end((g,c) => { if (led(g,c)) g.boost(pick(g, hand(g,c)), 2); }));
X('Zoroark de Hisui', 5, 5, 'Continu : Nourrit sa rancune : +1 PC par PC perdu par les autres cartes en jeu (max 12).',
  cont((g,c) => Math.min(12, g.all().reduce((s,x) => s + (x === c ? 0 : lose(g,x)), 0))));
X('Gueriaigle de Hisui', 4, 5, 'Déplaçable à chaque tour. Continu : +4 PC tant qu\'il plane seul de votre côté.',
  {move:99, self:(g,c) => alone(g,c) ? 4 : 0});
X('Séracrawl de Hisui', 6, 12, 'Continu : Sa carapace de givre empêche les autres cartes ici de gagner ou perdre des PC.',
  {factor:(g,c,x,n) => x !== c && x.lane === c.lane ? 0 : n});
X('Qwilpik', 3, 4, 'Continu : Ses dards restent plantés : chaque carte que l\'adversaire joue ici perd 2 PC.',
  onFoeHere((g,c,x) => g.boost(x, -2)));
X('Farfurex', 3, 4, 'Arrivé : Ses griffes venimeuses détruisent la carte adverse la plus faible ici si elle a 2 PC ou moins.',
  arr((g,c) => { const x = weakest(g, foes(g,c)); if (x && g.power(x) <= 2) g.destroy(x); }));
X('Paragruel', 4, 5, 'Continu : Son banc d\'âmes absorbe les PC de base de chacune de vos cartes détruites.',
  {onLoss:(g,c,x,how) => { if (how === 'destroy' && x.p === c.p) self(g,c, Math.max(0, g.card(x).power)); }});
X('Terraiste', 1, 2, 'Fin de tour : Englue la carte adverse la plus forte ici, qui perd 1 PC.',
  end((g,c) => g.boost(strongest(g, foes(g,c)), -1)));

// ---- Paradoxe ----
X('Hurle-Queue', 5, 8, 'Arrivé : Son hurlement primitif efface le texte de toutes les cartes adverses de coût 2 ou moins.',
  arr((g,c) => g.foes(c).filter(x => g.cost(x) <= 2).forEach(x => g.erase(x))));
X('Ire-Foudre', 5, 7, 'Fin de partie : La foudre ancestrale retire 8 PC à la carte adverse la plus forte en jeu.',
  {final:(g,c) => g.boost(strongest(g, g.foes(c)), -8)});
X('Roue-de-Fer', 4, 4, 'Fin de tour : Roule vers le lieu suivant et gagne +2 PC.',
  end((g,c) => { for (const i of [(c.lane + 1) % 3, (c.lane + 2) % 3]) if (g.move(c, i)) { self(g,c,2); break; } }));
X('Hotte-de-Fer', 5, 7, 'Arrivé : Distribue ses réserves : piochez 2 cartes, qui gagnent chacune +3 PC.',
  arr((g,c) => b(g, g.draw(c.p, 2), 3)));
X('Têtes-de-Fer', 5, 6, 'Arrivé : Ses trois têtes mordent : sur chaque lieu, la carte adverse la plus forte perd 2 PC.',
  arr((g,c) => [0,1,2].forEach(i => g.boost(strongest(g, g.side(1 - c.p, i)), -2))));
X('Garde-de-Fer', 5, 7, 'Arrivé : Sa lame tranche en deux les PC de la carte adverse la plus forte ici.',
  arr((g,c) => { const x = strongest(g, foes(g,c)); if (x && g.value(x) > 1) g.boost(x, -Math.floor(g.value(x) / 2)); }));
X('Vert-de-Fer', 5, 8, 'Arrivé : Scanne la dernière carte jouée par l\'adversaire et vous en donne une copie qui coûte 2 de moins.',
  arr((g,c) => { const q = top([...g.s.before, ...theirs(g,c)].filter(r => r.p !== c.p)), x = q && byU(g, q.u); if (x) g.give(c.p, x.tok || x.id, {less:2}); }));

// ---- les autres cartes laissées sans effet ----
X('Excavarenne', 5, 5, 'Arrivé : Déterre une de vos cartes défaussées et la remet en main avec +2 PC.',
  arr((g,c) => { const x = pick(g, me(g,c).disc.filter(y => !y.tok)); if (x && hand(g,c).length < PT.HAND_MAX) { me(g,c).disc = me(g,c).disc.filter(y => y !== x); g.hold(x, c.p); g.boost(x, 2); } }));
X('Karaclée', 3, 4, 'Fin de tour : S\'entraîne et gagne +2 PC s\'il vous reste de l\'Énergie.',
  end((g,c) => { if (me(g,c).energy > 0) self(g,c,2); }));
X('Papilusion', 2, 3, 'Arrivé : Sa Poudre Dodo efface le texte de la prochaine carte que l\'adversaire joue ici.',
  onFoeHere((g,c,x) => { if (!c.fl.used) { c.fl.used = 1; g.erase(x); } }));
X('Mackogneur', 5, 9, 'Arrivé : Enchaîne quatre coups de poing, chacun retirant 1 PC à une carte adverse ici au hasard.',
  arr((g,c) => { for (let k = 0; k < 4; k++) g.boost(pick(g, foes(g,c)), -1); }));
X('Grolem', 4, 6, 'Activation : Explose ! Retire 4 PC à chaque carte adverse ici, puis se détruit.',
  act((g,c) => { b(g, foes(g,c), -4); g.destroy(c); }));
X('Staross', 1, 2, 'Fin de tour : Son noyau rend leurs PC perdus à vos autres cartes ici.',
  end((g,c) => mates(g,c).forEach(x => g.heal(x))));
X('Luxray', 3, 4, 'Arrivé : Son regard perce les murs : la carte la plus coûteuse de la main adverse perd 3 PC.',
  arr((g,c) => g.boost(dearest(g, g.s.players[1 - c.p].hand), -3)));
X('Bétochef', 6, 12, 'Arrivé : Abat ses piliers sur la carte adverse la plus forte ici, qui perd 3 PC.',
  arr((g,c) => g.boost(strongest(g, foes(g,c)), -3)));

globalThis.EXTRA = EXTRA;
})();
