# 00 — Installation (Unreal Engine 5.8)

> **Tu ne fais presque rien.** Une seule étape demande ton intervention, parce qu'Epic exige un compte : installer Unreal Engine 5.8 avec l'Epic Games Launcher. Ensuite, tu demandes à Claude Code ou Codex de lancer le script d'installation ; il installe, vérifie et enregistre tout le reste.

## Avant de commencer

- Environ **150 Go libres** sur un disque rapide (moteur, compilateur, cache des shaders, versions empaquetées).
- 32 Go de RAM recommandés ; 16 Go fonctionnent, mais la compilation des shaders est plus lente.
- Projet et moteur **hors OneDrive**, dans un chemin court (par exemple `C:\Projets\IbnKhaldoun`).

## Windows

### 1. Récupérer le dépôt

```powershell
git clone git@github.com:hazeroua/Ibn.git C:\Projets\IbnKhaldoun
```

Git LFS est nécessaire (les fichiers binaires d'Unreal y sont stockés) ; le script d'installation l'installe s'il manque.

### 2. Installer Unreal Engine 5.8 (action du porteur du projet)

1. Télécharger l'Epic Games Launcher depuis <https://www.unrealengine.com/download> et se connecter avec un compte Epic.
2. Onglet **Unreal Engine → Bibliothèque** : ajouter la version **5.8.4**. Un correctif différent est refusé par l'installateur afin que les mesures restent comparables.
3. Dans les options d'installation, garder les composants par défaut et ajouter les **symboles de débogage de l'éditeur** (utiles pour analyser un crash).
4. Prévenir l'agent quand l'installation est terminée. Il vérifiera lui-même le dossier du moteur (par défaut `C:\Program Files\Epic Games\UE_5.8`).

### 3. Installer le reste (fait par l'agent)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File C:\Projets\IbnKhaldoun\Tools\installer.ps1
```

Le script, recréé par le ticket U1, est relançable. Il commence par détecter l'installation Epic et lire `Engine/Build/Build.version`, puis installe ou vérifie, aux versions de `Tools/versions.json` :

- Visual Studio 2022 (Build Tools suffisent) avec la charge de travail C++ de jeu, MSVC et le SDK Windows exigés par Unreal 5.8 ;
- Git LFS, PowerShell 7, Python, Blender ;
- le chemin du moteur, écrit dans `Tools/outils.json`.

Une invite d'autorisation Windows (UAC) peut apparaître : il suffit de l'accepter.

> Tant que le ticket U1 n'est pas terminé, `Tools/installer.ps1` n'existe pas : l'agent vérifie les outils lui-même.

### 4. Valider et jouer (à partir du ticket U2)

```powershell
C:\Projets\IbnKhaldoun\Jeu\valider.bat
C:\Projets\IbnKhaldoun\Jeu\lancer.bat
```

`valider.bat` compile, construit, teste, empaquette et mesure le jeu. Le premier passage est long (compilation de tous les shaders) ; les suivants réutilisent le cache. `lancer.bat` lance la dernière version empaquetée.

## macOS Apple silicon

1. Installer Xcode depuis l'App Store, l'ouvrir une fois et accepter sa licence.
2. Installer l'Epic Games Launcher pour macOS, se connecter, installer Unreal Engine 5.8.
3. Installer Unreal Engine **5.8.4** puis lancer l'installation des outils :

```zsh
./Tools/installer-macos.command
```

4. Valider U1 : `pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1`. Cette exécution compile et construit le prototype, mais ne remplace pas les mesures Windows Intel Arc. À partir d'U2 : `pwsh -NoProfile -File Jeu/Outils/valider.ps1`.

macOS sert à développer et à lancer le jeu. Les budgets officiels restent ceux de la machine Windows à puce Intel Arc.

## Ancien projet Godot

Le code Godot a été retiré du dépôt ; il reste consultable dans le tag Git `archive-godot`. Ses commandes ne valident aucun ticket U1 à U7. Leur mode d'emploi est conservé dans [archive/godot/](archive/godot/).

## En cas d'échec

- Lire `Jeu/Rapports/derniere-validation.txt`, puis le journal de l'étape concernée.
- Toute ligne `Error:`, tout `Fatal error`, tout échec de `check` ou d'`ensure` invalide l'exécution.
- Ne jamais assouplir un budget pour obtenir un résultat vert.
- Corriger, empaqueter à nouveau et relancer la validation complète.
