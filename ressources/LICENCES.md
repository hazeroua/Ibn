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

- **Origine** : VCSL, Versilian Community Sample Library (Versilian Studios LLC, github.com/sgossner/VCSL).
- **Licence** : CC0 1.0 (domaine public), d'après le fichier `LICENSE` du projet.
- **Transformation** : prises choisies, une seule voie, 44,1 kHz et 16 bits, silences coupés, grondement de salle ôté, niveau égalisé, format FLAC sans perte. `index.json` donne la hauteur mesurée de chaque corde.

| Fichiers | Enregistrement d'origine | Emploi dans le jeu |
|---|---|---|
| mains_* | Claps, SoloClap | claquements de mains, superposés par le code |
| corde_* | Bowed Psaltery, Pluck | qanun |

**Appel à la prière** : `adhan/marrakech.mp3`, « Call Of Prayer - ADHAN - Marrakech » par Redalemage, freesound.org/s/583206, CC0 1.0. Volume monté, une seule voie, MP3 ; rien d'autre.

Tous les autres sons (pas, sabots, vent, bêtes, ville, eau, feu, neige, oud, luth, ney, gasba) sont calculés par le jeu, sans enregistrement.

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
