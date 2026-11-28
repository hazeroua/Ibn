---
name: ressource-libre
description: Ajouter une texture, un modèle, une animation ou un son libre au jeu Unreal avec licence, manifeste, téléchargement vérifié, quarantaine, import par constructeur Python, budget mémoire et crédits.
---

# Ajouter une ressource libre

Lire `.claude/skills/ressource-libre/SKILL.md` pour la procédure complète.

- Préférer un téléchargement automatique CC0 (Poly Haven, Kenney, Freesound, BigSoundBank) à une adresse immuable, puis la génération par script Blender, puis seulement une ressource manuelle inscrite dans `Docs/ressources-a-telecharger.md` après autorisation.
- Déclarer la ressource dans `Jeu/Data/ressources.json` ; l'empreinte va dans `Jeu/Data/ressources.lock.json`.
- Toute archive passe par `Tools/inspecter-archive-3d.ps1` (à rétablir depuis le tag `archive-godot` avant le premier usage). Jamais de projet Unreal, plugin ou `.uasset` tiers ouvert dans le projet principal.
- Importer par constructeur Python avec des réglages écrits dans les données ; ne jamais importer à la main.
- Sources sous licence restrictive (QAL, Fab, achats) hors du dépôt public. Vérifier la mémoire vidéo, faire valider le style, ajouter la ressource à `Docs/credits.md`.
