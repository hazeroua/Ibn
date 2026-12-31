# Corps habillés — étude pour Godot 4.8

**Décision.** Garder les visages. Refaire la coupe sur trois carrures, sculpter les plis qui changent le contour et animer les pans avec six os existants. Commencer par le héros vu de dos et le marchand de face. Sur la planche du marché, le regard perd l’épaule avant de trouver le bras. Devant l’aqueduc, le bleu devrait laisser deviner quelle jambe porte le poids. Dans la salle, la manche sombre se confond avec le tronc.

## Ce que je reprends

- [Assassin’s Creed Unity, résumé GDC de François Cournoyer](https://gdcvault.com/play/1022411/Massive-Crowd-on-Assassin-s) décrit une réserve qui échange les figurants proches et lointains. Conserver à la bascule la carrure, la grande masse colorée et le pied d’appui.
- [Ghost of Tsushima, Nate Fox](https://geekculture.co/geek-interview-ghost-of-tsushima-nate-fox/) explique que l’arc disparaît du dos quand Jin porte sa cape. Dégager le triangle de la capuche et laisser le bord libre montrer le vent.
- [Dishonored, analyse des personnages](https://blog.go2games.com/the-art-of-dishonored-the-characters) souligne les contours anguleux et les plans éclairés francs. Donner à chacun une cassure reconnaissable entre nuque et épaule.
- [Sifu, Kevin Roger](https://www.pointnthink.fr/en/interview-kevin-roger-sifu/) travaille le contour et la durée de la préparation pour révéler le membre actif. Détacher la main au moment où le vendeur offre, la laisser retomber ensuite.
- [Miyuli](https://www.clipstudio.net/how-to-draw/archives/157926) relie largeur du pli, épaisseur et traction aux coutures. [Sun Priest, démonstration de sculpture](https://80.lv/articles/001agt-sun-priest-sculpting-cloth-folds-and-texturing-skin) montre comment charger le bas du pli et éviter les parallèles.

## Ce qu’on peut défendre au XIVᵉ siècle

[Brunschvig, *La Berbérie orientale sous les Hafsides*, II, p. 25–26](https://www.asadlis-amazigh.com/fr/wp-content/uploads/livres/La%20berberie%20orientale%20sous%20les%20Hafsides%202.pdf#page=35) documente à Tunis, première moitié du XIVᵉ, les robes amples du souverain. Le burnous rouge sur jebba blanche appartient au défilé du XVᵉ. [Ceuta médiévale, « Ropas y vestidos »](https://www.patrimonioculturalceuta.es/ceuta-medina-sebta) mentionne la jubba et avertit de l’incertitude des coupes.

**Reconstitution plausible.** La jebba prend appui aux épaules, franchit poitrine et ventre, puis tombe librement. La ceinture ne fronce que les versions nouées. Le [burnous](https://journals.openedition.org/encyclopedieberbere/pdf/1883#page=2) ample tient par une courte couture pectorale. Faire peser le capuchon entre les omoplates, ouvrir les pans en dessous. Garder le bleu raccourci et rejeté du héros comme choix de jeu. Le [haïk marocain photographié vers 1918, figures 3–6](https://journals.openedition.org/transbordeur/pdf/1688#page=6) sert seulement à comprendre le geste. Une grande pièce enveloppe le corps, un coin remonte vers la main, le côté opposé descend en biais. La coupe populaire exacte à Tunis reste incertaine.

## Mesures au repos

Une tête H va du menton au sommet nu. [Gordon et coll., ANSUR 1988](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=538), médianes de militaires adultes, mesures H30, 12, 65, 80, 59 et 51. Repères modernes, sans prétention historique. Chaque ligne utilise sa propre H.

| Sujet | H en mm | Épaules / H | Bassin / H | Tour du cou / H | Main / H | Pied / H |
|---|---:|---:|---:|---:|---:|---:|
| Homme adulte | 232 | 2,12 | 1,47 | 1,63 | 0,83 | 1,16 |
| Femme adulte | 218 | 1,98 | 1,57 | 1,45 | 0,83 | 1,12 |
| Héros, 15 ans | 223 | 1,82 | 1,60 | 1,38 | 0,89 | 1,24 |
| Marchand ceint 0 | 231 | 1,83 | 1,71 | 1,44 | 0,80 | 1,19 |
| Forgeron en tablier 0 | 233 | 1,91 | 1,57 | 1,68 | 0,80 | 1,15 |
| Porteuse en haïk 0 | 221 | 1,60 | 1,80 | 1,37 | 0,84 | 1,25 |

Relevé sur `jeu/corps/outils/sortie/fin_*.bin`, plein détail avant échelle et pose. Crâne complet de `ressources/corps.bin` avec les mélanges de `traits.mjs`, car `tete.js:131–136` coupe sous la coiffe. Menton estimé sur les 40 mm centraux en avant de 70 mm. Sections horizontales entre extérieurs des manches à 1,385 m, robe à 0,925 m, périmètre du cou à 1,510 m. Main projetée du poignet à 0,861 m au doigt le plus bas, longueur chaussée du talon à la pointe. Approximations habillées face aux mesures anatomiques maximales. Échelle variable ensuite de ±3,5 % autour de la taille du profil (`corps.gd:111`). Les pivots d’épaules espacés de 352 mm et de hanches de 180 mm ne donnent pas les largeurs externes.

**La pente compte autant que la largeur.** Chez le héros, les manches passent de 438 à 379 mm entre 1,32 et 1,40 m. Le burnous atteint 434 mm à 1,385 m. Chez le marchand, la robe ne gagne que 3 mm de largeur entre 1,25 et 1,30 m. Le marchand a déjà 395 mm aux hanches et 275 mm de chaussure. Élargir toute la silhouette accentuerait le cône.

## Une fabrication, dans cet ordre

Chemins courts depuis `jeu/corps`, ou `src/personnages/corps` pour les fichiers JS. Actualisation de [VISAGES](VISAGES.md) et [PHYSIQUE-HUMAINE](PHYSIQUE-HUMAINE.md). `corps.gd:244` et `corps_anime.gd:128–150` remplacent la tenue séparée par la maille Three puis sa version fine. Corriger le patron exporté par `outils/exporter_personnages_three.mjs:136–154,221–227`. Retoucher seulement `outils/habits.mjs` laisserait ces images inchangées.

1. **Poser les masses.** Three mesure 72 corps (`carrures.js:22–70`), mais l’export fixe âge, masse et muscle par métier pour quatre variantes. Réutiliser les mêmes panneaux, coordonnées de texture et coutures sur trois formes adultes. Avant assemblage, ajuster séparément poitrine, omoplates, saillie abdominale et fessiers. Laisser 8–15 mm aux contacts, franchir les creux sans coller. Décaler le ventre du marchand de 25 mm en avant et creuser le dos du forgeron de 12 mm sous les omoplates. Viser aux deux sections du tableau, en H, mince 1,95 / 1,55, ventrue 2,05 / 1,78, puissante 2,20 / 1,65. Pour la porteuse, 1,85 / 1,78. Pour l’adolescent, 1,93 / 1,60. Remonter le sommet de manche de 12 mm, récupérer les 20 mm et 16 % retirés sous la cape rejetée (`manches.js:30–34`) en ajustant aussi la cape. Évaser le bas du cou vers les trapèzes sur 55 mm, prolonger le galbe amorcé par `outils/portrait.mjs:122–129`. Tour adulte 1,45 à 1,70 H. Garder les mains et longueurs de chaussures. Marquer malléoles et talon, élargir l’avant de 92 à 100 mm et dégager le cou-de-pied.

2. **Poser le poids.** `corps.gd:183–198` écarte les pivots puis `outils/gestes.mjs:166–180` ajoute 28 à 55 mm à la cible latérale. Remplacer ce supplément par 10–20 mm de jour entre manche et flanc au repos. Fléchir les coudes de 8–14°, déplacer le bassin de 18 mm sur l’appui, contrarier les épaules de 3°. Conserver les demi-rotations déjà rétablies dans `outils/squelette.mjs:33–37,90–94`.

3. **Tailler les plis.** `vetements.js:86–101` interpole la jupe par anneaux. `etoffes_plis.js:29–84` sculpte déjà coude et fronces. `outils/modelage.mjs:46–58` et `three_corps.gdshader:175–185,312–319` superposent des ondes commandées jusque sur la manche par les genoux. Les remplacer par trois plis de dos inégaux de 15–28 mm, une diagonale aisselle–ceinture, deux fronces de 6–10 mm au nœud et deux cassures internes au coude qui se ferment en flexion. Laisser tendu le coude externe. Réserver la normale au fil et aux rides sous 3 mm. Pour le foulard, remplacer la collerette courte imposée par `exporter_personnages_three.mjs:149–150` par le croisé de `etoffes_voile.js:11–20` via `coiffes.js:148–149`.

4. **Fermer puis réduire.** `vetements.js:262–276` borde les deux côtés du burnous séparément. `outils/reduction.mjs:17–21` donne douze fois plus de poids aux mains qu’à l’ourlet. Le simplificateur protège les bords individuellement (`outils/simplifier.mjs:38–64` à la racine). Après réunion à 0,01 mm, une arête libre de robe du héros remonte de 190 à 620 mm au niveau 3. Indice de couture disjointe, sans preuve de la cause de chaque trou photographié. Construire un revers continu de 5 mm, 8 mm en laine, dénivelé de 15–30 mm. Réduire ensemble les deux lèvres cousues avec poids identiques. Préserver les ouvertures voulues. Fusionner les pièces en une surface opaque.

5. **Animer une fois.** Les indices d’os 56–64 de cape sont absents des quatre exports. Les couronnes Three deviennent bassin (`exporter_personnages_three.mjs:85–96`). Remplacer les deux couronnes de huit ressorts et quatre attaches de `drape.gd` par trois chaînes de deux os existants, gauche, milieu, droite. Pondérer les panneaux du dos sur ces chaînes, quatre influences au plus par sommet. Ancrer en haut, retarder de 80 puis 150 ms, limiter à 12°. Garder uniquement la correction de contact avec les jambes dans `three_corps.gdshader:53–100`, sans seconde oscillation. En Haute, héros et deux voisins sous 4 m. Ailleurs et en Basse, rotations préparées dans les cycles. Sur les instances lointaines, reprendre la phase du pas pour un seul balancement de l’ourlet.

6. **Lire l’ombre.** `outils/contacts.mjs:64–71` assombrit les sommets avant la seconde occlusion du nuanceur, lignes 231–242. Garder une seule occlusion textile plafonnée à 25 %. Conserver le rebond existant (`ambiance.gdshaderinc:171–179`). À exposition fixe de jour viser 10 niveaux sur 255 entre manche et flanc, sans éclaircir les carnations.

## Budget estimé sans carte graphique

Indices vérifiés dans les 141 ressources fines, six niveaux. Même vue par qualité, figurants debout et héros compris. Coûts des corps seuls.

| Qualité | Effectifs du proche au loin | Triangles avant → après | Appels couleur + ombre avant → après | Textures | CPU par image |
|---|---|---:|---|---|---|
| Haute | 2/4/6/10/6/12 | 85 874 → 80 260 | 32+22 → 32+22 | 3 → 3 Mio | 1,34 → 1,19 ms |
| Basse | 1/2/3/5/3/6 | 42 937 → 40 130 | 16+6 → 16+6 | 3 → 3 Mio | 1,16 → 1,08 ms |

Moyennes arrondies 11 700/5 799/2 779/1 199/663/553, cibles 11 700/5 800/2 400/1 020/610/450. Garder `distances.gd:4–7,117–135,153–181,210–246`, seuils 3/7,5/14,7/24,5/29,5 m, quatre/deux lots lointains supposés, portée 60/36 m, ombres 20/12 m, une passe hors cascades. Pour le calcul, placer les six groupes à 2, 5, 9, 17, 26 et 33 m. Neuf couches BC7 512² avec niveaux réduits (`outils/importer_personnages_three.gd:16–40`). Hypothèses CPU Haute/Basse en ms, poses et gestion 1,10/1,04, tissu 0,24/0,12 puis 0,09/0,04. Ce dernier budget réserve 0,02 ms par cape dynamique et 0,03/0,04 ms au reste. Aucun chronométrage.

**Recette future.** Sur 600 images après chauffe, contrôler le 95ᵉ centile CPU sous 1,5 ms et le total humain sous 220 000 triangles. Viser 60 i/s à 1080p sur GTX 1660 ou RTX 3050 et 30 sur puce intégrée avec 16 Go de RAM. Refaire les trois cadrages, au soleil et sous voûte, puis arrêt, virage, marche, assise et prière à chaque seuil. Exiger zéro jour entre coutures, zéro pied traversant, écart de contour inférieur à deux pixels au changement de niveau et trois carrures reconnaissables en aplat à 120 pixels.

**Tunis.** `jeu/ambiance/ambiance.gdshaderinc:32–33,42,78–95,113,145` fixe la grille lumineuse, les limites de rebond et d’extérieur, les oculus et la boîte du souk. À déplacer près de `Monde.LIEUX`. Garder des noms locaux uniques dans les inclusions pour éviter tout masquage d’un uniforme.
