# Atelier de couture · 14 personnes, 19 coupes

La scène `res://corps/couture/duo.tscn` ouvre un essayage en boucle. Elle montre le marchand et la porteuse pendant la marche, le demi-tour, l'arrêt, l'assise, le tailleur puis la flexion. Les deux scènes de photos et la marche à suivre pour intégrer les personnages sont décrites dans [BRANCHEMENT.md](../../jeu/corps/couture/BRANCHEMENT.md).

## Relancer à la racine du dépôt

La variable `MH_DATA` désigne le dossier local `data` de MakeHuman, avec `3dobjs/base.obj`, `rigs` et `targets`. Indiquer l'exécutable Blender 5.3 dans `BLENDER` s'il est absent du PATH. Les portraits de référence doivent déjà exister dans les ressources fines du jeu. Aucun téléchargement.

```sh
node outils/couture/mesurer.mjs
node outils/couture/fabriquer.mjs marchand --jebba --serie
node outils/couture/fabriquer.mjs marchand porteuse --serie
node outils/couture/fabriquer.mjs marchand_ville porteur_marche paysan_berger porteuse_simple apprenti_atelier --serie
node outils/couture/fabriquer.mjs --serie
node outils/godot.mjs lancer res://corps/couture/outils/controle.tscn 50
node outils/godot.mjs lancer res://corps/couture/outils/mesure.tscn 40
node outils/godot.mjs verifier
```

La commande sans nom traite toutes les lignes de `costumes` dans `mesurer.mjs`, une personne à la fois. Chaque ligne associe une morphologie et une tenue de référence à un patron, un dessus, des couleurs sRGB, une largeur de lé, une largeur de bas et éventuellement une hauteur d'ourlet, en mètres. Utiliser une coupe existante ou tracer un patron supplémentaire dans `patrons.py`, `dessus.py` ou `metiers.py`. Vérifier les emplacements de chaque pièce dans `cuisson.py` lorsque deux dessus nouveaux partagent la planche.

La clé de fabrication `cle` distingue les vêtements d'un même `corps`. Les fiches ajoutées par `autre` reprennent les mensurations de leur profil et choisissent leurs pièces avant la couture. Les cinq clés supplémentaires ont chacune leur propre maillage et leur propre cuisson. Pour ajouter une nouvelle paire, compléter aussi `SECONDE` et les demandes de tenue dans `personne.gd`. Les bains de la robe et du dessus varient par identité. Leurs paramètres d'instance ne changent ni la peau ni la matière commune.

Les vêtements de travail ont un ourlet foncé dans la teinte du vêtement. `galon` réserve la broderie au marchand, au lettré, à l'ancien et à la mère en fête. `lien` choisit la corde, le cuir, l'étoffe ou une taille libre. L'épingle du haïk retient le pan en diagonale. Le gilet suit la courbe de la tunique et le capuchon laisse le cou libre.

- `--serie` reproduit le calcul livré avec six itérations par pas au lieu de huit. Sans cette option, la relaxation plus longue peut déplacer certains plis.
- `--jebba` rend la jebba complète avec ceinture et chaussures, avant la pose du burnous. `--revue` rend la tenue finale sans importer.
- `--rapide` saute les quatre tirages Cycles. La simulation et la cuisson ne changent pas.
- `--essai` garde les données de l'habit et les cartes dans la revue pour refaire seulement l'import Godot. Ne pas joindre ces caches à la livraison.
- La fabrique relève les poses dans Godot, lance une seule instance de Blender sur quatre fils, puis assemble les quatre niveaux dans une ressource Godot compressée par profil. Ce format conserve les attributs particuliers du visage et les transformations du squelette du jeu.
- Le mannequin complet sert au calcul dans le répertoire temporaire d'une exécution. Le lanceur efface ce répertoire en sortie. Seuls les habits portés, le portrait et les extrémités visibles entrent dans la scène de rendu. Les PNG d'atelier sont sous `.moteur/revue/couture/`.

