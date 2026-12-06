---
name: valider
description: Vérifie le projet Unreal (compilation, constructeurs, tests et rendu). Les mesures sont ciblées et leurs dépassements sont rapportés séparément de la validation fonctionnelle.
---
# Valider le projet

## Ticket U1 — exploration technique

Lancer `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1` pour les combinaisons utiles de profil de rendu, de mise à l'échelle et de résolution interne (voir `Docs/06-roadmap-mvp.md`). `-SourceOnly` ne constitue pas une mesure. Sous macOS Apple silicon, la commande compile et construit mais ne remplace pas un essai Windows empaqueté. Contrôler pour chaque combinaison essayée :

- version empaquetée Windows et code de sortie interprété avec le verdict du rapport ;
- aucune ligne `Error:`, `Fatal error`, échec de `check` ou d'`ensure` ;
- `budgets_passed` dans le rapport JSON de ce prototype, à présenter comme diagnostic et non comme autorisation de poursuivre ;
- durée mesurée et préchauffage indiqués ;
- aucune collision manquée ;
- GPU effectivement utilisé indiqué dans le rapport ;
- capture 1 920 × 1 080 ouverte et relue visuellement.

## Depuis le ticket U2 — commande unique

```powershell
Jeu\valider.bat
```

Équivalent : `powershell -NoProfile -ExecutionPolicy Bypass -File Jeu\Outils\valider.ps1 [-Niveau <id>] [-Profil <profil>] [-DurationSeconds 30] [-SansMesure] [-SansEmpaquetage]`. Sous macOS : `pwsh -NoProfile -File Jeu/Outils/valider.ps1`.

Étapes : outils aux versions figées, ressources libres vérifiées par empreinte, compilation C++ (avertissements = erreurs), analyse du C++, constructeurs Python, tests automatisés, cuisson et empaquetage Windows. Ajouter mesures ciblées et captures quand le ticket touche au rendu ou au coût du monde. Le script s'arrête à la première erreur fonctionnelle ; un écart de performance sur la machine actuelle est signalé séparément.

Contrôler ensuite :

- `Jeu/Rapports/derniere-validation.txt` distingue la validation fonctionnelle du diagnostic de performance ;
- chaque `rapport.json` : verdict de performance et identité du GPU exacts, temps GPU présent lorsqu'il est disponible ;
- `capture.png` et les captures `vue_*.png` (1 920 × 1 080) ouvertes et relues : ni noires, ni uniformes, ni à damier ou magenta (texture ou matériau manquant), sans scintillement d'anticrénelage visible.

## Règles

- Corriger toute erreur, puis relancer la chaîne complète.
- Ne jamais filtrer un message d'erreur légitime ni désactiver un test.
- Ne jamais annoncer qu'un repère de performance est tenu lorsque le rapport le contredit.
- Une mesure prise dans l'éditeur ou sous Godot (tag `archive-godot`) ne valide pas les performances d'une version Unreal empaquetée. Toute mesure est liée à sa configuration matérielle.
