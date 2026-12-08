# Ressources gratuites pour le MVP 1 Unreal (tickets U1 à U7)

État au 28 novembre 2026. Recherche faite pour éviter le résultat « médiocre » de la version Godot : celle-ci reposait surtout sur des packs low-poly CC0 (Quaternius, Kenney) et des textures Poly Haven, propres mais peu détaillés. Sous Unreal, des ressources gratuites d'un tout autre niveau sont disponibles. Ce document **ne vaut pas autorisation de téléchargement** : chaque ressource passe par `ressources-a-telecharger.md`, la quarantaine et les agents `historien` et `directeur-artistique`.

## Ce qui change tout

1. **Quixel Megascans est entièrement gratuit, durablement.** Annonce du 5 novembre 2026, effective au plus tard le 12 novembre 2026 : environ 23 000 scans (plus de 8 000 objets 3D, environ 11 000 surfaces). Licence **Fab Standard** : usage commercial, modification, jeu distribué, n'importe quel moteur, partage avec les collaborateurs du projet (y compris par un dépôt **privé**). Interdit : redistribuer les fichiers seuls.
2. **Projets d'exemple d'Epic, gratuits, mis à jour pour la 5.8** (contenu réservé aux produits Unreal, ce qui nous convient) : Game Animation Sample (plus de 500 animations, Motion Matching), Valley of the Ancient (désert), Electric Dreams (PCG sur 4 × 4 km).
3. **Outils intégrés à la 5.8** : PCG, Procedural Vegetation Editor + Quixel Megaplants (expérimentaux), Sky Atmosphere, Niagara, brouillard avec diffusion multiple (expérimental), MetaHuman inclus dans la licence du moteur.

## Deux décisions à prendre par le porteur du projet

### 1. Direction artistique

| Option | Ce que ça donne | Ressources disponibles | Risque |
|---|---|---|---|
| **A — Réalisme peint** (recommandée) | Matières scannées réelles, lumière et étalonnage très travaillés par moment (heure dorée, poussière), palette resserrée de `direction-artistique-sahara.md` | Toute la bibliothèque Megascans, Megaplants, Game Animation Sample, MetaHuman | Coût mémoire des textures sur puce intégrée : imposer les versions 2K (voire 1K) et Nanite ; à mesurer dès U3 |
| **B — Stylisé peint** (décision actuelle de `01-vision`) | Formes simplifiées, aplats, contours | Peu de contenu gratuit stylisé de haut niveau ; Substrate Toon Shading existe en 5.8 mais est expérimental | Retomber dans la qualité des packs low-poly ; beaucoup de modélisation sur mesure |

Le style stylisé avait été choisi le 15/11/2026 parce que la machine n'a pas de carte graphique dédiée. Avec Nanite et des textures 2K, l'option A mérite une comparaison visuelle et technique ; ces outils ne garantissent pas 60 i/s. Depuis le 6 décembre 2026, U1 ne tranche plus le style à partir d'un seuil de FPS sur la machine actuelle. **Tant que le porteur n'a pas tranché, U3 et U6 ne commencent pas l'habillage.** Les deux options doivent prévoir instanciation, distances d'affichage, culling, LOD/HLOD et mémoire dès leur conception.

### 2. Dépôt public ou privé

Le dépôt `hazeroua/Ibn` est **public**. La licence Fab Standard n'autorise le partage des fichiers qu'avec les collaborateurs du projet ; un dépôt public reviendrait à les redistribuer. Deux choix :

