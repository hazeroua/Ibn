# Exploration technique U1 — Unreal Engine 5.8.4

Ce projet isolé mesure Unreal seul : aucun asset tiers, aucune logique Blueprint, aucune manipulation manuelle de l'éditeur. Les binaires, assets générés, paquets et rapports restent ignorés par Git.

## Pires cas réellement exercés

- Landscape Unreal valide de **4 032 × 4 032 m**, 2 m entre sommets, 256 composants et World Partition ;
- caméra sur un cercle de 3,5 km de diamètre à 70 m/s, collision vérifiée chaque seconde ;
- 1 000 rochers en HISM, texture procédurale 2K et couche Niagara déterministe ;
- profils A/B/C, TSR prouvé par sa CVar effective, résolutions internes de 67 % et 50 %. XeSS/FSR sont recensés mais exclus tant qu'un plugin tiers n'a pas été approuvé, intégré et identifié par l'interface active ;
- 5 s de préchauffage puis 30 s mesurées dans un processus Win64 empaqueté neuf.

Le ticket demandait 4 096 m avec exactement 2 m entre sommets. Ces deux valeurs sont incompatibles avec les dimensions Landscape valides : 16 × 126 quads donnent 2 016 quads, soit 4 032 m. Ce choix conserve exactement 2 m entre sommets, couvre une zone supérieure à 4 × 4 km et évite de mentir sur la géométrie.

Le rapport confirme que World Partition est actif et compte les changements de zone de 256 m parcourus par la caméra. Ce compteur décrit la trajectoire ; il ne prétend pas exposer un compteur interne de cellules chargées du moteur. Les vérifications de collision une fois par seconde et l'absence d'erreur ne prouvent pas à elles seules qu'une capsule de joueur ou de cheval ne traverse jamais le sol : U3 testera ce cas.

## Commandes

Windows Intel Arc, diagnostic reproductible :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File Tools\installer.ps1
pwsh -NoProfile -File Reboot\UnrealValidation\valider.ps1
```

Pour une comparaison ciblée après la construction : `pwsh -NoProfile -File Reboot\UnrealValidation\valider.ps1 -Profiles C -Percentages 50`. La matrice complète reste disponible sans filtre ; elle n'est plus un prérequis à chaque développement.

macOS Apple silicon, validation secondaire :

```zsh
./Tools/installer-macos.command
pwsh -NoProfile -File Reboot/UnrealValidation/valider.ps1
```

Le passage macOS compile et construit le monde, puis se termine sans verdict de performance Windows : il ne peut pas empaqueter Win64 ni confirmer Intel Arc. Les rapports Windows sont produits sous `Reports/` et ne doivent être partagés qu'après contrôle des chemins personnels. La validation fonctionnelle et les repères de performance sont rapportés séparément ; aucune valeur de 60 i/s sur le PC actuel ne bloque à elle seule U2.