## Anatomie et fabrication

D'après `Docs/CARRURES.md` et `Docs/CORPS.md`, le passage au squelette commun et la sélection de peau visible sont deux étapes distinctes. Les mesures comparent les triangles MakeHuman complets aux mêmes triangles après mise au repos sur le squelette, à taille de référence de 1,75 m. Les repères de coupe suivent la clavicule et la hanche. Aucun rendu du mannequin.

| Mesure en mm | Marchand, source puis jeu | Porteuse, source puis jeu |
| --- | --- | --- |
| Largeur et profondeur du tronc | 323 × 260 puis 323 × 260 à 1,07 m | 242 × 165 puis 242 × 165 à 1,12 m |
| Épaule au poignet par le coude | 515 puis 527 | 486 puis 527 |
| Étendue maximale des sommets de la main | 210 puis 213 | 189 puis 191 |

Le tronc à la taille et la taille des mains concordent. Les écarts aux épaules et aux hanches tiennent aussi à la mise en pose. Les bras du squelette commun sont plus longs, surtout chez la porteuse. Le prototype garde les longueurs et les noms d'os. Il reprend le portrait validé, ses attributs d'expression et le turban, puis réoriente les paumes et les phalanges. La cheville et la babouche partagent les mêmes arêtes.

Dans Blender, `toile.py` résout les contraintes de chaîne, trame, biais et flexion par projection de positions. Les coutures unissent les sommets avant la détente. Le mannequin complet sert aux contacts, puis la couche inférieure sert d'appui à la suivante. La gravité, la résistance au mouvement, l'épaisseur de contact et les épingles de taille font travailler le tissu. Les masses surfaciques de travail sont 370 g/m² pour le vêtement principal, 550 pour le burnous et 265 pour le voile. Ces paramètres visent un aspect de laine et de lin. Ils ne constituent pas une mesure de tissus historiques.

Les poids viennent du triangle anatomique le plus proche, avec interpolation barycentrique et lissage. Les trois poses basses repassent en simulation. Le héros et les deux profils de l'escorte ont une forme supplémentaire pour la selle. Le transfert du cavalier lit la phase de la monte dans les deux sens. Une cinquième forme, réservée au héros, déploie le haut de la chausse pendant le franchissement. Elle partage l'animation de la jambe. La prière utilise les mêmes guides que la marche, orientés vers les tibias quand les genoux touchent le sol. Les positions et normales résultantes sont ramenées dans le repère du maillage avant déformation par le squelette. Le jeu mélange ces formes progressivement. Huit guides amortis suivent les genoux et les chevilles. Les panneaux reculent ou avancent au contact des jambes. Il s'agit d'une approximation sans simulation générale des collisions entre couches en jeu.

La carte de 1 024 × 1 024 regroupe la pente de la normale dans le plan tangent, l'occlusion par rayons courts et le dessin des galons. Le second patron de chaque métier réduit cette carte à 512 × 512 après cuisson. Les UV de coupe sont communs aux quatre distances. La planche du profil est compressée en S3TC avec ses niveaux réduits. Le tissage fin est lu sur la planche commune du jeu. Le relief et le fil s'atténuent avec la distance.

## Choix de production

Les anciennes tenues construisaient les volumes par sections autour du corps. Ici les longueurs de repos viennent des panneaux à plat. Les marges de couture, le tombé sous le poids, les contacts, puis le travail de repassage déterminent les grandes formes avant l'allègement.

L'étude [HABITS](../../Docs/HABITS.md) sert de grille de contrôle. [Sable](https://unity.com/resources/shedworks-sable-modular-design-approach) a guidé la composition des pièces par profil. Pour [The Witcher 3](https://progressbar.com.au/features/interview-jamie-bury-lead-animator-at-cd-projekt-red/), le travail sur les robes assises a inspiré la combinaison d'une simulation et d'une correction liée à l'animation. La démarche de cet atelier conserve des poses calculées à l'avance. La marche et le freinage utilisent les guides du squelette.

