# Crédits et licences des ressources du jeu

> **Archive Godot** (rangé le 27 novembre 2026). Ce document décrit le projet Godot abandonné ; il ne guide plus l'implémentation. Projet actif : [Unreal Engine 5.8](../../reboot-unreal.md).

Ce document liste toutes les ressources tierces livrées avec le jeu (`Projet/`). Il doit figurer, sous une forme adaptée, dans les crédits du jeu exporté.

## Logiciels et extensions

| Ressource | Auteur | Licence | Remarque |
|---|---|---|---|
| Godot Engine 4.7.2 | Juan Linietsky, Ariel Manzur et les contributeurs de Godot | MIT | Moteur du jeu |
| Terrain3D 1.1.0 | Cory Petkovsek, Roman Shapiro, Tokisan Games et contributeurs | MIT | Terrain |
| Sky3D 2.1.0 | Cory Petkovsek (Tokisan Games), Roman Shapiro et contributeurs ; d'après TimeOfDay de J. Cuéllar | MIT (code et shaders) | Ciel, soleil, nuages |
| GUT 9.7.1 | Butch Wesley et contributeurs | MIT | Tests seulement, absent du jeu exporté |

## Images incluses dans Sky3D

- **The Milky Way panorama** (`Milkyway.jpg` et sa version modifiée `StarField.jpg`), par **ESO/S. Brunier**, sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source : <https://www.eso.org/public/images/eso0932a/>. Ces images sont utilisées dans leurs formes originale et modifiée. **Crédit obligatoire.**
- **MoonMap.png**, Copyright (c) 2019 GPoSM, licence MIT.

## Textures

| Ressource | Auteur | Licence | Utilisation |
|---|---|---|---|
| Sandy Gravel 02 | Poly Haven | CC0 1.0 | Sable des dunes |
| Mud Cracked Dry Riverbed 002 | Poly Haven | CC0 1.0 | Lit des oueds |
| Sand 01 | Poly Haven | CC0 1.0 | Reg |
| Red Laterite Soil Stones | Poly Haven | CC0 1.0 | Roche |
| Particle Pack 1.1 (`smoke_07`, `dirt_02`, `circle_05`) | Kenney (kenney.nl), empaqueté pour Godot par Hugo Locurcio (Calinou) | CC0 1.0 | Poussière |

## Modèles et animations

| Ressource | Auteur | Licence | Utilisation |
|---|---|---|---|
| Universal Animation Library (version Standard, copie glTF de J-Ponzo) | Quaternius | CC0 1.0 | Mannequin et animations du personnage joueur |
| Horse (squelette et animations) | Quaternius | CC0 1.0 | Squelette et animations du cheval (`Projet/sources/cheval/`) ; la forme et les textures du cheval sont originales (ticket #106) |

## Sons

| Ressource | Auteur | Licence | Utilisation |
|---|---|---|---|
| Fantozzi's Footsteps (Grass/Sand & Stone) | Fantozzi, publié par qubodup (OpenGameArt) | CC0 1.0 | Pas et sabots sur le sable et la pierre |
| RPG Audio 1.0 | Kenney (kenney.nl) | CC0 1.0 | Pas et sabots sur la terre et le reg |
| Neighing of a Horse #1 | DenisChardonnet (BigSoundBank) | CC0 1.0 | Hennissement |
| Breath Horse #4 | Joseph Sardin (BigSoundBank) | CC0 1.0 | Souffle du cheval |

Les adresses exactes et les empreintes SHA-256 sont dans `Projet/data/ressources.json` et `Projet/data/ressources.lock.json`. La version et l'empreinte de Sky3D sont dans `Tools/versions.json`.

## Texte de crédits à reprendre dans le jeu

> Terrain3D et Sky3D par Tokisan Games (licence MIT). « The Milky Way panorama » par ESO/S. Brunier, sous licence CC BY 4.0, utilisée dans ses formes originale et modifiée. Textures Poly Haven (CC0). Particle Pack de Kenney (CC0). Personnage et animations : Universal Animation Library de Quaternius (CC0). Squelette et animations du cheval : Quaternius (CC0). Sons : Fantozzi, Kenney, BigSoundBank (CC0). Réalisé avec Godot Engine (licence MIT).
