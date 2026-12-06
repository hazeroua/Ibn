# Porte technique U1 — Unreal Engine 5.8 sur la puce Intel Arc intégrée

Prototype isolé du ticket [#109](https://github.com/hazeroua/Ibn/issues/109). Il mesure Unreal Engine 5.8 seul (aucun asset tiers) sur la machine actuelle du porteur, pour comparer les coûts des profils de rendu. Depuis le 6 décembre 2026, ses seuils de 60 i/s et de saccades sont des repères diagnostiques : leur échec ne bloque pas à lui seul la suite du développement. Lire la règle permanente de performance dans `../../AGENTS.md` et `../../CLAUDE.md`.

## Commande unique

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File Reboot\UnrealValidation\protocole.ps1
```

Étapes (`-Etape tout`, ou une seule : `compiler`, `construire`, `empaqueter`, `mesurer`) :

1. **compiler** : modules C++ `UnrealValidation` (jeu) et `UnrealValidationEditor` (constructeur), avertissements refusés ;
2. **construire** : `Constructeurs/construire_monde.py` dans l'éditeur sans fenêtre, à partir de `Data/monde.json` ; sauté si données, scripts, code et configuration n'ont pas changé ;
3. **empaqueter** : version Windows Development dans `Build/` ;
4. **mesurer** : chaque combinaison de `Data/profils.json` (profils × mises à l'échelle × résolutions internes), 5 s de préchauffage puis 30 s de mesure, en plein écran 1 920 × 1 080.

Filtres : `-Profils A_lumen_lite,B_sans_lumen`, `-MisesAEchelle TSR`, `-Resolutions 67`, `-DurationSeconds 30`, `-WarmupSeconds 5`.

Résultats : `Rapports/<date>/` (ignoré par Git) — `protocole.log`, `comparatif.md`, `resume.json`, et un dossier par combinaison avec `rapport.json`, `capture.png`, `jeu.log`. Le protocole distingue un incident technique d'un profil hors repères ; `Rapports/dernier.txt` indique le nombre de profils dans les repères sans annoncer une validation de performance globale.

## Le monde mesuré

- Landscape de 4 096 × 4 096 m (2 017 × 2 017 sommets, 2,03 m entre sommets), World Partition, 64 proxies de 2 × 2 composants ;
- relief déterministe (graine 1352) : dunes transversales au vent, 9 massifs tabulaires, 3 oueds ; 9 à 172 m ;
- textures procédurales 2K (sable, normale, roche) ; 1 000 rochers Nanite de 5 120 triangles en 16 groupes d'instances ;
- soleil du 15 avril 1352 à 17 h 45 à 33° N, 8° E (élévation 14°), ciel physique, lumière du ciel en temps réel, brouillard de hauteur ;
- 8 émetteurs Niagara autour de la caméra ; portée de chargement 6 km : **tout le terrain est chargé et visible** (pire cas).

## Le parcours et les critères

Caméra automatique à 70 m/s sur un cercle de 3,5 km, 30 m au-dessus du sol, test de collision chaque seconde. Critères (`Data/budgets.json`) : p99 ≤ 16,6 ms, aucune image ≥ 50 ms après préchauffage, 0 collision manquée, 0 erreur dans le journal, 30 s mesurées, GPU Intel, sortie 1 920 × 1 080.

## Ce que la sonde mesure

Sans allocation pendant la mesure (histogrammes préalloués au dixième de milliseconde) : temps d'image, thread de jeu, thread de rendu, **temps GPU**, appels de dessin, primitives ; chaque seconde : RAM du processus, mémoire vidéo utilisée par le processus (DXGI), collision sous la caméra. Le rapport donne moyenne, p50, p95, p99, p99,9 et maximum, les variables de rendu effectivement appliquées, un diagnostic du monde chargé et le jugement de chaque critère.

## Points techniques établis

- Un Landscape importé par un éditeur sans rendu garde des collisions justes mais des textures de hauteur affichées à zéro : le constructeur écrit donc les hauteurs finales sur le processeur (`FLandscapeEditDataInterface`) et vérifie les boîtes des composants.
- La portée de chargement World Partition par défaut est de 256 m ; la commande console `wp.Runtime.OverrideRuntimeSpatialHashLoadingRange` est sans effet sur ce niveau : la portée est posée dans le niveau par le constructeur.
- L'exposition automatique doit avoir la plage étendue (`r.DefaultFeature.AutoExposure.ExtendDefaultLuminanceRange`) pour un soleil physique.
- `-ExecutePythonScript` ferme l'éditeur dès la fin du script ; pour un script qui doit attendre des images, utiliser `-ExecCmds="py <script>"`.
