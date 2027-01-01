# Contrats entre modules

Chacun écrit dans son dossier, lit les autres, et demande au propriétaire quand il lui manque quelque chose.

| Dossier | Propriétaire | Contenu |
|---|---|---|
| `commun/`, `principal/`, `heros/`, `matieres/`, `outils/` | GODOT | services, menu, héros et caméra, matières photographiées, vérification |
| `lumiere/` | glumiere1 | soleil, ciel, nuit, brume, lampes, étalonnage |
| `terre/` | gterre1 | relief, sols du dehors, végétation, lieux hors les murs, eau, navigation dehors |
| `ville/` | gville1 | Tunis dans ses murs, reprise de Three.js par `ville/outils/three/` : formes, objets, sol, collisions, navigation, repères |
| `ambiance/` | gville1 | matières usées, carte de lumière et brume de Three.js, communes à tous les nuanceurs |
| `fabrique/` | — | fichiers faits par `outils/fabriquer_ville.mjs`, hors du dépôt, jamais corrigés à la main |
| `corps/` | gcorps1 | corps, visages, habits, animations (héros et passants) |
| `cheval/` | gcheval1 | Barq, dromadaires, autres bêtes |
| `faune/` | faune | voliers locaux après Monde.pret, données relatives à Monde.LIEUX dans faune/donnees |
| `foule/` | gfoule1 | passants, vendeurs, prière |
| `sons/` | gdecors1 | vrais enregistrements |
| `recit/` | récit | Premier chapitre, de Damas à Tunis, puis souvenirs en ville. La tente suspend le monde pendant le prologue et le dénouement. Acteurs, écrans et sauvegarde de l’histoire, chargé à la demande après `Monde.pret` |
| `essais/` | gcritique1 | essais automatiques, chasse aux bugs |

Un outil de fabrication reste dans le dossier de son module : `<module>/outils/fabriquer_*.gd`.

## Repère
- 1 unité = 1 mètre, +Y haut, **-Z nord**, +X est. **L'avant d'un corps, d'une bête ou d'un objet est -Z** ; son origine est au sol.
- Lieux : `Monde.LIEUX`, les mêmes que `Docs/CONCEPTION.md` section 3. Monde de -2000 à 2000.
- Tunis : sol à `y = 12`. Murs autour de x ±170, z ±150 ; portes Bab el-Bhar (170, 0), Bab Jedid (0, 150), Bab Souika (0, -150). Le sol **dans les murs** est à `ville`. `terre` creuse le sien de 1 m sous la ville, et vaut 12 exactement du pied des murs jusqu'à 12 m dehors ; au-delà, du relief.
- Départ : `Monde.DEPART`, devant Bab el-Bhar.

## Services (chargés d'office)
- `Monde` : `heros`, `barq`, `camera`, `hauteur(x, z)` (terrain nu), `sol_sous(point)` (bâtiments compris, pendant la physique) ; signaux `pret`, `en_selle`, `a_pied`, `remous(position, force, cause)`. `terre` donne `Monde.hauteur_terrain`.
- `Heure` : `heure` (0 à 24), `direction_soleil()`, `est_nuit()`, signaux `heure_ronde`, `priere(nom)`. Personne d'autre ne calcule l'heure ni le soleil.
- `Reglages` : `niveau()` (échelle, ombre, portée, distance, foule), `couleurs` (0 à 2), signal `change`.
- `Matieres.creer(nom, teinte, relief, triplanaire)` : une seule chaux, un seul bois dans tout le jeu. UV en mètres.

## Couches de collision
1 décor fixe · 2 héros · 3 bêtes · 4 passants · 5 petits objets · 6 zones. La caméra n'est arrêtée que par le décor.
Décor : formes simples (boîtes, convexes), jamais la maille affichée, sauf le relief. **Un escalier est une rampe** ; aucune marche de collision de plus de 8 cm. Un passage du joueur fait 1,4 m de large au moins, 2,6 m de large et 3 m de haut (auvents et toiles compris) s'il est ouvert à Barq ; ailleurs, l'entrée lui est barrée.

