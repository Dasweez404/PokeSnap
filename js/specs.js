// Un talent par Pokémon : id|nom|description (voir talents.js pour la syntaxe).
globalThis.SPECS = `
3|Parfum Capiteux|A attire;A poison f;F +1 moi
6|Brasier|A brule F;T +4 moi ?perd
9|Torrent|A souffle F;T +3 moi ?perd
12|Poudre Dodo|A -2 f ?nombre
15|Essaim|T +2*type moi
18|Piqué en Rase-Flots|A souffle f;T +2*dep moi
20|Cran|R +4
22|Endurance|E +2
24|Intimidation|A -1 *f
26|Paratonnerre|A -2 F;A energie1 ?Ele
28|Roulé-Épines|R -2 *f
31|Instinct Maternel|A invoque nidoran;T +1 *a
34|Coup de Queue|A -3 F;A souffle f
36|Garde Magik|T garde;A +1 M
38|Sécheresse|A brule F;A +1 A:Feu
40|Berceuse|A dort F;A dort f
45|Pose Spore|A dort F;F poison f
47|Champignon Parasite|A vole1 F;A vole1 f
49|Écran Poudre|T immu;A poison f
51|Piège Sable|E -1 n;T ancre
53|Technicien|T +1 pe
55|Ciel Gris|A reset *f;A pioche1
59|Cœur Noble|A -2 *f;P +2 n
62|Poing Aquatique|A -2 F;A +3 moi ?fort
65|Cerveau en Expansion|H +1;A pioche1
68|Quatre Bras|A -1 *f;A gonfle
71|Digestion|A mange;A -1 *f
73|Filet Venimeux|A attire;A poison *f
76|Destruction|A -2 *f;A boom
78|Corps Ardent|A -2 F;A fuit;M +3
80|Régé-Force|T ancre;F +1 moi ?tard;R soin moi
85|Trois Têtes|A +2 t3
87|Corps Gel|A soin *a;A +1 *a
89|Puanteur|E poison n
91|Coque Armure|T solide;T +3 moi ?fort
94|Corps Maudit|A vole2 F;D renait1
97|Hypnose|A dort F;A -1 F
99|Pince-Masse|A +4 moi ?fort
101|Boom Final|A -2 *f;A boom;D energie2
103|Récolte|F rabais1
105|Armurbaston|T solide;T +3 moi ?seul
106|Pied Voltige|A +4 moi ?nombre
107|Poing de Fer|A -3 f
110|Gaz Inhibiteur|A reset *f;A poison *f ?nombre
115|Poche Maternelle|A essaime;T +1 pe
119|Corne Protectrice|T ancre;T +2 *a:Eau
121|Noyau Mystérieux|A soin *a;R +4
124|Baiser Glacé|A fige F;A vole1 F
127|Brise Moule|A reset F;A -2 *f
128|Colérique|R +4;A -1 F
130|Fureur des Flots|H +1;A gonfle
131|Traversée|A rallie;A +2 *a
132|Imposteur|A copie f
134|Hydratation|A soin A;A +1 A:Eau
135|Pied Véloce|A -2 F;A energie1
136|Poche de Feu|A brule F;T +3 moi ?statut
139|Spirale Antique|F +1*eng moi
141|Faux Fossiles|A -3 f;A detruit z
142|Proie des Cieux|A attire;A -3 f
143|Gros Dodo|A dort moi;F +3 moi ?dort
144|Blizzard|A fige *f;A -2 Fp
145|Cage-Éclair|A -2 Rp;A energie1
146|Danse Flamme|A brule *f;D renait2
149|Multiécaille|T solide;A rallie;H +1
150|Pression Mentale|A +2*adv moi;A reset F
151|Ancêtre Commun|A rejoue;A pioche1
154|Arôme Apaisant|A +1 D;F soin *a
157|Éruption|A -1 *f ?tot;A brule *f
160|Mâchouille|A -3 F ?fort;A +3 moi ?degat
162|Fouille|A pioche1
164|Vol Silencieux|A rabais1
166|Lueur des Étoiles|T +3 moi ?tard
168|Toile Gluante|E -1 n;E fige n
169|Infiltration|A vole2 F;A souffle f
171|Lumiattirance|A attire;T +2 moi ?nombre
178|Passé et Futur|A +3 haut;Z +2 *a
181|Phare|A +2 *a:Ele;A energie1
182|Danse des Pétales|F soin *a;F +1 a
184|Coloforce|A +4 moi ?Eau;A +2 moi ?Fee
185|Faux Arbre|T ancre;T +3 moi ?seul
186|Meneur de Chœur|T +1 A:Eau;P +1 n
189|Spores Coton|A essaime
192|Force Soleil|H +1
195|Inconscient|A reset *f
196|Miroir Magik|T garde;A pioche1;A -1 *f
197|Clair de Lune|T immu;F +2 moi ?impair
199|Sagesse Royale|A pioche1;A soin *a
201|Alphabet Secret|A +3 haut
202|Riposte Miroir|T ancre;R vole2 F
205|Carapace d'Acier|T ancre;R -2 *f
208|Mâchoires Foreuses|T solide;A -1 *f ?nombre
210|Grands Crocs|A -2 F
212|Danse Lames|A gonfle
213|Bocal à Baies|T solide;F +1 a
214|Mégacorne|A souffle F;R +3
219|Armumagma|E brule n;T ancre
224|Ventouse|A attire;A -1 F
225|Cadeau|A +1 D
226|Vol Plané Marin|T +1 A:Eau;T +2*dep moi
227|Plumes Endurcies|T solide;E -1 n
229|Hurlement de Meute|A appel;A brule f
230|Sommeil Abyssal|H +1;A -2 *f ?tard
232|Fermeté|T solide;A +3 moi ?fort
235|Gribouille|A rejoue;A +1 a
237|Toupie|A -1 *f;A fuit
241|Lait Meumeu|A soin *a;A +1 pe
242|Œuf de Bonheur|A +1 D;A pioche1
243|Foudre Errante|F fuit;M +3;A energie1
244|Rugissement Volcanique|A brule *f;A +2 A:Feu
245|Purification|A soin A;A reset *f;F soin *a
248|Sable Volant|A -2 *f;F -1 *f
249|Gardien des Abysses|T bouclier;A souffle f
250|Arc-en-Ciel|A ranime;D renait3
251|Voyage Temporel|A ranime;F +1 A:Pla
254|Lame Feuille|A -3 f;A fuit;M +3
257|Turbo|F +2 moi;A brule f
260|Bras de Roc|A -2 *f;T +3 moi ?fort
262|Meute|T +2*type moi;A -1 F
267|Vorace|A vole1 f
269|Lueur Nocturne|A poison F;T +2 moi ?impair
272|Danse Endiablée|T +2 A:Eau ?impair;T +2 A:Pla ?pair
275|Éventails Tengu|A souffle F;A -2 *f
277|Cran Aérien|R +4;T +2*dep moi
279|Bec-Abri|A +2 main
282|Prescience|T protege;Z +3 *a
284|Ocelles Menaçants|A -1 *f;A souffle f
286|Poing Spore|A -2 F;A souffle F
289|Absentéisme|T -4 moi ?pair
291|Hyper Vitesse|F fuit;M +1
292|Garde Mystik|T solide;T immu
295|Vacarme|T echo;A -1 *f
297|Forte Poigne|A souffle F;A +2 moi ?fort
301|Charme Félin|A dort f;A pioche1
302|Farceur|A vole1 F;A rabais1
303|Fausse Mâchoire|A -2 F;A -1 f
306|Territoire|E -2 n;T +3 moi ?seul
308|Force Pure|A +1*adv moi;A pioche1
310|Crinière Électrique|A energie1;T +2*eng moi
311|Plus|T +3 moi ?duo;A energie1
312|Moins|T +3 moi ?duo;A -1 F
313|Signal Lumineux|A +2 *a:Ins;A attire
314|Meneur Nocturne|A rallie;P +1 n
317|Glouton|A defausse1;A +4 moi
319|Peau Dure|A -2 F;X -2 Rp
321|Masse Colossale|T +4 moi ?seul;A -1 *f
323|Solide Roc|T solide;A -2 F
324|Écran de Fumée|A reset *f;T +1 *a:Feu
326|Perle Psychique|A energie1;X energie2
327|Danse Titubante|A souffle Rp
330|Esprit du Désert|A -1 *f;A fuit;M -2 *f
332|Embuscade d'Épines|E -2 n
334|Chant Médecin|A soin A;A +1 *a
335|Rage Poison|A -2 F;T +3 moi ?degat
336|Lame Venin|A poison F;A +3 moi ?statut
337|Force Lunaire|T +3 moi ?impair;A -1 *f
338|Force Solaire|T +3 moi ?pair;F +1 a
340|Anticipation|T immu;A pioche1
342|Adaptabilité|A souffle f;T +2*type moi
344|Totem Ancien|A -1 *f;A soin *a
346|Lavabo|A attire;T garde
348|Cuirasse Primitive|T solide;A -1 F
350|Écaille Spéciale|H +1;A soin *a
351|Météo|F +1 moi ?tard;A pioche1
352|Homochromie|A copie F
354|Poupée Rancunière|A -1 F;X renait3
357|Récolte Fruitée|F +1 a;A pioche1
358|Carillon Guérisseur|A soin A;F soin *a
359|Présage|A -4 F ?perd;A pioche1
362|Mâchoire de Glace|A fige F;A -3 F
365|Banquise|A fige *f;A +3 moi ?Eau
367|Morsure des Abysses|A -3 f;A +2 moi ?tard
368|Baiser Abyssal|A vole2 f;A +1 a
369|Fossile Vivant|T ancre;H +1
370|Cœur d'Écaille|T +4 moi ?duo
373|Fureur du Ciel|A -2 *f ?nombre;A -2 F
376|Quatre Cerveaux|T solide;T double
377|Corps de Roc|T solide;T ancre;A +3 moi ?tard
378|Corps de Glace|T solide;A fige *f
379|Corps d'Acier|T bouclier;A -1 F
380|Rosée Protectrice|T protege;A soin A
381|Lumi-Éclat|A -3 F;A fuit;M energie1
382|Crachin Primordial|A -2 *f;A +2 A:Eau
383|Terre Primordiale|A brule *f;A +2 A:Sol;A +2 A:Feu
384|Air Lock|T silence;A -2 F
385|Vœu|A pioche2;A rabais2
386|Forme Ultime|A vole3 F;A pioche1
389|Forêt Vivante|F +1 *a
392|Brasier Martial|A -2 F;T +4 moi ?perd
395|Fierté Impériale|R +4;A +1 A:Eau
398|Téméraire|A -4 F;A -2 moi
400|Barrage de Castor|A reset *f;A +2 moi ?Eau
402|Violon Nocturne|P +1 n
405|Regard Perçant|E -2 n;A dupe
407|Bouquet Toxique|A poison *f;F -1 S
409|Charge Crânienne|A -5 F;A fuit
411|Bouclier Vivant|T bouclier
413|Cape de Feuilles|T +2 moi ?vide;H +1
414|Nectar Nocturne|A +2 ail
416|Ordre Royal|A invoque apitrini;T +1 A:Ins
417|Ramassage|A pioche1;A energie1
419|Nageoire Turbo|A rallie;A +1 A:Eau
421|Don Floral|T +1 *a ?pair;F +1 a ?impair
423|Glu Marine|A fige F;T immu
424|Double Queue|A +1 main;A rabais1
426|Ballon Fantôme|A rallie;R boom;D -3 *f
428|Oreilles-Ressorts|A souffle F;A fuit;M +2
429|Malédiction Chantée|A -1 Fp;A fige F
430|Parrain de la Nuit|P +1 n;A vole1 F
432|Acharné|A -2 f;T +2 moi ?gagne
435|Nuage Puant|A poison f;R poison *f
437|Cloche Ancienne|A rabais1;F soin *a
441|Perroquet|A rejoue
442|108 Âmes|A sacrifie;T +2*det moi
445|Piqué Sonique|A fuit;M -3 *f;M +2
448|Lecture d'Aura|T immu;T +2*adv moi
450|Tempête de Sable|F -1 *f
452|Dard Sournois|A poison F;A -2 f;F -1 S
454|Toxitouche|A poison F;T +2*stat moi
455|Piège Parfumé|A attire;A -2 f ?duo
457|Ailes de Lumière|A attire;A pioche1
460|Alerte Neige|A -2 *f ?tard;F fige F
461|Pickpocket|A vole3 F
462|Champ Magnétique|T ampli;A attire
463|Langue Gluante|A vole1 F;A attire
464|Perce-Roc|T solide;A -3 Fp
465|Lianes Emmêlées|E fige n;F +1 moi
466|Motorisé|A energie1;T +3 moi ?Ele
467|Canons de Magma|A brule F;A -2 F ?statut
468|Bonheur Ailé|A pioche1;A +2 *a
469|Ailes Vrombissantes|F +2 moi
470|Feuille Garde|F +1 moi;F soin *a
471|Rideau Neige|A fige *f;A -2 f
472|Soin Poison|T immu;A vole2 f
473|Défenses de Givre|T +3 moi ?tard;A -2 F
474|Mise à Jour|A turbo
475|Lame Chevaleresque|A -4 F ?fort;T +1 *a
476|Mini-Nez|A attire;T +1 *a
477|Mains des Limbes|A -2 *f;A detruit z
478|Souffle Spectral|A fige F;D -2 *f
479|Poltergeist Ménager|A rejoue;A fuit;X renait2
480|Savoir|A pioche2;A +1 M
481|Émotion|P +2 n;A +1 *a
482|Volonté|A energie2;A +2 A:Psy
483|Maître du Temps|A rejouetous
484|Espace Replié|T double
485|Cœur de Magma|A brule *f;T immu;R -3 *f
486|Début Calme|A invoque titans;T -8 moi ?tot;T immu;T solide
487|Monde Distorsion|T +2*det moi;A -2 Fp
488|Danse Lunaire|A soin A;T garde
489|Prince de la Mer|A pioche1;A +1 A:Eau
490|Cœur des Mers|A +2 A:Eau;A +2 M:Eau
491|Mauvais Rêve|A dort *f;F -1 S
492|Gratitude|A soin A;F +1 a
493|Multi-Type|T +1 A
494|Victoire|T +3 moi ?perd;Z +1 A
497|Regard Royal|A -1 *f;F +1 moi
500|Groin Ardent|A -4 F;A -1 moi;A brule F
503|Sabre Coquillage|A -4 F ?se;A -2 F
505|Guet Permanent|A pioche1;E +1
508|Grand Cœur|T garde;P +1 n
510|Chapardeur|A vole1 F;X renait2
512|Singe Feuillu|A pioche1;T +3 moi ?Feu
514|Singe Ardent|A -2 f;T +3 moi ?Eau
516|Singe Aquatique|A +2 a;T +3 moi ?Pla
518|Fumée des Songes|A dort *f ?nombre;A pioche1
521|Cœur de Coq|T solide;T +3 moi ?gagne
523|Foudre Zébrée|E energie1;A -2 F
526|Cristal Chargé|H +1;A -2 F ?tard
528|Narine Cœur|A +2 a;A dort f
530|Foreuse|A -3 F;A fuit;M -1 *f
531|Cœur Soin|A soin A;A +2 a
534|Poutre d'Acier|A souffle F;A +2 moi
537|Vibrations|A -1 *f;A +2 moi ?Eau
538|Projection de Judo|A souffle F;A -1 F
539|Poing Karaté|F +1 moi ?seul;A -2 f
542|Couture Maternelle|A +2 *a:Ins;A ranime
545|Cent Pattes|A poison F;F +1 moi
547|Brise Malice|A souffle Rp;A pioche1
549|Danse Fleurs|T +4 moi ?seul
553|Mâchoire du Désert|A -3 F;A detruit z
555|Ventre Ardent|A brule F;A brule f
556|Maracas|A +1 A:Pla;A -1 f
558|Maison de Pierre|T solide;A +2 moi ?vide
560|Mue|A vole1 F;R soin moi
561|Fresque Ancienne|T garde;A rabais1
563|Momie|A reset F;R -2 *f
565|Carapace Primitive|T solide;H +1
567|Défaitiste|T -4 moi ?perd
569|Décharge à Ciel Ouvert|A poison *f;X renait2
571|Illusion|A copie F;A souffle f
573|Coups Multiples|A -1 *f;A +1 moi
576|Regard Astral|E -1 n;A pioche1
579|Symbiose|A rallie;A +2 a
581|Ballet Gracieux|A fuit;M +3;A pioche1
584|Sorbet|T +3 moi ?Gla;A fige *f
586|Quatre Saisons|T +3 moi ?pair;T +1 *a:Pla
587|Vol Électrique|A energie1;A fuit;M +2
589|Double Lance|T +3 moi ?duo;A -2 F;A -1 f
591|Faux Objet|E dort n
593|Étreinte des Abysses|A vole2 F;R -2 *f
594|Vœu Soin|A soin A;P +1 n
596|Toile Électrique|A attire;A -2 F ?nombre
598|Épines de Fer|R -3 *f;T immu
601|Engrenages|T +2 *a:Aci;T +3 moi ?duo
604|Lévitation Voltaïque|A attire;A vole2 f
606|Signal Cosmique|A energie1;A rabais1
609|Flamme des Âmes|A brule *f;T +1*aff moi
612|Crocs Tranchants|A -4 F ?fort;A -1 f
614|Chasse-Neige|T +1*aff moi;A -3 f
615|Cristal de Neige|A -1 Fp;T +2 moi ?vide
617|Ninja Visqueux|A fuit;M -3 F
618|Piège Vaseux|E -2 n ?impair;A -1 *f
620|Arts Martiaux|A -3 F ?fort;T immu
621|Peau Rugueuse|R -2 *f;H +1
623|Poing Ancien|T +4 moi ?fort;T ancre
626|Charge Frontale|T solide;A -2 F;A souffle F
628|Cœur Vaillant|R +4;T +2 moi ?perd
630|Charognarde|T +2*det moi;A -2 z
631|Langue de Feu|A defausse1;A -2 *f;A -1 F
632|Colonie de Fer|F +1 *a:Ins;T +3 moi ?duo
635|Trois Gueules|A jette;A -3 *f
637|Danse Solaire|H +1;A +2 cont
638|Épée de Justice|A -4 F;A +1 A:Com
639|Lame Sacrée|A -2 *f;A +1 A:Com
640|Feuille de Justice|A soin A;A +1 A:Com
641|Vent Violent|A souffle Rp;F fuit;M +3
642|Orage Errant|F fuit;M -2 *f;A energie1
643|Flamme de Vérité|A -2 *f;T +5 moi ?gagne
644|Foudre des Idéaux|A -2 *f;T +6 moi ?perd
645|Terre Fertile|F +2 *a;A +1 A:Sol
646|Glaciation|A fige Fp;A -3 F
647|Lame Ointe|T +1 A:Com;A -3 F ?se
648|Chant Antique|A dort Fp;A +1 A
649|Pulsion Techno|A -3 Fp
652|Pare-Balles|T solide;A +2 *a
655|Magicienne|A dupe;A -2 F
658|Protéen|A copie F;A fuit
660|Bajoues|A pioche1;F +1 moi
663|Ailes Bourrasque|A brule f;A fuit;M +2
666|Ami de Tous|T +1 *a;A +2 ail
668|Crinière Royale|T +1 *a;A brule F
671|Symbiose Florale|A soin A;A +2 M
673|Toison Herbue|T solide;F +1 moi
675|Querelleur|A -5 F ?fort
676|Coupe Royale|T solide;A +2 moi ?seul
678|Œil Intérieur|A dupe
681|Lame Royale|T ancre;R fige F
683|Aroma-Voile|T garde;A +2 a
685|Gluco-Voile|T bouclier;F +1 a
687|Renversement|A reset *f;A -2 F
689|Six Têtes|A -1 *f;T +1*al moi
691|Venin Draconique|A poison *f;T +2*stat moi
693|Méga Blaster|A -2 Rp;A +2 moi ?vide
695|Panneaux Solaires|H +1;A energie1
697|Mâchoire Royale|A -5 F ?tot;A -2 F
699|Aurore Gelée|A -2 *f ?nombre;F +1 moi
700|Voix Enjôleuse|A vole2 F;A soin *a
701|Saut Aérien|A fuit;M -3 F;M +2
702|Antennes|A energie1;A +1 ail
703|Cristal Rose|T solide;T +1 *a
706|Poisseux|T solide;A fige *f;T ancre
707|Porte-Clés|T barrage;A energie1
709|Gardien du Bois|A soin A;F +1 *a:Pla
711|Lanterne Maudite|A ranime;T +1*det moi
713|Glacier Vivant|T solide;T +2 *a:Gla
715|Écholocation|T echo
716|Géocontrôle|A ranime;A +2 *a;F +2 moi
717|Mort Imminente|A vole1 *f;A detruit z
718|Cellules|F +2 moi ?perd;T immu
719|Tempête de Diamants|T immu;A +3 *a
720|Trou Dimensionnel|A appel
721|Jet de Vapeur|A brule *f;A souffle f
724|Flèches Liantes|A fige *f;Z -3 F
727|Prise de Catch|A -4 F;A brule f
730|Aria de Sirène|A soin A;A -1 F
733|Bec Brûlant|A brule F;A -1 F
735|Filature|E -1 n;E +1 moi
738|Accumulateur|A energie1;T +3 moi ?Ins
740|Marteau de Glace|A -5 F;T -2 moi ?pair
741|Danseuse|A rejoue;A fuit
743|Boulettes de Pollen|A +2 a;A -2 F
745|Lune de Sang|A -3 F ?tard;A +2 moi ?impair
746|Banc|T +2 *a:Eau;A +1 a
748|Cruauté|A poison F;A -2 S
750|Sabots Lourds|T solide;T ancre;A -1 *f
752|Aquabulle|T garde;T +2 moi ?Eau
754|Lame Solaire|F +1 *a:Pla;A +2 moi ?fort
756|Lumière Trompeuse|A attire;A -2 f ?trois
758|Corrosion|A -2 *f ?fort;A -1 f
760|Étreinte|A attire;T solide
763|Prestance Royale|T barrage
764|Couronne Parfumée|A soin a;P +2 n
765|Ordres Avisés|A rejoue;A rabais1
766|Receveur|T +2*det moi;A +1 *a
768|Repli Tactique|A -3 F;R fuit;M +3
770|Château Hanté|A sacrifie;T +3*det moi;F -1 f
771|Jet d'Organes|R -3 F
772|Sujet d'Expérience|T immu;A copie f
773|Système Alpha|T +2*al moi;T immu
774|Carapace Météore|T solide
775|Hypersommeil|F +2 moi ?pair;R +3
776|Carapiège|A -2 F ?tot;R -3 *f
777|Pics Électriques|R -2 F;A energie1
778|Fantômasque|T immu;A -3 f
779|Mâchoire Vorace|A -2 F;A -3 z
780|Sagesse Ancienne|A +1 M;A -1 *f
781|Ancre Maudite|T +2*det moi;A -2 F;A fige F
784|Écailles Sonores|A -2 *f;A +1 A:Dra
785|Créa-Élec|A energie1;T +2 *a:Ele
786|Créa-Psy|T barrage;A pioche1
787|Créa-Herbe|F soin *a;F +1 *a
788|Créa-Brume|T garde;A -2 F
789|Nébuleuse|H +1;F +1 moi
790|Chrysalide Stellaire|T ancre;T solide;H +1
791|Métallo-Garde|T solide;A -3 F;A +1 *a
792|Spectro-Bouclier|T +4 moi ?vide;A -2 Fp
793|Parasite|A vole3 F;A poison F
794|Muscles Saillants|A -3 F;T +3 moi ?gagne
795|Beauté Mortelle|A -4 f;A fuit;M -3 f
796|Surcharge|A energie2;A -2 F ?tot
797|Décollage|A -3 Fp;A fuit
798|Lame de Papier|A -4 F;T +2 moi ?neg
799|Appétit Sans Fin|A jette;A mange
800|Prisme-Armure|T immu;A vole4 F
801|Animacœur|T +1*aff moi;T solide;A soin *a
802|Ombre Voleuse|A copie F;A vole2 F
804|Dard Suprême|A poison F;A -2 *f ?statut
805|Rempart|T bouclier;T +2*al moi
806|Tête Explosive|A -4 *f;A boom;D brule *f
807|Poings Plasma|A -3 F;A energie1;M +2
808|Écrou Liquide|A attire;A +2 moi ?Aci
809|Poing Écrou|A -6 F;T immu
812|Tambour Sylvestre|T +2 *a:Pla;F +1 moi
815|Libéro|A fuit;M brule F
818|Tir de Précision|A -3 Rp;A -2 F
820|Bajoues Pleines|H +1;A rabais1
823|Armure Miroir|T solide;T garde
826|Dôme Psychique|T protege;A +1 *a
828|Larcin Rusé|A dupe;A rabais1
830|Graines au Vent|A +1 ail;A essaime
832|Toison Protectrice|T solide;P soin n
834|Croc Fatal|A -4 F ?tard;A -1 F
836|Morsure Électrique|A -2 F;A energie1 ?tot
839|Turbine à Charbon|H +1;A -2 f ?mene
841|Vol de Pomme|A -3 F;A +2 moi ?Pla
842|Sirop Sucré|A -1 F;F +1 moi;A +1 a
844|Crachat de Sable|R -2 *f;A -1 *f
845|Dégobage|R -3 F;A pioche1
847|Perce-Flots|A fuit;M -3 f
849|Amplificateur|T ampli
851|Mille Pattes Ardentes|A brule F;F +1 moi
853|Maître Étrangleur|A fige F;A +3 moi ?fort
855|Théière Fêlée|R -2 *f;X -2 Fp
858|Coiffe Magique|T garde;A dort F
861|Poil Sournois|A vole2 F;A -1 f ?impair
862|Barrage|T barrage;A -1 F
863|Conquérante|A -3 f;A +1 *a:Aci
864|Sort Funeste|R fige *f;D -2 *f
865|Poireau Chevaleresque|A -3 F ?fort;T +2 moi ?fort
866|Mime Burlesque|A rejoue;A fige F
867|Sarcophage Errant|A reset F;R echange F
869|Nappage|A +1 pe;A +1 M
870|Phalange|A invoque soldats;T +2*al moi
871|Oursin Électrique|R energie2;T +1 *a:Ele
873|Écailles de Givre|A soin *a;A -2 f ?tard
874|Menhirs|O?trois +3 *a;T solide
875|Tête de Glace|A fige *f ?tot
876|Service Attentionné|A pioche1;A +2 main
877|Fringale|F +1 moi ?pair;A energie1
879|Piétinement|A -2 *f;T +3 moi ?nombre
880|Bec Voltaïque|A -4 F ?tot;T +2*eng moi
881|Bec Givré|A -3 F ?tard;A fige F
882|Branchies Voraces|A -3 F ?tot;A +2 moi ?Ele
883|Mâchoire Gelée|A -3 F ?tard;A +2 moi ?Gla
887|Lance-Dragons|A -2 Rp;A rallie
888|Lame Indomptable|A +3*adv moi;A -2 F
889|Égide Inflexible|T bouclier;T ancre;T +1 *a
890|Infinimax|A poison *f;A -2 *f;T +2*stat moi
891|Poing Assidu|H +1;A +1 a
892|Poing Invisible|A reset F;A -6 F
893|Lien de la Jungle|F +1 a;A +2 *a
894|Transistor|A energie2;A fuit
895|Gueule du Dragon|H +1;A -3 F
896|Charge Blanche|A -4 F;A +3 moi ?neg
897|Charge Sombre|A -3 Fp;A detruit z
898|Roi des Récoltes|F +1 a;A +2 ail
899|Orbes Envoûtantes|A -2 F ?duo;A rabais1
900|Haches de Pierre|A -3 F;E -1 n
901|Lune Vermeille|T solide;T +3 moi ?tard
902|Nuée d'Âmes|T +2*det moi;A +1 A:Eau
903|Griffes Funestes|A -3 *f ?vide;A -2 f
904|Mille Piques|A -1 *f;R -2 F
905|Amour Vache|A soin A;A -2 *f
908|Tour de Magie|A essaime;A -2 F
911|Chant Flamboyant|A brule F;A reset *f
914|Danse Aquatique|A -4 F;A +1 A:Eau
916|Odeur Tenace|E -1 n;A souffle f
918|Fil-Piège|E fige n;E +1 moi
920|Saut Vengeur|A -3 F ?perd;A +3 moi ?perd
923|Double Vie|A -3 F;D renait2
925|Petite Famille|T +2*al moi;A +1 *a
927|Bien Cuit|A +1 ail;F +1 ail
930|Semis d'Huile|R +2 *a;F +1 moi
931|Intimidation Criarde|A -1 *f;A +2 moi ?nombre
934|Sel Purificateur|T garde;F soin *a
936|Armure Canon|A -2 Fp;A brule F
937|Lames Maudites|A jette;A vole4 F
939|Grecharge|A energie1;R energie1
941|Turbine Éolienne|A souffle f;A energie1
943|Chien de Garde|T protege;E -1 n
945|Graffiti Toxique|A -1 *f;A rabais1 ?tard
947|Vent Errant|A fuit;M +3
949|Réseau Fongique|F +1 *a;A vole1 F
950|Carapace Grincheuse|A -1 moi;T +4 moi ?degat
952|Deux Têtes Piquantes|F -1 f;A -1 F
954|Boule de Vie|A ranime;A +1 *a
956|Opportuniste|A copie f;A pioche1
959|Marteau de Forge|A forge3
961|Triple Fuite|A souffle f;A fuit;M +2
962|Lâcher de Roc|A -3 Rp
964|Supermutation|T +1 *a:Eau
966|Bolide Toxique|A fuit;M poison *f
967|Lézard Moteur|A rallie;A rallie;A +1 *a
968|Absorbe-Terre|T solide;F +1 moi;A -1 f
970|Dépôt Toxique|A -2 F;R -3 *f
972|Esprit Fidèle|T +3*det moi
973|Danse de Collab|A rejoue;A +2 moi ?duo
975|Avalanche|A -2 *f ?fort;T +3 moi ?fort
976|Mue Tranchante|A -3 moi;A -4 F;F +2 moi
977|Sieste du Patron|A invoque nigirigon;A dort moi;F +2 moi ?dort
978|Commandant|T +5 moi ?Eau;A pioche1
979|Poing de Rage|T +2*det moi;R +3
980|Boue Protectrice|T solide;A -1 *f ?pair
981|Double Cerveau|T barrage;T +2*eng moi
982|Hyper Repli|R fuit;M +4
983|Général Suprême|T +2*det moi;A -4 f
984|Défense Antique|A -2 *f;A +2 moi ?tot
985|Cri Primitif|A -2 *f ?perd;A -1 F
986|Spores Antiques|A dort F;A poison *f
987|Crinière Spectrale|A vole3 F;A reset *f
988|Ailes Primitives|A brule *f;T +2 moi ?perd
989|Choc Ancestral|A -2 *f;A energie1
990|Roue Quantique|A -3 F;F +1 moi
991|Hotte Quantique|A -2 Fp ?tot;A +2 main
992|Paume Quantique|A -3 F;A forge2
993|Têtes Quantiques|A defausse1;A -3 *f
994|Nuée Quantique|A brule F;A poison *f
995|Épine Quantique|A -2 Rp;T solide
998|Canon Thermique|H +1;A -3 F;A fige *f
1000|Corps en Or|T immu;T +2*main moi
1001|Bois du Fléau|T -1 *f;A fige *f
1002|Épée du Fléau|T -1 *f;A -4 f
1003|Urne du Fléau|T -1 *f;T ancre;T solide
1004|Perles du Fléau|T -1 *f;A brule F
1005|Lune Antique|A jette;T +3*def moi
1006|Garde Quantique|A -3 F;T protege
1007|Pouls Orichalque|A brule *f;A +2 A:Com;A +2 A:Dra
1008|Moteur à Hadrons|A energie2;A +2 A:Ele;A -2 *f
1009|Onde Antique|A brule *f;A +1 A:Eau
1010|Feuille Quantique|A -3 F ?tard;A pioche1
1013|Aux Petits Soins|A soin A;A +1 ail
1014|Chaîne Toxique|A poison F;T +3 moi ?statut
1015|Chaîne Mentale|A poison F;A dort f
1016|Chaîne Charmeuse|A poison f;A vole2 F
1017|Masque d'Ogre|A copie F;T +2 moi ?perd
1018|Métal Allié|T solide;T ancre;A -2 F
1019|Nectar Mielleux|A soin A;F +1 *a
1020|Croc Ardent Antique|A brule F;T +3 moi ?tard
1021|Foudre Antique|Z -3 Fp
1022|Lame Rocheuse|A -4 F;T +2 moi ?Psy
1023|Lame Quantique|A -4 F ?fort;A +1 *a
1024|Téramorphose|T immu;A +1 A;A pioche1
1025|Mochi Toxique|A poison *f;A attire;A attire
`;
