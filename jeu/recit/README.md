# Les toits de Tunis et Trois cent mille cavaliers

Au menu, **Histoire** commence dans la tente de Damas. Si la partie est commencée, le titre du chapitre apparaît dessous. Le premier choix devient **Reprendre** à la deuxième mission. **Balade libre** démarre sans charger le récit. Si la balade a un signet, **Continuer** le retrouve.

E ou X pour parler et prendre les figues. Les flèches ou la croix directionnelle choisissent la réponse, Entrée ou A la confirme. Espace ou A passe une page ou une réplique. En pause, **Histoire** permet de recommencer l’étape ou d’abandonner en gardant son signet. Après le carton de fin, on peut rejouer l’histoire depuis la pause.

Les arguments de jeu sont `--histoire` et `--etape=m1_figues` (ou une étape jouable des deux missions). L’ouverture directe enregistre la nouvelle étape. Les essais utilisent un fichier temporaire distinct et le reportage n’enregistre aucune progression.

## Damas, hiver 1401

La même tente accueille `m1_prologue` et `m2_tente`. La ville et l’heure sont suspendues. Le titre et la balade ne chargent ni le plateau ni les personnages de Damas. Les pages du manuscrit prennent le relais en cas de décor absent.

Le prologue dure 45 secondes. Les trois phrases des extérieurs passent sur le seuil et le plan des deux hommes. Sous la tente, la main sur le roi précède le visage de Tamerlan. Les temps de silence ont été raccourcis pour tenir dans la durée demandée. Le retour dure 31,5 secondes et conserve les quatre coupes d’origine. Les dates, les distributions et les couleurs sont dans `donnees/damas.json`. Les textes viennent directement de `prologue.json` et `tente.json`.

Pour refaire uniquement le décor, lancer ces deux commandes dans cet ordre. Node 24 reprend les ateliers de la version Three.js et les objets scannés locaux. Godot assemble les mailles par matière, conserve le roi à part et range le tout dans `donnees/damas.res`. Les deux fichiers intermédiaires dans `.essai` ne servent plus ensuite.

```text
node jeu/recit/outils/exporter_damas.mjs
node outils/godot.mjs script res://recit/outils/convertir_damas.gd
```

Pour refaire les trois portraits après un changement des corps fins, lancer les deux commandes suivantes. Le premier outil lit les formes MakeHuman de `ressources/corps.bin`. Le second implante les mèches dans les triangles des visages habillés et conserve les déplacements des expressions. Seul `donnees/portraits.res` sert au jeu. Les patrons intermédiaires dans `.essai` peuvent ensuite être supprimés.

```text
node jeu/recit/outils/patrons_damas.mjs
node outils/godot.mjs script res://recit/outils/fabriquer_portraits.gd
```

`node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 145 --tente` joue les deux scènes, les reprend et les passe à chaque coupe. Le contrôle suit les trois personnages sur toute la durée du montage. Il recherche les traversées de la peau au col et aux poignets après la pose des os, le mouvement de la mâchoire et le pliage des manches. Il vérifie les appuis, les yeux dans le champ, les obstacles, les réactions, le réveil de Tunis, la libération du décor et le secours sur papier. Ajouter `--basse` pour la qualité basse.

Ouvrir `photos_tente.tscn` seule avec `VUES` pour obtenir les huit cadrages `tam-1.jpg` à `tam-8.jpg` et le plan large `tam-9.jpg`, sans charger Tunis. La neuvième prise utilise le même instant que la deuxième et ne change rien au montage. Ajouter `--basse`, `--normale` ou `--haute` après le séparateur `--` pour comparer les trois qualités. La planche est en 1920 × 1200, ou 1280 × 800 avec `--apercu`. Le journal donne la luminance moyenne en lumière linéaire, la part de l’image sous 20 % de gris à l’écran et les écarts de gris autour des yeux et des lèvres.

Sans fenêtre, le reportage contrôle les prises sans écrire d’image. Avec `--budget`, il mesure uniquement le temps médian de onze séries de soixante pas du film. Pour chaque visage, le contrôle vérifie le matériau actif, les racines sur la peau, la longueur en millimètres après les os et les expressions, puis les rayons vers les yeux, le nez et la bouche. Il inclut même les parties transparentes des mèches. Avec rendu, une seconde vue hors champ projette un point par sommet de poil et compare sa position en sortie du nuanceur au calcul sans fenêtre. Un écart de 0,12 mm fait échouer le contrôle. Les clichés sont conservés pour le diagnostic.

Sous la tente, la torche de côté modèle le visage du prince et projette l’ombre du jeu sur le tapis. Les porte-torches [P], le brasero, les deux becs à huile et les deux chandeliers restent aux mêmes places dans les deux montages. Les positions dans `damas.json` indiquent le pied des torches et les mèches du mobilier. La porte est la seule entrée de lumière froide. À l’extérieur de la tente, dès que `Heure.est_nuit()` le signale, les dialogues perdent leur éclairage d’appoint de jour.

