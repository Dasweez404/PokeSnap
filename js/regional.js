// Formes régionales absentes du classeur : coût, PC, texte et effet propres à ce jeu.
(() => {
'use strict';
const {E, me, them, hand, deck, ohand, odeck, top, mates, foes, allies, enemies, b, self, pick, some, txt, others, elsewhere, otherAllies, mine, theirs,
  dearest, cheapest, strongest, weakest, destroyAll, freeLane, full, bothFull, led, behind, alone, next, nextHere, onPlayMine, onPlayHere, onFoeHere,
  aura, ally, allyHere, foeHere, cont, arr, end, act, skill, goal, cost, rocks} = FXLIB;
const EXTRA = {};
const X = (name, k, p, text, def) => { EXTRA[name] = [k, p, text]; E(name, def); };
const types = (g,x,t) => g.typesOf(x).includes(t);

X('Rattatac d\'Alola', 3, 3, 'Continu : +1 PC par carte dans la défausse des deux joueurs.', cont(g => g.s.players.reduce((s,pl) => s + pl.disc.length, 0)));
X('Sablaireau d\'Alola', 3, 5, 'Continu : les PC de vos cartes de coût 2 ou moins ici ne peuvent pas être réduits.', {factor:(g,c,x,n) => n < 0 && x.p === c.p && x.lane === c.lane && g.cost(x) <= 2 ? 0 : n});
X('Triopikeur d\'Alola', 3, 5, 'Arrivée : détruit les Rocher Brut en jeu et gagne +3 PC par Rocher.', arr((g,c) => self(g,c, 3 * destroyAll(g, g.all().filter(x => x.tok === 'Rocher Brut')))));
X('Persian d\'Alola', 3, 4, 'Arrivée : la carte la plus chère de la main adverse coûte 1 de plus.', arr((g,c) => g.cheapen(dearest(g, ohand(g,c)), -1)));
X('Grolem d\'Alola', 5, 9, 'Arrivée : détruit la carte la plus faible de chaque camp ici.', arr((g,c) => [g.side(0, c.lane), g.side(1, c.lane)].forEach(l => g.destroy(weakest(g, l.filter(x => x !== c))))));
X('Grotadmorv d\'Alola', 4, 3, 'Activation : absorbe vos autres cartes ici.', act((g,c) => mates(g,c).slice().forEach(x => g.absorb(c, x))));
X('Noadkoko d\'Alola', 6, 11, 'Continu : +6 PC aux lieux voisins.', {lane:(g,c,p,i) => p === c.p && Math.abs(i - c.lane) === 1 ? 6 : 0});
X('Ossatueur d\'Alola', 3, 4, 'Arrivée : ramène en main votre dernière carte détruite avec +2 PC.', arr((g,c) => { const x = top(me(g,c).det); if (x && g.bounce(x)) g.boost(x, 2); }));
X('Galopa de Galar', 3, 5, 'Déplaçable une fois. Lors du déplacement, +2 PC à un allié à l\'arrivée.', {move:1, moved:(g,c) => g.boost(pick(g, mates(g,c)), 2)});
X('Flagadoss de Galar', 4, 5, 'Activation : échange ses PC avec la carte adverse la plus forte ici.', act((g,c) => { const x = strongest(g, foes(g,c)); if (x) { const d = g.power(x) - g.power(c); g.boost(c, d); g.boost(x, -d); } }));
X('Smogogo de Galar', 4, 6, 'Continu : les effets Continu adverses ici sont sans effet.', {stops:true});
X('Artikodin de Galar', 5, 7, 'Arrivée : la main adverse entière coûte 1 de plus.', arr((g,c) => ohand(g,c).forEach(x => g.cheapen(x, -1))));
X('Électhor de Galar', 4, 7, 'Arrivée : +3 PC si vous menez dans exactement un lieu.', arr((g,c) => { if (g.lanesLed(c.p) === 1) self(g,c,3); }));
X('Sulfura de Galar', 5, 6, 'Fin de tour : vole 1 PC à un adversaire au hasard.', end((g,c) => { const x = pick(g, enemies(g,c)); if (x) { const had = x.mod; g.boost(x, -1); self(g,c, had - x.mod); } }));
X('Roigada de Galar', 3, 4, 'Arrivée : la prochaine carte que vous jouez reçoit le texte de la dernière carte de votre défausse.', {arrive:(g,c) => next(g,c), next:(g,x) => { const y = top(g.s.players[x.p].disc); if (y) g.copyText(x, y); }});
X('Darumacho de Galar', 4, 5, 'Fin de tour : si ce lieu est perdu, gagne +4 PC.', end((g,c) => { if (behind(g,c)) self(g,c,4); }));
X('Limonde de Galar', 3, 5, 'Piège : la première carte adverse qui se pose ici perd 3 PC.', onFoeHere((g,c,x) => { if (!c.fl.used) { c.fl.used = 1; g.boost(x, -3); } }));
X('Arcanin de Hisui', 5, 8, 'Arrivée : +3 PC par Rocher Brut en jeu.', arr((g,c) => self(g,c, 3 * g.all().filter(x => x.tok === 'Rocher Brut').length)));
X('Électrode de Hisui', 3, 4, 'Activation : se détruit pour +3 Énergie au prochain tour.', act((g,c) => { if (g.destroy(c)) g.addEnergy(c.p, 3); }));
X('Typhlosion de Hisui', 4, 6, 'Arrivée : -1 PC aux adversaires ici par carte détruite pendant la partie.', arr((g,c) => b(g, foes(g,c), -Math.min(4, g.s.destroyed))));
X('Fragilady de Hisui', 3, 4, 'Continu : +4 PC si vous menez dans les deux autres lieux.', cont((g,c) => elsewhere(c).every(i => g.winning(c.p, i)) ? 4 : 0));
X('Zoroark de Hisui', 5, 6, 'Arrivée : copie le texte et les PC de la carte la plus forte ici.', arr((g,c) => { const x = strongest(g, others(g,c)); if (x && !g.ability(x).copycat) { g.setPower(c, g.value(x)); g.copyText(c, x); g.arrive(c); } }));
X('Gueriaigle de Hisui', 4, 6, 'Déplaçable à chaque tour. Continu : +2 PC tant qu\'il est en première ligne.', {move:99, self:(g,c) => g.front(c) ? 2 : 0});
X('Séracrawl de Hisui', 6, 12, 'Continu : les cartes adverses ici coûtant 2 ou moins subissent -2 PC.', aura((g,c,o) => foeHere(g,c,o) && g.cost(o) <= 2, -2));
// Excavarenne et Karaclée : passées dans la « Réserve » du classeur, effets inventés
X('Excavarenne', 5, 5, 'Arrivée : déterre une de vos cartes défaussées et la remet en main avec +2 PC.',
  arr((g,c) => { const x = pick(g, me(g,c).disc.filter(y => !y.tok)); if (x && hand(g,c).length < PT.HAND_MAX) { me(g,c).disc = me(g,c).disc.filter(y => y !== x); g.hold(x, c.p); g.boost(x, 2); } }));
X('Karaclée', 3, 4, 'Fin de tour : s\'entraîne et gagne +2 PC s\'il vous reste de l\'Énergie.', end((g,c) => { if (me(g,c).energy > 0) self(g,c,2); }));
globalThis.EXTRA = EXTRA;
})();
