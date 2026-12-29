---
name: nouvelle-carte
description: Créer un niveau Unreal (zone, ville, région ou test) avec données JSON, constructeur Python déterministe, points de vue, budget et tests, selon les conventions du dépôt.
---

# Créer un niveau

- Lire `.claude/skills/nouvelle-carte/SKILL.md` pour les emplacements et les règles complètes.
- Données dans `Jeu/Data/<niveau>/`, constructeur dans `Jeu/Constructeurs/<niveau>.py`, budget dans `Jeu/Data/budgets/<niveau>.json`, entrée dans `Jeu/Data/config/niveaux.json`, tests dans `Jeu/Source/IbnKhaldounTests/`.
- Le niveau produit n'est jamais édité à la main ; World Partition pour l'extérieur ; maillages et matériaux partagés ; répétitions instanciées ou réparties par PCG avec graine fixe.
- Trois points de vue au moins (générale, sol, pire cas) ; budget fixé avant de construire ; test de charge au volume maximal.
- Terminer avec le skill `valider`.
