# Les toits de Tunis

Au menu, **Histoire** ouvre le manuscrit. Si la partie est commencée, le titre du chapitre apparaît dessous et **Histoire** reprend au signet. **Balade libre** démarre sans charger le récit. Si la balade a un signet, **Continuer** le retrouve.

E ou X pour parler et prendre les figues. Les flèches ou la croix directionnelle choisissent la réponse, Entrée ou A la confirme. Espace ou A passe une page ou une réplique. En pause, **Histoire** permet de recommencer l’étape ou d’abandonner en gardant son signet. Après le carton, on peut rejouer le chapitre depuis la pause.

Les arguments de jeu sont `--histoire` et `--etape=m1_figues` (ou un autre identifiant de `mission1.json`). L’ouverture directe enregistre la nouvelle étape. Les essais utilisent un fichier temporaire distinct et le reportage n’enregistre aucune progression.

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

## Chapitre suivant

Les quatorze entrées de la mission 2 sont lues sans lancement. Restent à mettre en scène le lendemain à la Zitouna, la leçon, le conteur et l’envoi, la prise de Barq et Bab Jedid. Il manque aussi la collecte et l’examen des trois preuves (eau, feux, hommes), le sac, le rapport au maître, le débat avec Bou Saïd, les tambours au rempart et les scènes de révélation, de l’armée et de la tente.