Une seule torche projette les ombres. En qualité Légère, seuls Tamerlan et le jeu les dessinent, sans flou de profondeur ni volutes. La qualité Normale rétablit les ombres du mobilier, la fumée et le flou. Belle et Très belle adoucissent en plus les ombres selon la taille de la flamme. Le brasero passe de trois à cinq puis sept langues secondaires dans le même lot de flammes.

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

À `m2_retour`, revenir par le chemin et à l'allure de son choix. Pour parler au maître et pour `m2_convaincre`, descendre de cheval. La joute utilise la variante par mots du récit. Chaque manche gagnée est enregistrée. Une fois la joute terminée, les premières têtes se tournent vers l’ouest.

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

Ouvrir `photos_recit3.tscn` seule avec `VUES` pour écrire `preu-1.jpg` à `preu-8.jpg`. Les reportages refusent une réplique si le locuteur est masqué ou si sa silhouette occupe moins d’un tiers de la hauteur. Sans fenêtre, ils contrôlent la projection et les obstacles, sans écrire d’image.

## Le rempart et le lendemain

À `m2_tambours`, la rumeur part de la place. Rachid conduit Ibn à pied par la Kasbah et l’escalier ouest. Tant que les annonces ne sont pas finies, le signet ramène devant le tapis. Ensuite, il ramène au pied de la montée. Les anciennes sauvegardes de la joute achevée commencent par les annonces.

À `m2_armee`, E ou X passe au plan ou à la phrase suivante. Les temps des répliques et les silences viennent des scènes d'origine. Le livre ouvert est celui du muletier. On revient sous la tente de Damas (`m2_tente`). E ou X passe la scène. Après le carton, le signet `libre` ramène au même matin. En approchant de Bou Saïd, sa réponse dépend de la joute.

La colonne est chargée au rempart et libérée à la page de Damas. Dans les deux plans rapprochés, deux vrais passants montent les chevaux de la fabrique de Barq. Leurs selles emploient le même réglage des étriers, des rênes et des pans de robe que le héros. La deuxième file utilise huit poses du cavalier habillé sous quatre angles. Pour refaire `donnees/escorte.res` et les indices des niveaux de détail après une modification de corps ou de monture, ouvrir `outils/graver_escorte.tscn` seule, sans fenêtre.

Dans le panorama, les premiers cavaliers et les chameaux gardent leur relief. Les files suivantes partagent huit poses et deux angles de vue par robe. Les porte-étendards et les trois hauteurs de poussière avancent avec la colonne. La qualité basse réduit les effectifs, les étoffes, les voiles et la résolution de la planche. Pour refaire `donnees/cortege.res` après un changement de Barq ou des passants, ouvrir `outils/graver.tscn` seule, sans fenêtre. Cette scène écrit la ressource.

```sh
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 100 --mur=0
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 165 --mur=1 --nombre=2
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 125 --armee
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 125 --armee --basse
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 90 --fin
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 550 --chapitre4
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 95 --cout4
```

Le départ 0 fait le trajet depuis le tapis. Pour les dix variantes de la montée, lancer les paires 1, 3, 5, 7 et 9 ou chaque numéro seul. Le pilote presse les touches et vérifie les déplacements successifs du héros ainsi que l’arrivée de Rachid. Les parties sont indépendantes. `--armee` garde la durée des plans et contrôle la visibilité, les pieds dans les étriers, les hampes, les oreilles et les deux prises du livre. Une silhouette simplifiée ne doit jamais couvrir plus de 6 % de la hauteur du cadre, des sabots à la coiffe. `--fin` vérifie les signets, le passage rapide, le retour au matin et les souvenirs. `--chapitre4` enchaîne toutes les étapes sans recharger. Pour raccourcir la partie, cet essai place les visiteurs aux lieux de l’enquête et passe les films. `--route3` contrôle séparément le galop continu.

`--cout4` compare le souk et la colonne dans la ville chargée. Il compte les triangles et les appels de couleur des personnages et de la colonne, hors décor, ombres et interface. Les octets comptent les deux planches et la poussière, niveaux réduits compris. Ici, le temps par pas est la médiane de neuf séries de 60 pas sans rendu. Dans `--armee`, la comparaison porte sur deux séquences de 300 pas dans la seule scène du récit, avant et pendant le plan rapproché.

Ouvrir `photos_recit4.tscn` seule avec `VUES` pour enregistrer `fin-1.jpg` à `fin-8.jpg`. Le plan rapproché est pris avant le plan large, dans l’ordre du film. Le délai de 170 secondes comprend le chargement. Sans fenêtre, les contrôles des lieux, des visages et du champ sont actifs et aucune image n’est écrite.
