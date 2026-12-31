# Tunis à moins de 25 m de la caméra

Ce relevé historique décrit les objets repris de Three.js. Le [contrôle du marché](marche.md) couvre aussi les nouvelles échoppes, les passages et les coûts actuels.

Relancer avec `node jeu/ville/outils/three/champ.mjs --rapport`. L’option `--positions` affiche également les axes des instances.

## Place du marché

Le héros est en (24 / 12 / −6), tourné vers +X. Le sud est +Z. Le lacet vaut +π/2 dans Three.js et −π/2 dans Godot. Les coordonnées du mobilier sont identiques.

Les 84 mailles de la place couvrent plusieurs vues et niveaux de détail. Les coordonnées suivantes sont données en (X / Z).

- L’auvent rayé des dinandiers (37,3 / −15,6), ses tréteaux et les cuivres sont dans le champ à environ 19 m. Les tapis de l’îlot (38,6 / 22,2) sont à plus de 33 m.
- Les trois étals de fruits viennent de vivant/objets_vifs/etals.js, après la construction de Tunis. Celui en (26,2 / 5,6) est hors cadre. Les deux autres en (47,6 / 9,4) et (48,4 / −8,2) sont au-delà de 25 m. Leur portée est de 45 m en qualité Belle. Les trois tables restent debout dans Godot.
- Les tonneaux du conteur sont en (34,5 / 9,9), hors cadre, et en (41,7 / 9,5) et (42,35 / 9,85), au-delà de 25 m. Le parasol en (24 / 4) est à près de 10 m de l’œil. La vue complémentaire en (28 / 12 / 3) place la caméra dessous.
- Le tapis de façade le plus proche construit par tapisPendu est en (−9,10 / 27,14), à 44,3 m derrière la caméra. Celui à l’est en (69,56 / 1,11) est à 49,4 m. Dans les 25 m, la place contient un tapis long et un rouleau.
- À distance normale, les dinandiers passent au modèle simplifié à 25,21 m et sortent à 74,42 m. Le lot du conteur passe au modèle simplifié à 27,07 m et sort à 68,53 m. Ces portées ne masquent aucun des deux lots à la position demandée. Pour les séries, la transition entre les deux modèles couvre 16 à 20 m et le fondu final 38 à 44 m. La portée du lot tient compte de la dispersion des instances.
- La caméra Three.js recule de 49 cm supplémentaires et réduit l’angle vertical de 1°. Sur la place, une caisse, une charrette, une ferraille et un tabouret sortent du relevé et un billot y entre. Le sol et les arbres relèvent de terre. Le contrôle a retrouvé l’olivier en (44 / −13) et le terrain à la cote 11 m, sous le pavage à 11,99 m.

## Lumière

Le complément de lumière diffuse s’applique aux faces à l’ombre de jour. Il s’éteint à 16 h. Le test `node outils/godot.mjs script res://ville/outils/three/verifier_place.gd` vérifie les quatre qualités et la traversée de la place à 17 h (33 points à l’ombre sur 43). À 11 h dans le souk, la densité de référence vaut 0,007 par mètre. En qualité Belle, le voile chaud complète la grille volumétrique de 55 m, dont la densité moyenne de départ est ramenée à 0,00385 par mètre pour limiter l’absorption. En qualité Légère, la projection solaire des ouvertures remplace la grille.

Rebond rouge brut avant le complément local des ombres. Exposition cible estimée avec 192 rayons communs, les mêmes matériaux et masques de soleil, la carte Three.js recalculée à l’heure exacte et la carte interpolée du jeu. Le voile et le rendu final ne sont pas inclus.

| Vue | Sonde XYZ | Rebond Three | Rebond Godot | Exposition Three | Exposition Godot |
|---|---|---:|---:|---:|---:|
| Place à 10 h, est | (55 / 14 / -9) | 0,2156 | 0,1344 | 0,635 | 0,638 |
| Souk à 11 h, nord | (34 / 13 / 54) | 0,0537 | 0,0397 | 0,842 | 0,882 |
| Ruelle à 9 h 20, est | (121 / 14 / -1) | 0,0161 | 0,0239 | 2,106 | 2,056 |
| Place à 17 h, est | (55 / 14 / -9) | 1,9463 | 1,9463 | 1,323 | 1,323 |
| Sous le parasol à 10 h, est | (38 / 13 / 6) | 3,1798 | 3,1802 | 0,683 | 0,687 |
| Souk à 11 h, sud | (34 / 13 / 66) | 0,0558 | 0,0411 | 0,965 | 1,011 |

