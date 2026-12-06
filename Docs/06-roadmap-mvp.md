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

| Ordre | Ticket | État au 6 décembre 2026 | Résultat attendu |
|---:|---|---|---|
| 1 | **[U1](https://github.com/hazeroua/Ibn/issues/109) — Explorer Unreal Engine 5.8 sur la machine actuelle** | Prototype et premières mesures réalisés ; synthèse à terminer | Coûts des profils documentés, défauts fonctionnels identifiés, recommandation révisable |
| 2 | **[U2](https://github.com/hazeroua/Ibn/issues/110) — Créer le socle `Jeu/`** | Après le bilan technique U1 ; aucun seuil de FPS requis | Projet Unreal en C++, pipeline `valider.bat`, tests, mesure, CI |
| 2a | **[Architecture d'affichage](https://github.com/hazeroua/Ibn/issues/117)** | Après U2, avant la densification U6 | Règles d'instances, distances, culling, LOD/HLOD et streaming réutilisables |
| 3 | **[U3](https://github.com/hazeroua/Ibn/issues/111) — Construire le terrain saharien** | Après U2 | Dunes, regs, oueds et massifs sur 4 × 4 km, World Partition |
| 4 | **[U4](https://github.com/hazeroua/Ibn/issues/112) — Personnage et caméra** | Bloqué par U2 | Déplacement à la troisième personne stable et agréable |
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

- Landscape de 4 032 × 4 032 m (2 m entre sommets), relief procédural de dunes et de massifs, World Partition. Le cahier des charges demandait 4 096 m : cette dimension et l'espacement exact de 2 m sont incompatibles avec les tailles de composants Landscape valides. La taille 2 017 × 2 017 sommets (16 × 16 composants de 126 quads) conserve l'espacement et couvre plus de 4 × 4 km ;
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

### Bilan de diagnostic au 6 décembre 2026

Un prototype C++ local distinct de la PR #116 a compilé et produit une version Windows empaquetée sur Intel Arc 140V. Ses essais du 28 novembre et du 6 décembre ont produit des rapports et captures sur plusieurs profils ; aucun profil essayé n'a tenu simultanément les repères p99 ≤ 16,6 ms et image isolée < 50 ms. Le meilleur essai du 28 novembre atteignait 75,06 i/s en moyenne avec Lumen Lite, TAAU et résolution interne à 50 %, mais p99 = 18,5 ms et pire image = 99,44 ms. Le 6 décembre, neuf combinaisons supplémentaires ont été mesurées avant l'arrêt de la matrice exhaustive à la demande du porteur ; elles restent toutes hors repères. **Ces chiffres ne valident pas le code de la PR #116**, qui doit être compilé et essayé séparément sur Windows ; ils décrivent seulement le prototype local et la machine actuelle.

Le prochain travail sur U1 est une synthèse des causes et des choix de rendu utiles, avec tests ciblés si nécessaire. U2 peut avancer sans attendre qu'un profil atteigne 60 i/s sur cette machine. Le protocole de la PR #116 distingue désormais les erreurs fonctionnelles des mesures hors repères ; cette séparation doit être vérifiée sur Windows avec son code propre.

### État du code de la PR #116

La PR #116 prépare un autre protocole U1 depuis macOS Apple silicon. Son code, ses installateurs et ses tests de contrat doivent être vérifiés sur la machine Windows avant de déclarer ce prototype fonctionnel. Cela n'impose pas de matrice exhaustive ni un seuil de 60 i/s sur le PC actuel. La version d'Unreal est figée en **5.8.4** ; Visual Studio Build Tools 2022 en **17.14** et le SDK Windows en **10.0.26100.0**. Les chemins réels restent dans `Tools/outils.json`, hors Git. Aucun plugin XeSS ou FSR absent n'est téléchargé automatiquement : son ajout suit [05-technologies.md](05-technologies.md).

## U2 — Créer le socle `Jeu/`

Projet `Jeu/IbnKhaldoun.uproject` conforme à [05-technologies.md](05-technologies.md) : modules C++ jeu, éditeur et tests ; configuration du profil retenu ; carte d'amorçage et catalogue des niveaux ; lecture validée des JSON ; journal ; sonde de mesure et budgets ; pipeline `Jeu/valider.bat` et `Jeu/lancer.bat` (et leurs équivalents macOS) ; `.gitattributes` (Git LFS pour `.uasset` et `.umap`) et `.gitignore` Unreal ; CI GitHub remplacée ; hooks `.claude/hooks/` adaptés au C++ ; un niveau `terrain_test` mesuré.

## U3 — Construire le terrain saharien

Niveau `sahara` : relief 4 × 4 km déterministe (erg, dune étoilée, reg, oueds, gara, crête, pitons), couches de sol à partir de textures libres, collisions testées (capsule à 1,6 m/s puis 70 m/s, aucune traversée ni blocage), cinq points de vue mesurés. Budget du niveau écrit avant la construction.

## U4 — Personnage et caméra

Personnage C++ (allures, arrêts, virages, saut, pentes), Enhanced Input clavier, souris et manette, caméra à la troisième personne avec bras anti-collision. Pire cas : 1 000 obstacles autour du joueur, images de 2 à 100 ms, changement de direction à chaque image. Le personnage définitif reste confié au binôme du porteur du projet ; U4 livre le contrôleur et un mannequin libre.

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
