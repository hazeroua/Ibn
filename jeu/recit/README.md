# Les toits de Tunis et Trois cent mille cavaliers

Au menu, **Histoire** ouvre le manuscrit. Si la partie est commencée, le titre du chapitre apparaît dessous. Le premier choix devient **Reprendre** à la deuxième mission. **Balade libre** démarre sans charger le récit. Si la balade a un signet, **Continuer** le retrouve.

E ou X pour parler et prendre les figues. Les flèches ou la croix directionnelle choisissent la réponse, Entrée ou A la confirme. Espace ou A passe une page ou une réplique. En pause, **Histoire** permet de recommencer l’étape ou d’abandonner en gardant son signet. Après le carton de la joute, on peut rejouer l’histoire depuis la pause.

Les arguments de jeu sont `--histoire` et `--etape=m1_figues` (ou une étape jouable des deux missions). L’ouverture directe enregistre la nouvelle étape. Les essais utilisent un fichier temporaire distinct et le reportage n’enregistre aucune progression.

## Données

Depuis la racine, `node jeu/recit/outils/convertir_recit.mjs` refait les JSON depuis les modules d’origine. Avec `--verifier`, il compare sans écrire les répliques ordonnées puis toutes les données relues. La condition du pain est conservée pour le futur sac.

Les ancres originales restent dans `ancres.json`. Les corrections de sol et de passage sont dans `ecarts.json`. Les appuis supplémentaires, les replis et les repères de l’étal sont dans `tunis.json`. La ville garde sa navigation de rue. Les îlots manquants de la descente et des toits ont une carte de navigation locale au chapitre.

```sh
node outils/godot.mjs lancer res://recit/outils/relever.tscn 25
```

Ajouter `--ecrire` pour recalculer les écarts après un changement du décor. Le relevé compare aussi les 224 queues de figues aux sommets du quartier. Si le souk change, `node jeu/recit/outils/fruits.mjs` reprend la disposition des fruits et les trois melons des objets de rue. Les deux niveaux des figues partagent le même profil et les mêmes poses. Au-delà des plateaux, la ville seule dessine les figues.

## Essais sans fenêtre

```sh
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 170
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 165 --contacts
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 170 --depart=1 --nombre=5
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 170 --depart=6 --nombre=5
```

La durée passée au lanceur est un plafond de temps simulé. La première commande enchaîne les étapes, les échecs et le chapitre complet. Pour les isoler, ajouter `--etapes`, `--echecs` ou `--chapitre`. Pour une seule course, ne donner que `--depart=1` à `--depart=10`. Après la pose initiale, le pilote ne touche qu’aux commandes du héros et refuse tout déplacement discontinu ou secours.

Le chapitre vérifie les distances des bras et des mains en mouvement. `--contacts` joue toutes les répliques des scènes, y compris les trois branches de la terrasse, à la plus grande taille de texte. Il mesure la marge sous les mains, compare les volumes des bras et relève les genoux et l’ouverture de la bouche au serment. Au contact, il déforme les deux maillages avec les poses du squelette et compare les surfaces des mains sur une grille de 2 mm.

Les autres parties sont `--marche` pour la descente à pied, `--monde` pour la partie avec tous les modules, `--retour` pour l’abandon suivi d’une reprise et `--balade` pour le départ libre. Ajouter `--basse` pour le niveau de qualité le plus léger. Chaque partie imprime un VERDICT.

`--budget` compare le temps médian de neuf séries de 60 pas, ville et héros puis mêmes éléments avec le récit. Il compte les triangles et surfaces des acteurs aux distances de la terrasse et, à part, ceux des fruits ajoutés dans le plan de la prise, hors interface et ombres. Les textures du papier, des habits et des visages sont partagées. Ce contrôle sans rendu ne mesure pas le débit de la carte graphique.

Ouvrir `photos_recit.tscn` seule avec la variable d’environnement `VUES` pour les huit JPEG. Sans fenêtre, la scène contrôle les instants, le dégagement de la vue dans la rue et le rapprochement des mains. Elle indique les positions des yeux, sans écrire d’image.

## Trois jours plus tard