Les temps dépendent du profil et de la charge des autres tâches. Avec les poses disponibles et les quatre vues, le passage de série a pris de 28 à 114 s par personne, environ 45 s au milieu de la série. Prévoir en plus le chargement des poses dans Godot et l'attente éventuelle du verrou d'import.

## Retours du banc et du cavalier

La pose du banc et le pan ne se mettaient pas en place au même rythme. Sur la première reproduction de la sixième vue, le bassin était encore à 603 mm, avant de descendre à 555 mm. La phase atteinte au cliché varie selon la cadence du passant. L'ancien essai laissait le film finir avant de mesurer et écartait les 15 premiers millimètres de la main près du poignet. Au moment du cliché les deux mains descendaient environ 60 mm sous la tunique. Le pan suit maintenant la descente du bassin. Le poignet accompagne le genou, même pendant le bref enfoncement au contact du siège. Le premier relevé de la descente sur la version précédente signalait 264 écarts. La série élargie vérifie 602 appuis de près et 830 à distance, en plus de 1 472 contrôles sur les quatre poses fixes et de 209 poses de prière.

La dernière opération de l'import, `reprises.gd`, reprend les coupes déjà cousues, les plis en selle et le rabat. Aucun calcul sur les sommets en jeu. La mesure de taille utilise la section réelle du mannequin conservée dans le lien, en retirant environ 28 mm de marge et de relief. C'est une estimation du surplomb maximal au-dessus de la ceinture. La torsion de la corde peut déplacer un échantillon de quelques millimètres. Cette mesure ne décrit pas l'espace sous chaque pli de la poitrine.

L’ancienne géométrie échoue à onze mesures de la contre-épreuve. Le plus grand dépassement de la coupe à la taille valait 109 mm. La cassure d’épaule atteignait 54°, le bord de robe descendait localement de 11 mm, le repli du sac ne revenait que de 0,2 mm. En selle, la tunique cachait dix points sur 75 de la ceinture. La bande de cuir croisait la manche. Après reprise, le dépassement vaut de 30 à 36 mm, la cassure est ramenée à 25°, la pointe à 4 mm et le rabat revient sur 5,5 mm.

Les mesures ci-dessous se refont dans les scènes de `res://corps/couture/outils/` à 30 images par seconde avec `--headless --fixed-fps 30`.

* `appuis.tscn` reproduit le passage debout, assis, puis contrôle les deux mains sur le banc, au sol, sur les talons et accroupi aux quatre distances. `-- --entrees` et `-- --fixes` permettent de lancer séparément les deux séries. L’option `-- --entrees --loin` répète la descente à quinze mètres, quand les jambes et le bassin peuvent finir sur des poses différentes.
* `prise.tscn -- --partie=1` mesure aussi les deux mains du passant dans la sixième vue de la vraie tournée, pendant l’évaluation des os. En pleine descente, il faut dégager les mains et les poignets. Une seconde mesure douze pas plus tard impose le contact. En mode sans rendu la même vérification fonctionne sans VUES.
* `oraison.tscn` évalue onze instants de prière par coupe. Hors de l'appui sur les talons, les mains peuvent pendre, se croiser ou se poser au sol. Le contrôle recherche les traversées sans imposer l'horizontale du banc.
* `contre_epreuve.tscn` compare l'étoffe à la coupe de taille, mesure le changement de pente sur l'épaule en course, la couture et la pointe de l'ourlet en marche, le retour du cuir du rabat, puis le revers et les intersections de la ceinture et de la sangle en selle.
* `manches.tscn -- --fin --foulees` vérifie les contacts entre cape et manches aux quatre niveaux de détail.

