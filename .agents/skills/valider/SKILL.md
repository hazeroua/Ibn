---
name: valider
description: "Valider le projet Unreal : compilation C++, constructeurs Python, tests automatisés et vérifications visuelles ; mesures ciblées pour les choix de rendu et les régressions."
---

# Valider le projet

Lire `.claude/skills/valider/SKILL.md` pour la procédure complète.

- Ticket U1 : `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1`. Le passage `-SourceOnly` vérifie seulement le contrat. Windows empaqueté et DX12 fournissent un diagnostic de rendu sur la machine mesurée ; le passage macOS Apple silicon vérifie la compilation et la construction sans remplacer ce diagnostic. Aucun seuil FPS sur l'Intel Arc actuelle ne bloque à lui seul U2.
- Depuis U2 : `Jeu\valider.bat` sous Windows, `pwsh -NoProfile -File Jeu/Outils/valider.ps1` sous macOS.

Corriger toute erreur puis relancer la validation adaptée. Une ligne `Error:`, un `Fatal error`, un échec de `check` ou d'`ensure` est un échec même avec un code de sortie nul. Un repère de performance manqué sur la machine actuelle est rapporté séparément ; il ne rend pas automatiquement la validation fonctionnelle invalide.

Lire `Jeu/Rapports/derniere-validation.txt`, les `rapport.json` et les journaux concernés pour diagnostiquer. Ouvrir les captures et vérifier qu'elles ne sont ni noires, ni uniformes, ni à damier ou magenta, et que le résultat correspond à la demande. Les mesures Godot ne valident rien.
