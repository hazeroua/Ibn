# Place de la Zitouna, qualité Belle

## Relevé sans fenêtre

Les vues sont celles de la capture. La place est vue vers l’est depuis (24, −6), la ruelle depuis (120, 0) et le souk vers le nord depuis (30, 60). Le marché est inclus dans la seconde série.

| Vue | Triangles avant → après | Écart | Appels avant → après | Processeur en ms par image avant → après |
|---|---:|---:|---:|---:|
| Souk à 11 h | 931 438 → 704 138 | −24,4 % | 196 → 167 | 7,60 → 8,70 |
| Place à 17 h | 830 430 → 524 086 | −36,9 % | 235 → 197 | 7,41 → 8,72 |
| Ruelle à 9 h 20 | 621 551 → 412 270 | −33,7 % | 150 → 137 | 6,34 → 10,65 |
| Place à 10 h | 835 428 → 532 968 | −36,2 % | 237 → 203 | 9,62 → 9,71 |
| Moyenne | 804 712 → 543 366 | −32,5 % | 204,5 → 176 | 7,74 → 9,45 |

Les planches de textures de la ville et de la lumière passent de 235 316 825 à 207 180 629 octets (224,4 → 197,6 Mio). Cette somme inclut les niveaux réduits présents dans les images. Elle exclut les tampons d’écran, les cartes d’ombre et les textures des autres modules.

Reproduire avec `node outils/godot.mjs lancer res://ville/outils/champ.tscn 50`. Lire les lignes « Couleur ». L’estimation part du comptage de surfaces de `essais/poids.gd` avec champ, distances, niveaux de détail et rayons d’occultation. Pour la ville, elle retire les doublures réservées aux ombres et compte aussi les grilles que le nuanceur replace devant l’œil. Sans cette correction, la ruelle perdait artificiellement quatre grilles. Le nombre réel d’appels dépend du moteur et des passes supplémentaires.

Le temps écoulé pour les scripts et la physique est mesuré pendant 60 images à cadence fixe après 3,5 secondes simulées de stabilisation. La machine est partagée et le module des corps a évolué entre les relevés. La hausse observée, particulièrement dans la ruelle, ne permet pas d’isoler le coût du marché. Le gain de 32,5 % porte sur les triangles. Le temps graphique et l’image finale restent à vérifier sur matériel réel.

## Ce qui change

- Les cinq maillages du pavage passent de 264 264 à 78 792 triangles. Le pas proche reste de 12,5 cm. La carte passe de quatre demi-flottants à quatre octets avec une erreur maximale de 0,79 mm sur la hauteur. La collision utilise la même échelle.
- Les débris en dehors du champ élargi et de la distance de fondu sont écartés par cases. À 10 h sur la place, les décors, débris compris, passent de 299 446 à 167 434 triangles et de 91 à 53 appels. Les six lots du marché dans ce cadrage ajoutent 12 261 triangles. Les murs conservent leurs écrans d’occultation.
- En Belle, deux cascades couvrent 84 m, avec une première coupure à 20 m et un atlas de 2 048 pixels de côté. La grille de brume passe de 128 × 128 × 128 à 112 × 112 × 96 en dimensions nominales. Le souk garde sa densité et sa profondeur de 55 m. Les 33 échantillons sur 43 à l’ombre des bâtiments à 17 h restent à l’ombre, hors ombres des nouvelles tentes.
- Le SSIL et le SSAO sont à demi-résolution en Belle, en qualité moyenne. La parallaxe du sol utilise 7 à 15 pas au lieu de 9 à 22. En Légère, les normales et l’occlusion des joints remplacent la parallaxe, la lumière précalculée remplace le SSIL et les rais projetés remplacent la brume volumétrique. Le SDFGI reste désactivé.
- Pour 60 i/s en 1080p sur carte moyenne, le budget est de 16,7 ms par image. Les temps hors rendu sont compatibles avec ce budget dans les quatre vues. Pour 30 i/s sur puce intégrée, le budget est de 33,3 ms. À partir de 22 i/s, il faut retrancher environ 27 % du temps d’image total pour atteindre 30. La baisse de géométrie seule ne garantit pas ce résultat.

## Fabrication et contrôle

Les sept échoppes et les deux charrettes forment neuf lots opaques à deux niveaux de détail. Les rayures et les motifs des tapis réutilisent les photos de tissu. Les vendeurs regardent leur comptoir. Le point visé par le client se trouve 2,7 m devant le vendeur.

- `node outils/godot.mjs script res://ville/outils/three/refaire_relief.gd` reconstruit le relief à partir des données locales de la ville.
- `node outils/godot.mjs script res://ville/outils/three/importer_reperes.gd -- --marche` reconstruit uniquement `ville/marche.scn`. Le calcul inclut les trois tables de fruits préexistantes et les empreintes des nouveaux obstacles. Les deux régions remplacent celles de la ville à l’ouverture.
- `node outils/godot.mjs script res://ville/outils/essai_marche.gd` balaie trois voies avec un cylindre de 3 m de diamètre et vérifie les trajets à pied et à cheval, les postes et les accès des clients.
- `node outils/godot.mjs lancer res://essais/nuanceurs.tscn 40` contrôle les matières, y compris les 21 défauts de terre.
