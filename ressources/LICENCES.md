# Ressources du jeu et licences

Chacun ajoute ici la partie qui le concerne.

## Corps humains : `corps.bin`

- **Origine** : maillage de base et cibles de forme du projet MakeHuman (dossier `makehuman/data`).
- **Licence** : CC0 1.0 (domaine public), d'après le fichier `LICENSE.ASSETS.md` du projet.
- **Ce qui est gardé** : têtes, cous et mains seulement. Les cibles « genitals » et « breast » ne sont jamais lues.
- **Transformation** : visages composés pour le jeu, maillage simplifié en plusieurs niveaux, poids reportés sur notre squelette, valeurs compactées.
- **Refaire le fichier** : `node outils/fabriquer_corps.mjs <dossier makehuman/data>`.

Aucun code de MakeHuman n'est repris : les outils du dossier `outils/` sont écrits pour ce jeu.

## Gestes de vraies personnes : `gestes.bin`

- **Origine** : Carnegie Mellon University Motion Capture Database (mocap.cs.cmu.edu), dans la conversion BVH de Bruce Hahne.
- **Licence** : usage libre, y compris commercial, sans restriction, d'après le fichier `READMEFIRST.txt` de la conversion.
- **Prudence** : une copie des conditions de Carnegie Mellon interdit de revendre les données elles-mêmes, même converties (site officiel non consulté). Ne jamais proposer `gestes.bin` à part, seulement dans le jeu.
- **Remerciement demandé** : « The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. »
- **Transformation** : passages choisis (liste dans `outils/gestes/passages.mjs`), reportés sur notre squelette, pieds fixés au sol, posture corrigée, 30 images par seconde, valeurs compactées.
- **Refaire le fichier** : `node outils/fabriquer_gestes.mjs <dossier des .bvh>`.

## Matières : `matieres/`

- **Origine** : Poly Haven (polyhaven.com), textures photographiées.
- **Licence** : CC0 1.0 (domaine public).
- **Transformation** : réduites à 512 × 512 points, couleur ramenée autour d'un gris moyen (la teinte vient du jeu), relief, rugosité et creux réunis dans une seule image par matière.

| Fichier | Texture d'origine |
|---|---|
| chaux | clay_plaster |
| chaux_lisse | beige_wall_001 |
| pierre | byzantine_stone_wall |
| pierre_taillee | castle_wall_slates |
| tapis | dirty_carpet |
| laine | caban |
| cuir | brown_leather |
| satin | crepe_satin |
| bois | brown_planks_03 |
| bois_fonce | black_walnut_veneer_01 |
| roche | cliff_side |
| sable | coast_sand_01 |
| sable_humide | damp_sand |
| terre | cracked_red_ground |
| ecorce | bark_willow |
| pave | cobblestone_floor_02 |

`peau`, `metal` et `poil` sont calculées pour ce jeu, sans image d'origine.

## Mosquées : `mosquee/`

- **Origine** : ambientCG (ambientcg.com), matières photographiées. Les autres images du dossier sont dessinées par notre outil.
- **Licence** : CC0 1.0 (domaine public).
- **Transformation** : veines et teintes reprises, raccord vérifié, couleur, relief, rugosité et creux réunis par matière.
- **Refaire les fichiers** : `node outils/fabriquer_mosquee.mjs <dossier des téléchargements>`.

| Fichier | Texture d'origine |
|---|---|
| marbre | Marble012 |
| sombre | Marble016 |
| cipolin | Travertine009 |
| travertin | Travertine009 |
| granit, breche, chaux, jonc, bois, peint, stuc, panneau, tapis, dalles, sculpture | dessinées ou calculées pour ce jeu |

Aucun motif ne contient d'écriture.

## Objets : `objets/`

- **Origine** : Poly Haven (polyhaven.com), objets photographiés en trois dimensions.
- **Licence** : CC0 1.0 (domaine public).
- **Transformation** : trois niveaux de détail, images réunies par famille (couleur, relief, rugosité, métal), teintes assombries et objets vieillis par le jeu.
- **Refaire les fichiers** : `node outils/fabriquer_objets.mjs <dossier des modèles>`.

| Fichier | Modèles d'origine |
|---|---|
| poterie | planter_pot_clay, ceramic_pot, ceramic_vase_02, ceramic_vase_04, antique_ceramic_vase_01 |
| cuivre | brass_pot_01, brass_pot_02, brass_goblets, brass_pan_01, brass_vase_01, brass_vase_02, brass_vase_03, brass_vase_04 |
| bois | wooden_crate_01, wooden_bucket_01, wooden_stool_02, wooden_axe_02, wooden_axe_03, cross_pein_hammer, wooden_bucket_02 |
| table | wicker_basket_01, wicker_basket_02, carved_wooden_plate, wooden_bowl_01, wooden_bowl_02, wooden_spoon, food_pomegranate_01, lemon, yellow_onion |
| nature | rock_07, stone_fire_pit, tree_stump_01, namaqualand_stones_01, dry_branches_medium_01, rock_09, stone_01 |
| plantes | nettle_plant, shrub_03 |
| etoffe | throw_pillows_01 (la forme seule, sans son motif) |