Le serment mène à `m2_matin`, puis `m2_lecon`, `m2_conteur`, `m2_envoi`, `m2_barq` et `m2_porte`. La fleur indique le prochain passage et rougit si Ibn se presse sur les nattes. Une remarque suffit. Le maître et les élèves laissent leur place à la prière. Une fois la salle libre, il faut choisir de reprendre la conversation.

Les places de la salle viennent de la journée Three dans `ecole.json`, la paire portée à la main de `babouche.json`. Les détours autour des étals, la largeur du passage et la reprise hors des murs figurent dans `tunis.json`. F ou Y pour monter. La sortie se fait en selle par la porte du sud. Un ancien signet qui garde `m2_porte` et le passage accompli reprend à `m2_revelation`.

```sh
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 190 --matin
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 190 --monde2
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 150 --lecon
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 150 --place
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 120 --trajet2
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 120 --reprises2
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 245 --priere2 --basse
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 240 --monde2 --cavalier=1 --nombre=2
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 85 --budget2
```

`--matin` joue les six étapes avec la ville, le sol, le cheval et le héros. `--monde2` utilise le jeu complet. Les essais de la leçon et de la place vérifient les six réponses, les champs de caméra et les distances entre les bras. `--trajet2` permet une halte et une remontée. `--reprises2` recharge les six étapes et abandonne en cours de leçon. `--priere2` attend la fin de la prière en accélérant le temps de cet essai pendant les deux séquences.

Pour les dix départs avec la foule, lancer les paires 1, 3, 5, 7 et 9. On peut les séparer en omettant `--nombre=2`. Le pilote utilise les commandes du joueur. Entre la monte et la sortie, le contrôle refuse toute discontinuité de Barq, tout secours et toute descente. `--budget2` compte les triangles et les surfaces des deux groupes, hors décor, et compare neuf séries de 60 pas avant et pendant la leçon.

Ouvrir `photos_recit2.tscn` seule pour les huit vues `mis-1.jpg` à `mis-8.jpg` dans `VUES`. Les deux plans à cheval sont des prises indépendantes. Sans fenêtre, la scène contrôle les instants, la vue vers le ciel, les groupes et les axes vers les yeux sans enregistrer d’image.


## Hors les murs

Après `m2_revelation`, les trois visites de `m2_preuves` sont libres, à pied ou à cheval. Tab ou la droite de la croix ouvre le manuscrit. Monter ou descendre dans la page puis valider choisit la prochaine destination. Approcher un autre lieu suffit pour y agir. Au camp, maintenir V ou LB. Chaque marque correspond à un foyer dans le champ et en vue directe. Relâcher permet de partir et de reprendre le compte plus tard.

À `m2_retour`, revenir par le chemin et à l'allure de son choix. Pour parler au maître et pour `m2_convaincre`, descendre de cheval. La joute utilise la variante par mots du récit. Chaque manche gagnée est enregistrée. Après le carton, le signet conserve la joute achevée et rend la main dans le monde libre.

Les positions de départ des foyers viennent du bivouac d’origine. Les écarts, l’emplacement des tentes et les trajets d’essai sont dans `tunis.json`. Le récit réutilise les pierres, les tentes, les collisions et les matériaux de la terre. Les groupes de fumée ont une portée et un nombre réduits en qualité basse.

```sh
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 90 --preuves=1
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 95 --joute
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 115 --reprises3
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 150 --aller3
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 135 --retour3
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 460 --route3
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 100 --budget3
```

Utiliser les numéros de 1 à 6 pour les permutations de l’enquête. Chaque essai garde son propre signet temporaire. Les visites isolées commencent sur place. Le trajet complet `--route3` monte en selle une seule fois, recueille les trois preuves et rentre par la porte. Il vérifie la continuité de la position de Barq à chaque pas, même pendant les répliques. Les plafonds du lanceur sont en secondes simulées.

Ouvrir `photos_recit3.tscn` seule avec `VUES` pour écrire `preu-1.jpg` à `preu-8.jpg`. Les trois reportages refusent une réplique si le locuteur est masqué ou si sa silhouette occupe moins d’un tiers de la hauteur. Sans fenêtre, ils contrôlent la projection et les obstacles, sans écrire d’image.
