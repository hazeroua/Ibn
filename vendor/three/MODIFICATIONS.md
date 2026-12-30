# Three.js r188 : ce qui a été changé pour le jeu

À refaire si l'on met la bibliothèque à jour. Chaque endroit porte un commentaire `IBN`.

## `three.module.js` : expressions des visages (`WebGLMorphtargets` et `morphtarget_pars_vertex`)
- **Avant** : l'image des expressions gardait une ligne pour chaque sommet du corps.
- **Maintenant** : seulement la plage de sommets qui bouge (environ 700 sur 5 000). Hors de cette plage, le nuanceur répond zéro.
- `morphTargetsTextureSize` porte donc (premier sommet, nombre de sommets) ; la vraie taille est lue par `textureSize`.
- **Pourquoi** : chaque habitant proche a son propre visage, et l'image était le plus gros morceau de sa mémoire.
- **Pourquoi ici et pas dans `src`** : cette image est fabriquée dans une fonction interne, qu'on ne peut pas remplacer du dehors.
- **Sans cette modification**, le jeu marche pareil, avec plus de mémoire. Rien dans `src` n'en dépend.
