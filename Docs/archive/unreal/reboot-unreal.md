# Décision — Reprendre le projet de zéro sous Unreal Engine 5

- **Date :** 27 novembre 2026
- **Décideur :** le porteur du projet
- **État :** adoptée ; U1 examine les coûts et les risques techniques sans faire de la machine actuelle une porte bloquante de fréquence d'images (précision du 6 décembre 2026)
- **Remplace :** la décision Godot du 15 novembre 2026 et le reboot Terrain3D du 21 novembre 2026 ([archive](archive/godot/reboot-terrain3d.md))
- **Feuille de route :** [06-roadmap-mvp.md](06-roadmap-mvp.md)

## Décision

Le projet repart **de zéro sous Unreal Engine 5.8**. Les résultats obtenus avec Godot 4.7 et Terrain3D n'ont pas convaincu le porteur du projet ; il a décidé le 27 novembre 2026 d'abandonner Godot.

Rien du code Godot n'est repris : ni le socle `Projet/`, ni le prototype `Reboot/Terrain3DValidation/`, ni l'ancien jeu `Game/` et ses extensions. Ils ont été retirés du dépôt le 28 novembre 2026 et restent consultables uniquement dans le tag Git `archive-godot`.

Le premier jalon reste le même dans son intention : une **boucle Sahara camp–oasis–camp**, belle, stable et mesurée, avant toute reprise de Tunis, de Barq, des foules ou des missions historiques.

## Pourquoi Unreal Engine 5.8