## Coût estimé sans carte graphique

Scène entière en qualité Belle, méthode de jeu/essais/poids.gd, en comptant les surfaces de la passe principale. Durée moyenne des scripts et de la physique sur deux secondes simulées après 3,5 s de stabilisation. La foule et la charge de la machine varient. Les planches de ville et de lumière occupent 224,4 Mio avant et après, mesurés dans les images chargées en mémoire centrale.

| Vue | Triangles avant → après | Appels avant → après | Processeur en ms/image avant → après |
|---|---:|---:|---:|
| Place à 10 h, est | 938 875 → 895 949 | 274 → 261 | 8,25 → 10,24 |
| Souk à 11 h, nord | 1 027 873 → 975 501 | 200 → 203 | 8,14 → 9,91 |
| Ruelle à 9 h 20, est | 371 765 → 374 301 | 133 → 150 | 5,36 → 7,8 |
| Place à 17 h, est | 933 928 → 890 547 | 272 → 259 | 7,66 → 10,48 |

## Inventaire par cadrage

Les deux moteurs utilisent successivement la caméra Godot (60°) et celle de Three.js au repos (59°). Test des boîtes dans le champ et à moins de 25 m de l’œil, avant occultation. Le souk est testé dans les deux sens, le repère du projet regardant au nord et la boussole de la capture au sud.

Sont comptés les accessoires fixes, les séries, les étals, les lots de devanture, les échoppes et les principales toiles du bâti. Un lot de petits accessoires compte pour une entrée. Les personnages, traces et débris sont exclus. Les positions et axes X/Z des instances sont comparés. Pour les objets soudés, le contrôle recherche au moins deux sommets sur trois à 3 mm près dans les mailles actives. Les seuils de distance sont nominaux, hors hystérésis.

### Place à 10 h, est

Héros (24 / 11,99 / -6), œil Godot (20,64 / 14,07 / -5,68), œil Three.js (20,15 / 14,13 / -5,58).

| Élément | Three 60° | Godot 60° | Three 59° | Godot 59° |
|---|---:|---:|---:|---:|
| auvent ilot | 1 | 1 | 1 | 1 |
| ballot | 5 | 5 | 5 | 5 |
| banc rue | 3 | 3 | 3 | 3 |
| baquet | 1 | 1 | 1 | 1 |
| billot | 0 | 0 | 1 | 1 |
| caisse | 1 | 1 | 0 | 0 |
| chandelier | 1 | 1 | 1 | 1 |
| charrette | 1 | 1 | 0 | 0 |
| chaudron | 3 | 3 | 3 | 3 |
| corbeille | 1 | 1 | 1 | 1 |
| couffin | 1 | 1 | 1 | 1 |
| coussin | 1 | 1 | 1 | 1 |
| cuivres pendus | 1 | 1 | 1 | 1 |
| ecuelle | 1 | 1 | 1 | 1 |
| enclume | 1 | 1 | 1 | 1 |
| ferraille | 2 | 2 | 1 | 1 |
| marteau | 2 | 2 | 2 | 2 |
| natte | 4 | 4 | 4 | 4 |
| plateau | 2 | 2 | 2 | 2 |
| tabouret | 4 | 4 | 3 | 3 |
| tapis long | 1 | 1 | 1 | 1 |
| tapis roule | 1 | 1 | 1 | 1 |
| treteau | 2 | 2 | 2 | 2 |
| **Total** | 40 | 40 | 37 | 37 |

### Souk à 11 h, nord

Héros (30 / 11,98 / 60), œil Godot (30,32 / 14,06 / 63,36), œil Three.js (30,42 / 14,12 / 63,85).