## Groupes
`heros` · `monture` · `bete` · `passant` · `feu`. Repères posés par `ville` et `terre`, tous des `Marker3D` tournés vers -Z, lus par `foule`, `lumiere`, `sons` :
`etal` (place d'un vendeur, méta `metier`) · `flanerie` (où l'on s'arrête) · `priere` (place d'un orant, tournée vers la qibla) · `ablution` · `lampe` (méta `portee`, mesurée à la fabrication) · `minaret` (d'où part l'appel) · `fontaine` · `puits` · `coin` (place libre pour des objets, méta `taille`).

## Interfaces
- **Corps** (`corps/corps_heros.tscn`, et la fabrique des passants) : `animer(vitesse_locale, au_sol, delta)` à chaque pas de physique ; `poser(nom)` avec `debout`, `en_selle`, `assis`, `priere`, `travail` ; `regarder(point)`. En selle, l'origine du corps est celle de la `selle`.
- **Monture** (groupe `monture`, `CharacterBody3D`) : `selle: Node3D`, `recevoir(heros)`, `liberer()`, `conduire(direction, courir, sauter)`, `venir(vers)`.
- **Module** : `res://<nom>/<nom>.tscn`, chargé dans l'ordre lumiere, terre, ville, cheval, foule, faune, sons. `corps` est une bibliothèque. Au chargement, un module peut lire ceux d'avant. Ce qui a besoin du héros attend `Monde.pret`. Un module doit tourner même si les autres manquent.

## Budget, qualité « Belle », pire vue en ville
| Module | Triangles visibles | Objets dessinés | Autre |
|---|---|---|---|
| ville, objets compris | 420 000 | 320 | cachée par des `OccluderInstance3D` |
| terre | 300 000 | 150 | végétation en `MultiMesh`, sans ombre pour les petites plantes |
| foule et corps | 220 000 | 160 | 40 corps animés au plus, 12 à moins de 15 m ; héros 40 000 |
| faune et pluie | 25 000 | 12 | 0,4 ms de processeur, qualité Légère réduite |
| cheval et bêtes | 60 000 | 25 | 8 bêtes animées au plus |
| lumiere | — | — | une seule lumière à ombres, 2 cascades ; 8 lampes sans ombre proches du joueur |
| **Total** | **1 000 000** | **650** | 700 Mo de mémoire vidéo, physique et scripts sous 5 ms, chargement sous 20 s |

Le nœud Faune emprunte la météo de Lumiere. Il retire le lot générique de la caméra en mettant ses couches à zéro et les rétablit à sa sortie. Les autres scènes gardent le ciel autonome. Le reportage faune/outils/photos_faune.tscn utilise VUES comme dossier de sortie.

## Règles
- `_ready` d'un module sous 1 s : le lourd se fabrique par un outil et se range en `.res`. Un fichier de plus de 20 Mo se discute avec GODOT.
- Aucun nœud créé dans une variable de script hors de l'arbre (`@onready` ou `_ready`), sinon il fuit. Rien d'alloué à chaque image dans une boucle.
- Un `class_name` est unique dans tout le projet : ajoute le nom de ton module (`LotVille`, pas `Lot`). Un script d'outil s'en passe et utilise `preload`.
- **Piège** : sans fenêtre, `MultiMesh.set_instance_transform` s'enregistre vide, sans erreur. Un outil de fabrication remplit `MultiMesh.buffer`, puis relit le fichier et compte.
- À tout moment, `jeu/` doit pouvoir se lancer : fabrique une donnée avant d'écrire le code qui la charge.
- Au loin : LOD et `visibility_range` avec fondu. Rien n'apparaît sous les yeux.
- Avant de rendre : `node outils/godot.mjs verifier` à 0 erreur, puis `node outils/godot.mjs lancer 60 --essai` sans raté. Une erreur dans le dossier d'un autre se signale, elle ne se corrige pas. Un lot est fini quand gcritique1 n'a plus de reproche grave.
- Ce que personne n'a vu à l'écran se dit « pas vu ».
