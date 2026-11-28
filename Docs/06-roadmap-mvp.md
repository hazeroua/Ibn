# 06 — Feuille de route active : reprise sous Unreal Engine 5.8

Cette feuille de route remplace celle du reboot Terrain3D (tickets #62 à #68, Godot), rangée dans [archive/godot/](archive/godot/). Le projet repart de zéro le 27 novembre 2026 ([décision](reboot-unreal.md)) et avance par sept tickets ordonnés, **U1 à U7**.

La cible du premier jalon ne change pas : une boucle jouable courte dans le Sahara, stable à 60 images par seconde en 1080p sur la puce Intel Arc intégrée, dans une version Windows empaquetée.

## Règles

- On ne travaille que sur **le premier ticket non bloqué**.
- Le nouveau projet (`Jeu/`) ne dépend d'aucun code Godot ; celui-ci a été retiré du dépôt et n'existe plus que dans le tag Git `archive-godot`.
- Chaque ticket produit un niveau essayable, des tests automatisés, des mesures sur version empaquetée et une commande reproductible.
- Un ticket n'est fermé que lorsque tous ses critères d'acceptation sont vérifiés et que l'agent `verificateur` a rendu **ACCEPTÉ**.
- Les tickets U3 et U4 peuvent avancer en parallèle après U2. Tous les autres suivent leurs dépendances.
- Les tickets GitHub sont #109 à #115, regroupés dans le milestone « MVP 1 Unreal — Socle et boucle Sahara ». L'ancien backlog Godot a été fermé le 28 novembre 2026.

## Ordre de réalisation

| Ordre | Ticket | État au 27 novembre 2026 | Résultat attendu |
|---:|---|---|---|
| 1 | **[U1](https://github.com/hazeroua/Ibn/issues/109) — Valider Unreal Engine 5.8 sur la machine cible** | Prototype et protocole prêts ; mesure Windows Intel Arc requise | Profil de rendu mesuré et choisi ; budgets mémoire approuvés |
| 2 | **[U2](https://github.com/hazeroua/Ibn/issues/110) — Créer le socle `Jeu/`** | Bloqué par U1 | Projet Unreal en C++, pipeline `valider.bat`, tests, mesure, CI |
| 3 | **[U3](https://github.com/hazeroua/Ibn/issues/111) — Construire le terrain saharien** | Bloqué par U2 | Dunes, regs, oueds et massifs sur 4 × 4 km, World Partition |
| 4 | **[U4](https://github.com/hazeroua/Ibn/issues/112) — Personnage et caméra** | Bloqué par U2 | Déplacement à la troisième personne stable et agréable |
| 5 | **[U5](https://github.com/hazeroua/Ibn/issues/113) — Identité visuelle** | Bloqué par U3 | Ciel, soleil, brume, vent, poussière, chaleur ; trois moments |
| 6 | **[U6](https://github.com/hazeroua/Ibn/issues/114) — Rochers, végétation et oasis** | Bloqué par U3 | Décor réparti par PCG, oasis du Zab |
| 7 | **[U7](https://github.com/hazeroua/Ibn/issues/115) — Première boucle jouable** | Bloqué par U3 à U6 | Parcours camp–oasis–camp empaqueté sous Windows |

```text
U1 Porte technique Unreal
└── U2 Socle Jeu/
    ├── U3 Terrain saharien ──┬── U5 Identité visuelle ─┐
    │                         └── U6 Oasis et décor ────┤
    └── U4 Joueur et caméra ────────────────────────────┴── U7 Boucle jouable
```

## U1 — Valider Unreal Engine 5.8 sur la machine cible

**But :** savoir, mesures à l'appui, si Unreal tient la cible sur la puce intégrée, et avec quel profil de rendu.

Contenu : un projet C++ isolé (`Reboot/UnrealValidation/`), construit par script, sans asset tiers :

- Landscape de 4 032 × 4 032 m (2 m entre sommets), relief procédural de dunes et de massifs, World Partition. Le cahier des charges demandait 4 096 m : cette dimension et l'espacement exact de 2 m sont incompatibles avec les tailles de composants Landscape valides. La taille 2 017 × 2 017 sommets (16 × 16 composants de 126 quads) conserve l'espacement et couvre plus de 4 × 4 km ;
- caméra automatique à 70 m/s sur un cercle de 3,5 km, vérification des collisions chaque seconde ;
- ciel, soleil, brouillard de hauteur, 1 000 instances de rochers simples et une couche de particules, pour approcher le coût du jalon ;
- les trois profils de rendu de [05-technologies.md](05-technologies.md) × les mises à l'échelle disponibles × deux résolutions internes ;
- version Windows empaquetée, 5 s de préchauffage puis 30 s de mesure par combinaison.

Critères d'acceptation :

- au moins une combinaison respecte : p99 ≤ 16,6 ms, aucune image > 50 ms après préchauffage, 0 collision manquée, 0 erreur ou crash ;
- rapport par combinaison : temps d'image, temps GPU, threads de jeu et de rendu, VRAM, RAM, appels de dessin, primitives, identité du GPU (Intel Arc attendu), capture 1 920 × 1 080 relue ;
- correctif exact d'Unreal 5.8, version de Visual Studio et du SDK figés dans `Tools/versions.json` ; `Tools/installer.ps1` et `Tools/installer-macos.command` recréés pour Unreal ;
- tableau comparatif des profils, recommandation, et **décision écrite du porteur du projet** (profil retenu, budgets de VRAM et de RAM) ajoutée à ce document.

Si aucune combinaison ne tient : l'agent s'arrête, présente les chiffres et les options (cible abaissée, autre machine minimale, autre moteur). Il ne poursuit pas vers U2.

### État de la porte au 28 novembre 2026

- Unreal Engine est figé en **5.8.4** ; Visual Studio Build Tools 2022 en **17.14**, SDK Windows en **10.0.26100.0**. Les chemins réels et la version du moteur lue dans `Engine/Build/Build.version` sont écrits localement dans `Tools/outils.json`, jamais dans Git.
- Le prototype C++, le constructeur Python, les installateurs Windows/macOS, les tests de contrat et le protocole de mesure sont versionnés dans `Reboot/UnrealValidation/`.
- La machine de préparation est un Mac Apple silicon sans Unreal 5.8 installé. Elle ne peut ni empaqueter Win64, ni mesurer DX12/Intel Arc. **Aucune mesure de performance et aucun budget mémoire ne sont donc déclarés ici.**
- U2 reste bloqué jusqu'à l'exécution de `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1` sur la machine Windows cible, la relecture des captures, le verdict final du `verificateur` et la décision écrite du porteur.

| Profil | Upscaler | 67 % interne | 50 % interne | État |
|---|---|---:|---:|---|
| A — Lumen moyen | TSR ; XeSS/FSR exclus sans plugin admis et sonde d'interface active | À mesurer | À mesurer | En attente de Windows Intel Arc |
| B — Sans Lumen | TSR ; XeSS/FSR exclus sans plugin admis et sonde d'interface active | À mesurer | À mesurer | En attente de Windows Intel Arc |
| C — Léger | TSR ; XeSS/FSR exclus sans plugin admis et sonde d'interface active | À mesurer | À mesurer | En attente de Windows Intel Arc |

La recommandation de profil et les plafonds de VRAM/RAM seront remplis exclusivement depuis les rapports Windows. Aucun plugin XeSS ou FSR absent n'est téléchargé automatiquement : son ajout demanderait l'accord prévu par [05-technologies.md](05-technologies.md).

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