| Élément | Three 60° | Godot 60° | Three 59° | Godot 59° |
|---|---:|---:|---:|---:|
| appentis a | 1 | 1 | 1 | 1 |
| auvent | 11 | 11 | 11 | 11 |
| ballot | 3 | 3 | 3 | 3 |
| ballots | 1 | 1 | 1 | 1 |
| ballots (petits) | 1 | 1 | 1 | 1 |
| baquet | 1 | 1 | 1 | 1 |
| bassine | 1 | 1 | 1 | 1 |
| caisse 3 4 | 2 | 2 | 2 | 2 |
| corde lovee | 1 | 1 | 1 | 1 |
| coupe | 1 | 1 | 1 | 1 |
| coussin | 1 | 1 | 1 | 1 |
| cuirs e | 1 | 1 | 1 | 1 |
| echeveau | 3 | 3 | 3 | 3 |
| echeveaux m | 1 | 1 | 1 | 1 |
| échoppe babouches | 1 | 1 | 1 | 1 |
| échoppe cuivres | 2 | 2 | 2 | 2 |
| échoppe epices | 2 | 2 | 2 | 2 |
| échoppe lanternes | 1 | 1 | 1 | 1 |
| échoppe olives | 2 | 2 | 2 | 2 |
| échoppe poteries | 1 | 1 | 1 | 1 |
| échoppe tapis | 1 | 1 | 1 | 1 |
| échoppe tissus | 1 | 1 | 1 | 1 |
| fenêtre grande claustra | 1 | 1 | 1 | 1 |
| fenêtre grande grille | 1 | 1 | 1 | 1 |
| fenêtre grande volets | 1 | 1 | 1 | 1 |
| foin | 1 | 1 | 1 | 1 |
| fruits | 1 | 1 | 1 | 1 |
| grande jarre | 3 | 3 | 3 | 3 |
| huile | 1 | 1 | 1 | 1 |
| jarre grande | 10 | 10 | 10 | 10 |
| jarre grande vernie | 5 | 5 | 5 | 5 |
| jarre cassee | 1 | 1 | 1 | 1 |
| lanterne | 6 | 6 | 6 | 6 |
| linge | 2 | 2 | 2 | 2 |
| marteau | 1 | 1 | 1 | 1 |
| p ail | 1 | 1 | 1 | 1 |
| p cages | 1 | 1 | 1 | 1 |
| p cuirs | 1 | 1 | 1 | 1 |
| p cuivres | 2 | 2 | 2 | 2 |
| p etoffes bleu | 2 | 2 | 2 | 2 |
| p etoffes ocre | 2 | 2 | 2 | 2 |
| p laines | 1 | 1 | 0 | 0 |
| panier | 4 | 4 | 4 | 4 |
| panier bas | 13 | 13 | 15 | 15 |
| pénombre | 1 | 1 | 1 | 1 |
| pile tissus | 1 | 1 | 2 | 2 |
| plateau | 1 | 1 | 1 | 1 |
| s cuirs | 1 | 1 | 1 | 1 |
| s cuirs (petits) | 1 | 1 | 1 | 1 |
| s cuivres | 1 | 1 | 1 | 1 |
| s cuivres (petits) | 1 | 1 | 1 | 1 |
| s huile | 1 | 1 | 1 | 1 |
| s huile (petits) | 1 | 1 | 1 | 1 |
| s tapis | 2 | 2 | 2 | 2 |
| s tapis (petits) | 2 | 2 | 2 | 2 |
| sac | 22 | 22 | 23 | 23 |
| souche | 1 | 1 | 1 | 1 |
| souk draps | 1 | 1 | 1 | 1 |
| souk laines | 1 | 1 | 1 | 1 |
| souk tapis | 1 | 1 | 1 | 1 |
| tabouret | 1 | 1 | 1 | 1 |
| tapis pendu | 1 | 1 | 1 | 1 |
| tapis roule | 3 | 3 | 3 | 3 |
| vannerie | 1 | 1 | 1 | 1 |
| vannerie (petits) | 1 | 1 | 1 | 1 |
| voile | 3 | 3 | 2 | 2 |
| **Total** | 150 | 150 | 152 | 152 |

### Ruelle à 9 h 20, est

Héros (119,84 / 12,1 / -0,04), œil Godot (116,48 / 14,18 / 0,28), œil Three.js (115,99 / 14,24 / -0,02).

