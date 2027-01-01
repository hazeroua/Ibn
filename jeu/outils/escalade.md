# Sortir d’un creux sur les toits

## La photo

Le saut seul culmine à 16,848 m en partant de 15,760 m. Il manque 44,2 cm pour le parapet à 17,290 m. L’ancien signet à 17,08 m était accepté à moins de 24 cm de la couche supérieure du plan. La capsule pouvait encore tenir de biais sur le rebord alors que la verticale sous son centre rencontrait déjà le fond.

Avant modification, une pression continue vers le fond reproduisait la chute. En 16 secondes, trois déclenchements du secours ont renvoyé le personnage sur la lèvre, vers 17,13 m. Il retombait aussitôt. Dans une poche plus longue, une seule des douze directions dégagées suffisait à empêcher le déclenchement.

**Pourquoi le relevé annonçait zéro.** Le calcul de retour travaille sur une grille de 20 cm, après avoir élargi les obstacles de 30 cm. Dans ce coin il reste environ 9 × 11 cm aux axes de la capsule, entre deux centres de cases. Aucun point de départ au fond n’est retenu. À l’emplacement mesuré, le plan renvoie 18,44 m pour un appui réel à 15,76 m. Le contrôle historique ne compte que les zones reconnues accessibles depuis la rue, et ne conserve pour la reprise que les couches extrêmes. Le calcul du saut utilise encore 5,4 m/s et 14 m/s². Son sommet théorique approche 1,04 m et le saut actuel atteint 1,087 m à 60 Hz. Aucun des deux ne suffit ici. La géométrie seule reproduit le défaut, sans avoir à supposer une carte périmée ni un nouvel objet.

## Le geste

