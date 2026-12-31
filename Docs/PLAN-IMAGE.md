# Retrouver dans Godot l'image de la version Three.js

Écrit le 31 décembre 2026, après la première vidéo de jeu de l'auteur (28 secondes). Planche : `Docs/comparaison-godot-threejs.jpg`.
La cible est la version Three.js (branche `reboot/premier-jeu-web`). L'auteur, le 31 décembre : « le mood était parfait sur la version Three.js ».

**Règle : on reprend de Three.js tout ce qui se voit** (formes, matières, lumière, couleurs, habits, places des objets). Godot ne garde que ce que son moteur fait mieux : physique, déplacements, chemins, ombres, allègement au loin, animation, son.

## Pourquoi c'est raté
1. **La ville, les objets et les gens ont été refaits de zéro** au lieu de reprendre ce qui plaisait déjà.
2. **Personne n'a regardé l'image** : les essais comptaient des triangles et des collisions, jamais la beauté.

## Ce que montre la vidéo

| | Godot | Three.js |
|---|---|---|
| Murs | plats, neufs, gris ; aplat orange près de la porte | enduit usé, taches, angles abîmés |
| Lumière | froide et molle | soleil chaud, vraie ombre |
| Chaleur (rouge / bleu, en rue) | 1,03 à 1,27 | 1,29 |
| Zones les plus claires, en rue (sur 255) | 119 à 146 | 135 à 220 |
| Détail dans les champs | 2,7 | 10,4 |
| Rues | vides : ni jarre, ni panier, ni étal | jarres, sacs, plantes, étoffes, étals |
| Gens | six ou sept en 28 s | des groupes partout |
| Habits | cape en feuille de plastique, trouée ; épaule ouverte ; jambes en collant | étoffe lourde, plis, trame |
| Champs | pelouse vert vif, pistes larges, arbres rares | sillons, chaume, oliviers |

Bugs visibles : morceaux de pierre suspendus près de la porte, pierre des arches grossière et étirée sous la voûte, herbe au pied des portes, trous blancs dans la cape, bancs en blocs blancs.
Pas montré : souk, Zitouna, Barq, prière, nuit. La vidéo est enregistrée à 30 images par seconde : elle ne dit pas la vraie fluidité.

## Ce qui rend le plan possible
Essai fait : le code Three.js de Tunis se lance hors du navigateur et fabrique la ville entière (2,9 millions de triangles, 439 maillages). On peut l'exporter vers Godot. Le sol, les gens et les matières n'ont pas encore été essayés.

## Règle de travail
Rien n'est « fait » sans une image prise dans Godot, posée à côté de la même vue Three.js. Huit vues fixes : ruelle, place, souk, porte, Zitouna, champs, visage de près, Barq. Les essais sans image restent, en plus.

## Les étapes

**Au 31 décembre 2026.** Étapes 2, 3, 4 et 7 écrites et passées aux essais sans fenêtre, mais personne n'a encore vu l'image : elles ne sont pas « finies ».
Restent l'étape 1 (les vues côte à côte, il faut ouvrir le jeu), puis 5, 6 et 8. Manquent aussi le lierre et les câpriers des murs.

1. **Voir.** Un outil prend les huit vues dans Godot et les met à côté de la cible, avec chaleur, contraste et détail mesurés. *Fini quand* la planche sort en une commande.
2. **La ville.** Exporter murs, portes, souk, mosquée et place, puis remplacer `jeu/ville`. Récrire pour Godot les matières usées. Rebrancher collisions, chemins des gens et lampes. *Fini quand* rue et porte ressemblent à la cible, sans pierre en l'air, et que l'essai des trajets passe.
3. **La lumière.** Soleil chaud, ombres franches, blancs qui éclatent, gris bleuté enlevé. Mêmes réglages que Three.js, sans couleur ajoutée. *Fini quand* les mesures de chaque vue sont proches de la cible.
4. **Les objets.** Reprendre jarres, paniers, étals, étoffes et plantes, à leurs places d'origine. *Fini quand* aucune rue n'est nue.
5. **Les gens.** Reprendre corps, visages, habits et coiffes ; garder la marche au sol et l'absence de sosies. *Fini quand* cape, épaules et mains tiennent de près, à l'arrêt et en marche.
6. **Les champs.** Sillons, chaume, oliviers, aqueduc ; pistes étroites. *Fini quand* la vue des champs ressemble à la cible.
7. **La vie au départ.** Commencer près de la place, avec du monde, des étals et Barq en vue.
8. **La fluidité.** Mesurer sur l'ordinateur de l'auteur ; alléger au loin sans que ça se voie. *Fini quand* il y a au moins 30 images par seconde en « Belle ».

Première version à montrer : après l'étape 3, en images, avant d'aller plus loin.

## Ce qu'on garde de Godot
Déplacements du héros et de Barq, menu, réglages, sons, heure, prière et tous les essais.

## Risques
- La ville Three.js est lourde et ramait dans le navigateur. Godot allège mieux au loin, mais ce n'est pas encore mesuré.
- Les matières ne s'exportent pas : il faut les récrire. C'est la partie la plus incertaine.
- Les défauts de la version Three.js (ombres qui bougent, membres mal joints) ne doivent pas revenir avec elle.