| Élément | Three 60° | Godot 60° | Three 59° | Godot 59° |
|---|---:|---:|---:|---:|
| appentis b | 0 | 0 | 1 | 1 |
| arc creusée | 6 | 6 | 6 | 6 |
| auvent | 2 | 2 | 2 | 2 |
| banc | 2 | 2 | 1 | 1 |
| cages m | 1 | 1 | 1 | 1 |
| caisse 4 4 | 2 | 2 | 2 | 2 |
| cuirs e | 1 | 1 | 1 | 1 |
| echeveaux m | 1 | 1 | 1 | 1 |
| fenêtre grande claustra | 3 | 3 | 3 | 3 |
| fenêtre grande grille | 3 | 3 | 3 | 3 |
| fenêtre grande volets | 2 | 2 | 2 | 2 |
| fenêtre petite grille | 3 | 3 | 3 | 3 |
| fenêtre petite volets | 1 | 1 | 1 | 1 |
| filet m | 1 | 1 | 1 | 1 |
| huile | 1 | 1 | 1 | 1 |
| huile (petits) | 1 | 1 | 1 | 1 |
| jarre grande | 6 | 6 | 6 | 6 |
| jarre petite | 1 | 1 | 1 | 1 |
| jarre petite vernie | 1 | 1 | 1 | 1 |
| jarres eau | 0 | 0 | 1 | 1 |
| lanterne | 3 | 3 | 2 | 2 |
| lessive | 1 | 1 | 1 | 1 |
| lessive (petits) | 1 | 1 | 1 | 1 |
| panier | 3 | 3 | 3 | 3 |
| pénombre | 10 | 10 | 9 | 9 |
| poisson | 1 | 1 | 1 | 1 |
| poisson (petits) | 1 | 1 | 1 | 1 |
| port amphores | 1 | 1 | 1 | 1 |
| port filets | 1 | 1 | 2 | 2 |
| port tonneaux | 1 | 1 | 1 | 1 |
| port tonneaux (petits) | 1 | 1 | 1 | 1 |
| porte creusée | 6 | 6 | 6 | 6 |
| pot | 2 | 2 | 2 | 2 |
| rebut | 2 | 2 | 2 | 2 |
| rebut (petits) | 1 | 1 | 1 | 1 |
| toile a | 1 | 1 | 1 | 1 |
| toile b | 1 | 1 | 1 | 1 |
| vannerie m | 1 | 1 | 1 | 1 |
| verdure | 1 | 1 | 1 | 1 |
| verdure (petits) | 1 | 1 | 1 | 1 |
| **Total** | 78 | 78 | 78 | 78 |

### Place à 17 h, est

Héros (24 / 11,99 / -6), œil Godot (20,64 / 14,07 / -5,68), œil Three.js (20,15 / 14,13 / -5,58).

| Élément | Three 60° | Godot 60° | Three 59° | Godot 59° |
|---|---:|---:|---:|---:|
| auvent ilot | 1 | 1 | 1 | 1 |
| ballot | 5 | 5 | 5 | 5 |
| banc rue | 3 | 3 | 3 | 3 |
| baquet | 1 | 1 | 1 | 1 |
| billot | 0 | 0 | 1 | 1 |
| caisse | 1 | 1 | 0 | 0 |
| chandelier | 1 | 1 | 1 | 1 |
| charrette | 1 | 1 | 0 | 0 |
| chaudron | 3 | 3 | 3 | 3 |
| corbeille | 1 | 1 | 1 | 1 |
| couffin | 1 | 1 | 1 | 1 |
| coussin | 1 | 1 | 1 | 1 |
| cuivres pendus | 1 | 1 | 1 | 1 |
| ecuelle | 1 | 1 | 1 | 1 |
| enclume | 1 | 1 | 1 | 1 |
| ferraille | 2 | 2 | 1 | 1 |
| marteau | 2 | 2 | 2 | 2 |
| natte | 4 | 4 | 4 | 4 |
| plateau | 2 | 2 | 2 | 2 |
| tabouret | 4 | 4 | 3 | 3 |
| tapis long | 1 | 1 | 1 | 1 |
| tapis roule | 1 | 1 | 1 | 1 |
| treteau | 2 | 2 | 2 | 2 |
| **Total** | 40 | 40 | 37 | 37 |

### Sous le parasol à 10 h, est

Héros (28 / 12,03 / 3), œil Godot (24,64 / 14,1 / 3,32), œil Three.js (24,15 / 14,17 / 3,42).

