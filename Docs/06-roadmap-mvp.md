# 06 — Feuille de route active : reprise sous Unreal Engine 5.8

Cette feuille de route remplace celle du reboot Terrain3D (tickets #62 à #68, Godot), rangée dans [archive/godot/](archive/godot/). Le projet repart de zéro le 27 novembre 2026 ([décision](reboot-unreal.md)) et avance par sept tickets ordonnés, **U1 à U7**.

Le premier jalon vise une boucle jouable courte, agréable et stable dans le Sahara. La machine Intel Arc actuelle sert à mesurer et diagnostiquer ; ses 60 images par seconde ne sont plus un critère bloquant ni la définition de la configuration minimale. La performance du monde ouvert reste une priorité de conception de chaque ticket (voir `AGENTS.md` et `CLAUDE.md`).

## Règles

- Suivre les dépendances de chaque ticket. Pour passer de U1 à U2, le minimum est : prototype compilé et empaqueté, erreurs et collisions des essais fonctionnels examinées, mesures disponibles résumées avec leurs limites. La matrice exhaustive et les 60 i/s sur le PC actuel ne sont pas des prérequis.
- Le nouveau projet (`Jeu/`) ne dépend d'aucun code Godot ; celui-ci a été retiré du dépôt et n'existe plus que dans le tag Git `archive-godot`.
- Chaque ticket produit un résultat essayable, des tests adaptés et une commande reproductible. Les systèmes qui augmentent avec la taille du monde ont des tests de charge ; les mesures sur version empaquetée sont faites quand elles éclairent une décision ou une régression, avec machine et conditions indiquées.
- Un ticket n'est fermé que lorsque tous ses critères d'acceptation sont vérifiés et que l'agent `verificateur` a rendu **ACCEPTÉ**.
- Les tickets U3 et U4 peuvent avancer en parallèle après U2. Tous les autres suivent leurs dépendances.
- Les tickets GitHub sont #109 à #115 et le ticket transversal d'affichage #117, regroupés dans le milestone « MVP 1 Unreal — Socle et boucle Sahara ». L'ancien backlog Godot a été fermé le 28 novembre 2026.

## Ordre de réalisation

| Ordre | Ticket | État au 8 décembre 2026 | Résultat attendu |
|---:|---|---|---|
| 1 | **[U1](https://github.com/hazeroua/Ibn/issues/109) — Explorer Unreal Engine 5.8 sur la machine actuelle** | Synthèse faite et profil décidé (6 décembre : Lumen Lite + TAAU 67 %, RAM ≤ 6 Go, VRAM ≤ 3,5 Go) ; installateur macOS à écrire | Coûts des profils documentés, défauts fonctionnels identifiés, recommandation révisable |
| 2 | **[U2](https://github.com/hazeroua/Ibn/issues/110) — Créer le socle `Jeu/`** | Fusionné le 6 décembre 2026 (PR #119) ; essai Mac et vérification indépendante restants | Projet Unreal en C++, pipeline `valider.bat`, tests, mesure, CI |
| 2a | **[Architecture d'affichage](https://github.com/hazeroua/Ibn/issues/117)** | Après U2, avant la densification U6 | Règles d'instances, distances, culling, LOD/HLOD et streaming réutilisables |
| 3 | **[U3](https://github.com/hazeroua/Ibn/issues/111) — Construire le terrain saharien** | Prototype fusionné le 7 décembre (PR #124) ; chargement du terrain décidé ; bandes sombres #122 et revue artistique encore ouvertes | Dunes, regs, oueds et massifs sur 4 × 4 km, World Partition |
| 4 | **[U4](https://github.com/hazeroua/Ibn/issues/112) — Personnage et caméra** | Prototype Windows empaqueté et testé ; sensations du porteur et essai Mac restants | Déplacement à la troisième personne stable et agréable |
| 5 | **[U5](https://github.com/hazeroua/Ibn/issues/113) — Identité visuelle** | Bloqué par U3 | Ciel, soleil, brume, vent, poussière, chaleur ; trois moments |
| 6 | **[U6](https://github.com/hazeroua/Ibn/issues/114) — Rochers, végétation et oasis** | Après U3 et l'architecture d'affichage #117 | Décor réparti par PCG, oasis du Zab |
| 7 | **[U7](https://github.com/hazeroua/Ibn/issues/115) — Première boucle jouable** | Bloqué par U3 à U6 | Parcours camp–oasis–camp empaqueté sous Windows |

```text
U1 Exploration technique Unreal
└── U2 Socle Jeu/
    ├── #117 Architecture d'affichage ──┐
    ├── U3 Terrain saharien ──┬── U5 Identité visuelle ─┤
    │                         └── U6 Oasis et décor ────┤
    └── U4 Joueur et caméra ────────────────────────────┴── U7 Boucle jouable
```

## U1 — Explorer Unreal Engine 5.8 sur la machine actuelle

**But :** connaître les coûts et les défauts du prototype sur la machine actuelle, puis choisir un profil initial révisable. Une mesure faible n'interdit pas la suite.

Contenu : un projet C++ isolé (`Reboot/UnrealValidation/`), construit par script, sans asset tiers :

- Landscape de 4 096 × 4 096 m (2 m entre sommets), relief procédural de dunes et de massifs, World Partition ;
- caméra automatique à 70 m/s sur un cercle de 3,5 km, vérification des collisions chaque seconde ;
- ciel, soleil, brouillard de hauteur, 1 000 instances de rochers simples et une couche de particules, pour approcher le coût du jalon ;
- les trois profils de rendu de [05-technologies.md](05-technologies.md) et les mises à l'échelle disponibles, comparés de façon ciblée ;
- version Windows empaquetée et mesures reproductibles sur les combinaisons utiles.

Critères d'acceptation :

- les limites initiales p99 ≤ 16,6 ms et image < 50 ms sont indiquées comme repères, avec tout dépassement clairement signalé ; elles ne conditionnent pas U2 sur cette machine ;
- absence d'erreur, de crash, de corruption ou de collision manquée sur les scénarios fonctionnels essayés ;
- rapport par combinaison essayée : temps d'image, temps GPU, threads de jeu et de rendu, VRAM, RAM, appels de dessin, primitives, identité du GPU, capture relue ;
- correctif exact d'Unreal 5.8, version de Visual Studio et du SDK figés dans `Tools/versions.json` ; `Tools/installer.ps1` et `Tools/installer-macos.command` recréés pour Unreal ;
- tableau comparatif des profils essayés, conditions de mesure, recommandation initiale et limites de ce que le prototype démontre ajoutés à ce document.

Si aucune combinaison ne tient le repère de 60 i/s sur la machine actuelle, l'agent l'indique sans assouplir les chiffres observés et poursuit les travaux d'architecture de U2. La configuration minimale et les seuils de publication seront décidés ultérieurement avec le porteur du projet.

### Synthèse du 6 décembre 2026

**Ce qui a été mesuré.** Prototype `Reboot/UnrealValidation/` (commande : `powershell -NoProfile -ExecutionPolicy Bypass -File Reboot\UnrealValidation\protocole.ps1`), version Windows Development empaquetée, Intel Core Ultra 7 258V, Intel Arc 140V (pilote 32.0.101.8626), 32 Go, Unreal 5.8.4. Monde : Landscape 4 × 4 km entièrement chargé (pire cas), 1 000 rochers Nanite, 8 émetteurs Niagara, caméra à 70 m/s. 5 s de préchauffage, 30 s de mesure, sortie 1 920 × 1 080 en plein écran exclusif. Repères : p99 ≤ 16,6 ms, aucune image ≥ 50 ms.

| Combinaison (profil, mise à l'échelle, résolution interne) | Date | i/s moyen | p99 image | Pire image | p99 GPU | Images ≥ 50 ms | RAM pic | VRAM pic |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| A Lumen Lite, TAAU, 67 % | 6 déc. | 71,0 | 20,1 ms | 57,5 ms | 13,5 ms | 3 | 3,4 Go | 2,4 Go |
| A Lumen Lite, TAAU, 50 % | 6 déc. | 66,4 | 30,6 ms | 179,2 ms | 17,3 ms | 7 | 3,5 Go | 2,4 Go |
| A Lumen Lite, TAAU, 50 % | 28 nov. | 75,1 | 18,5 ms | 99,4 ms | 13,8 ms | 1 | 3,5 Go | 2,4 Go |
| A Lumen Lite, TSR, 50 % | 6 déc. | 59,5 | 29,5 ms | 76,8 ms | 22,7 ms | 5 | 3,8 Go | 2,5 Go |
| A Lumen Lite, TSR, 67 % | 6 déc. | 32,4 | 87,3 ms | 2 087,6 ms | 39,9 ms | 26 | 3,8 Go | 2,6 Go |
| A+ Lumen haut, TAAU, 50 % | 6 déc. | 66,2 | 20,9 ms | 62,9 ms | 14,5 ms | 3 | 3,4 Go | 2,5 Go |
| A+ Lumen haut, TAAU, 67 % | 6 déc. | 59,3 | 29,7 ms | 61,8 ms | 22,7 ms | 1 | 3,7 Go | 2,6 Go |
| A+ Lumen haut, TSR, 50 % | 6 déc. | 56,8 | 29,1 ms | 63,5 ms | 23,9 ms | 4 | 4,0 Go | 2,7 Go |
| A+ Lumen haut, TSR, 67 % | 6 déc. | 49,6 | 27,6 ms | 73,0 ms | 22,7 ms | 4 | 4,1 Go | 2,7 Go |
| B sans Lumen, TSR, 50 % | 6 déc. | 57,6 | 26,5 ms | 48,4 ms | 20,0 ms | 0 | 3,2 Go | 1,9 Go |
| B sans Lumen, TSR, 67 % | 28 nov.¹ | 51,8 | 30,2 ms | 48,8 ms | 20,3 ms | 0 | 3,4 Go | 1,9 Go |

¹ Version antérieure du parcours (734 m mesurés au lieu de 2 130 m). Le profil C (léger) et B avec TAAU n'ont pas été mesurés : la matrice a été arrêtée à la demande du porteur.

**Fonctionnement.** Sur les 20 essais : 0 erreur de journal, 0 crash, 0 collision manquée (30 tests par essai), GPU Intel confirmé, captures relues (dunes, ciel physique, soleil bas). Aucune combinaison ne tient les deux repères de performance.

**Constats.**

1. **TAAU coûte nettement moins que TSR sur cette puce** : à réglages égaux, 6 à 9 ms de GPU en moins (Lumen Lite 67 % : 13,5 ms contre 20,6 à 39,9 ms). Le socle U2 confirme : avec TSR, une scène presque vide coûte 27,7 ms de GPU pour une sortie 2 880 × 1 800.
2. **Lumen haute qualité** ajoute jusqu'à 9 ms de GPU par rapport à Lumen Lite, sans gain visible sur ce relief nu.
3. **Le profil B (sans Lumen)** est le seul sans aucune image ≥ 50 ms et utilise 0,5 Go de mémoire vidéo de moins ; il n'a été mesuré qu'avec TSR.
4. **Les saccades ≥ 50 ms ne viennent pas seulement du rendu.** Les mesures U1 utilisent le plein écran exclusif ; sur ce portable, Windows le retire en cours de partie (constaté et corrigé dans la sonde de U2, qui mesure désormais sans bordure et invalide les images hors mode). La mesure Lumen Lite + TSR 67 % (pire image 2,1 s, 26 images ≥ 50 ms) en porte la signature. S'y ajoutent les premières compilations de PSO.
5. **La variabilité est forte** : Lumen Lite + TAAU 50 % passe de p99 18,5 ms (28 nov.) à 30,6 ms (6 déc.). Une seule mesure par combinaison ne suffit pas à départager deux profils proches.
6. **Rendu** : les ombres virtuelles du profil A dessinent des marches sur les crêtes de dunes ; les ombres en cascade du profil B sont plus douces. Le bord du terrain de 4 km est visible à l'horizon depuis la caméra haute.
7. **Mémoire** : avec tout le terrain chargé, RAM 3,2 à 4,1 Go et mémoire vidéo 1,9 à 2,7 Go (budget vidéo partagé annoncé par le pilote : 17,7 Go).

**Recommandation initiale, révisable.** Retenir **Lumen Lite + TAAU à 67 %** comme profil de départ : meilleure moyenne (71 i/s), meilleur p99 (20,1 ms) et meilleur temps GPU (13,5 ms) parmi les combinaisons mesurées, avec l'éclairage global qui sert l'identité visuelle de U5. Garder **B + TAAU** comme repli à mesurer. Avant de figer, refaire ces deux combinaisons trois fois chacune avec la méthode de mesure de U2 (plein écran sans bordure, 1 080 lignes rendues) et le préchargement des PSO, puis traiter les marches d'ombre. Le socle `Jeu/` utilise aujourd'hui TSR (`r.AntiAliasingMethod=4`) et aucune lumière globale dynamique : il sera aligné sur le profil décidé.

**Budgets mémoire proposés pour le jalon Sahara** (à décider par le porteur) : RAM ≤ 6 Go et mémoire vidéo ≤ 3,5 Go pour le processus, soit environ 45 % de marge au-dessus des pics observés avec tout le terrain chargé.

**Décision du porteur (6 décembre 2026).** Profil de départ : **Lumen Lite + TAAU à 67 %**. Budgets du jalon Sahara pour le processus du jeu : **RAM ≤ 6 Go, mémoire vidéo ≤ 3,5 Go**. Le profil reste révisable sur mesure : avant de le figer dans `Jeu/Config/`, refaire trois mesures avec la méthode de U2 et le préchargement des PSO, puis corriger les marches des ombres.

**Reste à faire pour fermer U1 :** installateur macOS (`Tools/installer-macos.command`), verdict `verificateur`. La PR #116, réécriture du prototype faite sur Mac et jamais exécutée sur la machine Windows, est remplacée par le prototype mesuré ci-dessus.

## U2 — Créer le socle `Jeu/`

Projet `Jeu/IbnKhaldoun.uproject` conforme à [05-technologies.md](05-technologies.md) : modules C++ jeu, éditeur et tests ; configuration du profil retenu ; carte d'amorçage et catalogue des niveaux ; lecture validée des JSON ; journal ; sonde de mesure et budgets ; pipeline `Jeu/valider.bat` et `Jeu/lancer.bat` (et leurs équivalents macOS) ; `.gitattributes` (Git LFS pour `.uasset` et `.umap`) et `.gitignore` Unreal ; CI GitHub remplacée ; hooks `.claude/hooks/` adaptés au C++ ; un niveau `terrain_test` mesuré.

## U3 — Construire le terrain saharien

Niveau `sahara` : relief 4 × 4 km déterministe (erg, dune étoilée, reg, oueds, gara, crête, pitons), couches de sol à partir de textures libres, collisions testées (capsule à 1,6 m/s puis 70 m/s, aucune traversée ni blocage), cinq points de vue mesurés. Budget du niveau écrit avant la construction.

**État du prototype au 7 décembre 2026.** La carte générée couvre 4 032 × 4 032 m (2 017 sommets par côté, espacés de 2 m), avec 256 composants et 64 proxies World Partition. Les quatre couches utilisent huit textures Poly Haven CC0 en 2K, importées depuis le manifeste. La même graine produit la même empreinte ; le contrôle donne une pente maximale de 68,0°, une torsion praticable maximale de 0,203 m et aucune arête fine. La version Windows empaquetée a relevé 99,56 km de transects à 1,6 et 70 m/s : aucun trou, écart de hauteur, chevauchement ni blocage. Ce relevé balaie une capsule et compare la collision au relief ; le comportement du personnage avec `CharacterMovement` sera vérifié en U4.

**Mesure diagnostique, Intel Arc 140V.** Cinq vues et une diagonale complète de 5,23 km à 70 m/s ont été capturées. Avec la méthode du socle (écran 2 880 × 1 800, rendu 1 728 × 1 080, TAAU), p99 image 17,26 ms, pire image 34,59 ms, p99 GPU 15,26 ms, 409 appels de dessin au p99, 1,97 million de primitives au p99, pics de 1,31 Go de RAM et 0,79 Go de mémoire vidéo. Les repères image de 16,6 ms et GPU de 14 ms sont dépassés ; les budgets mémoire de 6 et 3,5 Go sont respectés. Ces chiffres décrivent cette machine et ce terrain sans décor, et ne valident pas encore le profil à 67 % de U1 : la sonde fixe ici 1 080 lignes de rendu.

**Comparaison de chargement.** Une variante temporaire empaquetée a mis le Landscape et ses proxies en chargement spatial (`is_spatially_loaded=true`) avec la portée moteur par défaut de 256 m. La diagonale de 5,23 km à 70 m/s n'a perdu aucun sol sous la caméra, mais la vue générale a perdu l'erg et les massifs lointains. Le p99 global est de 82 appels de dessin contre 409 sur la carte complète. Le p99 image de 16,82 ms, la RAM de 1,37 Go et la VRAM de 0,74 Go de cette variante ne sont pas un gain comparable puisque la scène est incomplète et que ses vues ont été mesurées 1 s chacune contre 12 s pour la référence. Le relevé statique de toute la carte y trouve aussi des trous hors des cellules chargées, comme attendu pour ce mode. Aucune portée streamée conservant la vue jusqu'à environ 3,8 km n'a été mesurée. Pour ce niveau de 4 km, les 64 proxies restent donc chargés ; la décision et sa portée sont détaillées dans [05-technologies.md](05-technologies.md). Le décor de U6 reste soumis au streaming et aux règles du [ticket #117](https://github.com/hazeroua/Ibn/issues/117).

**Reste avant fermeture.** Les cinq captures sont présentes et les couches de sol s'affichent, mais des bandes sombres visibles sur certaines crêtes et dans l'oued demandent une [correction visuelle](https://github.com/hazeroua/Ibn/issues/122). La revue artistique et le verdict indépendant final restent à obtenir.

## U4 — Personnage et caméra

Personnage C++ (allures, arrêts, virages, saut, pentes), Enhanced Input clavier, souris et manette, caméra à la troisième personne avec bras anti-collision. Pire cas : 1 000 obstacles autour du joueur, images de 2 à 100 ms, changement de direction à chaque image. Le personnage définitif reste confié au binôme du porteur du projet ; U4 livre le contrôleur et un mannequin libre.

**État du prototype Windows.** `AIbnCharacter` utilise `CharacterMovement`, un bras de caméra avec collision et le BlendSpace Manny fourni avec UE 5.8 ; aucune logique Blueprint n'est exécutée. Le constructeur `joueur.py` installe depuis le moteur 50 assets (78,3 Mio de fichiers source) et produit `joueur_test` avec pente, marches et obstacles. Les valeurs de mouvement, caméra et touches sont dans `Data/joueur/parametres.json`. Le contrôle du paquet passe par les touches clavier/souris et la manette : 23,24 m de course, 1,33 m de saut, 17,4 cm de glissement à l'arrêt, 39,7 cm de zoom, rotation souris constatée, pente et marches franchies. Le bras se raccourcit à 170 cm devant une paroi sans placer la caméra dans le décor. Le relevé crée 1 001 obstacles dans un composant instancié, inverse la direction 305 fois et observe des pas de temps de 0,42 à 188 ms pendant cette phase. Le coût C++ isolé du personnage et de `CharacterMovement` y est de 0,63 ms en moyenne et 1,05 ms au p95 sur 307 échantillons ; il n'inclut pas toute l'animation ni le rendu.

**Mesure diagnostique de `joueur_test`, Intel Arc 140V.** Un essai empaqueté de 5 s à 1 440 × 900 donne p99 image 17,78 ms, p99 GPU 12,40 ms, pics RAM 1,38 Go et VRAM 0,82 Go. Le repère d'image de 16,6 ms est dépassé sur cette machine ; ce n'est pas un seuil matériel de clôture. Le scénario de mesure utilise une caméra libre sans les 1 001 obstacles, tandis que le relevé fonctionnel les instancie et mesure le code du joueur. Les instances sont disposées en anneaux de 6,5 à 20 m ; le relevé ne prouve pas une traversée dense de 1 000 collisions ni le coût GPU de cette scène. Les deux résultats ne doivent pas être confondus. La reconstruction et les collisions du Sahara fusionné passent encore après U4 : 99,6 km, aucun trou ni défaut. Lancement normal du Sahara vérifié dans le paquet.

**Reste avant fermeture.** Faire essayer les sensations au porteur avec `Jeu\lancer.bat -Level=joueur_test`, obtenir le verdict de revue finale et essayer sur Mac. Les bandes sombres du Sahara restent suivies en #122.

## U5 — Identité visuelle

Atmosphère du Sahara selon [direction-artistique-sahara.md](direction-artistique-sahara.md) : trois moments dans `Data/sahara/atmosphere.json`, touche T pour en changer, planche comparative des moments × points de vue, temps d'image de chaque prise comparé au budget. Validation par l'agent `directeur-artistique`.

## U6 — Rochers, végétation et oasis

Décor réparti par PCG avec graine fixe ; espèces conformes au [guide de l'oasis du Zab](oasis-zab-guide-historique.md) ; assets admis par le [catalogue](catalogue-assets-3d-reboot.md) et la quarantaine ; rapports séparés pour la composition normale et le test de charge. Validation par les agents `historien` et `directeur-artistique`.

## U7 — Première boucle jouable

Parcours camp–oasis–camp à pied, guidé par le relief et la lumière sans mini-carte, version Windows empaquetée, mesurée sur tout le parcours, tous systèmes actifs. Critère : le porteur du projet joue la boucle et la juge agréable et stable.

## Hors périmètre du premier jalon

- Tunis et la médina ;
- Barq et le gameplay monté ;
- foules, routines, dialogues et missions historiques ;
- toute reprise d'un système de l'ancien projet Godot.

Après U7, un nouveau jalon décidera explicitement quels éléments historiques, narratifs, sonores ou artistiques sont produits ensuite. Le cheval (Barq) est le premier candidat.