Les autres objets (tissus, tapis, manuscrits, armes, lampes de mosquée, faucon, traîneaux, traces au sol…) sont calculés par le jeu.

## Végétation et pierres : `vegetation/`

- **Origine** : Poly Haven (polyhaven.com), plantes et rochers photographiés en trois dimensions.
- **Licence** : CC0 1.0 (domaine public).
- **Transformation** : maillages réduits en plusieurs niveaux, feuillages recomposés en rameaux, images réunies en couches et réduites, teintes ramenées à celles de la Tunisie en septembre. Les silhouettes lointaines sont photographiées par le jeu au chargement.
- **Refaire les fichiers** : `node outils/fabriquer_vegetation.mjs <dossier des modèles>`.

| Emploi | Modèles d'origine |
|---|---|
| oliviers | island_tree_01, island_tree_02 |
| pistachier, pin | tree_small_02 |
| caroubier, arbre mort | searsia_burchellii |
| lentisque, tamaris | searsia_lucida |
| figuier | didelta_spinosa (la charpente ; les feuilles sont calculées) |
| laurier-rose, épineux, tiges | othonna_cerarioides, wild_rooibos_bush, shrub_01, shrub_02, shrub_04 |
| herbes et fleurs | grass_medium_01, grass_medium_02, grass_bermuda_01, dandelion_01, weed_plant_02, flower_ursinia |
| falaises et parois | namaqualand_cliff_01, namaqualand_cliff_02, rock_face_01, rock_face_02 |
| blocs, pierres, cailloux | boulder_01, namaqualand_boulder_02, namaqualand_boulder_04, namaqualand_boulder_06, namaqualand_boulders_01, namaqualand_rocks_01 |
| bois mort, débris d'écorce | dead_tree_trunk_02, bark_debris_01 |

Le cyprès, le palmier, les chardons, les fenouils et l'herbe rase sont modelés par le jeu, sans scan.

## Sons : `sons/`

- **De vrais enregistrements**, tous CC0 ou domaine public. Le jeu n'en calcule aucun ; un son sans fichier se tait.
- **Transformation** : prises coupées, une seule voie, 44,1 kHz, grondement ôté, niveau égalisé, lits refermés en boucle, format Ogg Vorbis.
- **Refaire les fichiers** : `node outils/preparer_sons.mjs --ffmpeg <ffmpeg> <dossiers des prises>`, qui remplit aussi la table ci-dessous.

