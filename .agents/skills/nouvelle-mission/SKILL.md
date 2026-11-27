---
name: nouvelle-mission
description: Concevoir une mission ou un dialogue en données JSON en respectant le synopsis, la pensée d'Ibn Khaldoun, la rigueur historique et le principe « jouer d'abord, apprendre ensuite ». Suspendu jusqu'au jalon Sahara U7.
---

# Écrire une mission

Suspendu pendant les tickets U1 à U7 : seule la conception documentaire dans `Docs/` est permise.

1. Situer l'acte, le lieu et l'année avec `Docs/08-synopsis.md`, `Docs/04-missions.md` et `Docs/02-histoire.md`.
2. Définir un verbe fort, un enjeu personnel, un retournement, des choix, leurs conséquences et les idées servies dans `Docs/07-philosophie.md`.
3. Écrire les données en JSON dans `Jeu/Data/missions/` au format du système de missions qui sera créé après U7, avec `statut_historique` explicite.
4. Couvrir fuite, échec, reprise tardive, sauvegarde/rechargement à chaque étape et cumul maximal de missions ouvertes.
5. Faire relire les faits, anachronismes et représentations culturelles avant validation.
6. Tester le chargement, chaque étape, les conséquences et la sauvegarde par un test automatisé, puis utiliser le skill `valider`.
