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
