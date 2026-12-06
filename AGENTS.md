# AGENTS.md — Les Chemins d'Ibn Khaldoun

Ce dépôt accepte **Codex et Claude Code**. `CLAUDE.md` reste la référence complète des contraintes du projet ; Codex doit le lire avec les documents qu'il indique et ne doit ni supprimer ni contourner les fichiers `.claude/`.

Depuis le 27 novembre 2026, le projet repart de zéro sous **Unreal Engine 5.8** (`Docs/reboot-unreal.md`). Le socle `Jeu/` existe depuis U2 (6 décembre 2026) ; le code Godot est consultable dans le tag Git `archive-godot` et n'est jamais repris automatiquement.

## Plateformes

- Windows reste la plateforme de départ du jeu et de la CI. La machine actuelle du porteur, avec Intel Arc intégrée, est une machine de développement modeste, pas une configuration minimale contractuelle ni un seuil de 60 images par seconde à atteindre avant chaque ticket.
- macOS Apple silicon est une plateforme de développement et d'exécution supplémentaire. Les mesures sur une machine donnée décrivent cette machine ; elles ne certifient pas les performances sur toutes les autres.

## Priorité permanente : performance par conception

**À relire avant chaque tâche de développement, par Codex et Claude Code.** Prévoir dès la conception les volumes et vitesses du monde ouvert : objets visibles, végétation, PNJ, cheval au galop, chargement des cellules et longues sessions. Choisir des algorithmes bornés et des données compactes ; éviter les allocations et les travaux inutiles par image. Pour le rendu, prévoir instanciation des objets répétés, distance d'affichage, culling, LOD/HLOD ou imposteurs, streaming et budgets mémoire adaptés à chaque famille d'objets. Comparer les options sur le contenu réel avant de les généraliser.

Les tests de charge et mesures servent à détecter les régressions et à guider les choix. Une mesure faible sur la machine actuelle est signalée et analysée, mais ne bloque pas à elle seule le développement ni ne définit la configuration minimale du jeu. Ne jamais présenter un résultat hors budget comme une réussite ; distinguer validation fonctionnelle, qualité visuelle et performance mesurée. La cible matérielle et les seuils de publication seront fixés plus tard avec le porteur du projet.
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
