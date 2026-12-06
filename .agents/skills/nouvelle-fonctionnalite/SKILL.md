---
name: nouvelle-fonctionnalite
description: Réaliser un ticket du projet Unreal, depuis le cadrage et la branche Git jusqu'aux tests, mesures sur version empaquetée, vérification indépendante et rapport final. À utiliser au début de toute tâche de développement du jeu.
---

# Réaliser un ticket

1. Lire `AGENTS.md` et sa règle « Priorité permanente : performance par conception », puis `CLAUDE.md`, `Docs/reboot-unreal.md`, `Docs/05-technologies.md` et le ticket pertinent de `Docs/06-roadmap-mvp.md`.
2. Vérifier que la demande appartient à ce ticket et travailler sur une branche `unreal/<ticket>-<fonctionnalite>` sans écraser les changements locaux existants.
3. Écrire les pires cas avant le code : volumes maximaux, Intel Arc intégré, partie de 100 heures, galop en zone dense et systèmes simultanés.
4. Livrer la version définitive (skill `unreal-cpp`) : C++ sans Blueprint, données JSON, assets et niveaux produits par constructeurs Python, aucun raccourci provisoire. Ne rien reprendre de l'archive Godot.
5. Ajouter les tests automatisés fonctionnels et de charge pertinents. Pour un choix de rendu ou une régression, mesurer sur version empaquetée et rapporter la machine, le profil et les dépassements ; les 60 i/s sur la machine actuelle ne bloquent pas chaque ticket.
6. Utiliser le skill `valider`. Relire les captures lorsque la tâche touche au rendu.
7. Obtenir une revue indépendante du diff si les sous-agents sont disponibles ; ajouter une revue historique, artistique, gameplay ou performance lorsque le domaine l'exige.
8. Rendre compte en français simple : changements, pires cas, choix de performance, mesures utiles avec leurs limites, commande unique d'essai et ressources manuelles éventuelles.

Pour U1, la commande unique est `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1` après l'installateur de la plateforme. Seul Windows empaqueté, DX12 et Intel Arc constitue une preuve d'acceptation ; macOS Apple silicon compile et construit le même prototype, mais son résultat reste secondaire et non substitutif.

Sous Windows, la commande d'essai est `Jeu\lancer.bat` à partir du ticket U2.