<!-- prises : début -->
| Son du jeu | Prise d'origine | Licence | Auteur | Page |
|---|---|---|---|---|
| pas_pierre | pas_pierre.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/step-shoe-on-stone-staircase-s0606.html |
| pas_pierre | course_dur.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/fast-steps-on-concrete-s1319.html |
| pas_terre | pas_terre.mp3 | CC0 1.0 | Joseph SARDIN & Axeline T. | https://bigsoundbank.com/footsteps-on-gravels-4-s3216.html |
| pas_terre | pas_galets.ogg | CC0 | bigsoundbank.com (Joseph Sardin, Clarisse, Pablo Bergel) |  |
| pas_sable | pas_terre.mp3 | CC0 1.0 | Joseph SARDIN & Axeline T. | https://bigsoundbank.com/footsteps-on-gravels-4-s3216.html |
| pas_bois | pas_bois.mp3 | CC0 1.0 | DavidGreck | https://bigsoundbank.com/man-footsteps-on-the-wooden-floor-s0165.html |
| reception | saut_dur.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/jumping-on-concrete-1-s1835.html |
| reception | saut_terre.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/jumping-on-dirt-road-1-s1837.html |
| sabot_pierre | cheval_pas_dur.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/horse-steps-on-concrete-s0496.html |
| sabot_pierre | cheval_trot.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/horse-trotting-s0610.html |
| sabot_terre | cheval_pas_terre.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/horse-walking-on-a-path-s1854.html |
| galop_pierre | cheval_galop_dur.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/horse-gallop-s0611.html |
| galop_terre | cheval_galop_herbe.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/horse-gallop-tall-grass-s1850.html |
| hennir | cheval_hennir.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/neighing-horse-2-s0859.html |
| ebrouer | cheval_ebroue.mp3 | CC0 1.0 | DenisChardonnet | https://bigsoundbank.com/breath-of-a-horse-2-s0286.html |
| souffle | cheval_souffle.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/breath-horse-4-s1543.html |
| ane | ane.ogg | CC0 | bigsoundbank.com (Joseph Sardin, Clarisse, Pablo Bergel) |  |
| chevre | chevres.ogg | CC0 | bigsoundbank.com (Joseph Sardin, Clarisse, Pablo Bergel) |  |
| mouton | moutons.ogg | CC0 | bigsoundbank.com (Joseph Sardin, Clarisse, Pablo Bergel) |  |
| coq | coq.ogg | CC0 | bigsoundbank.com (Joseph Sardin, Clarisse, Pablo Bergel) |  |
| chien | chiens.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/2-dogs-barking-s0868.html |
| pigeons | pigeons.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/pigeons-fighting-s0841.html |
| hirondelles | hirondelles.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/swallows-1-s1015.html |
| marteau | forgeron.mp3 | CC0 1.0 | Pablo BERGEL | https://bigsoundbank.com/anvil-1-s3589.html |
| marteau | enclume.ogg | CC0 | bigsoundbank.com (Joseph Sardin, Clarisse, Pablo Bergel) |  |
| porte | porte_bois.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/wooden-barn-door-s0538.html |
| casse | jarre_cassee.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/broken-plate-8-s1650.html |
| objet | objet_tombe.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/wooden-chair-falling-on-carpet-s0516.html |
| tissu | tissu_secoue.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/flag-1-s1787.html |
| page | page_tournee.mp3 | CC0 1.0 | DavidGreck | https://bigsoundbank.com/turned-page-s0164.html |
| clic | menu_clic.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/macbook-trackpad-simple-click-s1740.html |
| tonnerre | tonnerre.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/thunder-s2718.html |
| foule_proche | marche_foule.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/outdoor-market-1-s2728.html |
| foule_loin | marche_foule.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/outdoor-market-1-s2728.html |
| rue | rue_calme.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/small-pedestrian-street-s0527.html |
| vent | vent_leger.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/wind-in-tall-grass-s0908.html |
| oiseaux | oiseaux_matin.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/awakening-birds-s0222.html |
| grillons | grillon.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/field-cricket-s1020.html |
| rivage | mer_calme.mp3 | CC0 1.0 | DenisChardonnet | https://bigsoundbank.com/beach-small-waves-s0265.html |
| fontaine | fontaine.mp3 | CC0 1.0 | Olivier du Japon | https://bigsoundbank.com/fountain-of-a-japanese-temple-s0913.html |
| feu | feu_bois.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/fireplace-2-s0031.html |
| pluie | pluie_sol.mp3 | CC0 1.0 | Joseph SARDIN | https://bigsoundbank.com/rain-on-puddle-s1290.html |
<!-- prises : fin -->

**Copies pour Godot** : `jeu/sons/prises/` reprend, octet pour octet, les prises utiles de ce dossier (`appel_marrakech.mp3` est `adhan/marrakech.mp3`). `jeu/decors/images/` et `jeu/decors/modeles/` viennent de `objets/` et de `matieres/` ; le reste des décors est modelé par le jeu.

**Appel à la prière** : `adhan/marrakech.mp3`, « Call Of Prayer - ADHAN - Marrakech » par Redalemage, freesound.org/s/583206, CC0 1.0. Volume monté, une seule voie, MP3 ; rien d'autre.

## Musiques : `musiques/`

Aucun morceau pour l'instant. Un morceau n'entre dans le jeu qu'avec sa ligne ici.

| Fichier | Titre et auteur | Source (adresse) | Licence ou accord |
|---|---|---|---|

## Tambours de la place : `sons/spectacles/`

- **Origine** : Versilian Community Sample Library (VCSL), dossier « Darbuka ».
- **Licence** : CC0 1.0 (domaine public).
- **Transformation** : quatre coups choisis, ramenés à une voie, 32 kHz, 16 bits, silence du début ôté, fin fondue (156 Ko en tout).

## Lettres arabes : `polices/`

- **Origine** : police Amiri 1.003, de Khaled Hosny et des auteurs du projet Amiri (github.com/aliftype/amiri).
- **Licence** : SIL Open Font License 1.1, texte complet dans `polices/OFL-Amiri.txt`.
- **Transformation** : deux graisses gardées (normale et grasse), réduites aux lettres arabes, au format WOFF2 (131 Ko et 130 Ko).
- **Refaire les fichiers** : `node outils/fabriquer_polices.mjs <dossier Amiri-1.003>`.
