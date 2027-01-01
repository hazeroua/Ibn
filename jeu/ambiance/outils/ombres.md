# Lumière dans l’ombre

## Ce qui a changé

L’[étude de Valve sur l’éclairage dans Half-Life 2 et Max Payne 2](https://cdn.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf#page=5) montre comment orienter la lumière indirecte sur les objets mobiles. Les volumes existants donnent ici l’ouverture du ciel, les rebonds et les feux. La normale distingue le sol de la voûte. Le gris à 18 % a révélé que les personnes recevaient déjà plus de lumière que les murs. Les creux cuits, les pigments et l’étalonnage contribuaient aussi à boucher les noirs. La luminance linéaire de la cape passe de 0,0204 à 0,0335.

Pour les matières qui disposent d’un calcul direct, l’atténuation de l’astre indique l’ombre portée. Les autres estiment l’abri à partir de la normale et de l’ouverture du ciel. Cette approximation est moins précise devant un obstacle à ciel ouvert. Les anciennes matières standard du paysage lisent deux volumes de jour, trois la nuit. Elles partagent les mêmes images et maillages.

## Le pavage à froid

Le [portage de Detroit sur PC](https://gpuopen.com/learn/porting-detroit-1/) distingue la compilation du programme et celle du pipeline par le pilote. [Godot](https://docs.godotengine.org/en/stable/tutorials/performance/pipeline_compilations.html) prépare un programme générique en chargeant les maillages et les matériaux. Il peut l’utiliser pendant la compilation des variantes spécialisées.

Sur Vulkan et la puce intégrée d’essai, le défaut se reproduit sur les seules grilles de rue. Avec le rebond complet dans `light()`, à 11 h, deux images correctes sont suivies d’une image noire au changement du compteur de spécialisations. À 17 h 48, les 100 points peuvent changer ensemble sans déplacement ni changement d’heure. Le test du premier dessin seul manquait ces défauts.

| Essai à froid, même caméra | Résultat |
|---|---|
| Code de rue tiré de Git, avant le chantier | Aucune image noire sur les deux essais |
| Rebond dans la boucle des lumières | Défaut reproduit |
| Sans marche de relief, sans reflets de flaque ou sans découpe, séparément | Défaut reproduit dans chaque cas |
| Même diffusion calculée dans le fragment, ombre appliquée dans la lumière | Aucun dessin noir sur les deux essais |

Ces essais isolent le déclencheur dans le jeu. Ils ne départagent pas le compilateur du moteur et le pilote. La rue et les débris transmettent maintenant la couleur diffuse du fragment à la lumière. La contribution n’est ajoutée que pour l’astre. Pas de nouvelle passe ni d’attente au chargement. La couche et le niveau de détail de la pierre sont choisis avant la marche. Le calcul du raccord ne prend que les deux racines carrées utiles sur neuf distances.

## Le soir sur la place

À 17 h 48, le facteur nocturne est encore nul. La retenue des maçonneries suit donc le couchant et l’ouverture déjà lue dans le volume. Elle s’efface complètement à la nuit. Les deux piliers et les deux pans de mur sont échantillonnés à hauteur identique, hors grilles et portes. La luminance est mesurée après conversion du tirage sRGB en lumière linéaire.

| Heure | Rapport façade/fond avant correction | Façade | Fond | Rapport après |
|---|---:|---:|---:|---:|
| 17 h 48 | 1,65 | 0,11134 | 0,01975 | 5,64 |
| 18 h 15 | 1,73 | 0,09506 | 0,01968 | 4,83 |

Sur les images du chantier initial, les médianes de visage sur 255 passaient de 59 à 78 pour le forgeron, de 25 à 52 pour l’homme en bleu et de 5 à 77 sous la lampe. Les derniers tirages conservent ces valeurs à un point près.

## Contrôles

* Avec rendu, `mesurer_ombre.tscn` dessine les maillages de rue du jeu dès la première image. Il lit 10 000 points par dessin, à chaque heure entière et aux deux heures du couchant. Les quatre horaires clés sont dessinés trois fois. Une seule image défectueuse fait échouer la série. Sur profil neuf, aucun point noir sur 340 000. Le témoin à 11 h donne 0,102 % d’écart. Avec `-- --saboter`, seul le deuxième dessin de 18 h 15 est noir et la scène échoue.
* `photos_ombre.tscn` produit neuf JPEG dans `VUES` en 170 s au maximum. Le tirage suit le premier dessin de chaque cadrage. Le pavage est contrôlé au départ et dans les huit vues urbaines. Le neuvième cadrage reprend le septième à 18 h 15. Pour comparer à la lumière antérieure au chantier, ajouter `-- --ancien` et choisir un dossier différent. La météo, les postes et les appuis sont reproductibles. Les figurants hors cadre et les menus sont désactivés.
* Sans rendu, `photos_ombre.tscn` avec `--headless` contrôle les poses et les sondes. Ajouter `-- --lire` pour contrôler aussi les pixels des tirages existants, les visages et les rapports de luminance. Avec le pilote sans écran, Godot ne dessine aucun pixel. Pour les prises, employer un bureau invisible distinct et un profil temporaire neuf, sans purger les caches du joueur.
* Avec `--headless`, `mesurer_ombre.tscn` contrôle les programmes, la grille de gris et le coût de départ. Le modèle diffus exclut les reflets, les effets de contact écran et l’appoint ponctuel des lanternes. La dispersion compare les matières avant la retenue volontaire des maçonneries et la retenue nocturne. Avec `VUES`, il vérifie aussi le pavage des photos et les deux arcades. Avec `VUES_AVANT`, il compare le soleil sur les points clairs de la place sélectionnés dans la référence.


## Coût et durée

Sur la puce intégrée d’essai, Godot 4.8 avec Vulkan Forward+, premier dessin de la place à 1 152 × 720. Le chronomètre part de la création de la scène, inclut le montage du décor et s’arrête à la lecture des pixels. Chaque essai emploie son propre profil. Les caches du pilote et la charge des autres programmes ne sont pas contrôlés.

* Sur profil neuf, 114,79 s avec le rebond initial et 120,29 s avec la correction finale. Une version intermédiaire mesurait 114,53 s. On ne peut pas conclure à une accélération du premier lancement complet.
* Avec la ville déjà chargée lors d’un lancement précédent, les neuf vues ont pris 132,21 s avant et 159,07 s après. Le second essai renouvelait aussi les programmes des murs. Les temps ne préjugent pas de la durée d’une partie ni du débit de rendu.
* Pour isoler une mise à jour de la rue seule, deux copies du même profil préchargé ont reçu en mémoire le programme de rue avant ou après correction. Même très faible variation du seuil de réflectance dans les deux cas pour provoquer une compilation. Premier pavage en 33,96 s puis 29,79 s. Une paire de mesures ne suffit pas à prévoir le gain sur une autre machine.

La scène de jeu n’attend aucune compilation supplémentaire. La marche de relief reste réglée par la qualité. Aucun appel de dessin, triangle ou volume de lumière supplémentaire pour le sol ou le soir. Le coût graphique par image et le débit à 1 080 lignes restent à mesurer sur les cartes visées.

Au départ, avant et après le chantier, 529 025 triangles, 150 appels estimés et 71,30 Mio de textures de lumière (volumes et tables uniquement). Le temps de scripts et physique est mesuré sans rendu sur 60 images après 45 images de mise en route. Le relevé initial était de 20,83 puis 20,91 ms par image. Sur machine partagée, les nouvelles mesures donnent 21,45 et 14,83 ms avant, 50,61 et 20,37 ms après (également 19,02 ms lors du contrôle des anciens tirages). Ce temps écoulé inclut les attentes du système et varie fortement entre lancements.

Le contrôle des anciens tirages détecte le sol noir sous l’établi dès la première vue et les deux arcades trop plates. Sur les nouveaux tirages JPEG, 0 échantillon noir sur 15 552 à la place. Sur les 12 672 points de pierre en plein soleil, la luminance moyenne passe de 0,456161 à 0,456162, soit 0,00016 % d’écart.
