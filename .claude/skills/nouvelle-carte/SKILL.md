---
name: nouvelle-carte
description: Crée un nouveau niveau Unreal (zone, ville, région ou niveau de test) selon les conventions du projet - données JSON, constructeur Python déterministe, points de vue, budget, tests automatisés. À utiliser quand une tâche demande une nouvelle zone ou un niveau de test.
---
# Créer un niveau `<niveau>`

Emplacements : données dans `Jeu/Data/<niveau>/`, constructeur dans `Jeu/Constructeurs/<niveau>.py`, niveau produit dans `Jeu/Content/Niveaux/<niveau>/`, budget dans `Jeu/Data/budgets/<niveau>.json`, entrée dans le catalogue `Jeu/Data/config/niveaux.json`, tests dans `Jeu/Source/IbnKhaldounTests/`. Modèle : le niveau `terrain_test` créé par U2. Ne jamais reprendre les scènes de l'archive Godot.

Identifiant en minuscules, chiffres et `_`. Le niveau doit posséder des données sources, un constructeur déterministe, au moins trois points de vue, un budget et des tests.

## Règles
- **Le niveau n'est jamais édité à la main** : toute correction passe par ses données ou son constructeur, puis par une reconstruction.
- World Partition pour tout niveau extérieur ; taille des cellules et distances de chargement écrites dans les données et justifiées par une mesure.
- Ressources partagées : un maillage par forme, une instance de matériau par apparence ; répétitions en instances hiérarchiques ou par PCG avec graine fixe.
- Au moins 3 points de vue : vue générale, vue au sol, vue du pire cas (zone la plus dense).
- Budgets fixés **avant** de construire, avec l'agent `garant-performance`.
- Test de charge : construire le niveau avec le volume maximal prévu et vérifier le partage des ressources, le temps de construction et le temps de chargement.
- Valider avec la skill `valider`.
