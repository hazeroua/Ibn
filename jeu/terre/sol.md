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

Les modifications de relief demandent les outils Godot dans l’ordre `fabriquer_relief`, `fabriquer_bords`, `fabriquer_semis`, `fabriquer_lieux`, `fabriquer_camp`, `fabriquer_navigation`.
Le motif des mottes est indépendant du relief. Pour le refaire depuis la racine du projet, lancer `node jeu/terre/outils/mottes.mjs` puis `node outils/godot.mjs script res://terre/outils/mottes.gd`.

## Prairies et pâtures

Le camp est à l’ouest de la route de l’oasis en (620, 936). Les moutons broutent entre les tentes et la piste en (641, 940). Le second troupeau se trouve au sud du débouché de la piste du lac en (397, 96). La repousse de `couvert.gdshaderinc` passe de 23 % de la hauteur normale à la pleine hauteur entre 7,5 et 14 m autour de chaque groupe.

Le sol partage le masque et la palette des graminées. Les cultures gardent leurs rangs. En qualité Belle, avant les trouées, on compte 40 brins en relief et 384 tiges sur éventails par mètre carré. Une gerbe croisée moyenne fait 80 cm de large. Les brins s’effacent au plus tard à 6,4 m, les gerbes croisées à 17 m et les gerbes simples à 58 m. Chaque pied commence son fondu à une distance différente. La qualité Légère garde deux quarts de tour opposés par carreau et porte à 36 m. Le sol reprend progressivement la couleur de la nappe.

L’ancien éclairage ajoutait à la projection du soleil une transmission indépendante de cette projection. Sur terrain plat à 17 h, à la pointe d’une gerbe, regard horizontal vers le soleil, le coefficient vert passait de 0,217 à 0,961. À 9 h 30 dans les mêmes conditions, il passait de 0,667 à 1,038. Même dos au soleil le terme constant ajoutait 0,072. Les trois lots partagent désormais la normale du pré et la diffusion de Lambert. Le masque R8 filtre uniquement la silhouette. Le voile atmosphérique reste celui du sol.

Les trois poses des animaux proviennent des squelettes de `src/personnages/animaux.js` et `campagne_betes.js`. Le jeu interpole les poses par sommet, avec une phase propre à chaque animal. Les lots restent à leur pâture. Pour refaire `estive.res`, lancer `node jeu/terre/outils/estive.mjs` puis `node outils/godot.mjs script res://terre/outils/estive.gd`. Le fichier intermédiaire `outils/estive.bin` peut ensuite être supprimé.

## Contrôle sans fenêtre

`node outils/godot.mjs lancer res://terre/outils/essai_prairie.tscn 10` parcourt sept vues. Le banc compte les triangles et les lots de `Terre.compter` tous les 30° et mesure le suivi de caméra pendant 120 pas de 10 cm par vue. Il indique les appels de la vue qui demande le plus de triangles. Le temps processeur est la médiane des sept médianes de suivi, hors physique, animation du berger et rendu. Les nombres de lots estiment les soumissions, sans compter les passes internes du moteur. Les ombres des animaux et du camp comptent une fois en plus à courte distance.

L’essai contrôle aussi les lignes de vue vers les troupeaux depuis les deux points de référence et les pistes. Il lit les poses fournies aux lots, car sans rendu le moteur renvoie des transformations identiques à la relecture. Le calcul de couleur reprend les expressions de teinte et de lumière de `tapis.gdshader`. Il compare les trois lots tous les mètres de 5 à 150 m, même hors portée, à 7, 10, 13, 17, 18 et 22 h. Il sépare la lumière réfléchie de celle de l’air, avant exposition et effets d’écran.

Les textures propres au terrain représentent environ 103,2 Mio avec leurs niveaux réduits, contre 103,3 auparavant. Le masque des gerbes de 256 × 256 passe de RG8 à R8 et économise 87 381 octets. Les photos communes, les matières des passants et les tampons de rendu sont exclus. Les pâtures, les toiles et le pelage réutilisent ces ressources.
