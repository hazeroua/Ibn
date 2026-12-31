# Carrures et tombé des tenues

Les huit vues de 1 064 × 800 pixels présentent à gauche la ressource habillée de départ et à droite la coupe proposée, sous la même lumière. Si le témoin d’une vue manque, le nouveau modèle occupe seul les 1 064 pixels de large. Les témoins et les photos restent dans `sortie`, ignoré par le dépôt.

[Marchand](sortie/car-1.jpg) · [Porteur](sortie/car-2.jpg) · [Haïk](sortie/car-3.jpg) · [Foulard](sortie/car-4.jpg) · [Forgeron](sortie/car-5.jpg) · [Ancien](sortie/car-6.jpg) · [Héros](sortie/car-7.jpg) · [Poignet et ourlet](sortie/car-8.jpg)

La scène `photos_foule_corps.tscn` lance les modules du jeu, masque le menu et place les passants pour six prises de vue. Le banc est choisi sur deux appuis vérifiés. Sans fenêtre, le tirage logiciel de 960 × 540 projette les maillages animés, y compris Barq. La projection orthographique, les ombres, le pavage et la lumière sont approximatifs. Les lots de décor réservés au rendu graphique ne figurent pas sur ces tirages.

[Héros de face](sortie/cor-1.jpg) · [Rachid de trois quarts](sortie/cor-2.jpg) · [Profil et dos](sortie/cor-3.jpg) · [Deux voisins à 2 m](sortie/cor-4.jpg) · [Banc et prière à genoux](sortie/cor-5.jpg) · [Barq de côté](sortie/cor-6.jpg)

[Patron des poses pliées et mesures du serment](ASSISE.md)

## Coupe

