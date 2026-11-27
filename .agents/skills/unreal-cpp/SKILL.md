---
name: unreal-cpp
description: "Écrire ou modifier le C++ Unreal Engine 5.8, un constructeur Python de l'éditeur, un réglage .ini ou un niveau en respectant les règles du dépôt : aucune logique Blueprint, aucun réglage manuel, zéro allocation par image."
---

# Unreal Engine 5.8 et C++

- Lire `.claude/skills/unreal-cpp/SKILL.md` : c'est la version complète de ces règles.
- Moteur figé dans `Tools/versions.json`, chemin dans `Tools/outils.json`. Le jeu est `Jeu/IbnKhaldoun.uproject` (créé par le ticket U2) ; architecture dans `Docs/05-technologies.md`.
- Toute la logique en C++ (convention d'Epic), aucune logique en Blueprint. Tout `.uasset`/`.umap` est produit par un constructeur Python sans fenêtre (`UnrealEditor-Cmd.exe <uproject> -run=pythonscript -script=…`), jamais réglé à la main.
- Avertissements = erreurs, `Tick` désactivé par défaut, aucune allocation par image, données JSON validées à la lecture.
- Passer par `Jeu/valider.bat` (Windows) ou `pwsh -NoProfile -File Jeu/Outils/valider.ps1` (macOS) pour compiler, construire, tester, empaqueter et mesurer.
- Les dossiers Godot (`Game/`, `Projet/`, `Reboot/Terrain3DValidation/`, `Extensions/`) sont une archive.