- **Rendu** : matériaux Substrate, éclairage dynamique (Lumen, dont un mode de qualité moyenne pensé pour le matériel modeste depuis la 5.8), géométrie Nanite, ombres virtuelles, ciel physique, brouillard volumétrique, particules Niagara.
- **Monde ouvert** : Landscape et World Partition (chargement du monde par cellules), Procedural Content Generation (PCG, prêt pour la production depuis la 5.7) pour répartir rochers et végétation par règles, niveaux de détail automatiques et imposteurs.
- **Animation** : retargeting, Control Rig, Motion Matching, outils d'animation intégrés à l'éditeur ; indispensable pour le joueur, Barq et les foules.
- **Outillage de mesure** : temps GPU par passe, Unreal Insights, profileur CSV, tests automatisés et Gauntlet pour mesurer une version empaquetée sans intervention humaine. Godot 4.7 n'exposait pas le temps GPU par image.
- **Pilotage par un agent** : tout le projet peut être construit en ligne de commande (compilation C++, scripts Python de l'éditeur, cuisson, empaquetage, tests). La 5.8 ajoute aussi un serveur MCP officiel qui permet à un agent d'interroger et de piloter l'éditeur.
- **Version figée** : la version 5.8 est choisie pour le premier jalon et son correctif exact est enregistré dans `Tools/versions.json`. Toute mise à jour est évaluée séparément avec ses coûts et sa compatibilité.

## Ce que cette décision coûte (à garder en tête)

| Risque | Conséquence | Réponse |
|---|---|---|
| **Puce Intel Arc intégrée** | Unreal Engine 5 est lourd sur la machine actuelle du porteur. Ses mesures ne définissent pas la configuration minimale du jeu. | U1 compare les coûts des profils et documente les limites ; un échec au seuil de 60 i/s sur cette machine ne bloque pas U2. La performance reste une priorité de conception de chaque ticket. |
| **Pas open source** | Unreal est fourni avec son code source, mais sous la licence d'Epic (CLUF), pas sous une licence libre. Le souhait « le plus open source possible » ne s'applique plus au moteur. | Les outils autour du moteur (Blender, Python, PowerShell) restent libres. Les conditions commerciales du CLUF (redevance au-delà d'un seuil de revenus) sont à relire avant toute publication. |
| **Fichiers binaires** | Les `.uasset` et `.umap` sont binaires : ni lisibles ni fusionnables par Git, ni relisibles par l'agent. | **Aucune logique en Blueprint.** Le code est en C++, les données en JSON versionné, et les assets et niveaux sont produits par des scripts Python de l'éditeur. Les fichiers binaires restants passent par Git LFS. |
| **Taille et temps** | Moteur d'environ 60 Go, compilation des shaders longue au premier lancement, cache dérivé volumineux. | Installation hors OneDrive, cache local partagé, mesures toujours faites sur une version empaquetée et préchauffée. |
| **Saccades de compilation** | La première apparition d'un matériau peut figer une image (compilation d'état de pipeline). | Préparer le cache PSO et signaler les images lentes ; les traiter comme des problèmes à analyser, sans en faire un veto automatique sur la machine actuelle. |
| **Compte Epic** | Le moteur s'installe par l'Epic Games Launcher, derrière un compte. | Seule action manuelle du porteur : installer le launcher, se connecter et installer Unreal Engine 5.8 (voir [00-installation.md](00-installation.md)). Tout le reste est scripté. |

## Ce qui est conservé

- la vision du jeu et son ambition historique ([01](01-vision-et-attentes.md)) ;
- les faits historiques, le synopsis, les missions envisagées, le game design et la philosophie ([02](02-histoire.md), [03](03-game-design.md), [04](04-missions.md), [07](07-philosophie.md), [08](08-synopsis.md)) ;
- la direction artistique du Sahara : palette, trois moments, intentions de brume, de poussière et de chaleur ([direction-artistique-sahara.md](direction-artistique-sahara.md)) ;
- le guide historique de l'oasis du Zab, les décisions de licence Quaternius, le catalogue des assets et la procédure de quarantaine des archives 3D ;
- les règles de travail : aucun raccourci, le porteur du projet ne manipule rien, pires cas écrits et testés, vérification indépendante ;
- la conception des outils transverses qui ne dépendent pas de Godot (inspection des archives 3D, analyse des packs glTF) ; leur code, retiré avec le reste, peut être repris depuis le tag Git `archive-godot` après revue.

## Ce qui est abandonné

- Godot 4.7, Terrain3D, Sky3D, GUT, gdtoolkit et le GDScript ;
- le socle `Projet/`, ses scènes, ses budgets et son pipeline `valider.ps1` ;
- le prototype `Reboot/Terrain3DValidation/` et sa décision Vulkan/D3D12 ;
- les mesures obtenues sous Godot : elles **ne valident rien** dans le nouveau projet.

Une ressource libre déjà utilisée sous Godot (texture Poly Haven, squelette Quaternius, son CC0) peut être réintroduite, mais seulement par le nouveau manifeste de ressources, avec sa licence et son empreinte, et après mesure dans Unreal.

## Exploration technique U1

U1 mesure une version empaquetée Windows sur la machine actuelle pour comparer les profils de rendu, le coût CPU/GPU, la mémoire et les saccades. Les seuils initiaux de 16,6 ms au p99 et de 50 ms pour une image isolée restent des **repères diagnostiques** : un dépassement est rapporté, pas maquillé en réussite, et ne bloque pas à lui seul U2. Les erreurs, crashs, corruptions et défauts de collision restent des défauts à corriger.

Avant chaque développement, Codex et Claude appliquent la règle permanente de [AGENTS.md](../AGENTS.md) et [CLAUDE.md](../CLAUDE.md) : travail borné par image, instanciation, distances d'affichage, culling, LOD/HLOD ou imposteurs, streaming et mémoire prévus dès la conception. La configuration minimale et les seuils de publication seront décidés plus tard avec le porteur du projet. Détail du protocole : [06-roadmap-mvp.md](06-roadmap-mvp.md).

## Conséquence documentaire

- `Docs/06-roadmap-mvp.md` est la seule feuille de route active (tickets U1 à U7).
- `Docs/05-technologies.md` décrit l'architecture Unreal cible.
- Tous les documents propres à Godot sont rangés dans [`Docs/archive/godot/`](archive/godot/) et ne guident plus l'implémentation.
