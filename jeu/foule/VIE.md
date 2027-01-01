# Les heures de la rue

## Les cinq questions de conception

1. Où va le porteur qui quitte le puits avec son seau ?
2. La rue garde la trace de l’heure. Les étals se vident et les derniers passants gagnent les ruelles.
3. On peut suivre quelqu’un, le dépasser ou revenir plus tard sans rien perdre.
4. En regardant les charges et les gestes, on reconnaît le chemin de l’eau et le métier des boutiques.
5. Le calme à l’ombre succède à l’agitation du matin. L’écran reste libre.

## Ce qui a guidé le choix

- [Red Dead Redemption 2, description technique communautaire](https://github.com/Halen84/ScriptHookRDR2DotNet-V2/discussions/11) associe une action possible à un point de la carte. Ici, chaque poste porte sa boucle.
- [Assassin’s Creed Unity, compte rendu de la GDC](https://www.4gamer.net/games/251/G025157/20150313114/) sépare porteurs, marcheurs et groupes et recycle les figurants hors de vue. Les différences entre les quartiers de Mirage servent de repère visuel.
- [Hitman Absolution, présentation d’IO Interactive](https://media.gdcvault.com/gdceurope2012/Presentations/Programming/Kasper_Fauerby_Programming_CrowdsInHitman.pdf) superpose de petits gestes à la marche. Le squelette existant conserve ses appuis et la réaction aux chocs.
- [Kingdom Come et The Witcher 3, témoignages de développeurs sur l’illusion d’une vie indépendante](https://www.gamesradar.com/games/from-gta-to-the-witcher-devs-explain-what-the-next-generation-of-npcs-will-offer-us-and-how-they-got-here/) et l’étude 09 ont guidé le rythme collectif. Seule l’heure du lieu compte.

## Matières et prises

[Assassin’s Creed Origins](https://80.lv/articles/creating-the-world-of-assassins-creed-origins) part d’une bibliothèque de décors commune. [The Last of Us Part II](https://80.lv/articles/how-naughty-dog-created-the-immersive-world-of-the-last-of-us-part-ii) simplifie ses modèles à distance. Les charges reprennent ces deux principes.

Les jarres, le seau, les corbeilles, les branches et les fruits proviennent des mêmes relevés que les décors. Leurs coordonnées de texture et leurs normales sont conservées. La laine se plisse vers les liens, le cuir se resserre le long des coutures. Le modèle et ses deux versions simplifiées sont préparés hors jeu. Une charge utilise une surface avec la matière partagée du décor, sans ajouter de planche de textures. Le changement de détail est celui du moteur.

Pour refaire la bibliothèque après une modification des formes, lancer `node outils/godot.mjs script res://foule/outils/fabriquer_charges.gd`. Les sources des relevés doivent être disponibles à l’atelier uniquement. Le jeu lit `foule/donnees/charges.res`. La partie 4 du reportage contrôle la distance entre chaque repère de prise et les triangles de l’objet, y compris les deux mains du porteur de pain. Cette mesure complète la lecture des photos pour les doigts. Les onze repères de prise sont entre 1,7 et 14,9 mm de la surface. Les valeurs sont exprimées dans le repère du modèle.

En mode sans image, la partie 4 relit les indices des trois niveaux dans le moteur. Les dix charges ont chacune entre 2 172 et 5 260 triangles de près, 420 à 900 à moyenne distance et 96 à 324 au loin. La bibliothèque compressée pèse 1,22 Mo pour 24 objets, outils compris.

L’ouverture réserve toujours un groupe entier. La pose des personnes du groupe peut s’étaler sur plusieurs images. Sur le même essai de 39 personnes, le pic a baissé de 4,97 à 2,10 ms pour un plafond de 4 ms. Le temps processeur cumulé a été de 41,8 puis 39,8 ms. Le délai total après le signal de départ est passé de 306 à 362 ms. Chaque défaut des places est nommé sur la ligne de verdict. Une empreinte périmée signale une différence entre le décor et les places enregistrées.

## Deuxième passage

### Ce que vérifie chaque essai

- `essai_gestes` conserve les dix contrôles. Le suivi du cheval dépend de sa marche et de la position de l’enfant. Un enfant distrait ailleurs ne réserve plus cette possibilité pour toute la ville.
- `essai_contacts --bref` garde les deux passages le long de quarante personnes, puis dix silhouettes dont le porteur du panier, dans chacun des trois chocs. Les seuils de contact et d’appui restent les mêmes. `essai_liens --bref` vérifie le choc et la reprise de la marche. Le parcours de cinq minutes reste disponible sans option.
- `essai_village --bref` passe à 24 Hz pendant la prière du village. Le temps simulé reste le même. Les croisements à cheval gardent le pas habituel.
- `essai_foule --priere` suit aussi quatre trajets vers les rangs réels. La réservation sert à contrôler la place avant l’arrivée, sans créer de boîte de collision. Les corps restent solides. On dévie la vitesse vers le bord du rang, sans déplacer directement le joueur.
- `essai_vie` compare les gestes des voisins et les charges de tous les passants. Les outils de métier, le bâton et le gobelet ne sont pas des marchandises. Le calcul du travail repose sur un geste manuel en cours.

Le dernier passage des gestes donne dix contrôles réussis, avec 4,13 s et 2,04 m de suivi pour l’enfant. Les contacts et les liens passent en mode bref en 24 et 17 secondes. Le village passe en 58 secondes avec 13 personnes à 17 h, 4 à 20 h et 2 à 22 h.

### Diagnostic des places

À 45 m, le voile donne la même opacité de 0,16997 au mur, à l’habit et à la lanterne avant et après correction. La densité vaut 0,007 et passe à −0,007 pour les rais simples. Le contrôle utilise une formule en lumière linéaire et des témoins, pas des pixels lus. Les mesures du voile n’ont pas été assouplies.

Deux empreintes de décor étaient périmées, un point tombait dans un objet et la première assise fabriquait ses niveaux de détail pendant le peuplement. Sur le même essai, après recalcul des places, les six poses à froid coûtaient de 28 à 42 ms chacune pour la tenue et moins de 1 ms pour le geste. Après préparation de ces formes avec les autres corps, le pic du peuplement est passé de 43,29 à 2,06 ms. Le critère de 4 ms est conservé. Après la modification des données des fontaines, une nouvelle fabrication et un nouvel essai donnent 2,28 ms puis 2,22 ms et deux empreintes conformes. Ce coût initial est déplacé vers le chargement, pas supprimé.

### Prises de vues

Lancer `res://foule/outils/photos_vie.tscn` avec `VUES` défini, `--fixed-fps 5 --windowed --resolution 1280x720 --disable-vsync` puis `-- --partie=1`, 2, 3, 4 ou 5. Les six premières bandes suivent la qualité haute ou la qualité basse en OpenGL. Les portraits utilisent la qualité haute. La dernière planche vérifie le plumage en qualité basse. Les bandes se lisent de gauche à droite, rangée du haut puis rangée du bas. Les six instants se suivent de six secondes en six secondes.

- 1 · [Matin](.vues/vie-1.jpg) et [souk](.vues/vie-2.jpg)
- 2 · [Ruelle](.vues/vie-3.jpg) et [porte](.vues/vie-4.jpg)
- 3 · [Village](.vues/vie-5.jpg) et [soir](.vues/vie-6.jpg)
- 4 · [Charges](.vues/vie-7.jpg) et [mains](.vues/vie-8.jpg), sur fond neutre avec les vrais passants. Première rangée pour la jarre, le cabas, le fagot, le ballot et l’outre. Deuxième rangée pour le rouleau, le seau, le sac, le paquet et le pain.
- 5 · [Pigeons sur la place](.vues/vie-9.jpg) à 6, 15 et 40 m, à la même seconde. En haut, vue ordinaire. En bas, téléobjectif à distance inchangée pour voir les couleurs à la même échelle. Pour reproduire cette planche sous OpenGL, ajouter `--rendering-method gl_compatibility` avant le séparateur `--`. Le contrôle compare les pixels du dos des quatre pigeons. Sur les quatre, entre 6 et 40 m, le plus grand écart de luminance des pixels dans l’image est inférieur à 0,04 sur une échelle de 0 à 1.


### Résultats à 17 h et 20 h

| Lieu et heure | Observations | Immobiles % | Marche % | Charge % | Travail % | Regard % | Discussion % | Durée (s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| place 17 h | 1102 | 40,4 | 30,6 | 12,0 | 29,0 | 0,0 | 2,1 | 3,58 |
| souk 17 h | 983 | 44,4 | 28,7 | 9,4 | 27,1 | 0,0 | 8,6 | 2,93 |
| ruelle 17 h | 330 | 25,5 | 71,8 | 0,0 | 2,7 | 0,0 | 0,0 | 4,23 |
| maison 17 h | 483 | 24,8 | 58,2 | 20,3 | 17,0 | 0,0 | 2,9 | 4,83 |
| traverse 17 h | 204 | 26,5 | 56,4 | 0,5 | 17,2 | 0,0 | 0,0 | 2,91 |
| village 17 h | 363 | 33,9 | 55,9 | 12,4 | 10,2 | 0,0 | 0,0 | 6,72 |
| **17 h** | 3465 | 36,4 | 42,0 | 10,6 | 21,6 | 0,0 | 3,5 | 3,66 |
| place 20 h | 195 | 5,6 | 94,4 | 10,8 | 0,0 | 0,0 | 0,0 | 3,75 |
| souk 20 h | 227 | 9,3 | 90,7 | 11,5 | 0,0 | 0,0 | 0,0 | 3,55 |
| ruelle 20 h | 121 | 15,7 | 84,3 | 5,0 | 0,0 | 0,0 | 0,0 | 2,09 |
| maison 20 h | 69 | 1,4 | 98,6 | 21,7 | 0,0 | 0,0 | 0,0 | 5,75 |
| traverse 20 h | 64 | 25,0 | 75,0 | 7,8 | 0,0 | 0,0 | 0,0 | 2,13 |
| village 20 h | 80 | 32,5 | 42,5 | 0,0 | 25,0 | 0,0 | 0,0 | 4,00 |
| **20 h** | 756 | 12,4 | 84,9 | 9,7 | 2,6 | 0,0 | 0,0 | 3,20 |

Sur 4 221 observations, le pic instantané des charges atteint 25 % des figurants présents, arrêts compris. Aucun voisin dans les 15 m avec la même charge. Aucun geste identique simultané détecté. Les 79 appels et 105 747 triangles au maximum concernent les corps. Les accessoires sont en plus et projettent une ombre de près. Les textures partagées occupent toujours 3 145 968 octets. Le pas de foule médian prend 3,81 ms à 17 h et 1,46 ms à 20 h, soit 2,01 ms pour la série entière.

La prière a réuni 10 appelés sur 10 et 64 personnes dans la salle. Aucun changement de figurant à vue parmi les 441 entrées et sorties contrôlées. Les quatre trajets vers les rangs ont abouti sans traversée et sans arrêt.

## Lecture des mesures

Chaque ligne regroupe quarante observations à une demi-seconde d’intervalle, à moins de 22 m du point indiqué. L’heure est fixe et la prière exclue. Le héros reste sur place. Un regard est une cible explicite à moins de 40 cm de son visage. Cette mesure ne teste donc pas le bref regard au croisement.

Un déplacement de plus de 11 cm sur une demi-seconde compte comme marche. Une charge est une marchandise visible en marche. Le travail correspond à un geste manuel en cours. Les personnes immobiles sans geste de travail incluent les pauses, les clients et les personnes assises. La durée moyenne d’une activité est limitée par les 20 s d’observation et les entrées et sorties du rayon. Le bilan pondère chaque observation de personne à égalité.

Les triangles et appels sont les pics estimés par le gestionnaire de niveaux de détail des corps, héros compris, hors ombres. Les textures comptées sont les planches partagées de tissages et de sillons. Lors de ces premières mesures, les accessoires utilisaient des couleurs de sommets. Le temps processeur est celui du pas de foule mesuré sans rendu. Les autres travaux sur la machine peuvent le faire varier.

## Essais

- `node outils/godot.mjs lancer res://foule/outils/essai_vie.tscn 120` parcourt les six lieux. L’option `--saboter` impose le même arrêt et le même geste aux voisins pour vérifier l’échec.
- `--heure=9`, `--heure=13`, `--heure=17` et `--heure=20` donnent le relevé long, à lancer séparément. `--mesures` réunit les quatre heures dans une seule session si le délai du lanceur le permet.

## Premier passage, avant → après

| Lieu et heure | Observations | Immobiles % | Marche % | Charge % | Travail % | Regard % | Discussion % | Durée (s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| place 9 h | 1466 → 1091 | 88,2 → 61,7 | 7,4 → 23,6 | 0,0 → 19,2 | 4,4 → 14,8 | 0,0 → 0,2 | 45,2 → 1,8 | 9,16 → 4,62 |
| souk 9 h | 976 → 959 | 85,7 → 58,3 | 7,7 → 29,2 | 0,0 → 28,6 | 6,7 → 12,5 | 0,0 → 0,0 | 40,0 → 11,1 | 6,78 → 4,52 |
| ruelle 9 h | 367 → 329 | 92,9 → 26,4 | 7,1 → 71,4 | 0,0 → 57,4 | 0,0 → 2,1 | 0,0 → 0,0 | 77,7 → 0,0 | 7,98 → 4,33 |
| maison 9 h | 629 → 469 | 80,1 → 42,6 | 16,5 → 47,5 | 0,0 → 35,8 | 3,3 → 9,8 | 0,0 → 0,0 | 49,3 → 2,8 | 8,74 → 5,72 |
| traverse 9 h | 123 → 282 | 86,2 → 29,8 | 5,7 → 67,7 | 0,0 → 67,7 | 8,1 → 2,5 | 0,0 → 0,0 | 60,2 → 0,0 | 5,59 → 3,44 |
| village 9 h | 363 → 363 | 54,8 → 37,5 | 29,8 → 56,5 | 18,7 → 33,6 | 15,4 → 6,1 | 0,0 → 0,0 | 19,8 → 0,0 | 6,05 → 8,25 |
| **9 h** | 3924 → 3493 | 83,6 → 49,8 | 10,9 → 39,8 | 1,7 → 33,0 | 5,5 → 10,4 | 0,0 → 0,1 | 45,7 → 4,0 | 7,79 → 4,77 |
| place 13 h | 1413 → 769 | 89,5 → 63,2 | 7,3 → 26,5 | 0,0 → 18,6 | 3,3 → 10,3 | 0,0 → 0,0 | 46,8 → 0,1 | 9,30 → 4,58 |
| souk 13 h | 981 → 688 | 81,9 → 54,9 | 10,8 → 35,2 | 0,0 → 27,2 | 7,3 → 9,9 | 0,0 → 0,0 | 37,9 → 6,5 | 6,06 → 3,82 |
| ruelle 13 h | 359 → 272 | 95,3 → 34,2 | 4,7 → 62,9 | 0,0 → 48,2 | 0,0 → 2,9 | 0,0 → 0,0 | 78,0 → 0,0 | 9,97 → 3,40 |
| maison 13 h | 640 → 412 | 74,8 → 38,6 | 21,9 → 51,5 | 0,0 → 31,6 | 3,3 → 10,0 | 0,0 → 0,0 | 44,4 → 1,7 | 9,41 → 6,06 |
| traverse 13 h | 120 → 186 | 98,3 → 31,2 | 0,0 → 54,3 | 0,0 → 38,7 | 1,7 → 14,5 | 0,0 → 0,0 | 78,3 → 0,0 | 10,00 → 3,44 |
| village 13 h | 141 → 150 | 82,3 → 60,0 | 17,7 → 34,0 | 0,0 → 18,0 | 0,0 → 6,0 | 0,0 → 0,0 | 61,7 → 0,0 | 10,07 → 4,69 |
| **13 h** | 3654 → 2477 | 85,4 → 51,0 | 10,7 → 39,6 | 0,0 → 27,9 | 3,9 → 9,4 | 0,0 → 0,0 | 48,7 → 2,1 | 8,23 → 4,26 |
| **Ensemble** | 7578 → 5970 | 84,5 → 50,3 | 10,8 → 39,7 | 0,9 → 30,9 | 4,7 → 10,0 | 0,0 → 0,0 | 47,1 → 3,2 | 7,99 → 4,54 |

Triangles au maximum 123 416 → 96110. Appels de dessin 83 → 74. Textures partagées 3 145 968 octets avant et après. Les médianes de temps CPU en µs par heure sont 3615, 4695 → 3160, 3059. Leur moyenne passe de 4,16 à 3,11 ms.

Les relevés de 9 h et 13 h précèdent le retrait du délai de conversation entre deux gestes de métier.

## Mesures initiales de fin de journée

| Lieu et heure | Observations | Immobiles % | Marche % | Charge % | Travail % | Regard % | Discussion % | Durée (s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| place 17 h | 1522 | 86,1 | 10,0 | 0,0 | 3,9 | 0,0 | 46,3 | 9,17 |
| souk 17 h | 962 | 83,1 | 9,0 | 0,0 | 7,9 | 0,0 | 37,7 | 6,59 |
| ruelle 17 h | 357 | 95,2 | 4,8 | 0,0 | 0,0 | 0,0 | 78,4 | 12,75 |
| maison 17 h | 600 | 81,2 | 16,3 | 0,0 | 2,5 | 0,0 | 49,8 | 10,34 |
| traverse 17 h | 120 | 88,3 | 5,0 | 0,0 | 6,7 | 0,0 | 61,7 | 8,57 |
| village 17 h | 366 | 56,3 | 29,5 | 18,6 | 14,2 | 0,0 | 20,8 | 7,96 |
| **17 h** | 3927 | 82,7 | 11,9 | 1,7 | 5,3 | 0,0 | 45,8 | 8,57 |
| place 20 h | 854 | 80,4 | 18,5 | 0,0 | 1,1 | 0,0 | 58,0 | 10,17 |
| souk 20 h | 520 | 67,7 | 31,5 | 1,0 | 0,8 | 0,0 | 58,7 | 7,43 |
| ruelle 20 h | 375 | 89,3 | 10,7 | 2,1 | 0,0 | 0,0 | 74,7 | 9,38 |
| maison 20 h | 539 | 77,2 | 22,8 | 0,0 | 0,0 | 0,0 | 49,9 | 10,78 |
| traverse 20 h | 72 | 100,0 | 0,0 | 0,0 | 0,0 | 0,0 | 100,0 | 6,00 |
| village 20 h | 80 | 100,0 | 0,0 | 0,0 | 0,0 | 0,0 | 0,0 | 20,00 |
| **20 h** | 2440 | 79,6 | 19,9 | 0,5 | 0,5 | 0,0 | 58,2 | 9,38 |

## Limites de la vérification

Les six premières vues ont été faites en OpenGL de compatibilité. Le rendu diffère de la qualité haute, en particulier dans les ombres et la brume. La prise groupée a enregistré les quatre premières bandes en 128,3 s et la cinquième en 138 s. La première paire inclut la compilation des matériaux. Le délai des parties 1 et 2 séparées reste à confirmer. Les photos de détail ont depuis été refaites sous Vulkan en 15,6 s et la planche des pigeons sous OpenGL en 32,4 s. Sur cette machine, le chargement de la ville sous Vulkan dépasse 110 s. Un contrôle séparé sous Vulkan, avec les modules de lumière et de faune seuls, a vérifié la couleur de huit pigeons aux mêmes distances. Quelques doigts s’enfoncent dans les anses, surtout au cabas.

Le passage à pied a buté contre un passant. Le nouvel écart après un contact prolongé laisse au choc initial son mouvement. Sur la reprise, seul un mur bloque le parcours, avec un prochain point de navigation à 1,2 m et 1,1 m plus haut. La balade complète avait obtenu 19 contrôles sur 20.

Le porteur abaisse sa charge en se penchant sans la lâcher au sol. Le filet et la conduite de l’âne restent hors de cette série. Les objets des gestes utilisent les mains du squelette. Les bandes ne permettent pas de vérifier chaque contact des doigts.