| Personne habillée | Triangles de près | Niveau 1 | Niveau 2 | Niveau 3 |
| --- | ---: | ---: | ---: | ---: |
| Héros | 11 909 | 5 079 | 2 181 | 1 096 |
| Porteur | 11 028 | 4 800 | 1 856 | 884 |
| Porteur du marché | 11 193 | 4 391 | 1 729 | 861 |
| Paysan | 11 580 | 5 264 | 2 265 | 1 072 |
| Boulanger | 11 117 | 4 377 | 1 719 | 844 |

Ces nombres sont identiques avant et après. Deux surfaces aux deux premiers niveaux, une aux suivants. Les textures et le nombre d'os sont inchangés. Le contrôle de réserve mesure 219 561 triangles en marche pour 48 personnes, 96 surfaces et 23,3 Mio de textures. Le rang serré monte à 347 153 triangles, la règle de détail à moins de 5 m restant prioritaire.

### Épreuves dans le jeu

Avec un dossier de destination dans la variable VUES, lancer `res://corps/couture/outils/prise.tscn -- --partie=1 6 9 10 11` puis `res://corps/couture/outils/prise.tscn -- --partie=1 --plis --noms`. Employer Forward+, `--fixed-fps 30` et une fenêtre hors écran. La scène hérite de `res://essais/tournee.gd` et utilise le monde, les personnages et le soleil de la tournée. Seuls les clichés demandés sont dessinés. La caméra coupe le lointain à 16 m et désactive la mise à l'échelle temporelle. Les portraits supplémentaires placent les modèles dans la rue du premier cliché. Les prises sont dans [vues-reprises](vues-reprises/).

Le geste debout des passants peut relever le bassin d'une personne placée directement en tailleur par la tournée quand `p.assis` reste faux. Le correctif relève de `foule/gestes/attitudes.gd`. Dans `avancer`, juste après avoir lu le corps et avant de choisir une attitude debout, appeler `annuler(c)` puis sortir si `c.pose in [&"assis", &"assis_siege"]`. Aucune modification du code de foule ici.

### Lecture de la planche

[Douze vues du jeu](vues-reprises/planche.jpg). De gauche à droite et de haut en bas, les trois premières montrent les mains au banc, l'épaule en course puis la selle. Suivent le potier, le matelot et l'auditeur 3, puis les deux porteurs et le boulanger. Le dernier rang montre le paysan, le bord de robe en marche et la sacoche. Les clichés individuels sont des images du moteur, sans retouche.

Pour recomposer la planche à partir du même dossier VUES, passer `--headless --path jeu --script res://corps/couture/outils/planche_reprises.gd` à Godot.

### Ordre des couches et giron

En se mettant à genoux, la hanche pivote alors que la cuisse avance. Une tunique surtout liée au bassin laisse le pantalon devant elle. Le contrôle des appuis vérifiait que les mains restaient au-dessus du tissu sans jamais comparer le pantalon à la tunique ni au tablier.

