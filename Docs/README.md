# Documentation — Les Chemins d'Ibn Khaldoun

Le 27 novembre 2026, le projet repart **de zéro sous Unreal Engine 5.8**. Le 28 novembre 2026, tout le code Godot (ancien jeu `Game/`, reboot Terrain3D `Projet/` et `Reboot/Terrain3DValidation/`, extensions, pipeline, outils) a été retiré du dépôt. Le socle Unreal `Jeu/` est en place depuis U2 (6 décembre 2026). Le code Godot reste consultable dans le tag Git `archive-godot` ; il ne guide plus l'implémentation.

## Commencer ici

1. [Décision de reprise sous Unreal Engine](reboot-unreal.md) — pourquoi, ce qui est conservé, ce que cela coûte.
2. [Feuille de route active](06-roadmap-mvp.md) — les sept tickets U1 à U7, leur ordre et leur état.
3. [Technologies et architecture](05-technologies.md) — architecture Unreal cible, règles, pipeline et budgets.
4. [Installation](00-installation.md) — préparer la machine.

Ces quatre documents sont la source de vérité opérationnelle. En cas de contradiction, ils l'emportent sur tout document rangé dans [`archive/`](archive/README.md).

## Conception durable

Ces documents décrivent le jeu final. Ils ne dépendent pas du moteur et restent valables, mais n'autorisent pas à implémenter un système hors de la feuille de route active.

| Document | Rôle |
|---|---|
| [01-vision-et-attentes.md](01-vision-et-attentes.md) | Vision, public et critères de réussite |
| [02-histoire.md](02-histoire.md) | Faits historiques de référence |
| [03-game-design.md](03-game-design.md) | Expérience de jeu cible |
| [04-missions.md](04-missions.md) | Missions envisagées pour le jeu complet |
| [07-philosophie.md](07-philosophie.md) | Transmission de la pensée d'Ibn Khaldoun par le jeu |
| [08-synopsis.md](08-synopsis.md) | Récit, personnages et actes |

## Direction artistique et ressources

| Document | Rôle |
|---|---|
| [direction-artistique-sahara.md](direction-artistique-sahara.md) | Palette, références et trois moments du Sahara (ticket U5) |
| [direction-artistique-sahara-game-design.md](direction-artistique-sahara-game-design.md) | Traduction du game design en palettes, densités et filtres d'admission des assets (U6) |
| [oasis-zab-guide-historique.md](oasis-zab-guide-historique.md) | Espèces plausibles, zones et grille de tri visuelle pour la petite oasis (U6) |
| [ressources-mvp1-unreal.md](ressources-mvp1-unreal.md) | Ressources gratuites de qualité pour U1 à U7 (Megascans, samples Epic, sons) et décisions à prendre |
| [catalogue-assets-3d-reboot.md](catalogue-assets-3d-reboot.md) | Candidats 3D, licences, sécurité et ordre d'évaluation |
| [licences/quaternius.md](licences/quaternius.md) | Décision conservatrice, droits et preuves des packs Quaternius |
| [quarantaine-archives-3d.md](quarantaine-archives-3d.md) | Inspection sûre des archives 3D avant Blender ou Unreal |
| [credits.md](credits.md) | Crédits et licences des ressources livrées avec le jeu Unreal |
| [ressources-a-telecharger.md](ressources-a-telecharger.md) | Ressources qui demandent une intervention ou un compte |
| [CLAUDE.md](../CLAUDE.md) et [AGENTS.md](../AGENTS.md) | Règles de travail des agents |

## Archives

- [archive/godot/](archive/godot/) : reboot Terrain3D sous Godot (décision, cheval, validation multi-OS, évaluations d'assets dans Godot, crédits du jeu Godot).
- [archive/](archive/README.md) : anciens MVP Godot, médina, passes de performance.

## Règle d'archivage

- Un document actif décrit uniquement le projet Unreal et l'état réellement exécutable.
- Une décision abandonnée est déplacée dans `Docs/archive/` au lieu d'être mélangée à la roadmap.
- Les mesures obtenues sous Godot ne servent de preuve pour rien dans le projet Unreal.
- Tunis, Barq, les foules et les missions historiques restent hors périmètre jusqu'à la réussite de la boucle Sahara (U7).
