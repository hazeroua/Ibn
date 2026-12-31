# Bab Jedid et les Trois Meules · lot 1 repris

La piste et le village sont fictifs. Le registre `Monde.IFRIQIYA` charge
`donnees/lieux_ifriqiya.tres`. Les positions du trajet sont locales à la région,
les postes et les maisons au village, les rangs et le sommet de la tour à
`priere()`. La qibla vaut 112,65° depuis le nord vers l’est. La foule pourra
occuper les six postes et les six rangs sans ajouter de personnages au lot.

## Parti retenu

À partir de l’étude de `Docs/ROUTE-DE-FES.md`, reprendre les repères que le
relief découvre par étapes de [Breath of the Wild](https://www.gamedeveloper.com/design/5-design-lessons-learned-from-i-the-legend-of-zelda-breath-of-the-wild-i-)
et les grandes surfaces d’une même couleur de [Ghost of Tsushima](https://vfxvoice.com/creating-the-way-of-the-warrior-for-ghost-of-tsushima/).
Le dos du vallon masque la tour après les fèves. Le gué à sec traverse
le fond du pli. La dernière côte reprend dans les chaumes.

Les huit maisons ont deux murs mitoyens ou un côté libre en bout de grappe.
`outils/maconnerie.gd` déroule une peau continue en anneaux, du pied évasé à
l’intérieur de l’acrotère. L’outil cuit l’usure, le fruit, les normales des
angles et les assises. Les greniers rentrent sur les terrasses. La tour de
11,6 m monte sur un replat surélevé de 1,65 m. Les rayons Jolt vers la coupole,
tirés à 3 m au-dessus de la piste, passent à 516 et 502 m, rencontrent le
pli à 342 m et repassent à 290 et 170 m.

Les volumes principaux portent à 860 m (13 678 triangles), les cours et
menuiseries à 156 m (30 896), les paniers et jarres à 81 m avec deux
niveaux de détail. La borne, la charrette et le gué ont leurs propres
portées de 345, 123 et 87 m. Les arbres utilisent les lots existants et
leurs niveaux de détail. La taille, la densité, la teinte et l’orientation
des cailloux changent au sommet dans le rayon de visite. Aucun changement de
fragment. Les trois lampes et le four utilisent la réserve commune de
huit lumières sans ombres, avec leur portée fixée à la cuisson.

## Refaire les données

Depuis la racine, attendre la fin de chaque cuisson. Pour conserver le tirage
approuvé, terminer tous les semis du pays avant de travailler le couloir.

```text
node outils/godot.mjs script res://terre/outils/fabriquer_relief.gd
node outils/godot.mjs script res://terre/outils/fabriquer_semis.gd
node outils/godot.mjs script res://terre/outils/empreinte_route.gd
node outils/godot.mjs script res://terre/outils/fabriquer_route.gd
node outils/godot.mjs script res://terre/outils/empreinte_route.gd
node outils/godot.mjs script res://terre/outils/fabriquer_lieux.gd
node outils/godot.mjs script res://terre/outils/fabriquer_navigation.gd
```

Le contrôle SHA-256 exclut 30 045 des 4 198 401 sommets. Il compare
les hauteurs, normales, sols, milieux et transformations des semis avec
les troncs, coins et haltes. Les références du pays avant cuisson sont
dans `TEMOIN` de `outils/empreinte_route.gd`.

Pour comparer deux tracés, conserver auparavant dans `outils/.avant/`
les six fichiers de `donnees/` suivants, puis employer `-- --union --avant`
et `-- --union` à la fin de la commande d’empreinte.
Fichiers témoins utilisés ici – lieux_ifriqiya.tres, lieux.scn, navigation.scn,
relief.res, semis.res et silhouettes.res. Les copies de travail sont temporaires.

Sur l’union des deux couloirs, 32 269 sommets exclus. Les empreintes avant
et après sont égales. Les trois premières sont vérifiées par `UNION`.
Les deux suivantes sont des relevés de la géométrie hors chantier.
Sur les deux couches, 214 carreaux de navigation sont identiques et les
22 autres appartiennent au secteur du tracé modifié, village compris.

| Ensemble hors chantier | SHA-256 |
| --- | --- |
| Hauteurs | f48abb741e7e5597b13cdcdbe0f3c8f7578aebe207667f80bb316bfe12f67574 |
| Masques | 4297ea007d3b90731842cbd3f8adf727fa96d3644cf6fc0e10ef1dfdf28d3c44 |
| Semis | 294302195bcf772887ed89f9a8963231eae7a7e9817ddd323f3eafb80abda33e |
| 810 silhouettes, pieds, tailles et couleurs | 27384e0daaf26c08cb59b5cb5652037b83852ff652264f1879d6b64b27c33393 |
| Lieux, mailles, transformations et collisions | c530aade3bc24c055f247cd3915c25e33fc49e8a1c82d1efa44ce16f72dc21af |

Le fond peint du lot 1 reste inchangé. Le trait de la carte conserve donc
le dessin précédent dans les courbes. La vignette a son propre lavis.

## Contrôles sans fenêtre

```text
node outils/godot.mjs lancer res://terre/outils/essai_route.tscn 290
node outils/godot.mjs lancer res://terre/outils/budget_route.tscn 5 --avant
node outils/godot.mjs lancer res://terre/outils/budget_route.tscn 5
node outils/godot.mjs lancer res://terre/outils/photos_route.tscn 60
node outils/godot.mjs verifier
```

Trajet de 1 306,2 m, rayon minimal 36,7 m et pente maximale de 7,42 %
sur 50 cm. La sonde balaie la largeur utile et 1,20 m de chaque côté
tous les 50 cm. Aucun contact. Les 122 appuis contrôlés passent. Galop
aller et retour en 110,50 puis 110,63 s, minima de 11,97 et 11,65 m/s
après les cinq premières secondes et hors demi-tour. Écart maximal de
0,62 m. Les liaisons à pied et en selle, les six postes, la cour, les
six places de prière et l’accès à l’auge sont vérifiés.

La scène photo attend un pilote graphique pour écrire route-1.jpg à
route-10.jpg dans VUES. Sans rendu, elle vérifie les poses et le cadrage.
Les cinq premières poses restent celles du lot 1. La sixième utilise le
regard rapproché du joueur à environ 150 m du village. Les quatre suivantes
sont à pied, la dernière à 18 h 30. Le contrôle final des dix poses prend
8,6 s sans pixels. Trois repères de feu entrent dans le dernier cadrage.

Une projection logicielle des volumes seuls a permis de contrôler les
angles et les ouvertures. Elle ne montre ni les matières ni les ombres
du jeu. Le rendu en selle reste à vérifier. Au lancement du banc, la
variante assemblée dans `cheval/cavalier.gd` remplace la fonction `draper`
à trois arguments par celle à cinq arguments de `cheval/robe.gdshaderinc`
sans adapter son appel. Ces fichiers restent hors du lot.

## Données de Tunis encore en dur

Le contour 170 × 150 m apparaît dans `tapis.gdshader`, les limites
1 860 et 1 940 m dans `terre.gd`, le carré de demi-côté 2 000 m dans
`commun.gdshaderinc` et les trois liaisons de portes dans
`outils/fabriquer_navigation.gd`. Le nouveau masque du village lit la
position et le rayon de visite depuis la ressource régionale.

## Coût du terrain seul en qualité Haute

Chaque position est observée dans 24 directions. Les maxima de triangles
et d’appels sont indépendants. Les médianes de temps CPU couvrent 120 mises
à jour du suivi du terrain, hors chargement, physique, foule et rendu.
Les chiffres varient avec l’activité des autres processus. Le banc charge
les ressources de l’ancien lot avec `--avant` aux mêmes coordonnées que
les mesures du nouveau tracé. Le dernier point est à la verticale du puits.

| Point | Triangles avant → après | Appels avant → après | CPU médian avant → après |
| --- | ---: | ---: | ---: |
| 315 m · blés | 248 677 → 248 677 | 126 → 126 | 101 → 124 µs |
| 746 m · pli | 249 779 → 248 873 | 110 → 109 | 224 → 157 µs |
| 958 m · bosquet | 232 064 → 262 470 | 103 → 95 | 224 → 104 µs |
| 1 273 m · entrée | 194 699 → 238 091 | 82 → 87 | 150 → 181 µs |
| Puits | 198 881 → 245 205 | 87 → 95 | 199 → 197 µs |

Textures propres au terrain, estimation de `sol.md` de 103,2 → 103,2 Mio.
Matières partagées. Aucun relevé GPU. Les débits de 60 et 30 images
par seconde restent des objectifs.
