// Un talent par Pokémon : id|nom|description (voir talents.js pour la syntaxe).
globalThis.SPECS = `
3|Parfum Capiteux|F +1 moi;A attire
6|Brasier|T?perd +4 moi;A brule f
9|Torrent|T?perd +3 moi;A -1 F
12|Poudre Dodo|A dort F
15|Essaim|T +2*type moi
18|Piqué en Rase-Flots|A souffle f;A pioche1
20|Cran|T?degat +5 moi
22|Endurance|F +1 moi
24|Intimidation|A -1 *f
26|Paratonnerre|A?Ele energie1;A -2 F
28|Roulé-Épines|A -1 *f ?nombre
31|Instinct Maternel|T +1 *a
34|Coup de Queue|A -3 F
36|Garde Magik|T garde
38|Sécheresse|A brule F;A +1 A:Feu
40|Berceuse|A dort F;A dort moi
45|Pose Spore|A dort f;A poison f
47|Champignon Parasite|A vole1 F
49|Écran Poudre|A poison *f
51|Piège Sable|T ancre;A -2 F
53|Technicien|T +2 *a ?tot
55|Ciel Gris|A -1 *f ?nombre;A pioche1
59|Cœur Noble|A +1 *a;A -1 F
62|Poing Aquatique|A -2 F ?se;A +2 moi ?se
65|Cerveau en Expansion|F +1 moi ?main;A pioche1
68|Quatre Bras|A -1 *f;A +1*adv moi
71|Digestion|A mange
73|Filet Venimeux|A poison *f
76|Destruction|A -4 *f;A boom
78|Corps Ardent|A brule F;A fuit
80|Régé-Force|F soin moi;F +1 moi ?degat;T ancre
85|Trois Têtes|A pioche1;T +2 moi ?main
87|Corps Gel|A soin *a;A +1 *a
89|Puanteur|A poison F;A souffle f
91|Coque Armure|T immu;T +2 moi ?fort
94|Corps Maudit|A vole2 F;K -2 F
97|Hypnose|A dort F;A -1 F
99|Pince-Masse|A +4 moi ?fort
101|Boom Final|A -3 *f;A boom
103|Récolte|F rabais1
105|Armurbaston|T immu;T +3 moi ?seul
106|Pied Voltige|A +4 moi ?nombre
107|Poing de Fer|A ko3 f
110|Gaz Inhibiteur|A poison F;A reset *f
115|Poche Maternelle|T +2 *a ?tot;A pioche1
119|Corne Protectrice|T +2 *a:Eau
121|Noyau Mystérieux|A soin moi;K retour3
124|Baiser Glacé|A dort F;A vole1 F
127|Brise Moule|A reset F;A ko3 F
128|Colérique|T +3 moi ?degat;A -1 F
130|Fureur des Flots|A -2 *f
131|Traversée|A rallie;A +2 *a
132|Imposteur|A copie F
134|Hydratation|A soin A;A +1 A:Eau
135|Pied Véloce|A energie1;A -1 F
136|Poche de Feu|A brule F;A +2 moi ?statut
139|Spirale Antique|F +1*eng moi
141|Faux Fossiles|A ko4 f
142|Proie des Cieux|A attire;A -2 F
143|Gros Dodo|A dort moi;T?dort +6 moi
144|Blizzard|A -2 Fp
145|Cage-Éclair|A -2 Rp;A energie1
146|Danse Flamme|A brule *f
149|Multiécaille|T immu;T +4 moi ?vide;A rallie
150|Pression Mentale|A +2*adv moi
151|Ancêtre Commun|A rejoue
154|Arôme Apaisant|A soin *a;A reset *f
157|Éruption|A brule *f ?tot;A -2 F
160|Mâchouille|A ko4 F
162|Fouille|A pioche1
164|Vol Silencieux|A soin moi;A rabais1
166|Lueur des Étoiles|T +2 moi ?tard;A -1 F
168|Toile Gluante|A -1 f;A -1 *f
169|Infiltration|A vole1 F;A souffle f
171|Lumiattirance|A attire;A -2 f
178|Passé et Futur|A rejoue
181|Phare|A +2 *a:Ele;A energie1
182|Cœur Soin|F soin *a;F +1 a
184|Coloforce|A +4 moi ?Eau;A +2 moi ?Fee
185|Faux Arbre|T ancre;T +3 moi ?seul
186|Meneur de Chœur|T +2 *a:Eau
189|Spores Coton|A dort f;A fuit
192|Force Soleil|F +1 moi;F +1 moi ?Feu
195|Inconscient|A reset *f
196|Miroir Magik|T garde;A pioche1
197|Clair de Lune|T immu;F +1 moi ?impair
199|Sagesse Royale|A pioche2
201|Alphabet Secret|A pioche1;T +2 moi ?main
202|Marque Ombre|T ancre;A -1 *f
205|Carapace d'Acier|T ancre;A -1 *f ?nombre
208|Mâchoires Foreuses|T +4 moi ?fort;T ancre
210|Grands Crocs|A -1 *f;A souffle f
212|Technicien Acier|A ko3 f;A +2 moi ?statut
213|Bocal à Baies|F +1 a;T immu
214|Projection|A souffle F
219|Armumagma|T ancre;A brule F
224|Ventouse|A attire;A -1 F
225|Cadeau|A +2 main
226|Vol Plané Marin|T +1 A:Eau
227|Plumes Endurcies|T immu;T +2 moi ?degat
229|Flammes Toxiques|A brule F;A poison f
230|Sommeil Abyssal|A dort moi;F +2 moi
232|Fermeté|T ancre;A +2 moi ?fort
235|Gribouille|A rejoue;A pioche1
237|Toupie|A -1 *f;A fuit
241|Lait Meumeu|A soin A;A +1 A
242|Œuf de Bonheur|A +1 A;A pioche1
243|Foudre Errante|A -3 F;A energie1
244|Rugissement Volcanique|A brule F;A +2 A:Feu
245|Purification|A soin A;A reset *f
248|Sable Volant|A -2 *f;F -1 F
249|Gardien des Abysses|T protege
250|Arc-en-Ciel|K renait3
251|Voyage Temporel|A ranime;F +1 A:Pla
254|Lame Feuille|A ko4 f;A +2 moi ?tot
257|Turbo|A +1 moi ?tard;F +2 moi
260|Bras de Roc|T +3 moi ?fort;A -2 F
262|Meute|T +2*type moi;A -1 F
267|Vorace|A ko3 f
269|Lueur Nocturne|A poison F;T +2 moi ?impair
272|Danse Endiablée|T +2 A:Eau ?impair;T +2 A:Pla ?pair
275|Pickpocket|A vole2 f
277|Cran Aérien|T +4 moi ?degat;A pioche1
279|Bec-Abri|A +2 main;A soin *a
282|Prescience|T protege;A dort F
284|Ocelles Menaçants|A -1 *f;A souffle f
286|Poing Spore|A dort F;A ko2 f
289|Absentéisme|T -4 moi ?pair
291|Hyper Vitesse|F +2 moi;A fuit
292|Garde Mystik|T immu;K retour1
295|Vacarme|A -1 tous;A reset *f
297|Forte Poigne|A souffle F;A +2 moi ?fort
301|Charme Félin|A dort f;A pioche1
302|Farceur|A vole1 F;A rabais1
303|Fausse Mâchoire|A -2 F;A ko2 f
306|Territoire|T ancre;T +3 moi ?seul
308|Force Pure|A +1*adv moi;A pioche1
310|Crinière Électrique|A energie1;A -1 F
311|Plus|T +3 moi ?duo;A energie1
312|Moins|T +3 moi ?duo;A -1 F
313|Signal Lumineux|A +2 *a:Ins;A attire
314|Meneur Nocturne|A rallie;A +1 *a
317|Glouton|A ko2 f;F +1 moi
319|Peau Dure|A -2 F;A +2 moi ?tot
321|Masse Colossale|T +3 moi ?vide;A -1 *f
323|Solide Roc|T immu;A brule F
324|Écran de Fumée|A reset *f;T +1 *a:Feu
326|Perle Psychique|A energie1;A dort moi
327|Danse Titubante|A souffle Rp
330|Esprit du Désert|A -1 *f;A fuit
332|Embuscade d'Épines|T +3 moi ?vide;A -1 F
334|Chant Médecin|A soin A;A +1 *a
335|Rage Poison|A -2 F;T +3 moi ?degat
336|Lame Venin|A poison F;A +3 moi ?statut
337|Force Lunaire|T +3 moi ?impair;A -1 *f
338|Force Solaire|T +3 moi ?pair;F +1 a
340|Anticipation|T immu;A pioche1
342|Adaptabilité|T +2*type moi;A -1 F
344|Totem Ancien|A -1 *f;A soin *a
346|Lavabo|A attire;T garde
348|Cuirasse Primitive|T +3 moi ?fort;A -1 F
350|Écaille Spéciale|A soin *a;A +1 *a:Eau
351|Météo|A pioche1
352|Homochromie|A copie F
354|Poupée Rancunière|A -1 F;K -3 F
357|Récolte Fruitée|F +1 a;A pioche1
358|Carillon Guérisseur|A soin A;F soin *a
359|Présage|A ko5 f ?perd;A pioche1
362|Mâchoire de Glace|A ko3 F;A +2 moi ?Gla
365|Banquise|A -1 Fp;A +2 moi ?Eau
367|Morsure des Abysses|A ko3 f;A +2 moi ?tard
368|Beauté des Fonds|A soin moi;A +2 main
369|Fossile Vivant|T ancre;T +3 moi ?tard
370|Cœur d'Écaille|T +4 moi ?duo
373|Fureur du Ciel|A -2 *f ?nombre;A -1 F
376|Poing Météore|A -3 F;T immu
377|Corps de Roc|T ancre;A +3 moi ?tard
378|Corps de Glace|T immu;A -2 F
379|Corps d'Acier|T garde;A -1 F
380|Rosée Protectrice|T protege;A soin A
381|Lumi-Éclat|A -3 F;A energie1
382|Crachin Primordial|A -2 F:Feu;A -2 F:Sol;A +2 A:Eau
383|Terre Primordiale|A -2 F:Eau;A -2 F:Vol;A +2 A:Feu;A +2 A:Sol
384|Air Lock|A souffle *f
385|Vœu|A pioche2;A rabais1
386|Forme Ultime|A -3 F;A pioche1
389|Forêt Vivante|F +1 *a
392|Brasier Martial|T?perd +4 moi;A -2 F
395|Fierté Impériale|T +3 moi ?degat;A +1 A:Eau
398|Téméraire|A -4 F;A -2 moi
400|Inconscient|A reset *f;A +2 moi ?Eau
402|Violon Nocturne|A +1 *a ?impair;A +2 A:Ins
405|Regard Perçant|A -1 *f;A +2 moi ?vide
407|Bouquet Toxique|A poison F;A poison f
409|Coup de Boule|A ko5 F ?tot;A -2 F
411|Bouclier Vivant|T protege;T ancre
413|Cape de Feuilles|T +3 moi ?tard;T immu
414|Nectar Nocturne|A +2 ail
416|Ordre Royal|T +1 *a:Ins;A +1 A:Ins
417|Ramassage|A pioche1;A energie1
419|Nageoire Turbo|A rallie;A +1 A:Eau
421|Don Floral|T +1 *a ?pair;F +1 a ?impair
423|Glu Marine|A -1 f;A -1 *f;T immu
424|Double Queue|A pioche1;A rabais1
426|Boom Final|K -2 *f
428|Oreilles-Ressorts|A souffle F;A fuit
429|Malédiction Chantée|A -1 Fp
430|Parrain de la Nuit|T +1 *a:Ten;A vole1 F
432|Acharné|A ko2 f;T +2 moi ?gagne
435|Nuage Puant|A poison *f ?nombre;K poison *f
437|Cloche Ancienne|T immu;A +1 *a;A rabais1
441|Perroquet|A rejoue
442|108 Âmes|T +1*ko moi;A -1 *f ?ko
445|Vol Supersonique|A souffle f;A -3 F
448|Lecture d'Aura|T immu;T +1*adv moi
450|Tempête de Sable|A -1 *f;F -1 f
452|Dard Sournois|A poison F;A ko2 f
454|Toxitouche|A vole1 F;A poison F
455|Piège Parfumé|A attire;A mange
457|Ailes de Lumière|A attire;A pioche1
460|Alerte Neige|A -2 *f ?tard;T +1 *a:Gla
461|Pickpocket|A vole2 F
462|Magnépiège|A attire;T +2 *a:Aci
463|Langue Gluante|A -1 f;A -2 F
464|Perce-Roc|T immu;T +4 moi ?fort
465|Lianes Emmêlées|T ancre;F +1 moi
466|Motorisé|A energie1;T +3 moi ?Ele
467|Canons de Magma|A brule F;A -2 F ?statut
468|Bonheur Ailé|A pioche1;A +2 a
469|Turbo|F +2 moi
470|Feuille Garde|F +1 moi;F soin *a
471|Rideau Neige|A -1 *f;T +2 moi ?Gla
472|Soin Poison|T immu;A vole2 f
473|Défenses de Givre|T +3 moi ?tard;A -2 F
474|Données Instables|A +3 moi ?main;A rabais1
475|Lame Chevaleresque|A -4 F ?fort;T +1 *a
476|Mini-Nez|A +1 *a:Roc;T +1 *a:Roc;A attire
477|Mains des Limbes|A ko4 f;T +2 moi ?ko
478|Souffle Spectral|A dort F;K -2 F
479|Poltergeist Ménager|A rejoue;A fuit
480|Savoir|A pioche2
481|Émotion|A +2 *a
482|Volonté|A energie2
483|Maître du Temps|A energie2;A rabais1
484|Maître de l'Espace|A souffle *f;A rallie
485|Cœur de Magma|A brule *f;T immu
486|Début Calme|T -8 moi ?tot;T immu
487|Monde Distorsion|T +2*ko moi
488|Danse Lunaire|A soin A;A +2 *a
489|Prince de la Mer|A pioche1;A +1 A:Eau
490|Cœur des Mers|A rejoue;A +1 A:Eau
491|Mauvais Rêve|A dort *f
492|Gratitude|A soin A;F +1 a
493|Multi-Type|T +2 A
494|Victoire|A +2 *a;T +4 moi ?perd
497|Regard Royal|A -1 f;A -1 *f;F +1 moi
500|Groin Ardent|A -4 F;A -1 moi;A brule F
503|Sabre Coquillage|A ko4 F ?se;A -2 F
505|Guet Permanent|A pioche1;T +2 *a ?vide
508|Grand Cœur|T garde;A -1 *f
510|Chapardeur|A vole2 F
512|Singe Feuillu|A pioche1;T +3 moi ?Feu
514|Singe Ardent|A brule f;T +3 moi ?Eau
516|Singe Aquatique|A +2 a;T +3 moi ?Pla
518|Fumée des Songes|A dort *f ?nombre;A pioche1
521|Cœur de Coq|T immu;T +3 moi ?gagne
523|Foudre Zébrée|A energie1;A -2 F
526|Cristal Chargé|A -4 F ?tard;T ancre
528|Narine Cœur|A dort F;A +2 a
530|Foreuse|A reset F;A -3 F
531|Cœur Soin|A soin A;A +2 a
534|Poutre d'Acier|A souffle F;A +2 moi
537|Vibrations|A -1 *f;A +2 moi ?Eau
538|Projection de Judo|A souffle F;A -1 F
539|Poing Karaté|T immu;T +4 moi ?fort
542|Couture Maternelle|A +2 *a:Ins;A ranime
545|Cent Pattes|A poison F;F +1 moi
547|Farceur|A souffle Rp;A pioche1
549|Danse Fleurs|T +4 moi ?seul
553|Mâchoire du Désert|A ko5 f ?ko;A -2 F
555|Ventre Ardent|A brule F;A brule f
556|Maracas|A +1 A:Pla;A dort f
558|Maison de Pierre|T ancre;A +3 moi ?degat
560|Mue|A soin moi;A -1 *f;A vole1 F
561|Fresque Ancienne|T garde;A rabais1
563|Momie|A reset F;K dort F
565|Carapace Primitive|T immu;T +3 moi ?degat
567|Défaitiste|T -4 moi ?perd
569|Décharge à Ciel Ouvert|A poison *f ?nombre;K poison F
571|Illusion|A copie F;A souffle f
573|Coups Multiples|A -1 *f;A +1 moi
576|Regard Astral|T ancre;A -1 *f
579|Symbiose|A rallie;A +2 a
581|Ballet Gracieux|A soin moi;A pioche1
584|Sorbet|T +3 moi ?Gla;A -1 *f
586|Quatre Saisons|T +3 moi ?pair;T +1 *a:Pla
587|Vol Électrique|A energie1;A fuit
589|Double Lance|A -1 F;A -1 F
591|Faux Objet|A dort F
593|Étreinte des Abysses|A -1 f;A vole2 F
594|Vœu Soin|A soin A;A +1 A:Eau
596|Toile Électrique|A -2 F ?nombre;A attire
598|Épines de Fer|A -1 *f;T immu
601|Engrenages|T +2 *a:Aci;T +3 moi ?duo
604|Lévitation Voltaïque|A vole2 F;T immu
606|Signal Cosmique|A energie1;A rabais1
609|Flamme des Âmes|A brule F;T +1*ko moi
612|Crocs Tranchants|A reset F;A -4 F
614|Chasse-Neige|T +3 moi ?Gla;A ko4 f
615|Cristal de Neige|A dort F;T immu
617|Ninja Visqueux|A fuit;A -2 F
618|Piège Vaseux|A -1 f;T +3 moi ?vide
620|Arts Martiaux|A soin moi;A -3 F ?fort
621|Peau Dure|A -1 *f;A +2 moi ?degat
623|Poing Ancien|T +4 moi ?fort;T ancre
626|Charge Frontale|A -3 F;A -1 moi;T +1 *a
628|Cœur Vaillant|T +4 moi ?perd
630|Charognarde|T +2*ko moi
631|Langue de Feu|A brule F ?statut;A +2 main
632|Colonie de Fer|F +1 *a:Ins;T +3 moi ?duo
635|Trois Gueules|A -2 *f;T -1 moi
637|Danse Solaire|F +1 *a
638|Épée de Justice|A ko5 F;A +1 A:Com
639|Lame Sacrée|A -3 F;A +1 A:Com
640|Feuille de Justice|A soin A;A +1 A:Com
641|Vent Violent|A souffle Rp
642|Orage Errant|A -2 Rp
643|Flamme de Vérité|T +5 moi ?gagne;A brule F
644|Foudre des Idéaux|T +6 moi ?perd;A energie1
645|Terre Fertile|F +1 A:Sol;F +1 moi
646|Glaciation|A reset *f;A -2 F
647|Lame Ointe|T +1 A:Com;A -2 F ?se
648|Chant Antique|A dort F;A +1 ail
649|Pulsion Techno|A -2 Fp
652|Pare-Balles|T protege
655|Magicienne|A vole2 F;A pioche1
658|Protéen|A copie F;A fuit
660|Bajoues|A pioche1;F +1 moi
663|Ailes Bourrasque|A brule f;A souffle f
666|Ami de Tous|T garde;A +2 ail
668|Crinière Royale|T +1 *a;A brule F
671|Symbiose Florale|A soin *a;F +1 a
673|Toison Herbue|T immu;T +3 moi ?Pla
675|Querelleur|T immu;A -4 F ?fort
676|Coupe Royale|T +3 moi ?vide;T immu
678|Œil Intérieur|A dort F;A pioche1
681|Lame Royale|T ancre
683|Aroma-Voile|T garde;A +2 a
685|Gluco-Voile|T garde;A pioche1
687|Renversement|A vole2 F ?fort;A -1 F
689|Six Têtes|A vole1 F;T +2*al moi ?Roc
691|Venin Draconique|A poison *f;T +2 moi ?statut
693|Méga Blaster|A -2 Rp;A +2 moi ?vide
695|Panneaux Solaires|F +1 moi ?Feu;A energie1
697|Mâchoire Royale|A ko6 F ?tot;A -2 F
699|Aurore Gelée|A soin moi;A -2 *f ?nombre
700|Voix Enjôleuse|A vole1 F;A soin *a
701|Saut Aérien|A souffle F;A -2 F
702|Antennes|A energie1;A pioche1
703|Cristal Rose|T immu;T +1 *a
706|Poisseux|T ancre;A -1 *f
707|Porte-Clés|A pioche1;A rabais1
709|Gardien du Bois|A soin A;F +1 *a:Pla
711|Lanterne Maudite|A ranime
713|Glacier Vivant|T ancre;T +2 *a:Gla
715|Ondes Soniques|A -1 *f;A souffle F
716|Géocontrôle|A ranime;F +2 moi
717|Mort Imminente|A -2 tous;A +1*ko moi
718|Cellules|F +1 moi
719|Tempête de Diamants|T immu;A +2 *a
720|Trou Dimensionnel|A attire;A rallie
721|Jet de Vapeur|A brule *f;A souffle f
724|Flèches Liantes|A -1 f;A -2 Fp
727|Prise de Catch|A -4 F;A brule F
730|Aria de Sirène|A soin A;A dort F
733|Bec Brûlant|A brule F;A -1 F
735|Filature|A +5 moi ?fort
738|Accumulateur|A energie1;T +3 moi ?Ins
740|Marteau de Glace|A -5 F;T -2 moi ?pair
741|Danseuse|A rejoue;A fuit
743|Boulettes de Pollen|A +2 a;A -2 F
745|Lune de Sang|A -3 F ?tard;A +2 moi ?impair
746|Banc|T garde
748|Cruauté|A ko3 f ?statut;A poison F
750|Sabots Lourds|T immu;T ancre;A +1 moi
752|Aquabulle|T garde;T +2 moi ?Eau
754|Aura Végétale|A +4 moi ?fort
756|Lumière Trompeuse|A attire;A dort f
758|Corrosion|A poison *f;A brule f
760|Étreinte|A ko5 f;A -1 moi ?tot
763|Prestance Royale|A -1 *f;T garde
764|Couronne Parfumée|A soin A;A +2 a
765|Ordres Avisés|A rejoue;A rabais1
766|Receveur|T +2*ko moi;A +1 *a
768|Repli Tactique|A -3 F;A fuit
770|Château Hanté|T +1*ko moi;F -1 f
771|Jet d'Organes|K -3 F
772|Sujet d'Expérience|T immu;A copie f
773|Système Alpha|T +2*al moi;T immu
774|Carapace Météore|T immu
775|Hypersommeil|A dort moi;T?dort +5 moi;T immu
776|Carapiège|A brule F;K brule *f
777|Pics Électriques|A -2 F;A energie1 ?Ele
778|Fantômasque|A ko3 f
779|Mâchoire Vorace|A ko4 F ?statut;A -2 F
780|Sagesse Ancienne|A +2 main;A -1 *f
781|Ancre Maudite|A -1 f;A -2 F;T +2*ko moi
784|Écailles Sonores|A -1 *f;A +1 *a:Dra
785|Créa-Élec|A energie1;T +2 *a:Ele
786|Créa-Psy|T protege;A pioche1
787|Créa-Herbe|F +1 *a;F +1 moi
788|Créa-Brume|T garde;A -2 F
789|Nébuleuse|A pioche1;F +1 moi
790|Chrysalide Stellaire|T ancre;F +2 moi ?tard
791|Métallo-Garde|T immu;A -3 F;A +1 *a
792|Spectro-Bouclier|T +4 moi ?vide;A -2 Fp
793|Parasite|A vole3 F;A poison F
794|Muscles Saillants|A -5 F;A -1 moi
795|Beauté Mortelle|A ko5 f;A fuit
796|Surcharge|A energie2;A -2 F ?tot
797|Décollage|A -3 Fp;A fuit
798|Lame de Papier|A ko5 F;A reset F
799|Appétit Sans Fin|A mange;A ko3 f
800|Prisme-Armure|T immu;A vole3 F
801|Animacœur|T +2*ko moi;A soin *a
802|Ombre Voleuse|A vole3 F
804|Dard Suprême|A poison F;A -2 *f ?statut
805|Rempart|T ancre;T +1 *a;T immu
806|Tête Explosive|A -4 *f;A boom
807|Poings Plasma|A -3 F;A energie1
808|Écrou Liquide|A attire;A +2 moi ?Aci
809|Poing Écrou|A -6 F;T immu
812|Tambour Sylvestre|T +2 *a:Pla;F +1 moi
815|Libéro|A -3 F;A fuit
818|Tir de Précision|A -4 F ?tot;A -2 F
820|Bajoues Pleines|F +1 moi ?tot;A pioche1
823|Armure Miroir|T immu;T garde
826|Dôme Psychique|T protege;A +1 *a
828|Larcin Rusé|A rabais1;A vole1 f
830|Graines au Vent|A +1 ail;A fuit
832|Toison Protectrice|T garde;A +1 *a
834|Croc Fatal|A ko5 F ?tard;A -1 F
836|Morsure Électrique|A -2 F;A energie1 ?tot
839|Turbine à Charbon|F +2 moi ?tard;A brule f
841|Vol de Pomme|A -3 F;A +2 moi ?Pla
842|Sirop Sucré|A -1 f;F +1 moi
844|Crachat de Sable|A -1 *f;K -1 *f
845|Dégobage|K -3 F;A pioche1
847|Perce-Flots|A -3 F ?tot;A -1 f
849|Punk Rock|A -1 *f;A energie1
851|Mille Pattes Ardentes|A brule F;F +1 moi
853|Maître Étrangleur|A -1 f;A ko4 F
855|Théière Fêlée|K -2 *f
858|Coiffe Magique|T garde;A dort F
861|Poil Sournois|A vole2 F;A dort f
862|Barrage|T ancre;T +2 moi ?perd;A -1 F
863|Conquérante|A ko4 f;A +1 *a:Aci
864|Sort Funeste|K -5 F
865|Poireau Chevaleresque|A -3 F ?fort;T +2 moi ?fort
866|Mime Burlesque|T garde;A souffle F
867|Sarcophage Errant|A reset F;K dort *f
869|Nappage|T garde;A +1 A:Fee
870|Phalange|T +2*al moi
871|Oursin Électrique|T +1 *a:Ele;A energie1
873|Écailles de Givre|A soin *a;A +1 *a:Gla;A -1 *f
874|Menhirs|T +3 moi ?plein;T ancre
875|Tête de Glace|A -1 *f
876|Créa-Psy|A pioche1;A +2 main
877|Fringale|F +1 moi ?pair;A energie1
879|Piétinement|T ancre;A -3 F
880|Bec Voltaïque|A -4 F ?tot;A energie1
881|Bec Givré|A -3 F ?tard;A +2 moi ?vide
882|Branchies Voraces|A ko4 F ?tot;A +2 moi ?Ele
883|Mâchoire Gelée|A ko4 F ?tard;A +2 moi ?Gla
887|Lance-Dragons|A -2 Rp;A rallie
888|Lame Indomptable|A +3*adv moi
889|Égide Inflexible|T ancre;T garde;T +1 *a
890|Infinimax|A -2 *f;T +1*ko moi
891|Poing Assidu|F +2 moi
892|Poing Invisible|A -6 F
893|Lien de la Jungle|A soin *a;A +2 *a:Pla
894|Transistor|A energie2;A -2 F
895|Gueule du Dragon|A +3 moi ?vide;A -3 F
896|Charge Blanche|A ko5 f ?tard;A -2 *f ?Gla
897|Charge Sombre|A -3 Fp
898|Roi des Récoltes|F +1 A:Pla;F +1 A:Psy;A +2 ail
899|Orbes Envoûtantes|A dort F;A rabais1
900|Haches de Pierre|A -3 F;A -2 f
901|Lune Vermeille|T +4 moi ?tard;A -2 F
902|Nuée d'Âmes|T +2*ko moi;A +1 A:Eau
903|Griffes Funestes|A poison F;A ko3 f
904|Mille Piques|A poison *f;A -1 F
905|Amour Vache|A soin A;A -1 *f
908|Tour de Magie|A souffle F;A copie f
911|Chant Flamboyant|A brule F;A reset *f
914|Danse Aquatique|A -4 F;A +1 A:Eau
916|Odeur Tenace|A -1 *f;A souffle f
918|Fil-Piège|A -1 f;A -2 F ?nombre
920|Saut Vengeur|A -3 F ?perd;A +3 moi ?perd
923|Double Vie|A soin *a;A -3 F
925|Petite Famille|T +2*al moi;A +1 *a
927|Bien Cuit|T garde;A +1 ail
930|Semis d'Huile|F +1 a;F +1 moi
931|Intimidation Criarde|A -1 *f;A +2 moi ?nombre
934|Sel Purificateur|T garde;T ancre
936|Armure Canon|A -5 F;A brule f
937|Lames Maudites|A vole2 F;A brule f
939|Grecharge|A energie1;K energie1
941|Turbine Éolienne|A souffle f;A energie1
943|Chien de Garde|T protege;A -1 *f
945|Graffiti Toxique|A poison *f;A rabais1
947|Vent Errant|A fuit;F +1 moi
949|Réseau Fongique|F +1 *a;A -1 f
950|Carapace Grincheuse|T +4 moi ?degat;A -1 F
952|Deux Têtes Piquantes|A brule F;A brule f
954|Boule de Vie|A ranime;A +1 *a
956|Opportuniste|A copie F;A pioche1
959|Marteau Géant|A -6 F;A -1 moi
961|Triple Fuite|A fuit;A pioche1
962|Lâcher de Roc|A -3 Rp
964|Supermutation|T +1 *a:Eau
966|Bolide Toxique|A poison F;A energie1
967|Lézard Moteur|A rallie;A +2 *a:Dra
968|Absorbe-Terre|T immu;F +1 moi;A -1 f
970|Dépôt Toxique|A poison F;K poison *f
972|Esprit Fidèle|T +2*ko moi;K +3 main
973|Danse de Collab|A rejoue;A +2 moi ?duo
975|Avalanche|A -2 *f ?fort;T +3 moi ?fort
976|Lame Flottante|A -4 F;A +2 moi ?statut
977|Sieste du Patron|A dort moi;T?dort +5 moi;A pioche1
978|Commandant|T +5 moi ?Eau;A pioche1
979|Poing de Rage|T +2*ko moi;T +2 moi ?degat
980|Boue Protectrice|T immu;A poison F
981|Double Cerveau|T immu;A pioche1;A -2 F
982|Hyper Repli|A +1 ail;A fuit
983|Général Suprême|T +2*ko moi;A ko5 f
984|Défense Antique|A -2 *f;A +2 moi ?tot
985|Cri Primitif|A dort *f;A -1 F
986|Spores Antiques|A dort F;A poison *f
987|Crinière Spectrale|A vole2 F;A soin moi
988|Ailes Primitives|A -5 F;A brule f
989|Choc Ancestral|A -2 *f;A energie1
990|Roue Quantique|A -3 F;F +1 moi
991|Hotte Quantique|A -1 Fp;A +2 main
992|Paume Quantique|A -5 F;A energie1
993|Têtes Quantiques|A -2 *f;A +2 moi ?nombre
994|Nuée Quantique|A brule F;A poison *f
995|Épine Quantique|A -2 Rp;T ancre
998|Canon Thermique|T +4 moi ?degat;A -3 F
1000|Corps en Or|T immu;T ancre;T +1*main moi
1001|Bois du Fléau|T -1 *f;A poison F
1002|Épée du Fléau|T -1 *f;A ko5 f
1003|Urne du Fléau|T -1 *f;T ancre
1004|Perles du Fléau|T -1 *f;A brule F
1005|Lune Antique|A ko6 F ?ko;A -2 F
1006|Garde Quantique|A -3 F;T protege
1007|Pouls Orichalque|A brule F;A +2 A:Com;A energie1
1008|Moteur à Hadrons|A energie2;A +2 A:Ele
1009|Onde Antique|A -3 F;A +1 A:Eau
1010|Feuille Quantique|A -4 F ?tard;A -2 F
1013|Aux Petits Soins|A soin A;A +1 ail
1014|Chaîne Toxique|A poison F;T +3 moi ?statut
1015|Chaîne Mentale|A poison F;A dort f
1016|Chaîne Charmeuse|A poison f;A vole2 F
1017|Masque d'Ogre|T +4 moi ?perd;A -3 F
1018|Métal Allié|T ancre;T immu;A -2 F
1019|Nectar Mielleux|A soin A;F +1 *a
1020|Croc Ardent Antique|A brule F;A -3 F
1021|Foudre Antique|A -3 Rp;A energie1
1022|Lame Rocheuse|A -4 F;T +2 moi ?Psy
1023|Lame Quantique|A -4 F ?fort;A +1 *a
1024|Téramorphose|T immu;A +1 A;A pioche1
1025|Mochi Toxique|A poison *f;A attire
`;
