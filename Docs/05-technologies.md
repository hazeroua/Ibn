# 05 — Technologies et architecture (Unreal Engine 5.8)

> Décision et raisons : [reboot-unreal.md](reboot-unreal.md). Ce document décrit l'architecture **cible** du nouveau projet. `Jeu/` existe depuis U2 ; ce document reste aligné sur l'implémentation.

## État actuel (6 décembre 2026)

- Le socle du jeu Unreal `Jeu/` est en place (U2, 6 décembre 2026). Le prototype de mesure de **U1** est dans `Reboot/UnrealValidation/` ; sa synthèse et la recommandation de profil sont dans `06-roadmap-mvp.md`.
- Tout le code Godot (`Game/`, `Projet/`, `Reboot/Terrain3DValidation/`, `Extensions/`, `Scripts/`, `Tools/`, CI, hooks) a été retiré le 28 novembre 2026. Il reste consultable dans le tag Git `archive-godot` : aucune dépendance, aucune copie automatique, aucune de ses commandes ne valide un ticket Unreal.
- `Tools/` (installation Windows, versions figées) vient de U1 ; l'installateur macOS reste à écrire. La CI GitHub et les hooks de `.claude/hooks/` viennent de U2.

## Versions figées

| Élément | Choix |
|---|---|
| Moteur | **Unreal Engine 5.8**, version binaire de l'Epic Games Launcher ; le correctif exact (5.8.x) est figé dans `Tools/versions.json` par U1 |
| Compilateur Windows | Visual Studio 2022 (charge de travail « Développement de jeux en C++ »), MSVC et SDK Windows exigés par la 5.8 |
| Compilateur macOS | Xcode exigé par la 5.8 |
| Langage | **C++** (norme du moteur) pour toute la logique ; **Python** de l'éditeur pour construire assets et niveaux |
| Blueprints | **Aucune logique.** Seules des classes de données vides, créées par script, sont tolérées quand le moteur les exige |
| API graphique | DirectX 12 (SM6) sous Windows, Metal sous macOS |
| Profil de rendu | Choisi et mesuré par U1 (voir plus bas) ; figé dans `Jeu/Config/DefaultEngine.ini` et `DefaultScalability.ini` |
| Mise à l'échelle | TSR, XeSS ou FSR : choix de U1 ; sortie 1 920 × 1 080 |
| Monde | Landscape + World Partition ; PCG pour la répartition du décor |
| Physique | Chaos |
| Entrées | Enhanced Input |
| Tests | Automation Test Framework (tests unitaires et fonctionnels), Gauntlet pour les mesures sur version empaquetée |
| Plateforme de départ | Windows ; la configuration minimale du jeu reste à définir |
| Machine actuelle de diagnostic | Intel Core Ultra 7 et puce Intel Arc intégrée ; ses résultats ne fixent pas la configuration minimale |
| Plateforme secondaire | macOS Apple silicon pour développer et lancer |

Les versions changent uniquement sur décision explicite du porteur du projet.

## Règles d'architecture

