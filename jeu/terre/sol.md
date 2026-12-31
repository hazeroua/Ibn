# Sol de la campagne

## Comparaison avec Three.js

| Poste | Référence dans src | Ancien sol Godot | Rendu dans jeu/terre |
|---|---|---|---|
| Photos | coeur/matieres.js | WebP de terre et de sable séparés, couleur plafonnée à l’import | Planches de la ville partagées via Ambiance. Décodage de la couleur par 4 × RVB², occlusion en alpha, normales et rugosité dans la seconde planche. |
| Échelles | coeur/sol_nuanceur.js | Terre à 2 et 8,7 m | Terre craquelée à 2,7 m et cailloutis à 2,1 m, fondu de 70 à 220 m. Cailloutis déformé à 17 m au loin. |
| Mélanges | coeur/textures.js et coeur/sol_nuanceur.js | Deux bruits indépendants, contraste de 0,38 et 0,18 | Bruit de Three.js aux fréquences 0,0061, 0,037 et 0,21 par mètre. Les échelles se déforment successivement. Contrastes de 1,3 et 1,2 puis influence de 0,42 pour la grande photo. |
| Couleurs | coeur/sol.js, teinterSol | Paille et ocre dominants, piste orange | Paille, ocre, terre brune et prairie selon le milieu. Plus de brun dans les terres cultivées, de vert sur les berges et de gris dans le calcaire. Contraste des ornières réduit. |
| Normales | coeur/sol_nuanceur.js et monde/sol_dehors.js | Une seule normale de terre, facteur de 0,75 au plus | Deux normales, dont celle du gravier réorientée avec ses UV. Facteur de 1,8 sur le grand terrain et de 1,25 sous le relief fin, auquel s’ajoute la pente des mottes. |
| Mottes et petites pierres | monde/sol_pierres.js et monde/sol_dehors.js | Cailloux en volume sur la grille des sillons | Même grille et mêmes cailloux, complétés par la carte de 5 m à 2 048 pixels. Trois tailles de pierres semi-enfouies, fentes, parallaxe de 5,5 cm à 7 puis 5 pas, ombre à 5 pas. Parallaxe fondue entre 4,5 et 7,5 m, grain et relief jusqu’à 45 m. |
| Chaume | monde/sol_micro_dehors.js et coeur/prairie.js | Crêtes en géométrie à 0,62 m et tiges alignées | Pas et phase conservés. Bandes de moisson, fibres longitudinales, pailles couchées et brindilles filtrées. Le sol, les tiges et les cailloux partagent petit_relief. |
| Pentes | regions/ifriqiya/relief.js et coeur/sol_nuanceur.js | Une projection de 5 m et un matériau uni à l’horizon | Deux projections obliques de calcaire, creux et maquis partagés entre djebel et horizon. Le relief reste aligné sur la collision. |

## Régénération

Les modifications de relief demandent les outils Godot dans l’ordre `fabriquer_relief`, `fabriquer_bords`, `fabriquer_semis`, `fabriquer_lieux`, `fabriquer_navigation`.
Le motif des mottes est indépendant du relief. Pour le refaire depuis la racine du projet, lancer `node jeu/terre/outils/mottes.mjs` puis `node outils/godot.mjs script res://terre/outils/mottes.gd`.
