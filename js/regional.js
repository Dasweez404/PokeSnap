// Formes régionales absentes du classeur : coût, PC, texte et effet propres à ce jeu.
(() => {
'use strict';
const {E, me, them, hand, deck, ohand, odeck, top, mates, foes, allies, enemies, b, self, pick, some, txt, others, elsewhere, otherAllies, mine, theirs,
  dearest, cheapest, strongest, weakest, destroyAll, freeLane, full, bothFull, led, behind, alone, next, nextHere, onPlayMine, onPlayHere, onFoeHere,
  aura, ally, allyHere, foeHere, cont, arr, end, act, skill, goal, cost, rocks} = FXLIB;
const EXTRA = {};
const X = (name, k, p, text, def) => { EXTRA[name] = [k, p, text]; E(name, def); };
const types = (g,x,t) => g.typesOf(x).includes(t);

X('Rattata d\'Alola', 1, 1, 'Arrivée : défaussez votre carte la moins chère et piochez une carte.', arr((g,c) => { g.discard(cheapest(g, hand(g,c))); g.draw(c.p, 1); }));
X('Rattatac d\'Alola', 3, 3, 'Continu : +1 PC par carte dans la défausse des deux joueurs.', cont(g => g.s.players.reduce((s,pl) => s + pl.disc.length, 0)));
X('Sabelette d\'Alola', 1, 2, 'Continu : +3 PC tant qu\'un allié Glace est ici.', cont((g,c) => mates(g,c).some(x => types(g,x,15)) ? 3 : 0));
X('Sablaireau d\'Alola', 3, 5, 'Continu : les PC de vos cartes de coût 2 ou moins ici ne peuvent pas être réduits.', {factor:(g,c,x,n) => n < 0 && x.p === c.p && x.lane === c.lane && g.cost(x) <= 2 ? 0 : n});
X('Goupix d\'Alola', 2, 2, 'Arrivée : ajoute un Sort Boréal (Rappel) dans votre main.', arr((g,c) => g.give(c.p, 'Sort Boréal (Rappel)')));
X('Taupiqueur d\'Alola', 1, 2, 'Arrivée : glisse un Rocher Brut dans les deux decks.', arr((g,c) => { rocks(g, c.p, 1); rocks(g, 1 - c.p, 1); }));
X('Triopikeur d\'Alola', 3, 5, 'Arrivée : détruit les Rocher Brut en jeu et gagne +3 PC par Rocher.', arr((g,c) => self(g,c, 3 * destroyAll(g, g.all().filter(x => x.tok === 'Rocher Brut')))));
X('Miaouss d\'Alola', 1, 1, 'Fin de tour : si l\'adversaire a 4 cartes ou plus en main, gagne +1 PC.', end((g,c) => { if (ohand(g,c).length >= 4) self(g,c,1); }));
X('Persian d\'Alola', 3, 4, 'Arrivée : la carte la plus chère de la main adverse coûte 1 de plus.', arr((g,c) => g.cheapen(dearest(g, ohand(g,c)), -1)));
X('Racaillou d\'Alola', 1, 2, 'Détruit : +1 Énergie au prochain tour.', {destroyed:(g,c) => g.addEnergy(c.p, 1)});
X('Gravalanch d\'Alola', 3, 4, 'Arrivée : -3 PC à vous-même et à la carte adverse la plus forte ici.', arr((g,c) => { g.boost(c, -3); g.boost(strongest(g, foes(g,c)), -3); }));
X('Grolem d\'Alola', 5, 9, 'Arrivée : détruit la carte la plus faible de chaque camp ici.', arr((g,c) => [g.side(0, c.lane), g.side(1, c.lane)].forEach(l => g.destroy(weakest(g, l.filter(x => x !== c))))));
X('Tadmorv d\'Alola', 2, 3, 'Arrivée : glisse un Tutankafer dans votre deck.', arr((g,c) => g.shuffleIn(c.p, 'Tutankafer')));
X('Grotadmorv d\'Alola', 4, 3, 'Activation : absorbe vos autres cartes ici.', act((g,c) => mates(g,c).slice().forEach(x => g.absorb(c, x))));
X('Noadkoko d\'Alola', 6, 11, 'Continu : +6 PC aux lieux voisins.', {lane:(g,c,p,i) => p === c.p && Math.abs(i - c.lane) === 1 ? 6 : 0});
X('Ossatueur d\'Alola', 3, 4, 'Arrivée : ramène en main votre dernière carte détruite avec +2 PC.', arr((g,c) => { const x = top(me(g,c).det); if (x && g.bounce(x)) g.boost(x, 2); }));
X('Ponyta de Galar', 1, 2, 'Arrivée : rend leurs PC perdus à vos autres cartes ici.', arr((g,c) => mates(g,c).forEach(x => g.shift(x, Math.max(0, -x.mod)))));
X('Galopa de Galar', 3, 5, 'Déplaçable une fois. Lors du déplacement, +2 PC à un allié à l\'arrivée.', {move:1, moved:(g,c) => g.boost(pick(g, mates(g,c)), 2)});
X('Ramoloss de Galar', 2, 4, 'Après son arrivée : s\'il reste de l\'Énergie à la fin du tour, +3 PC.', {after:(g,c) => { if (me(g,c).energy > 0) self(g,c,3); }});
X('Flagadoss de Galar', 4, 5, 'Activation : échange ses PC avec la carte adverse la plus forte ici.', act((g,c) => { const x = strongest(g, foes(g,c)); if (x) { const d = g.power(x) - g.power(c); g.boost(c, d); g.boost(x, -d); } }));
X('Canarticho de Galar', 2, 3, 'Fin de tour : +2 PC si un seul adversaire est ici.', end((g,c) => { if (foes(g,c).length === 1) self(g,c,2); }));
X('Smogogo de Galar', 4, 6, 'Continu : les effets Continu adverses ici sont sans effet.', {stops:true});
X('M. Mime de Galar', 3, 3, 'Arrivée : copie dans votre main la dernière carte jouée par l\'adversaire.', arr((g,c) => { const q = top([...g.s.before, ...theirs(g,c)].filter(r => r.p !== c.p)); if (q) g.give(c.p, q.tok || q.id); }));
X('Artikodin de Galar', 5, 7, 'Arrivée : la main adverse entière coûte 1 de plus.', arr((g,c) => ohand(g,c).forEach(x => g.cheapen(x, -1))));
X('Électhor de Galar', 4, 7, 'Arrivée : +3 PC si vous menez dans exactement un lieu.', arr((g,c) => { if (g.lanesLed(c.p) === 1) self(g,c,3); }));
X('Sulfura de Galar', 5, 6, 'Fin de tour : vole 1 PC à un adversaire au hasard.', end((g,c) => { const x = pick(g, enemies(g,c)); if (x) { const had = x.mod; g.boost(x, -1); self(g,c, had - x.mod); } }));
X('Roigada de Galar', 3, 4, 'Arrivée : la prochaine carte que vous jouez reçoit le texte de la dernière carte de votre défausse.', {arrive:(g,c) => next(g,c), next:(g,x) => { const y = top(g.s.players[x.p].disc); if (y) g.copyText(x, y); }});
X('Zigzaton de Galar', 1, 2, 'Embuscade : -1 PC à la carte adverse qui arrive ici.', onFoeHere((g,c,x) => g.boost(x, -1)));
X('Linéon de Galar', 2, 3, 'Arrivée : -2 PC à la carte adverse la moins chère ici.', arr((g,c) => g.boost(cheapest(g, foes(g,c)), -2)));
X('Darumarond de Galar', 2, 4, 'Continu : +2 PC par carte Glace chez vous en jeu.', cont((g,c) => 2 * allies(g,c).filter(x => types(g,x,15)).length));
X('Darumacho de Galar', 4, 5, 'Fin de tour : si ce lieu est perdu, gagne +4 PC.', end((g,c) => { if (behind(g,c)) self(g,c,4); }));
X('Tutafeh de Galar', 1, 1, 'Quand une autre de vos cartes est détruite, gagne +2 PC.', {onLoss:(g,c,x,how) => { if (how === 'destroy' && x.p === c.p) self(g,c,2); }});
X('Limonde de Galar', 3, 5, 'Piège : la première carte adverse qui se pose ici perd 3 PC.', onFoeHere((g,c,x) => { if (!c.fl.used) { c.fl.used = 1; g.boost(x, -3); } }));
X('Caninos de Hisui', 2, 3, 'Continu : +2 PC si vous avez un Rocher Brut en jeu.', cont((g,c) => g.board(c.p).some(x => x.tok === 'Rocher Brut') ? 2 : 0));
X('Arcanin de Hisui', 5, 8, 'Arrivée : +3 PC par Rocher Brut en jeu.', arr((g,c) => self(g,c, 3 * g.all().filter(x => x.tok === 'Rocher Brut').length)));
X('Voltorbe de Hisui', 1, 3, 'Fin de partie : explose, -3 PC aux adversaires ici, puis se détruit.', {final:(g,c) => { b(g, foes(g,c), -3); g.destroy(c); }});
X('Électrode de Hisui', 3, 4, 'Activation : se détruit pour +3 Énergie au prochain tour.', act((g,c) => { if (g.destroy(c)) g.addEnergy(c.p, 3); }));
X('Typhlosion de Hisui', 4, 6, 'Arrivée : -1 PC aux adversaires ici par carte détruite pendant la partie.', arr((g,c) => b(g, foes(g,c), -Math.min(4, g.s.destroyed))));
X('Qwilfish de Hisui', 2, 2, 'Riposte : -4 PC à la carte adverse la plus forte ici.', {hurt:(g,c) => g.boost(strongest(g, foes(g,c)), -4)});
X('Farfuret de Hisui', 1, 2, 'Arrivée : +3 PC si un adversaire ici a des PC réduits.', arr((g,c) => { if (foes(g,c).some(x => x.mod < 0)) self(g,c,3); }));
X('Fragilady de Hisui', 3, 4, 'Continu : +4 PC si vous menez dans les deux autres lieux.', cont((g,c) => elsewhere(c).every(i => g.winning(c.p, i)) ? 4 : 0));
X('Zorua de Hisui', 1, 1, 'Fin de partie : prend les PC de la carte la plus forte ici.', {final:(g,c) => { const x = strongest(g, others(g,c)); if (x) self(g,c, Math.max(0, g.value(x) - g.value(c))); }});
X('Zoroark de Hisui', 5, 6, 'Arrivée : copie le texte et les PC de la carte la plus forte ici.', arr((g,c) => { const x = strongest(g, others(g,c)); if (x && !g.ability(x).copycat) { g.setPower(c, g.value(x)); g.copyText(c, x); g.arrive(c); } }));
X('Gueriaigle de Hisui', 4, 6, 'Déplaçable à chaque tour. Continu : +2 PC tant qu\'il est en première ligne.', {move:99, self:(g,c) => g.front(c) ? 2 : 0});
X('Colimucus de Hisui', 2, 5, 'Continu : ses PC ne peuvent pas être réduits, mais il ne peut en gagner aucun.', {sturdy:true, factor:(g,c,x,n) => x === c && n > 0 ? 0 : n});
X('Séracrawl de Hisui', 6, 12, 'Continu : les cartes adverses ici coûtant 2 ou moins subissent -2 PC.', aura((g,c,o) => foeHere(g,c,o) && g.cost(o) <= 2, -2));
X('Axoloto de Paldea', 2, 3, 'Arrivée : glisse un Tutankafer dans votre deck et piochez une carte.', arr((g,c) => { g.shuffleIn(c.p, 'Tutankafer'); g.draw(c.p, 1); }));
globalThis.EXTRA = EXTRA;
})();