1. **Le texte est la source de vérité.** Code C++, scripts Python, configuration `.ini` et données JSON sont versionnés et relisibles. Un `.uasset` ou un `.umap` est toujours le **produit** d'un script.
2. **Aucun réglage à la main dans l'éditeur.** Un niveau, un matériau, une table de données ou un paysage est construit par un constructeur Python lancé sans fenêtre (`UnrealEditor-Cmd.exe <projet> -run=pythonscript -script=<constructeur>`). Le constructeur est déterministe : mêmes données, même graine, même version du moteur → même résultat.
3. **Aucune logique en Blueprint.** Les Blueprints ne se relisent pas, ne se fusionnent pas et cachent des coûts par image.
4. **C++ partout, sans allocation par image** : capacités réservées à l'initialisation (`Reserve`, `TInlineAllocator`, tampons réutilisés), structures contiguës, complexité choisie pour le pire cas, `Tick` désactivé par défaut et activé seulement avec une fréquence justifiée.
5. **Avertissements traités comme des erreurs** dans les modules du jeu ; aucun `ensure` ou `check` ignoré.
6. **Toute ligne de journal `Error:`, tout `Fatal error`, tout échec de `check` ou d'`ensure` fait échouer la validation**, même si le processus rend le code 0.
7. **Mesures de rendu sur version empaquetée** (configuration Development ou Test), jamais dans l'éditeur. Elles guident l'optimisation et ne bloquent pas chaque ticket sur la machine actuelle.
8. Noms de code en anglais (convention d'Epic : préfixes `A`, `U`, `F`, `E`, `I`) ; commentaires et textes du jeu en français, traduisibles (`FText`, tables de chaînes).

## Arborescence cible

```text
Jeu/                                  Le jeu (Unreal Engine 5.8), créé par U2
├── IbnKhaldoun.uproject
├── Config/                           DefaultEngine.ini, DefaultGame.ini, DefaultInput.ini, DefaultScalability.ini…
├── Source/
│   ├── IbnKhaldoun/                  Module du jeu (runtime)
│   │   ├── Core/                     Démarrage, catalogue des niveaux, options de lancement, journal
│   │   ├── Data/                     Lecture et validation des JSON (erreurs explicites, aucune valeur par défaut silencieuse)
│   │   ├── Perf/                     Sonde de mesure, histogramme préalloué, comparaison aux budgets
│   │   ├── Player/                   Personnage, caméra, entrées
│   │   └── World/                    Systèmes du monde (atmosphère, décor…)
│   ├── IbnKhaldounEditor/            Module éditeur : commandlets et utilitaires appelés par les constructeurs
│   ├── IbnKhaldounTests/             Tests automatisés et tests de charge
│   ├── IbnKhaldoun.Target.cs
│   └── IbnKhaldounEditor.Target.cs
├── Data/                             Toutes les données JSON versionnées
│   ├── config/                       Catalogue des niveaux, graphismes, entrées
│   ├── budgets/<niveau>.json         Budget de chaque niveau
│   ├── <niveau>/                     Données propres à un niveau (relief, atmosphère, décor)
│   ├── ressources.json               Manifeste des ressources libres (adresse, licence, page)
│   └── ressources.lock.json          Empreintes SHA-256
├── Constructeurs/                    Scripts Python de l'éditeur (un par niveau ou famille d'assets)
├── Content/                          Produit par les constructeurs ; non édité à la main
├── Outils/                           valider.ps1, mesurer.ps1, utilitaires du pipeline
├── valider.bat / lancer.bat          Commandes uniques Windows
├── Ressources/                       Téléchargements vérifiés (non versionnés)
├── Build/, Rapports/                 Générés (non versionnés)
└── README.md                         Organisation, commandes, pires cas

Docs/                                 Sources de vérité
Tools/                                Installation, versions figées, outils transverses
Import/                               Ressources déposées à la main (non versionnées)
Reboot/UnrealValidation/              Prototype de U1, référence de diagnostic
(code Godot : retiré, tag Git archive-godot)
```

`Content/` est régénérable. U2 décide, mesure à l'appui, ce qui est versionné en Git LFS (assets longs à produire) et ce qui est reconstruit à chaque validation ; dans les deux cas, le constructeur reste la référence. `Saved/`, `Intermediate/`, `DerivedDataCache/`, `Binaries/` et `Build/` ne sont jamais versionnés.

## Démarrage et mesure

Le jeu démarre sur une carte d'amorçage minuscule qui lit `Data/config/`, applique les graphismes et les entrées, puis ouvre le niveau demandé du catalogue.

```text
IbnKhaldoun.exe [-Level=<id>] [-Measure -ReportDir=<dossier> [-Duration=30] [-Warmup=5]] [-Moment=<id>]
```

En mode mesure, la sonde attend que le niveau soit prêt (streaming terminé, shaders et PSO préchauffés), laisse passer le préchauffage, mesure chaque image sans allocation, écrit `rapport.json` (temps d'image, temps du thread de jeu, du thread de rendu et **du GPU**, mémoire vidéo et RAM, appels de dessin, primitives, identité du GPU), enregistre les captures des points de vue, compare au repère du niveau et quitte : code 0 si le repère est tenu, 2 sinon. **Ce code exprime le diagnostic de performance, pas le verdict fonctionnel du ticket.** Le profileur CSV d'Unreal est activé en parallèle pour l'analyse.

## Pipeline : commande unique

```powershell
Jeu\valider.bat [-Niveau <id>] [-Profil <profil>] [-DurationSeconds 30] [-SansMesure] [-SansEmpaquetage]
```

Le même script tourne sous macOS avec `pwsh -NoProfile -File Jeu/Outils/valider.ps1`. Étapes, avec arrêt à la première erreur :

1. vérification du moteur et des outils aux versions de `Tools/versions.json` ;
2. téléchargement des ressources libres de `Data/ressources.json`, vérifiées par SHA-256 ;
3. compilation C++ du jeu et de l'éditeur (Unreal Build Tool), avertissements = erreurs ;
4. analyse statique et format du C++ (règles fixées par U2) ;
5. constructeurs Python sans fenêtre ; un constructeur ne refait rien si ses données, ses ressources et son code n'ont pas changé ;
6. tests automatisés (`Automation RunTests IbnKhaldoun`) ;
7. cuisson et empaquetage Windows (`RunUAT BuildCookRun`) dans `Jeu/Build/` ;
8. mesures ciblées sur le GPU disponible, captures et comparaison aux repères diagnostiques lorsqu'une décision de rendu ou une régression l'exige.

Résultats : `Jeu/Rapports/<date>-<profil>/<niveau>/` (`jeu.log`, `rapport.json`, profil CSV, captures) et `Jeu/Rapports/derniere-validation.txt`. Ce dernier distingue « VALIDATION FONCTIONNELLE RÉUSSIE/ÉCHOUÉE » du diagnostic « PERFORMANCE DANS/HORS REPÈRES », avec la machine et le profil mesurés. Un rapport hors repères ne doit jamais être présenté comme une performance validée.

## Rendu sur puce intégrée

Unreal Engine 5 est conçu pour des cartes graphiques dédiées. Le profil de rendu n'est donc **pas supposé : il est mesuré par U1**. Profils comparés :

| Profil | Éclairage global | Ombres | Géométrie | Idée |
|---|---|---|---|---|
| A — Lumen moyen | Lumen en qualité moyenne (bêta 5.8), logiciel | Ombres virtuelles | Nanite | Le plus beau, le plus risqué |
| B — Sans Lumen | Lumière du ciel + occlusion par champs de distance | Ombres en cascade limitées | Nanite | Compromis probable |
| C — Léger | Lumière du ciel, ambiance précalculée | Ombres en cascade limitées | Maillages classiques + LOD | Le plus sûr |

Comparer les profils et les systèmes de mise à l'échelle disponibles sur les scènes pertinentes. Choisir un profil initial selon la qualité, les fonctionnalités nécessaires et les coûts observés ; le réviser quand le contenu réel permet une meilleure décision. Une matrice exhaustive sur la machine actuelle n'est pas obligatoire à chaque développement.

Règles valables quel que soit le profil : pas de nuages volumétriques ni de brouillard volumétrique sans mesure ; lumières dynamiques avec ombres comptées et justifiées ; un seul effet plein écran de déformation (chaleur), désactivable ; translucidité limitée ; matériaux partagés par instances de matériaux ; niveaux de détail et imposteurs pour le lointain.

## Le Sahara (cible U3 à U7)

- **Relief** : 4 × 4 km, généré hors du jeu par un générateur déterministe (C++ du module éditeur ou Python) en carte de hauteur 16 bits, importé dans un Landscape découpé par World Partition. Contrôles : torsion des cellules praticables, aucune arête plus fine qu'une cellule, collisions testées à 1,6 m/s et 70 m/s.
- **Sols** : couches de matériau du Landscape (sable des dunes, reg, terre des oueds, roche), textures libres en 2K au plus, mélange piloté par cartes générées.
- **Décor** : PCG avec graine fixe ; instances hiérarchiques ; plafonds par catégorie fixés avec l'agent `garant-performance` ; corridor de navigation vide.
- **Atmosphère** : Sky Atmosphere, soleil directionnel calculé pour 33° N, 8° E le 15 avril 1352, Exponential Height Fog pour la brume sèche, poussière Niagara portée par le vent, déformation de chaleur au lointain ; trois moments (matin, midi, fin de journée) définis dans `Data/sahara/atmosphere.json`. Intention : [direction-artistique-sahara.md](direction-artistique-sahara.md).

**Décision U3 (7 décembre 2026).** Le Landscape de 4 032 m utilise 64 proxies de 2 × 2 composants dans un niveau World Partition et reste entièrement chargé pour ce jalon. Une variante temporaire empaquetée avec `is_spatially_loaded=true` sur le Landscape et ses proxies, à la portée moteur par défaut de 256 m, a conservé le sol sous la caméra pendant la diagonale de 5,23 km à 70 m/s, mais a supprimé l'erg et les massifs des vues lointaines. Son p99 global est de 82 appels de dessin contre 409 avec le terrain complet ; ses temps d'image et sa mémoire vidéo plus bas ne comparent donc pas la même scène. Les vues de la variante ont été mesurées 1 s chacune contre 12 s pour la référence. La vue générale vise un point à environ 3,8 km ; aucune portée streamée qui conserve cette vue n'a été mesurée. Le terrain complet a passé le relevé de collision sur 99,56 km et a mesuré 1,31 Go de RAM et 0,79 Go de mémoire vidéo, sous les budgets du jalon sans décor. Les objets ajoutés ensuite gardent leurs propres règles d'instanciation, culling, LOD/HLOD et streaming du ticket #117. Revoir ce choix si la taille de la carte, le décor ou les coûts mémoire changent ; ces chiffres ne certifient pas la carte finale.

## Repères de mesure et coûts de conception

La performance est examinée à chaque développement : coût par image selon le nombre d'objets, affichage proche et lointain, instances, culling, LOD/HLOD, chargement des cellules, matériaux, ombres et mémoire. Les mesures servent à comparer les solutions et à détecter les régressions. Les valeurs initiales de `Jeu/Data/budgets/<niveau>.json` sont des repères diagnostiques sur la machine indiquée, pas des critères de publication déjà décidés :

| Mesure | Limite |
|---|---:|
| Temps d'image p99 | repère initial : 16,6 ms |
| Image isolée après préchauffage | repère initial : moins de 50 ms |
| Temps GPU p99 | mesuré et rapporté par profil |
| Mémoire vidéo, RAM résidente | mesurées et rapportées avec la configuration |
| Collisions manquées | 0 |
| Erreurs, `ensure`, crashs, corruption | 0 |
| Démarrage jusqu'au niveau jouable | fixé par U2 |
| Durée de mesure | adaptée à la question étudiée ; conserver préchauffage et conditions reproductibles |

Un résultat hors repère est indiqué comme tel. La validation fonctionnelle peut réussir pendant qu'un diagnostic de performance reste insuffisant. La configuration minimale et les seuils de publication seront fixés ultérieurement avec le porteur du projet ; ne jamais déduire d'un seul PC que le jeu est performant partout.

## Assets et ressources

- Sources préférées : Poly Haven (CC0, téléchargeable par script), Kenney, Quaternius (règle conservatrice : [licences/quaternius.md](licences/quaternius.md)), Freesound et BigSoundBank (CC0). Le contenu Fab et Quixel Megascans est autorisé dans un jeu Unreal selon ses conditions, mais demande un compte : il passe par [ressources-a-telecharger.md](ressources-a-telecharger.md) et ne se redistribue jamais en sources dans le dépôt public.
- Toute archive tierce passe par la [quarantaine](quarantaine-archives-3d.md) avant Blender ou Unreal. Un projet Unreal fourni par un vendeur (`.uproject`, `.uasset`, plugin) n'est jamais ouvert dans le projet principal.
- Import : FBX ou glTF préparé par un script Blender versionné, puis importé par un constructeur Python (`unreal.AssetImportTask`) avec des réglages écrits dans les données.
- Toute ressource livrée avec le jeu entre dans [credits.md](credits.md).

## Extensions et dépendances

Un plugin tiers (code) n'est pas une ressource : il entre dans `Tools/versions.json` avec version, adresse et empreinte, **après accord du porteur du projet**. Les plugins livrés avec le moteur (PCG, Niagara, Enhanced Input, Python Editor Script Plugin, Gauntlet…) sont activés explicitement dans `IbnKhaldoun.uproject` ; les autres sont désactivés pour réduire la taille et le temps de démarrage.

## Décisions remplacées

Godot 4.7, Terrain3D, Sky3D, le rendu Vulkan choisi au ticket #62, le GDScript typé et le pipeline `Projet/valider.bat` sont abandonnés le 27 novembre 2026. Leur documentation est rangée dans [archive/godot/](archive/godot/).