- **dépôt privé** (recommandé si l'option A est retenue) : les assets Fab produits par les constructeurs peuvent être versionnés en Git LFS, la validation est reproductible sur un clone neuf ;
- **dépôt public** : aucun fichier Fab ni Megascans dans Git ; ils restent dans `Import/` (ignoré) et chaque machine doit les retélécharger.

## Par ticket

### U1 — Porte technique
Aucune ressource tierce (règle du ticket). Le prototype est construit par script pour mesurer le moteur seul.

### U3 — Terrain saharien
| Ressource | Source | Licence | Usage | Remarque |
|---|---|---|---|---|
| Surfaces Megascans « Desert Sand », « Bright Desert Sand » et autres sables, regs, argiles craquelées, roches | [Fab — Megascans](https://www.fab.com) | Fab Standard | Couches du Landscape | Prendre la résolution 2K ; vérifier la teinte contre la palette (sable ocre, reg, terre d'oued, roche rouge) |
| Roches et falaises Megascans (collections désertiques : Sandstone, Desert, Moab Desert Collections) | Fab / bibliothèque Epic | Fab Standard ou « UE-Only » selon la fiche | Massifs, gara, pitons, repères | Moab et Sandstone sont des déserts américains (grès, arches) : trier avec l'agent `directeur-artistique` pour garder des formes plausibles au Maghreb |
| Valley of the Ancient | [Fab](https://www.fab.com/listings/0c19880e-21bd-42ba-8287-1caccc3951b1) | UE-Only | **Référence d'étude** : matériaux de paysage aride, assemblages | Conçu pour carte haut de gamme (GTX 1080, 8 Go de VRAM au minimum) : ne rien copier sans mesure |
| Textures Poly Haven (sable, latérite, boue craquelée) | [polyhaven.com](https://polyhaven.com) | CC0 | Variante libre si le dépôt reste public | Déjà utilisées sous Godot |

### U4 — Personnage et caméra
| Ressource | Source | Licence | Usage | Remarque |
|---|---|---|---|---|
| **Game Animation Sample Project** (mis à jour pour la 5.8) | [Fab / Epic](https://dev.epicgames.com/documentation/unreal-engine/game-animation-sample-project-in-unreal-engine) | Contenu Epic, UE-Only | Plus de 500 animations de locomotion capturées, Motion Matching, retargeting autorisé | La logique du sample est en Blueprint : **on ne reprend que les animations**, la logique est réécrite en C++. Coût CPU du Motion Matching à mesurer (`garant-performance`) |
| Mannequins Manny et Quinn | Livrés avec le moteur | UE | Corps du personnage de U4 | Le personnage définitif reste confié au binôme |
| Mixamo | [mixamo.com](https://www.mixamo.com) | Gratuit, commercial autorisé, compte Adobe | Animations complémentaires | En maintenance (plus de mises à jour) ; redistribution des fichiers bruts interdite |
| Universal Animation Library (Quaternius) | quaternius.com | CC0 (règle conservatrice : `licences/quaternius.md`) | Repli libre | Qualité inférieure au sample d'Epic |
| MetaHuman | Intégré à Unreal 5.8 | Licence du moteur | **Après le MVP 1** : Ibn Khaldoun, PNJ, foules (MetaHuman Crowds, expérimental en 5.8) | Coûteux sur puce intégrée : niveaux de détail obligatoires |

**Choix U4.** Le prototype prend Manny et les animations de marche, course et saut du pack de personnages livré avec UE 5.8. Le constructeur copie 50 assets (78,3 Mio de fichiers source) depuis l'installation du moteur ; aucun téléchargement ni compte supplémentaire n'est requis. Le BlendSpace est alimenté en C++ sans Animation Blueprint ni Motion Matching. Le Game Animation Sample reste une bibliothèque candidate pour un futur besoin de locomotion plus riche ; il n'est pas nécessaire au contrôleur U4 testé.

### U5 — Identité visuelle
| Ressource | Source | Licence | Usage |
|---|---|---|---|
| Sky Atmosphere, nuages volumétriques, Exponential Height Fog, Niagara | Intégrés au moteur | Licence du moteur | Ciel, soleil, brume, poussière, chaleur |
| Fog Screen Space Scattering (expérimental, 5.8) | Intégré | Licence du moteur | Poussière et brume plus denses ; à mesurer avant adoption |
| Sonniss GDC 2026 Game Audio Bundle (environ 7,5 Go, WAV) | [sonniss.com](https://sonniss.com) | Libre de droits, commercial, sans attribution ; pas de redistribution des fichiers seuls | Vent, sable, ambiances désertiques |
| Freesound (filtre CC0), BigSoundBank | freesound.org, bigsoundbank.com | CC0 | Compléments ; utilisables dans un dépôt public |

### U6 — Rochers, végétation et oasis
| Ressource | Source | Licence | Usage | Remarque |
|---|---|---|---|---|
| Plantes 3D Megascans (graminées sèches, arbustes, touffes) | Fab — Megascans | Fab Standard | Steppe et abords de l'oasis | Tri par espèce selon `oasis-zab-guide-historique.md` |
| Quixel Megaplants + Procedural Vegetation Editor | Fab + plugin du moteur | Fab Standard | Végétation procédurale Nanite avec vent dynamique | **Expérimental** (Epic déconseille de livrer avec) ; espèces surtout tempérées ; **aucun palmier** à ce jour. Utilisables : peu (Greasewood, genévrier = déserts américains) |
| Dattier *Phoenix dactylifera* — PlantCatalog « Realistic HD Date palm » (série de 78 modèles) | [Sketchfab](https://sketchfab.com/3d-models/realistic-hd-date-palm-1378-f59f6acc24bd42e5a5d59fc0a5ec686b) | **CC BY 4.0** (attribution obligatoire), mention NoAI | Seul dattier gratuit et botaniquement juste trouvé | Environ 374 000 triangles : Nanite ou réduction par Blender, puis mesure |
| Packs de dattiers payants sur Fab (ex. « Realistic Palm Pack 3 », 54 dattiers de 5 000 à 7 500 triangles) | Fab | Fab Standard | Repli si le modèle gratuit ne tient pas le budget | **Achat seulement avec autorisation** |
| Electric Dreams | [Fab / Epic](https://dev.epicgames.com/documentation/unreal-engine/electric-dreams-environment-in-unreal-engine) | UE-Only | **Référence d'étude PCG** : un niveau PCG de 4 × 4 km en World Partition | Jungle (aucun asset réutilisable pour le Sahara) ; carte haut de gamme exigée |

### U7 — Première boucle jouable (camp)
| Ressource | Source | Licence | Usage | Remarque |
|---|---|---|---|---|
| Objets Megascans : poteries (collection Rustic Pottery), bois, cordes, tissus, paniers, pierres de foyer | Fab — Megascans | Fab Standard | Camp saharien sobre | Validation `historien` obligatoire (formes, matériaux du XIVe siècle) |
| Packs payants « Ancient Middle East Market », « Middle Eastern Town Gigapack » | Fab | Fab Standard | **Hors MVP 1** : possible réserve pour Tunis | Payants ; le Gigapack s'inspire de Bagdad vers 800, pas de Tunis au XIVe siècle : jamais une preuve d'authenticité |

## Règles d'admission (rappel)

- Rien n'est téléchargé ni acheté sans autorisation ; tout passe par `ressources-a-telecharger.md`.
- Toujours la **version 2K** des textures Megascans au plus (1K pour les petits objets), sauf mesure contraire ; Nanite activé pour les maillages scannés.
- Toute fonction **expérimentale** (Megaplants, PVE, Nanite Foliage, FSSS, Toon Shading) n'est adoptée qu'avec une solution de repli mesurée.
- Les projets d'exemple d'Epic sont des **références** : on y prend des animations, des matériaux ou des idées, jamais leurs Blueprints.
- Chaque ressource livrée entre dans `credits.md` avec sa licence exacte (CC BY 4.0 : attribution dans le jeu).