- [Kingdom Come Deliverance, Warhorse Studios](https://media.gdcvault.com/gdceurope2015/Barak_Tomas_KCD%20Character%20Clothing.pdf#page=21) décrit la mesure des recouvrements et la compression des couches intérieures. [La suite](https://media.gdcvault.com/gdc2025/Slides/Molnar_Gabor_Dressed_to_Quest.pdf#page=70) distingue les groupes toujours masqués. [The Witcher 3, entretien avec Jamie Bury](https://progressbar.com.au/features/interview-jamie-bury-lead-animator-at-cd-projekt-red/) combine une pose animée avec des corrections physiques.
- Le patron fixe l'ordre dans `ordre.gd`. Dans UV2, le premier nombre indique la couche et le second repère le devant, le dos, la manche ou le flanc. Le code 3,25 désigne le retour cousu du tablier. La couleur change sans changer les contacts.
- À l'import, `outils/superposer.gd` distribue le poids entre ceinture et guides de cuisse. Le pli central prend les deux jambes. Les formes déjà cousues sont exprimées dans ce nouveau repère pour ne pas appliquer deux fois la flexion. Le seroual rentre sous la tunique. `outils/doublure.gd` réemploie le tissu toujours caché pour fermer le tour du tablier quand la maille le permet.
- En jeu, `giron.gd` suit les deux segments hanche-genou. Les quatre niveaux utilisent les os existants. Au niveau proche seulement, `contacts.gd` transmet les axes de cuisse et appelle le lecteur de `naturel/tissu.gd`. Le nuanceur soutient les pans sur les cuisses, les rotules et les manches sur les avant-bras. La pression de la main passe en dernier. Les invités du rang partagent le geste et gardent leur propre matière. Une consigne de caméra explicite est lue avant le verrou temporaire du clip, pour conserver les appuis pendant la prière.

#### Reproduire les mesures

Depuis la racine, lancer `node outils/couture/essai_couches.mjs --detail`. La variable GODOT permet de choisir le moteur. Le lanceur efface ses relevés temporaires. Il échoue si une série est incomplète, si une couche attendue manque, si un portrait manque ou si un seul rayon contrôlé détecte une inversion.

La séquence dure 53,9 secondes à chaque cadence. Elle inclut arrêt, marche, course, banc, tailleur, accroupissement, selle, retours et quarante secondes de prière. Godot fournit les matrices finales, les poids des formes et les capsules par image. Le contrôle reconstruit sur processeur les sommets proches et compare, par rayon, les profondeurs des triangles de chaque couche. Chaque tenue partage son étoffe entre les portraits. Les deux mains sont recalculées pour chaque portrait.

- `--photo` reprend les cinq emplacements du premier rang à 21,267 s de prière, avec deux occurrences du forgeron. Les témoins anciens échouaient tous, avec jusqu'à 67 mm de dépassement.
- `--tenue=apprenti_atelier` rejoue uniquement cette tenue, y compris les quatre portraits et les deux cadences. Sans ce filtre, le test complet parcourt les 19 tenues.
- `--dense` porte la grille de chaque cuisse de 13 × 37 à 37 × 109, devant et derrière. `--giron` isole ces mesures. Le revers d'une jambe repliée est distingué du mollet libre.
- Le test complet ajoute le buste et la ceinture des deux côtés sur 15 × 27 points et chaque paume sur 9 × 11 points. `--atelier` isole les gestes de base en omettant le relais des passants.

Ces rayons vérifient les zones de contact de la maille proche. Ils ne constituent pas une lecture exhaustive de tous les pixels d'une caméra ni un test des contacts entre deux personnes. Vérifier aussi les bretelles, les aisselles, les bords et les angles rasants à l'image. Le contrôle des manches sous la cape reste dans `outils/manches.tscn`.

#### Images

[Avant en haut et après en bas](vues-couches/avant-apres.jpg) · [Sur le banc](vues-couches/banc.jpg) · [Toutes les vues](vues-couches/)

Avec un dossier existant dans VUES et le moteur lancé hors écran à 30 images/s, utiliser `--path jeu res://corps/couture/outils/photos_couches.tscn`. Les fichiers `priere-1-000.jpg` à `priere-8-180.jpg` donnent les huit temps sous les angles 0°, 39° et 180°. Les cinq tenues sont celles du porteur, du forgeron, du paysan, du boulanger et du porteur de marché.

Pour reprendre la vue 12 dans la lumière de la tournée, lancer séparément `--path jeu res://corps/couture/outils/vue_rang.tscn -- --partie=1`. Le dossier MESURE reçoit les deux prises nommées `avant.jpg` et `det-1-12.jpg`. Lancer `--headless --path jeu --script res://corps/couture/outils/planche_couches.gd` pour appliquer la même courbe de luminosité aux deux et réunir les images dans VUES.

### Finitions et prises comparées

La dernière passe de `importer.gd` s'applique aux quatre niveaux avant de créer les variantes sans manteau. Les retouches emploient les sommets du patron et la carte de relief existants. La fabrication du modèle lit les bords réels du corsage et les repères UV du patron. Le jeu ne projette aucun triangle à chaque image.

- Sur le port fermé de l'ancien, les deux bords du manteau se rejoignent sur l'épaule et sous le gousset. La manche passe dans l'ouverture ainsi créée. Le modèle sans manteau conserve sa robe complète.
- Les manches du gilet et du manteau se resserrent au poignet. Les deux lèvres du gilet partagent la pente de l'épaule. Les bretelles du tablier reprennent les poids du triangle de tunique qui les porte.
- Le col reprend le bord de l'encolure. Les pointes de coiffe sont posées sur le relief du dos à la fabrication. L'attache suit la tête et la pointe suit le thorax. Cela reproduit une retombée au repos, sans calcul de gravité en jeu.
- L'ourlet du cavalier et son retour suivent les mêmes plis. Les deux courbes du revers de cape en selle se raccordent avec une tangente commune.
- Quand le relais naturel enregistre le salut, il garde sa pose de contact. Pendant le fondu, la rotation du bras laisse passer les mains devant les pans. Les prises explicites du récit gardent la priorité.

Depuis la racine, `node outils/couture/essai_couches.mjs --finitions` relève les 19 tenues et leurs portraits, dont les pointes des coiffes à cinq instants de la prière. Sans option, la série inclut ces contrôles et les rayons sur les passages à 30 et 60 images/s. Le contrôle porte sur la maille proche. Il mesure la géométrie des vêtements et les distances aux triangles d'appui, sans juger de la couleur ni de la lumière.

À la prosternation, les guides compriment ensemble les deux couches des tabliers de toile lorsque la tête descend sous le thorax. Le partage d'un squelette dans un rang conserve ce besoin. Les rayons verticaux vérifient également les deux prosternations depuis les triangles du haut du dos. Dans la vue 12, le thorax est encore relevé.

#### Comparaisons éclaircies

L'original est à gauche dans les gros plans et en haut sur les vues larges. Chaque paire reçoit la même courbe de lumière.

1. [Rue à 14,6 s](vues-finitions/rue.jpg) · [Manteau](vues-finitions/manteau.jpg) · [Dos](vues-finitions/manteau-dos.jpg)
2. [Potier](vues-finitions/potier.jpg) · [Matelot](vues-finitions/matelot.jpg) · [Troisième auditeur](vues-finitions/auditeur3.jpg) · [Épaules](vues-finitions/gilet.jpg)
3. [Vue 12 de la tournée](vues-finitions/det-1-12.jpg) · [Col](vues-finitions/col-paysan.jpg) · [Foulard](vues-finitions/col-porteur_marche.jpg) · [Prosternation](vues-finitions/nuque-paysan.jpg)
4. [Boulanger](vues-finitions/dos-boulanger.jpg) · [Tablier](vues-finitions/tablier-forgeron.jpg) · [Ourlet](vues-finitions/ourlet.jpg) · [Cape en selle](vues-finitions/selle.jpg) · [Les 21 comparaisons](vues-finitions/)

Pour refaire les gros plans, conserver une copie des 19 ressources habillées de référence dans MESURE. Créer deux sous-dossiers `avant` et `apres`. Lancer hors écran à 30 images/s la scène `res://corps/couture/outils/photos_finitions.tscn` avec VUES dirigé vers le premier et `-- --original`, puis vers le second sans cette option. Le remplacement de la référence reste en mémoire pour la durée de la prise. Pour un seul modèle, ajouter par exemple `--choix potier` aux arguments de la scène.

Pour la rue, la scène `vue_manteau.tscn` reprend le film à 24 images/s avec `-- --film --de=350 --a=351`. Elle limite la vue à 16 m le temps de la prise. Placer les deux images de la rue sous le nom `rue.jpg` et celles de la tournée sous `det-1-12.jpg` dans les deux sous-dossiers correspondants. Diriger VUES vers le dossier de tirage et lancer `--headless --path jeu --script res://corps/couture/outils/planche_finitions.gd`.
