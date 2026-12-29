---
name: ressource-libre
description: Ajoute une ressource graphique ou sonore libre (Poly Haven, Quaternius, Kenney, Freesound et BigSoundBank CC0) au jeu Unreal - manifeste Jeu/Data/ressources.json, téléchargement vérifié par empreinte, préparation Blender éventuelle, import par constructeur Python, crédits. À utiliser dès qu'une tâche a besoin d'une texture, d'un modèle, d'une animation ou d'un son.
---
# Ajouter une ressource libre

## Ordre de préférence
1. **Téléchargement automatique** (aucune action du porteur du projet) : Poly Haven par son API, puis autres sources CC0 téléchargeables par script à une adresse immuable.
2. **Génération par script** : Blender en ligne de commande (`--background --factory-startup --disable-autoexec`), script versionné dans `Jeu/Outils/blender/`.
3. **Téléchargement manuel** (dernier recours, ressource derrière un compte : Fab, Quixel Megascans, itch.io, achat) : l'ajouter à `Docs/ressources-a-telecharger.md` (nom, lien, licence, raison, dossier de destination), **attendre l'autorisation**, puis son dépôt dans `Import/`.

## Import dans `Jeu/`
- Déclarer la ressource dans `Jeu/Data/ressources.json` (source, page, licence, adresses https). `valider.bat` la télécharge dans `Jeu/Ressources/<clé>/` et enregistre son empreinte SHA-256 dans `Jeu/Data/ressources.lock.json` au premier téléchargement : relire le fichier (Read pour une image) avant de committer le verrou.
- Toute archive passe d'abord par la quarantaine (`Tools/inspecter-archive-3d.ps1` (à rétablir depuis le tag `archive-godot` avant le premier usage), `Docs/quarantaine-archives-3d.md`). Un projet Unreal, un plugin ou un `.uasset` fourni par un tiers n'est **jamais** ouvert dans le projet principal.
- L'importer par un constructeur Python (`unreal.AssetImportTask`, réglages d'import écrits dans les données : échelle, axes, collisions, LOD, compression des textures, groupe de textures), jamais à la main.
- Les fichiers sources téléchargés restent non versionnés si le manifeste, la licence, l'empreinte et les réglages d'import permettent de les reproduire. Les sources sous licence restrictive (QAL, Fab, achats) ne vont jamais dans le dépôt public, même en Git LFS.

## Règles
- **Licence** : CC0 ou licence qui autorise un usage commercial dans un jeu Unreal ; la noter dans le manifeste. Pour Quaternius, appliquer `Docs/licences/quaternius.md`.
- **Budget** : vérifier la mémoire vidéo dans le rapport après l'ajout ; une texture 2K coûte environ quatre fois une 1K ; 2K au plus sauf justification mesurée.
- **Style** : faire valider l'apparence par l'agent `directeur-artistique` (capture à l'appui) ; pour un objet, une plante ou un vêtement, par l'agent `historien`.
- Un plugin tiers (code) n'est pas une ressource : il va dans `Tools/versions.json` avec version, adresse et empreinte SHA-256, après accord du porteur du projet.
- Toute ressource livrée avec le jeu est ajoutée à `Docs/credits.md`, avec l'attribution exigée par sa licence.
