// Cartes sans effet dans le classeur, et Pokémon qui n'y figurent pas : effets inventés pour le jeu, cohérents avec chaque Pokémon.
// X(nom, coût, PC, texte, effet) ; quand le classeur donne un coût et des PC, ce sont les siens qui comptent.
(() => {
'use strict';
const {E, id, aura, allies, enemies, me, hand, deck, top, mates, foes, b, self, pick, some, theirs, byU, dearest, strongest, weakest, freeLane, led, behind, alone, next,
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

// ---- les Pokémon absents du classeur : ajoutés au jeu ----
const evolve = (g, c, name) => { const born = g.s.turn; g.become(c, id(name)); c.fl.born = born; g.say(`Évolution : ${name} !`, c.p); };

X('Parasect', 3, 4, 'Continu : Le champignon se nourrit : +2 PC par carte adverse ici qui a perdu des PC.',
  cont((g,c) => 2 * foes(g,c).filter(x => x.mod < 0).length));
X('Triopikeur', 3, 4, 'Arrivé : Creuse une galerie : envoie votre autre carte la plus faible ici vers un autre lieu et lui donne +4 PC.',
  arr((g,c) => { const x = weakest(g, mates(g,c)); if (x && g.push(x)) g.boost(x, 4); }));
X('Foretress', 3, 3, 'Arrivé : Sème des Picots : les deux prochaines cartes que l\'adversaire joue ici perdent 3 PC.',
  onFoeHere((g,c,x) => { if ((c.fl.used || 0) < 2) { c.fl.used = (c.fl.used || 0) + 1; g.boost(x, -3); } }));
X('Démanta', 2, 3, 'Continu : Plane avec ses Rémoraid : +2 PC par autre carte Eau que vous avez en jeu.',
  cont((g,c) => 2 * allies(g,c).filter(x => g.typesOf(x).includes(11)).length));
X('Hyporoi', 5, 7, 'Arrivé : Son tourbillon renvoie la carte adverse la plus faible ici dans la main de votre adversaire.',
  arr((g,c) => { const x = weakest(g, foes(g,c)); if (x) g.bounce(x); }));
X('Tutankafer', 4, 5, 'Continu : Momification : vos cartes détruites sur ce lieu reviennent dans votre main.',
  {onLoss:(g,c,x,how,lane) => { const pl = me(g,c); if (how === 'destroy' && x.p === c.p && lane === c.lane && !x.tok && pl.det.includes(x) && pl.hand.length < PT.HAND_MAX) { pl.det = pl.det.filter(y => y !== x); g.hold(x, c.p); } }});
X('Moyade', 3, 2, 'Passif : Corps Maudit : s\'il est détruit, efface le texte de toutes les cartes adverses de ce lieu.',
  {destroyed:(g,c,i) => g.side(1 - c.p, i).forEach(x => g.erase(x))});
X('Reshiram', 6, 8, 'Arrivé : Sa Flamme Bleue retire 2 PC à toutes les cartes adverses en jeu.',
  arr((g,c) => b(g, enemies(g,c), -2)));
X('Séracrawl', 6, 11, 'Fin de tour : Son corps de glace lui rend ses PC perdus, puis il gagne +1 PC.',
  end((g,c) => { g.heal(c); self(g,c,1); }));
X('Concombaffe', 3, 4, 'Riposte : La première fois qu\'il perd des PC, il expulse ses organes : la carte adverse la plus forte ici perd le double.',
  {hurt:(g,c) => g.boost(strongest(g, foes(g,c)), 2 * Math.min(0, c.mod))});
X('Dodoala', 2, 7, 'Continu : Dort debout : -5 PC tant qu\'il n\'a pas au moins 2 alliés ici.',
  cont((g,c) => mates(g,c).length >= 2 ? 0 : -5));
X('Denticrisse', 3, 3, 'Arrivé : Ses dents psychiques croquent, en fin de tour, la carte adverse la moins chère ici (coût 2 ou moins).',
  {after:(g,c) => { const x = g.cheapest(foes(g,c)); if (x && g.cost(x) <= 2) g.destroy(x); }});
X('Draïeul', 5, 7, 'Arrivé : Transmet sa sagesse : les cartes Dragon de votre main et de votre deck coûtent 2 de moins.',
  arr((g,c) => hand(g,c).concat(deck(g,c)).forEach(x => { if (g.typesOf(x).includes(16)) g.cheapen(x, 2); })));
X('Ékaïser', 6, 11, 'Continu : Ses écailles font bouclier : les PC de vos cartes ici ne peuvent pas être réduits.',
  {shield:() => true});
X('Cancrelove', 3, 4, 'Riposte : La première fois que l\'adversaire joue une carte ici, il file sur un autre lieu et gagne +4 PC.',
  onFoeHere((g,c) => { if (!c.fl.used) { c.fl.used = 1; if (g.push(c)) self(g,c,4); } }));
X('Ama-Ama', 5, 8, 'Continu : Tour de briques : ne peut être ni déplacé ni détruit, +2 PC par autre carte de votre côté ici.',
  {anchor:1, self:(g,c) => 2 * mates(g,c).length});
X('Nigosier', 2, 3, 'Riposte : La première fois qu\'il perd des PC, il recrache sa proie : la carte adverse la plus faible ici perd 4 PC.',
  {hurt:(g,c) => g.boost(weakest(g, foes(g,c)), -4)});
X('Wattapik', 2, 2, 'Continu : Champ Électrifié : vos autres cartes Électrik ici gagnent +2 PC.',
  aura((g,c,o) => o.p === c.p && o.lane === c.lane && o !== c && g.typesOf(o).includes(13), 2));
X('Hydragla', 4, 5, 'Arrivé : Prognathe : gagne +5 PC en fin de tour si l\'adversaire n\'a joué aucune carte ici.',
  {after:(g,c) => { if (!theirs(g,c).some(q => q.lane === c.lane)) self(g,c,5); }});
X('Nigirigon', 2, 2, 'Arrivé : Fait l\'appât : votre prochaine carte Eau jouée gagne +5 PC.',
  {arrive:(g,c) => g.prepare(c.p, {then:g.key(c)}), next:(g,x) => { if (g.typesOf(x).includes(11)) g.boost(x, 5); }});
X('Lestombaile', 3, 5, 'Arrivé : Largue un caillou : pose un Rocher Brut du côté adverse de ce lieu.',
  arr((g,c) => g.summon(1 - c.p, 'Rocher Brut', c.lane)));
X('Ferdeter', 4, 4, 'Continu : Chaque perte de PC qu\'il devrait subir le renforce d\'autant.',
  {factor:(g,c,x,n) => x === c && n < 0 ? -n : n});
X('Craparoi', 3, 4, 'Riposte : La première fois qu\'il perd des PC, sa Carapace Courroux lui donne +7 PC.',
  {hurt:(g,c) => self(g,c,7)});
X('Rongrigou', 4, 4, 'Arrivé : Gobe la carte la moins chère de votre main (défaussée) : +3 PC par point de son Coût.',
  arr((g,c) => { const x = g.cheapest(hand(g,c)); if (x) { const n = 3 * g.cost(x); if (g.discard(x)) self(g,c,n); } }));
X('Blancoton', 3, 3, 'Activation : Aigrettes : rend leurs PC perdus à toutes vos cartes en jeu et gagne +2 PC.',
  act((g,c) => { allies(g,c).forEach(x => g.heal(x)); self(g,c,2); }));
X('Torgamord', 4, 6, 'Arrivé : Croque la carte adverse la plus chère ici, qui perd 1 PC par point de son Coût.',
  arr((g,c) => { const x = dearest(g, foes(g,c)); if (x) g.boost(x, -g.cost(x)); }));
X('Fulgudog', 3, 3, 'Déplaçable à chaque tour. Chaque course donne +1 Énergie au tour suivant.',
  {move:99, moved:(g,c) => g.addEnergy(c.p, 1)});
X('Monthracite', 5, 7, 'Arrivé : Déverse son charbon : les cartes Feu de votre main gagnent +4 PC.',
  arr((g,c) => b(g, hand(g,c).filter(x => g.typesOf(x).includes(10)), 4)));
X('Pomdrapi', 3, 4, 'Arrivé : Son acide ronge les renforts : les cartes adverses ici aux PC augmentés perdent 4 PC.',
  arr((g,c) => b(g, foes(g,c).filter(x => x.mod > 0), -4)));
X('Dratatin', 3, 3, 'Fin de tour : Suinte son nectar : +1 PC à votre carte la plus faible en jeu.',
  end((g,c) => g.boost(weakest(g, [c, ...allies(g,c).filter(x => x !== c)]), 1)));
X('Angoliath', 5, 8, 'Arrivé : Agrippe avec ses cheveux une carte adverse d\'un autre lieu, la tire ici et lui retire 3 PC.',
  arr((g,c) => { const x = pick(g, enemies(g,c).filter(y => y.lane !== c.lane)); if (x && g.move(x, c.lane)) g.boost(x, -3); }));
X('Charmilly', 2, 2, 'Continu : Mille parfums : +1 PC par type différent parmi vos autres cartes en jeu.',
  cont((g,c) => new Set(allies(g,c).filter(x => x !== c).flatMap(x => g.typesOf(x))).size));
X('Beldeneige', 3, 3, 'Continu : Sa tête de glace annule la première perte de PC ; une fois brisée, il gagne +4 PC.',
  cont((g,c) => c.fl.busted ? 4 : 0));
X('Zarude', 5, 7, 'Arrivé : Liane de la jungle : +3 PC à vos autres cartes Plante ou Ténèbres en jeu.',
  arr((g,c) => b(g, allies(g,c).filter(x => x !== c && g.typesOf(x).some(t => t === 12 || t === 17)), 3)));
X('Regieleki', 4, 4, 'Arrivé : Transistor : +1 Énergie au tour suivant et +3 PC par autre carte Électrik que vous avez en jeu.',
  arr((g,c) => { g.addEnergy(c.p, 1); self(g,c, 3 * allies(g,c).filter(x => x !== c && g.typesOf(x).includes(13)).length); }));
X('Sylveroy', 6, 9, 'Arrivé : Le roi appelle sa monture : Blizzeval ou Spectreval rejoint votre main et coûte 3 de moins.',
  arr((g,c) => g.give(c.p, id(pick(g, ['Blizzeval','Spectreval'])), {less:3})));
X('Fragroin', 3, 4, 'Arrivé : Odeur tenace : les cartes que l\'adversaire joue ici au prochain tour perdent 4 PC.',
  onFoeHere((g,c,x) => { if (g.s.turn === c.fl.born + 1) g.boost(x, -4); }));
X('Gambex', 3, 3, 'Arrivé : Première Impression : +5 PC s\'il n\'a aucun allié sur ce lieu.',
  arr((g,c) => { if (alone(g,c)) self(g,c,5); }));
X('Pohmarmotte', 3, 3, 'Activation : Second Souffle : ramène ici votre dernière carte détruite, mais perd 2 PC.',
  act((g,c) => { const pl = me(g,c), x = top(pl.det.filter(y => !y.tok)); if (x && c.lane >= 0 && !g.full(c.p, c.lane)) { pl.det = pl.det.filter(y => y !== x); g.summon(c.p, x, c.lane); self(g,c,-2); } }));
X('Famignol', 3, 2, 'Arrivé : La famille s\'installe : une copie sans texte apparaît sur chacun des autres lieux.',
  arr((g,c) => [0,1,2].filter(i => i !== c.lane).forEach(i => g.summon(c.p, c.tok || c.id, i, {ab:0}))));
X('Briochien', 3, 5, 'Fin de tour : Sa bonne odeur de pain chaud donne +2 PC à la carte la moins chère de votre main.',
  end((g,c) => g.boost(g.cheapest(hand(g,c)), 2)));
X('Arboliva', 4, 5, 'Fin de tour : Arrose d\'huile parfumée : +1 PC à vos autres cartes ici.',
  end((g,c) => b(g, mates(g,c), 1)));
X('Ampibidou', 4, 6, 'Riposte : La première fois qu\'il perd des PC, il se charge : +3 Énergie au tour suivant.',
  {hurt:(g,c) => g.addEnergy(c.p, 3)});
X('Dogrino', 4, 5, 'Continu : Chien de garde : vos cartes de coût 2 ou moins ici gagnent +3 PC.',
  aura((g,c,o) => o.p === c.p && o.lane === c.lane && o !== c && g.cost(o) <= 2, 3));
X('Tag-Tag', 3, 3, 'Arrivé : Gribouillage : copie le texte de la dernière carte jouée par l\'adversaire et l\'active.',
  arr((g,c) => { const q = top([...g.s.before, ...theirs(g,c)].filter(r => r.p !== c.p)), x = q && byU(g, q.u); if (x && !g.ability(x).copycat) { g.copyText(c, x); g.arrive(c); } }));
X('Virevorreur', 3, 4, 'Déplaçable une fois. En roulant, laisse des ronces : -2 PC aux cartes adverses du lieu quitté.',
  {move:1, moved:(g,c,from) => b(g, g.side(1 - c.p, from), -2)});
X('Terracruel', 4, 5, 'Arrivé : Son mycélium efface le texte des cartes adverses Continu de ce lieu.',
  arr((g,c) => foes(g,c).filter(x => g.kind(x, 'T')).forEach(x => g.erase(x))));
X('Scovilain', 3, 4, 'Arrivé : Deux têtes : +3 PC à une carte alliée ici et -3 PC à une carte adverse ici.',
  arr((g,c) => { g.boost(pick(g, mates(g,c)), 3); g.boost(pick(g, foes(g,c)), -3); }));
X('Bérasca', 4, 4, 'Activation : Seconde chance : remet en main votre dernière carte détruite, qui coûte 2 de moins.',
  act((g,c) => { const pl = me(g,c), x = top(pl.det.filter(y => !y.tok)); if (x && pl.hand.length < PT.HAND_MAX) { pl.det = pl.det.filter(y => y !== x); g.hold(x, c.p); g.cheapen(x, 2); } }));
X('Triopikeau', 2, 3, 'Arrivé : Trois têtes surgissent : sur chaque lieu, une carte adverse au hasard perd 1 PC.',
  arr((g,c) => [0,1,2].forEach(i => g.boost(pick(g, g.side(1 - c.p, i)), -1))));
X('Floréclat', 4, 5, 'Riposte : La première fois qu\'il perd des PC, ses débris toxiques retirent 3 PC à chaque carte adverse ici.',
  {hurt:(g,c) => b(g, foes(g,c), -3)});
X('Balbalèze', 5, 7, 'Objectif : Avoir 3 autres cartes de votre côté ici -> Son lard le rend colossal : +8 PC.',
  goal((g,c) => mates(g,c).length >= 3, (g,c) => self(g,c,8)));
X('Deusolourdo', 3, 3, 'Fin de partie : Gagne +2 PC par carte dans votre main.',
  {final:(g,c) => self(g,c, 2 * hand(g,c).length)});
X('Théffroyable', 3, 3, 'Arrivé : Sirote 3 PC à la carte adverse la plus forte ici et les sert à votre carte la plus faible ici.',
  arr((g,c) => { const x = strongest(g, foes(g,c)); if (!x) return; const n = -(g.boost(x, -3) || 0); g.boost(weakest(g, [c, ...mates(g,c)]), n); }));
X('Pomdorochi', 5, 7, 'Continu : Sept têtes de pomme : +2 PC par autre carte Plante ou Dragon que vous avez en jeu.',
  cont((g,c) => 2 * allies(g,c).filter(x => x !== c && g.typesOf(x).some(t => t === 12 || t === 16)).length));
X('Cosmog', 1, 0, 'Passif : Après deux tours en jeu, évolue en Cosmovum.',
  {turn:(g,c) => { if (g.s.turn - c.fl.born >= 2) evolve(g, c, 'Cosmovum'); }});
X('Cosmovum', 3, 1, 'Passif : Au tour suivant, évolue en Solgaleo si vous menez ici, sinon en Lunala.',
  {turn:(g,c) => { if (g.s.turn > c.fl.born) evolve(g, c, led(g,c) ? 'Solgaleo' : 'Lunala'); }});
X('Type:0', 3, 3, 'Passif : Quand une autre de vos cartes est détruite, brise son casque et devient Silvallié.',
  {onLoss:(g,c,x,how) => { if (how === 'destroy' && x.p === c.p && c.lane >= 0) evolve(g, c, 'Silvallié'); }});
X('Meltan', 1, 2, 'Objectif : Avoir 2 autres cartes de coût 1 en jeu -> Les Meltan fusionnent : devient Melmetal.',
  goal((g,c) => allies(g,c).filter(x => x !== c && g.cost(x) === 1).length >= 2, (g,c) => evolve(g, c, 'Melmetal')));
X('Wushours', 2, 3, 'Fin de tour : À partir du tour 4, si vous menez ici, termine son entraînement et devient Shifours.',
  end((g,c) => { if (g.s.turn >= 4 && led(g,c)) evolve(g, c, 'Shifours'); }));

globalThis.EXTRA = EXTRA;
})();