Les entretiens sur [Sifu](https://www.pointnthink.fr/en/interview-kevin-roger-sifu/) et [Ghost of Tsushima](https://geekculture.co/geek-interview-ghost-of-tsushima-nate-fox/) donnent deux critères de lecture en mouvement. On doit pouvoir suivre les membres actifs et reconnaître la silhouette du manteau, même de dos. Les [mesures des profils](../../../Docs/CARRURES.md) et les [budgets du jeu](../../../Docs/CORPS.md) fixent le cadre.

- La section de MakeHuman est calculée en mémoire à la fabrication. Les huit corrections de proportions sont dans `gens.mjs`. La tête adulte du patron est ramenée à environ 13 % de la stature. Le portrait du jeu garde sa propre taille et les paramètres de visage antérieurs.
- Dans `coupe.mjs`, le buste rejoint la manche sur les mêmes arêtes. Les anneaux du col, du poignet et du bas sont réguliers. `tombe.mjs` tend le tissu entre sections de soutien, avec des plis verticaux resserrés à la taille. La bandoulière suit le devant et rejoint les deux extrémités de l'outre. Les pans du manteau et les voiles conservent leur construction et leurs attaches.
- `parements.mjs` coupe les facettes sur les lignes des galons. Les deux couleurs sont portées par des sommets distincts de même position et de même pesée. La réduction par quadriques déplace les deux lèvres ensemble, puis restitue le pigment de chaque triangle. Le col, les poignets et le bas utilisent des anneaux de bordure.
- `membres.mjs` ajuste les bras et les mollets avant réduction, puis le cou après le portrait. La peau s'arrête à 20 mm sous le bord moyen de la manche dans le repère du patron. Sept sections sous les robes longues remplacent le tube du bas de jambe. La dernière entre dans la babouche et suit le pied. Les deux pivots de coude visibles suivent les demi-rotations, même en selle et en prière.
- Aucune découpe ni mesure par image. La peau utilise les axes de la tenue à la création du personnage. Les lots distants reprennent quatre derniers niveaux individuels. Aucun changement de nuanceur ou d'atlas.

## Contrôles

Le fichier local `sortie/controle-carrures.json` contient 1 267 niveaux individuels pour 140 variantes de passants et le héros. Six niveaux fins, trois de réserve pour les passants et un de réserve pour le héros. Les 141 variantes sont retenues. Les tours de manche au biceps vont de 1,101 à 1,179 fois ceux du bras, et de 1,110 à 1,137 pour le porteur. Les tours sont mesurés à 1,24 m dans le repère commun, par enveloppe convexe de la section.

La largeur mesurée entre 1,31 et 1,415 m sur la robe et les manches, hors manteau, vaut 0,946 à 0,979 fois celle du corps. Le maximum est de 0,963 pour le porteur et de 0,967 pour le forgeron. La couture descend en pente et le pli est placé sous l’épaule. Le second contrôle inclut les châles et les manteaux dans le contour visible. Les points extrêmes sont protégés à la réduction. Après import, `controle_passants.tscn` compare le premier niveau aux suivants et rejoue le décalage horizontal des quatre lots. Sur 140 variantes, l’écart maximal de largeur est de 0,00 mm au repos.

Les douze poses comprennent le repos, les bras à 45°, 90° et 135°, le coude à 90°, les bras croisés, la station assise, la selle, l'inclinaison, la prosternation, la marche et la course. Le contrôle utilise les poids et les indices exportés. Il vérifie les arêtes internes de la robe et des manches, la correspondance des lèvres déformées à 0,05 mm près, l'uniformité de la bordure par triangle, les intersections des mains et des avant-bras avec les manches, le buste et la sacoche du héros, ainsi que la proximité des attaches principales. Le test d'attache cherche un point d'appui par famille de pièces sur les triangles voisins. Il tolère 26 à 45 mm suivant le niveau. Il ne prouve pas le contact de chaque extrémité.

Les pivots des yeux sont comparés aux deux séries Godot. Les sommets des yeux des portraits fins sont comparés aux témoins publiés. Les anciens fichiers intermédiaires, lorsqu'ils correspondent, permettent aussi de comparer les attributs du regard. Le contrôle du drapé vérifie séparément les anneaux des genoux et des chevilles. La pénétration mesurée sur 1 078 poses est de 0,00 cm. Ces tests sans carte graphique ne couvrent pas toutes les superpositions de tissus, le vent, les transitions ni les déformations finales du nuanceur.

## Coût

Le cumul d'inventaire passe de 3 869 157 à 3 868 632 triangles, avec un écart maximal de 0,182 % par niveau. Un seul niveau est visible à la fois. Chaque maille garde une seule surface.

Mesures de `controle_temps.tscn` sans fenêtre sur 40 personnages. Une mesure de départ, puis trois mesures après import sur la machine partagée. Les coûts sont des millisecondes par pas de physique. Ils varient avec la charge. La répartition usuelle est comparable, les groupes homogènes sont plus lents sur ces relevés.

| Mesure | Avant | Après, médiane | Après, plage |
|---|---:|---:|---:|
| Animation seule | 0,81 | 0,75 | 0,64 à 0,85 |
| Pas complet, distances variées | 1,56 | 1,51 | 1,11 à 1,65 |
| Tous à 6 m | 3,17 | 3,57 | 2,92 à 3,91 |
| Tous à 20 m | 0,42 | 0,67 | 0,56 à 0,88 |
| Tous à 35 m | 0,32 | 0,49 | 0,44 à 0,50 |
| Tous au travail à 6 m | 1,67 | 2,36 | 2,25 à 2,73 |
| Tous cachés | 0,02 | 0,03 | 0,02 à 0,03 |

Le test à distances variées passe de 77 294 à 77 275 triangles et reste à 32 appels couleur. Les six niveaux individuels totalisent respectivement 467 977, 231 966, 111 154, 47 970, 26 536 et 22 131 triangles avant, puis 467 960, 231 946, 111 136, 47 957, 26 523 et 22 116 après. Le plafond des 40 rapprochés ramène le total de 219 885 à 219 864. Les 40 surfaces par passe individuelle et les deux atlas compressés de 3,00 Mio au total restent inchangés. Les appels sont déduits des surfaces et des lots. Aucun chronométrage graphique.

Les huit comparaisons ont pris 13,85 s avec témoins et 10,12 s lors de l’essai sans témoins. Les six vues du jeu ont pris 22,67 s. La commande `verifier` a lu 798 fichiers et annoncé zéro erreur de script. Son code de sortie est 1. Sur cette machine le journal mentionne le magasin de certificats Windows inaccessible et deux corps Jolt encore alloués à la fermeture.

## Refaire la série depuis la racine

Définir `MH_DATA` sur les données locales de MakeHuman. Lancer les deux premières commandes avant la première exportation pour conserver les témoins habillés. Les témoins existants sont conservés. Une fois les ressources remplacées, les photos historiques nécessitent de garder le répertoire local `sortie/temoins`. La variable `VUES` indique le dossier des photos et vaut à défaut `jeu/corps/outils/sortie`.

```powershell
node outils/godot.mjs script res://corps/outils/temoins_carrure.gd
node jeu/corps/outils/mannequins.mjs $env:MH_DATA
node jeu/corps/outils/exporter_personnages_three.mjs --fin carrure
node jeu/corps/outils/exporter_personnages_three.mjs --base carrure
node jeu/corps/outils/mesures_carrure.mjs
node outils/godot.mjs script res://corps/outils/importer_personnages_three.gd -- --fin carrure
node outils/godot.mjs script res://corps/outils/importer_personnages_three.gd -- carrure
node outils/godot.mjs lancer res://corps/outils/photos_carrure.tscn 39
node outils/godot.mjs lancer res://corps/outils/photos_foule_corps.tscn 95
node outils/godot.mjs lancer res://corps/outils/controle_passants.tscn 50
node outils/godot.mjs script res://corps/outils/controle_drape.gd
node outils/godot.mjs lancer res://corps/outils/controle_temps.tscn 90
node outils/godot.mjs verifier
```

L'import `carrure` ne lit que les noms de `sortie/retenues.txt` établis par le contrôle. Une variante refusée conserve les deux ressources antérieures. Les anciennes tables de la première série ne servent plus de référence.
