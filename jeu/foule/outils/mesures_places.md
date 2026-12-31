# Postes et visibilité dans le souk

## D’où venait le contour sombre

Dans [Godot 4.8, Forward+](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/servers/rendering/renderer_rd/shaders/forward_clustered/scene_forward_clustered.glsl#L1373-L1413), écrire `FOG` active `CUSTOM_FOG_USED`. Cette branche remplace le prélèvement du brouillard volumétrique. Le moteur applique le mélange après l’éclairage, également pour la lanterne sans éclairage direct. Le calcul du volume dans `poussiere.gdshader` ne pouvait donc pas rattraper une densité manquante dans `am_voiler`.

`Ambiance.air_souk` renseignait `poussiere_souk` et `rais_simples` sur les matières de sa liste de rues. Les habits, les silhouettes et la lueur des lanternes conservaient une densité nulle. L’air extérieur restait visible sur tout le monde. Seuls les murs et les autres éléments de la liste recevaient aussi la poussière locale.

Le canal global `am_cle.w` porte désormais la densité commune. Un signe négatif choisit les rais économiques. L’ancien coefficient de ciel se déduit de `1 − 0,5 × am_feux`. Les valeurs explicites de 0,5 à 1 des portraits restent reconnues. Les deux anciens paramètres du mur servent encore à l’outil de contrôle de la ville. Ils ne pilotent plus le rendu.

## Calcul reproductible

Lancer `node outils/godot.mjs lancer res://foule/outils/essai_places.tscn 90`. Le script `voile.gd` prend le jour et la densité de la scène à 11 h en qualité Belle, sur un rayon horizontal dans l’axe du souk. Les trois cibles occupent successivement le même point. Les luminances d’entrée sont des valeurs témoins linéaires avant exposition, 0,18 pour le mur, 0,006 pour le noir et 0 pour la lanterne éteinte.

Pour chaque distance d, la profondeur optique de l’air A dépend de l’altitude, de la brume et de la nappe. Dans ce cas, la profondeur optique locale P vaut 0,007 × 0,60 × max(0, d − 1,5). Le mur recevait déjà α = 1 − exp(−A − P). Les deux autres témoins ne recevaient que 1 − exp(−A). La teinte du voile commun combine l’horizon et la poussière dans le rapport A à P. La luminance de sortie vaut (1 − α) × luminance d’entrée + α × luminance du voile.

| Distance | Mur avant | Noir avant | Lanterne avant | Chacun après |
| ---: | ---: | ---: | ---: | ---: |
| 5 m | 1,484 % | 0,025 % | 0,025 % | 1,484 % |
| 15 m | 5,601 % | 0,094 % | 0,094 % | 5,601 % |
| 30 m | 11,475 % | 0,218 % | 0,218 % | 11,475 % |
| 45 m | 16,997 % | 0,358 % | 0,358 % | 16,997 % |

| Distance | Mur avant et après | Noir avant → après | Lanterne avant → après |
| ---: | ---: | ---: | ---: |
| 5 m | 0,187853 | 0,006153 → 0,016436 | 0,000155 → 0,010525 |
| 15 m | 0,209640 | 0,006569 → 0,045386 | 0,000574 → 0,039722 |
| 30 m | 0,240706 | 0,007321 → 0,086672 | 0,001334 → 0,081360 |
| 45 m | 0,269897 | 0,008173 → 0,125472 | 0,002194 → 0,120491 |

À 40 m, le noir passe de 0,00788 à 0,11281. Le mur conserve sa luminance. La poussière indirecte reste nulle sur les 1,5 premiers mètres. Les rais, la distance de sortie du souk, les teintes et la lecture des volumes d’éclairage suivent les mêmes formules. Aucun prélèvement de texture, aucune passe et aucune géométrie supplémentaires.

## Ce que vérifient les scènes

`essai_places.tscn` examine les repères avant et après correction. Le relevé initial reproduit la projection verticale des anciens postes debout. Le contrôle final examine la cote réellement conservée, le volume libre et les appuis. Les décomptes de places regroupent des personnes susceptibles de converser. Le total des postes inclut aussi les départs, destinations, seuils et abris. Les catégories de défauts sont exclusives.

`photos_places.tscn` installe le vrai jeu sans menus. Avec un affichage et la variable d’environnement `VUES`, elle enregistre six JPEG. Sans fenêtre, elle contrôle le champ, la visibilité, les lignes de vue et les distances. Ce mode ne produit pas de pixels.

## Régénérer les places

Depuis la racine du projet, exécuter `node outils/godot.mjs script res://foule/outils/fabriquer_places.gd` après toute modification des repères ou de la géométrie. Le lanceur attend son tour si un autre agent utilise le moteur. L’atelier charge la ville et le terrain, attend la disponibilité des collisions et écrit un fichier compressé par lieu dans `jeu/foule/donnees`. Les villages sont découverts à partir des ressources de population et de leur clé géographique.

Le jeu lit les fichiers pendant le chargement du module. Il conserve les places du dernier relevé même si les sources ont changé. Le contrôle `node outils/godot.mjs lancer res://foule/outils/essai_places.tscn 90` recalcule les empreintes, vérifie les appuis sur le décor courant et indique la commande de régénération quand le décor ou les repères ont changé. La comparaison des empreintes ne nécessite aucune lecture du décor en plus dans le jeu.

Avec l’ancienne préparation, le calcul après le signal `Monde.pret` prenait 2,113 s sans fenêtre, puis le placement ajoutait 75,6 ms en une fois. Le relevé du nouveau démarrage distingue la lecture des données avant ce signal, le délai de peuplement après le signal et le coût maximal d’une tranche de placement. La scène de photos mesure son délai depuis le même signal.

## Relevé sur le décor réassemblé

L’atelier a pris 10,476 s une fois le moteur disponible, dont 1,992 s de mesures et de calcul des empreintes. Pendant la modification des scènes, l’essai a détecté l’ancienne empreinte de Tunis et 33 postes devenus invalides. Le jeu a pu charger la dernière version enregistrée. Après régénération, les deux empreintes concordent. Les 50 postes sur meuble, 59 dans un objet et 25 sans assise passent à zéro. Il reste 171 places sur 176 et 646 postes sur 656.

| Scène sans fenêtre | Lecture au chargement | Délai après le signal | Pic de placement | Présents |
| --- | ---: | ---: | ---: | ---: |
| Contrôle des places | 12,413 ms | 539,607 ms | 3,957 ms | 88 |
| Photos | 10,721 ms | 285,059 ms | 1,886 ms | 90 |

Les six cadrages ont pris ensemble 818 ms depuis le signal, peuplement compris. Le coût de capture et de compression des JPEG avec affichage reste à mesurer. Le vérificateur de scripts a chargé 782 fichiers sans erreur. Le lanceur signale encore des diagnostics du moteur, dont la lecture du magasin de certificats Windows.

## Relevé initial sans carte graphique

| Relevé | Avant | Après |
| --- | ---: | ---: |
| Places conservées | 176 | 171 |
| Postes fixes | 296 | 286 |
| Postes, seuils et trajets | 656 | 646 |
| Sur un meuble | 41 | 0 |
| Dans un objet | 67 | 0 |
| Sans sol | 0 | 0 |
| Assis sans appui à la pose prévue | 25 | 0 |

Les 24 repères de Tunis et l’ancien point de pose du village échouaient au contrôle d’assise. La recherche retrouve quatre appuis visibles à Tunis et recentre celui des Trois Meules. Les cinq vendeurs sur natte restent assis. Le comptage du mobilier emploie la même sonde avant et après correction. C’est une vérification de la géométrie échantillonnée, sans examen des images finales.

`essai_village.tscn` compte les mailles de la foule avant élimination hors champ, à 9 h avec la graine 1347. Les appels sont estimés par surface, sans mesurer le pilote. Les temps sont les médianes de la physique de la foule. La réserve garde ses 92 personnes.

| Lieu | Visibles | Triangles | Appels | Textures partagées | CPU par pas |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tunis avant | 88 | 82 946 | 79 | 3,00 Mio | 4,500 ms |
| Tunis après | 87 | 100 148 | 78 | 3,00 Mio | 2,685 ms |
| Trois Meules avant | 10 | 12 257 | 15 | 3,00 Mio | 0,523 ms |
| Trois Meules après | 10 | 12 258 | 15 | 3,00 Mio | 0,476 ms |

À Tunis, le relevé inclut 17 202 triangles de plus. Les postes utilisent les mailles existantes, sans texture propre. Le nombre de personnes et leur niveau de détail varient entre les prises. Plusieurs modules ont changé pendant les essais, dont la végétation qui signalait une erreur de chargement lors du relevé final. Ces chiffres ne permettent pas d’attribuer un gain de temps à la correction ni de déduire une fréquence d’affichage.

Le contrôle de charge de `essai_foule.tscn` couvre un autre parcours, avec bousculades et prière. Sa limite est de 3 ms par pas. Il faut le distinguer des deux mesures ponctuelles ci-dessus.

À 60 pas physiques par seconde, un pas de foule à 2,685 ms représente environ 16 % des 16,67 ms disponibles à 60 images/s. À 30 images/s avec deux pas, cela représente 5,37 ms sur 33,33 ms à charge identique. Ce calcul ne couvre ni les autres scripts ni le rendu. Seuls l’atelier et le test vérifient les appuis. Les rayons supplémentaires dans le souk sont des calculs arithmétiques réservés à la qualité légère. Les autres qualités gardent les réglages existants du volume.

## Limites des essais initiaux, avant le passage en atelier

- Le relevé des places se termine sur « VERDICT places OK ». Les six cadrages ont été contrôlés en 12,735 s sans fenêtre, sans mesurer le temps de rendu et de compression JPEG.
- Les contrôles de gestes (10), de contacts (12) et de liens (9) passent. L’essai du village affiche zéro écart. Une répétition sous forte charge a atteint la limite de 100 s du lanceur.
- Dans le dernier essai complet en qualité Légère, les dix contrôles fonctionnels passent. La médiane de 3,520 ms dépasse la limite de 3 ms. Le premier essai complet en qualité Belle mesurait 4,813 ms et signalait aussi un dos tourné, corrigé puis contrôlé dans le souk. Le temps alloué au processus a été prolongé pour obtenir le verdict complet, sans changer le seuil de l’essai.
- Sur 775 fichiers, `node outils/godot.mjs verifier` a signalé deux scripts invalides hors périmètre, `terre/semis_terre.gd` et `terre/outils/photos_palmiers.gd`. Dans le jeu, l’échec du premier entraîne des erreurs répétées à chaque suivi de la végétation. Le poste Windows signale aussi une erreur de lecture du magasin de certificats.
