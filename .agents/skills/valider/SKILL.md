---
name: valider
description: "Exécuter et diagnostiquer la validation complète du projet Unreal : compilation C++, constructeurs Python, tests automatisés, empaquetage, mesures, captures et budgets. À utiliser après toute modification avant de rendre la main."
---

# Valider le projet

Lire `.claude/skills/valider/SKILL.md` pour la procédure complète.

- Ticket U1 : `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1`. Le passage `-SourceOnly` vérifie seulement le contrat. Windows empaqueté, DX12 et Intel Arc est la seule preuve bloquante ; le passage macOS Apple silicon s'arrête après compilation et construction avec un verdict non substitutif.
- Depuis U2 : `Jeu\valider.bat` sous Windows, `pwsh -NoProfile -File Jeu/Outils/valider.ps1` sous macOS.

Corriger toute erreur puis relancer la chaîne complète. Une ligne `Error:`, un `Fatal error`, un échec de `check` ou d'`ensure` est un échec même avec un code de sortie nul. Ne jamais masquer le message ni détendre un budget sans accord explicite.

Lire `Jeu/Rapports/derniere-validation.txt`, les `rapport.json` et les journaux concernés pour diagnostiquer. Ouvrir les captures et vérifier qu'elles ne sont ni noires, ni uniformes, ni à damier ou magenta, et que le résultat correspond à la demande. Les mesures Godot ne valident rien.