[Techland, Dying Light](https://outpost.dyinglightgame.com/news/dev-blog-11/?lang=en) et [l’entretien avec le concepteur du déplacement](https://gdconf.com/article/speaker-q-a-dying-light-dev-bartosz-kulon-on-making-first-person-movement-feel-good/) décrivent la détection dans le décor et la tolérance au moment de la commande. [Naughty Dog, Uncharted 4](https://www.naughtydog.com/blog/uncharted_4_climbing_legacy_of_thieves_collection_pc) détaille les appuis des pieds et le placement des mains.

Une seule méthode sert au saut volontaire, à la poussée et au rattrapage. On cherche la face, puis le dessus, les deux prises et l’espace pour la capsule jusqu’à la réception. Le dernier sol limite la hauteur à 2,21 m, même après un saut. Une pression de face de 0,18 s suffit. Il faut relâcher la direction ou redemander un saut avant une autre montée. La pose fait suivre le bassin, les coudes et les genoux dans le repère du bord. Le tissu se relève sur le genou qui passe en premier. La caméra reste pilotable.

- Dans le creux, se tourner vers le parapet bas et avancer. La montée dure 1,17 s. Sur le grand rebord de 2,14 m, elle dure 1,43 s.
- Si l’on tourne en rond dans une petite zone, six secondes d’efforts lancent le contrôle des sorties. Il explore aussi les coudes et les marches. Le fondu de 0,44 s conserve le dernier appui vérifié, ou ramène à la rue s’il a disparu. Le contrôle se suspend près des passants et des bêtes.
- La commande **Revenir à la rue** ramène à pied et pose Barq à proximité si l’on était en selle. Le signet est revérifié après chargement du décor. Le signet signalé est replacé sur un appui à 3,35 m environ, à la hauteur de 16,54 m.

## Vérification

`node outils/godot.mjs lancer res://outils/creux.tscn 90 --liste` actualise [la liste pour la ville](preuves/creux_a_combler.csv). Les coordonnées du témoin sont dans [sa fiche d’essai](temoin_creux.json). Les limites et le relief viennent du lieu chargé. Aucun point d’escalade n’est placé à la main.

Le générateur explore tous les étages sur une grille de 16 cm, même ceux que le calcul depuis la rue ignore. Les rencontres des faces et des cylindres décalés du rayon de la capsule fournissent les petits angles entre les mailles. Les rampes et socles convexes sont présents lors de l’essai physique. Ce sont les volumes verticaux et la carte de hauteurs qui donnent les départs. Le balayage est discret et ne garantit pas chaque position possible dans le monde continu.

Le pilote lâche le héros, demande le saut, avance, change de cap puis cherche une issue plus éloignée. Il appelle la marche et le secours du jeu à 60 Hz, sans avancer le décor entre ces pas. Un départ réussit sur un autre appui à plus de 42,5 cm de dénivelé, au-delà de 5,27 m en plan ou après une reprise effective au sol. Un échec à 900 pas fait échouer la scène. La durée maximale et les sorties assistées sont comptées séparément.

### Dernier passage sur la ville chargée

La géométrie a changé pendant les essais, de 19 754 à 20 447 volumes verticaux. Le décompte de la dernière passe remplace les précédents. Le terrain extérieur est chargé lui aussi pour vérifier les sorties au-delà des murs. Les 5 333 volumes convexes, dont les rampes, sont soumis à la physique.

| Mesure | Résultat |
|---|---|
| Appuis examinés | 4 361 153 |
| Départs | 1 831, dont 1 307 zones et 524 petits angles |
| Franchissements | 1 178 escalades, 574 sauts, 4 trajets à pied |
| Retours automatiques | 75, à examiner pour comblement, plus le témoin signalé séparément |
| Échecs | 0 |
| Plus long trajet simulé | 8,82 s sur 15 |
| Calcul sans fenêtre | 19,11 s du début du chargement au verdict, hors attente du moteur |
| Retour dans le coin de la photo en poussant du mauvais côté | Début du fondu au pas 360 sur 60 pas/s |
| Autre signet, enregistré au fond | Repris à 81,75 / 16,54 / 69,24 |

**Images vérifiées.** [Dix instants sur 2,14 m](preuves/escalade.jpg), [sortie du coin de la photo](preuves/creux.jpg) et [détail](preuves/sortie.jpg). Captures Godot hors écran avec une caméra témoin fixe. Les images 3 à 5 montrent la prise, les images 6 à 9 le passage et la reprise de poids. À l’angle, l’appui visible se trouve tout près de l’extrémité du parapet. Il subsiste un contact entre la cape et le bas de la robe pendant le passage de la jambe. Les repères des paumes et des pointes restent à moins d’un millimètre des cibles pendant les fenêtres d’appui mesurées. C’est une mesure des os corrigés, sans contrôle de chaque sommet du tissu.

**Coût du geste.** Sur le héros proche observé, la peau utilise 6 757 triangles et le vêtement 5 152. Même géométrie avant et après, soit 11 909 → 11 909 triangles et environ 2 → 2 appels de dessin par passe couleur. Les planches de tissus et reliefs communes restent estimées à 3,00 → 3,00 Mio. Aucune texture ajoutée au jeu. Les preuves sont exclues de l’import. La médiane de l’animation seule, sans puis avec le geste, passe de 35,68 à 37,03 µs par pas, sur 31 lots de 120 par état, après six lots de chauffe. Un autre passage donnait 47,88 et 47,43 µs. Ces mesures n’incluent ni les sondes de physique ni le rendu et ne permettent pas de conclure sur la fréquence d’affichage.

**Autres essais.** Les 22 contrôles de pièges comprennent une reprise après 86 cm de chute, les rebords de 62 cm et de 2,20 m, le refus à 2,32 m, le plafond, le passant et l’impasse coudée. Dans un piège de trois mètres, le héros a parcouru 7,16 m en revenant sur ses pas. Le secours s’est déclenché à six secondes. Dans une impasse avec une sortie derrière un coude, aucun retour forcé. Le contrôle historique du secours, avec un fichier d’essai isolé, valide aussi les sauts répétés, le signet et le retour. Deux erreurs des découpes de fontaines sont apparues pendant une réimportation de la ville, puis ont disparu à la passe suivante. Le moteur signale séparément l’accès au magasin de certificats dans cet environnement.

**Pieds et sabots.** Les appuis du héros passent à l’arrêt, en marche, en course et en virage. L’ancien essai général ne donne pas un verdict vert sur les sabots. Sur les scripts d’avant le changement, deux des trois mesures échouaient déjà. Sur les scripts actuels, deux ou trois échouent selon l’exécution. Le premier relevé appelé « trot » commence ici à 0,13 m/s, juste après la mise en selle. La hauteur de l’os inclut aussi le passage au ras du sol. En observant le même essai à 30 images/s, 22 des 155 paires d’images retenues à la première allure, 12 sur 113 au galop et 16 sur 87 en virage comprennent un instant hors appui. Aux 18, 19 et 24 contacts réels de la pince sur ces trois séquences, son déplacement maximal mesuré est de 0,482 mm, 0,004 mm et 0,004 mm. Le diagnostic `res://outils/observer_pieds.tscn` reprend l’essai général et son verdict en ajoutant ces mesures. Aucun seuil n’a changé. Dernier passage de `pieds` à 30 images/s, cinq réussites et trois échecs sur les sabots.

La balade se termine avec zéro défaut. L’essai propre à Barq valide 52 contrôles sur 52. Le vérificateur de ressources lancé directement sans fenêtre a chargé 1 050 fichiers sans erreur. Au-delà de ce verdict, le moteur a signalé à la fermeture 15 instances et 8 ressources internes non libérées, ainsi que l’erreur du magasin de certificats au démarrage. La réimportation globale ne fait pas partie de cette vérification.

**Limites de lieu.** La ville utilise encore sa propre constante de hauteur pour sa carte de sol. Les seuils de ralentissement et de bord du terrain sont dans le module de terrain. Le nouveau code du jeu n’ajoute ni limite ni position de ville.

## Cinq questions de conception

1. Que voit-on depuis la terrasse au-delà du muret ?
2. Le signet garde le dernier appui sûr. Les habitants n’en gardent aucun souvenir.
3. On peut grimper, contourner ou revenir à la rue.
4. On apprend à reconnaître le bord qui offre deux prises.
5. Arrivé en haut, on reprend son souffle sans message à l’écran.
