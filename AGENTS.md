# AGENTS.md — Les Chemins d'Ibn Khaldoun

Ce dépôt accepte **Codex et Claude Code**. `CLAUDE.md` reste la référence complète des contraintes du projet ; Codex doit le lire avec les documents qu'il indique et ne doit ni supprimer ni contourner les fichiers `.claude/`.

Depuis le 27 novembre 2026, le projet repart de zéro sous **Unreal Engine 5.8** (`Docs/reboot-unreal.md`). Le dépôt ne contient plus que la documentation ; le code Godot est consultable dans le tag Git `archive-godot` et n'est jamais repris automatiquement.

## Plateformes

- Windows reste la cible minimale du jeu et de la CI : Intel Arc intégrée, 1080p, 60 images par seconde, version empaquetée.
- macOS Apple silicon est une plateforme de développement et d'exécution supplémentaire. Elle ne remplace ni les scripts, ni l'empaquetage, ni les budgets Windows.
- Le pipeline partagé est `Jeu/Outils/valider.ps1` (créé par le ticket U2). Sous macOS, l'appeler avec PowerShell 7 (`pwsh`) ; ne pas créer une seconde implémentation divergente en shell.

## Skills Codex

Les skills de projet sont dans `.agents/skills/`. Sélectionner le skill pertinent avant d'agir :

- `nouvelle-fonctionnalite` pour toute tâche de développement ;
- `valider` avant de rendre la main ;
- `unreal-cpp`, `nouvelle-carte`, `nouvelle-mission` ou `ressource-libre` selon le domaine ;
- `fin-de-mvp` uniquement lorsque le porteur demande de clôturer un jalon.

Les équivalents Claude dans `.claude/skills/` restent volontairement présents. Lorsqu'une règle commune évolue, maintenir les deux variantes cohérentes sans remplacer l'une par l'autre.

## Vérification

Préserver les changements locaux sans rapport avec la tâche. Avant d'annoncer un travail terminé, faire une revue indépendante du diff si les outils de sous-agent sont disponibles, corriger les points bloquants, puis relancer la validation adaptée à la plateforme.