| Élément | Three 60° | Godot 60° | Three 59° | Godot 59° |
|---|---:|---:|---:|---:|
| babouches | 4 | 4 | 4 | 4 |
| ballot | 7 | 7 | 7 | 7 |
| banc rue | 4 | 4 | 4 | 4 |
| billot | 1 | 1 | 1 | 1 |
| caisse | 7 | 7 | 7 | 7 |
| charrette | 1 | 1 | 1 | 1 |
| coffre | 1 | 1 | 1 | 1 |
| corbeille | 1 | 1 | 1 | 1 |
| corde lovee | 2 | 2 | 2 | 2 |
| couffin | 3 | 3 | 3 | 3 |
| coussin | 3 | 3 | 3 | 3 |
| cruche haute | 2 | 2 | 2 | 2 |
| ecuelle | 2 | 2 | 2 | 2 |
| étal | 2 | 2 | 2 | 2 |
| jarre grande | 2 | 2 | 1 | 1 |
| monnaies | 1 | 1 | 1 | 1 |
| natte | 6 | 6 | 6 | 6 |
| panier | 4 | 4 | 3 | 3 |
| parasol | 3 | 3 | 3 | 3 |
| tabouret | 5 | 5 | 5 | 5 |
| tambour | 1 | 1 | 1 | 1 |
| tapis long | 4 | 4 | 4 | 4 |
| tapis roule | 2 | 2 | 2 | 2 |
| tissu jete | 2 | 2 | 2 | 2 |
| tonneau | 2 | 2 | 2 | 2 |
| voile | 1 | 1 | 1 | 1 |
| **Total** | 73 | 73 | 71 | 71 |

### Souk à 11 h, sud

Héros (30 / 11,98 / 60), œil Godot (29,68 / 14,06 / 56,64), œil Three.js (29,58 / 14,12 / 56,15).

| Élément | Three 60° | Godot 60° | Three 59° | Godot 59° |
|---|---:|---:|---:|---:|
| auvent | 11 | 11 | 11 | 11 |
| caisse 3 4 | 2 | 2 | 2 | 2 |
| caisses | 1 | 1 | 0 | 0 |
| corbeille | 2 | 2 | 2 | 2 |
| couffin | 3 | 3 | 3 | 3 |
| échoppe babouches | 1 | 1 | 1 | 1 |
| échoppe cuivres | 1 | 1 | 1 | 1 |
| échoppe dattes | 2 | 2 | 2 | 2 |
| échoppe figues | 1 | 1 | 1 | 1 |
| échoppe olives | 1 | 1 | 1 | 1 |
| échoppe paniers | 1 | 1 | 1 | 1 |
| échoppe poteries | 1 | 1 | 1 | 1 |
| échoppe tapis | 1 | 1 | 1 | 1 |
| échoppe tissus | 2 | 2 | 2 | 2 |
| fenêtre petite grille | 1 | 1 | 1 | 1 |
| jarre grande | 3 | 3 | 3 | 3 |
| jarre grande vernie | 1 | 1 | 1 | 1 |
| lanterne | 7 | 7 | 8 | 8 |
| p ail | 1 | 1 | 1 | 1 |
| p cages | 1 | 1 | 1 | 1 |
| p cuirs | 1 | 1 | 1 | 1 |
| p cuivres | 1 | 1 | 1 | 1 |
| p etoffes | 2 | 2 | 2 | 2 |
| p laines | 1 | 1 | 1 | 1 |
| p melange | 1 | 1 | 1 | 1 |
| p paniers | 2 | 2 | 2 | 2 |
| panier | 6 | 6 | 6 | 6 |
| pénombre | 1 | 1 | 1 | 1 |
| pile tissus | 2 | 2 | 2 | 2 |
| s etoffes | 1 | 1 | 1 | 1 |
| s etoffes (petits) | 1 | 1 | 1 | 1 |
| s fruits | 1 | 1 | 1 | 1 |
| s fruits (petits) | 1 | 1 | 1 | 1 |
| s huile | 1 | 1 | 1 | 1 |
| s huile (petits) | 1 | 1 | 1 | 1 |
| s paniers | 1 | 1 | 1 | 1 |
| s paniers (petits) | 1 | 1 | 1 | 1 |
| s tapis | 0 | 0 | 1 | 1 |
| s tapis (petits) | 1 | 1 | 1 | 1 |
| sac | 3 | 3 | 3 | 3 |
| souk draps | 1 | 1 | 1 | 1 |
| souk laines | 1 | 1 | 1 | 1 |
| souk tapis | 1 | 1 | 1 | 1 |
| tapis long | 1 | 1 | 1 | 1 |
| tissu jete | 1 | 1 | 1 | 1 |
| voile | 2 | 2 | 2 | 2 |
| **Total** | 80 | 80 | 81 | 81 |
