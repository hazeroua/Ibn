---
name: nouvelle-mission
description: Conçoit une mission historique (principale, annexe, chaîne ou activité) seulement après le jalon Sahara U7 et la création explicite d'un système de missions dans le projet Unreal.
---
# Écrire une mission

Cette skill est suspendue pendant les tickets U1 à U7. La conception durable peut être enrichie dans `Docs/`, mais aucune donnée jouable ni ancien système de mission Godot ne doit être repris avant un nouveau ticket autorisé.

1. **Situer** : acte, lieu, année et place dans `Docs/08-synopsis.md` et `Docs/04-missions.md`.
2. **Concevoir** avec l'agent `concepteur-gameplay` : verbe fort, enjeu personnel, retournement, choix et conséquences (*'asabiyya*, Rachid), idée(s) servie(s) de `Docs/07-philosophie.md`.
3. **Écrire les données** en JSON dans `Jeu/Data/missions/`, au format défini par le futur système de missions : objectifs typés, conséquences, déblocages, `statut_historique`. Jamais de contenu codé en dur ni en Blueprint.
4. **Pires cas de gameplay** : le joueur fuit, échoue, revient plus tard, sauvegarde et recharge à chaque étape, cumule toutes les missions annexes ouvertes.
5. **Faire relire** par l'agent `historien` (faits, statut, anachronismes, respect) : corriger tout point « à corriger ».
6. **Tester** : test automatisé qui charge la mission, la joue étape par étape et vérifie conséquences et sauvegarde.
7. **Valider** (skill `valider`) et rendre compte avec la commande pour jouer la mission.
