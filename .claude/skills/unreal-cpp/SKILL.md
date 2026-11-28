---
name: unreal-cpp
description: Conventions Unreal Engine 5.8 du projet - C++ sans Blueprint, constructeurs Python sans fenêtre, données JSON, avertissements stricts, zéro allocation par image, tests automatisés. À utiliser avant d'écrire ou de modifier du C++, un constructeur Python, un réglage .ini ou un niveau.
---
# Unreal Engine 5.8 dans ce projet

## Version et chemins
- Moteur **figé** (`Tools/versions.json`, chemin du moteur dans `Tools/outils.json`, créés par U1). Ne jamais changer de version sans décision explicite du porteur du projet.
- Le jeu est `Jeu/IbnKhaldoun.uproject` (architecture : `Docs/05-technologies.md`). Avant le ticket U2, il n'existe pas : seule la porte U1 (`Reboot/UnrealValidation/`) est autorisée.
- Le code Godot n'est plus dans le dépôt (tag `archive-godot`) : ne rien en recopier sans revue explicite.

## Ce qui est interdit
- Ouvrir l'éditeur pour régler quoi que ce soit à la main, ou le demander au porteur du projet.
- Écrire de la logique en Blueprint. Une classe Blueprint vide, créée par script, n'est tolérée que si le moteur l'exige ; toute sa logique vit dans sa classe C++ parente.
- Modifier un `.uasset` ou un `.umap` autrement que par son constructeur.

## Commandes (sans fenêtre)
- Porte U1 : `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1`. Sous Windows, elle empaquette Win64 et mesure DX12/Intel Arc ; sous macOS Apple silicon, elle compile et construit seulement, avec un résultat secondaire non substitutif.
- Compilation : `Engine\Build\BatchFiles\Build.bat IbnKhaldounEditor Win64 Development -Project=<uproject> -WaitMutex`.
- Constructeur Python : `UnrealEditor-Cmd.exe <uproject> -run=pythonscript -script=<Jeu/Constructeurs/x.py> -unattended -nop4 -nosplash -stdout -FullStdOutLogOutput`.
- Tests : `UnrealEditor-Cmd.exe <uproject> -ExecCmds="Automation RunTests IbnKhaldoun; Quit" -unattended -nullrhi -stdout` (rendu réel pour les tests qui en ont besoin).
- Empaquetage : `RunUAT.bat BuildCookRun -project=<uproject> -platform=Win64 -clientconfig=Development -build -cook -stage -pak -archive -archivedirectory=Jeu/Build`.
- En pratique, tout passe par `Jeu/valider.bat` (skill `valider`).

## Règles de code C++
- Convention d'Epic : `A` acteurs, `U` objets, `F` structures, `E` énumérations, `I` interfaces ; `UPROPERTY`/`UFUNCTION` seulement là où le moteur en a besoin.
- Avertissements = erreurs dans les modules du jeu ; aucune conversion implicite douteuse, aucun `ensure` ou `check` ignoré.
- `PrimaryActorTick.bCanEverTick = false` par défaut ; un `Tick` justifié a une fréquence et un groupe de tick explicites. Préférer les minuteurs, les événements et les systèmes groupés (un gestionnaire qui met à jour N éléments contigus plutôt que N acteurs qui tiquent).
- **Zéro allocation par image** : `Reserve` à l'initialisation, `TInlineAllocator`, `TArray` réutilisés avec `Reset()`, aucune `FString` construite par image, aucun `NewObject`/`SpawnActor` en chemin chaud (pools).
- Données contiguës, complexité choisie pour le pire cas, capacités maximales écrites et refus propre quand elles sont atteintes.
- Données : JSON de `Jeu/Data/`, lus par le module `Data` et validés à la lecture (erreur explicite, jamais de valeur par défaut silencieuse).
- Journal : catégories `DECLARE_LOG_CATEGORY_EXTERN` propres au jeu ; `UE_LOG(..., Error, ...)` fait échouer la validation.
- Textes joueur en `FText` français, traduisibles ; noms de code en anglais ; commentaires en français.

## Règles des constructeurs Python
- Déterministes : mêmes données, même graine, même moteur → même résultat. Aucune dépendance à l'heure, au hasard non semé ou à l'ordre d'un système de fichiers.
- Ils lisent `Jeu/Data/`, importent par `unreal.AssetImportTask` avec des réglages écrits dans les données, enregistrent explicitement les paquets et sortent avec un code d'erreur au moindre problème.
- Ils ne refont rien si leurs entrées (données, ressources, code) n'ont pas changé (empreinte écrite à côté du résultat).

## Pièges connus
- Un journal sans `Error:` peut cacher un échec : vérifier aussi le code de sortie et l'existence des fichiers attendus.
- La première apparition d'un matériau peut compiler un PSO et figer une image : mesurer après préchauffage, avec le cache PSO de la validation.
- Les réglages `r.*` posés en console ne sont pas reproductibles : ils vont dans `Config/*.ini` ou dans les profils de `DefaultScalability.ini`.
- Mesurer sur version empaquetée, jamais dans l'éditeur (coûts de l'éditeur, shaders non cuits).
