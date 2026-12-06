---
name: nouvelle-fonctionnalite
description: Méthode obligatoire pour réaliser un ticket du projet Unreal (U1 à U7 puis suivants), de la branche Git au rapport final, avec performance prévue dès la conception et mesures ciblées. À utiliser au début de toute tâche de développement.
---
# Réaliser un ticket

1. **Cadrer** : relire `CLAUDE.md` et `AGENTS.md`, notamment leur priorité permanente de performance par conception ; reformuler la tâche en une phrase et vérifier sa place dans `Docs/06-roadmap-mvp.md`.
2. **Brancher** : créer une branche `unreal/<ticket>-<fonctionnalite>` depuis `main` dans un worktree propre, sans écraser les changements locaux existants.
3. **Écrire les pires cas** en tête de la description de commit et dans le test de charge : nombres maximaux, puce intégrée, partie de 100 heures, galop en zone dense, tous systèmes actifs. Pour tout système par image ou à grand nombre d'objets, consulter l'agent `garant-performance`.
4. **Coder la version définitive** (skill `unreal-cpp`) : C++ sans Blueprint, données JSON versionnées, assets et niveaux produits par constructeurs Python, aucun `TODO`/provisoire. Travailler exclusivement dans `Jeu/` (ou `Reboot/UnrealValidation/` pour U1) ; jamais dans l'archive Godot.
5. **Tester** : tests fonctionnels et de charge adaptés dans `Jeu/Source/IbnKhaldounTests/`. Mesurer sur version empaquetée lorsqu'un choix de rendu ou une régression l'exige ; rapporter les conditions et les dépassements. Les 60 i/s sur la machine actuelle ne bloquent pas chaque ticket.
6. **Valider** : skill `valider` ; distinguer validation fonctionnelle, inspection visuelle et diagnostic de performance.
7. **Faire vérifier** : agent `verificateur` ; pour l'histoire, agent `historien` ; pour le visuel, agent `directeur-artistique`. Corriger tout point bloquant puis revalider.
8. **Committer** : un commit clair par fonctionnalité, terminé par les lignes d'attribution demandées. Les `.uasset`/`.umap` versionnés passent par Git LFS.
9. **Rendre compte** au porteur du projet, en français simple :
   - ce qui a changé ;
   - les pires cas traités, les choix de performance et les mesures utiles avec leurs limites ;
   - **la commande unique pour essayer** ;
   - les ressources à télécharger, s'il y en a.

Pour U1, la commande unique est `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1` après l'installateur de la plateforme. Seul Windows empaqueté, DX12 et Intel Arc constitue une preuve d'acceptation ; macOS Apple silicon compile et construit le même prototype, mais ne remplace jamais les mesures Windows.
