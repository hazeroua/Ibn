---
name: valider
description: Lance la chaîne complète de vérification du projet Unreal (compilation C++, constructeurs, tests automatisés, empaquetage, mesures, captures, budgets) et corrige jusqu'au vert. Commande unique - `Jeu/valider.bat`. À utiliser avant de rendre la main, après toute modification.
---
# Valider le projet

## Ticket U1 — porte technique

Lancer `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1` pour chaque combinaison de profil de rendu, de mise à l'échelle et de résolution interne (voir `Docs/06-roadmap-mvp.md`). `-SourceOnly` ne constitue pas une mesure. Sous macOS Apple silicon, la commande compile et construit, puis signale explicitement que son résultat est secondaire ; seul Windows empaqueté, DX12 et Intel Arc peut accepter U1. Contrôler pour chaque combinaison Windows :

- version empaquetée Windows, code de sortie nul ;
- aucune ligne `Error:`, `Fatal error`, échec de `check` ou d'`ensure` ;
- `budgets_passed` dans le rapport JSON ;
- 30 s réellement mesurées après 5 s de préchauffage ;
- aucune collision manquée ;
- GPU Intel Arc attendu dans le rapport ;
- capture 1 920 × 1 080 ouverte et relue visuellement.

## Depuis le ticket U2 — commande unique

```powershell
Jeu\valider.bat
```

Équivalent : `powershell -NoProfile -ExecutionPolicy Bypass -File Jeu\Outils\valider.ps1 [-Niveau <id>] [-Profil <profil>] [-DurationSeconds 30] [-SansMesure] [-SansEmpaquetage]`. Sous macOS : `pwsh -NoProfile -File Jeu/Outils/valider.ps1`.

Étapes : outils aux versions figées, ressources libres vérifiées par empreinte, compilation C++ (avertissements = erreurs), analyse du C++, constructeurs Python, tests automatisés, cuisson et empaquetage Windows, mesure de chaque niveau sur le GPU, captures, comparaison à `Jeu/Data/budgets/<niveau>.json`. Le script s'arrête à la première erreur.

Contrôler ensuite :

- `Jeu/Rapports/derniere-validation.txt` se termine par « VALIDATION RÉUSSIE » ;
- chaque `rapport.json` : `budgets_passed: true`, GPU Intel Arc, temps GPU présent ;
- `capture.png` et les captures `vue_*.png` (1 920 × 1 080) ouvertes et relues : ni noires, ni uniformes, ni à damier ou magenta (texture ou matériau manquant), sans scintillement d'anticrénelage visible.

## Règles

- Corriger toute erreur, puis relancer la chaîne complète.
- Ne jamais filtrer un message d'erreur légitime ni désactiver un test.
- Ne jamais assouplir un budget sans accord explicite du porteur du projet.
- Une mesure prise dans l'éditeur, hors machine cible ou sous Godot (tag `archive-godot`) ne valide aucun ticket U1 à U7.
