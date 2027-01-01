# Tenues cousues

Le héros, les acteurs du récit, les personnages de la tente et les deux cavaliers de l'escorte portent les maillages de ce dossier. Le contrôleur du héros conserve la marche, les appuis, la réception, les mouvements des doigts, les transitions de selle et la pause. La fabrique conserve la classe `CorpsAnime`, les 69 os du jeu et les quatre portraits par profil de passant. Les huit guides de jupe gardent leurs indices. Six guides indépendants de manteau les suivent en fin de squelette.

## Raccords actifs

La rue, les villages, les orants et les bergers passent par `Couture.passant`. La coiffe lue à la création du passant doit rester celle de son portrait personnel. La version lointaine est commune aux variantes. L'utiliser pendant la création empêcherait le village de distinguer deux anciens et pourrait laisser un banc vide.

Dans `PriereFoule._fabriquer`, le portrait est transféré avant le vêtement. À l'entrée du vêtement dans l'arbre, `_raccorder` retrouve le squelette du meneur par le portrait. Seule la pose est commune. La régie conserve le premier visage et les sept autres maillages de chaque invité. La pose en tailleur est conservée pendant une coupe de caméra.

## Choix et coût

`Couture.heros()` ouvre le catalogue au chargement du héros. En scène autonome, appeler `Couture.precharger()` avant de remplir la réserve. Cette opération est sans effet si les maillages sont déjà chargés. La fabrique garde les bibliothèques de gestes, les modèles de référence des pivots, les peaux et la matière de chaque tenue. Le tirage des bains et des coupes utilise une graine locale. La tenue d'un acteur reste donc stable pendant les changements de plan.

| Profil | Coupe habituelle | Seconde coupe |
| --- | --- | --- |
| Marchand | Jebba ceinte et manteau ouvert à manches | Robe droite de ville et turban |
| Porteur | Gilet et corde | Tablier et lien de cuir |
| Paysan | Tunique sur pantalon | Burnous de berger |
| Porteuse | Voile et robe ceinte | Foulard et robe libre |
| Apprenti | Capuchon et cuir | Tunique et corde |

Les autres silhouettes correspondent aux métiers moins fréquents. La tunique ocre de Rachid et les couleurs prévues dans les fiches de la tente sont prioritaires. Le héros garde sa robe claire, sa sacoche et son burnous bleu. Les coupes secondaires ont un relief de 512 pixels de côté. Les autres ont un relief de 1 024 pixels. Les deux derniers niveaux d'un passant réunissent habit et portrait en une surface. Le héros joué garde au moins le niveau intermédiaire pour son regard et les changements de caméra.

Dans chaque vue, la régie de couture lit la caméra active après les mouvements et vérifie les coupes tardives avant le dessin. Elle mesure la distance à chaque habit et change le visage et le vêtement ensemble, même pendant une pause. Les seuils de 6,5, 13 et 24 m ont une marge de 5 % pour éviter les allers-retours. Les sondes de pied et le partage des gestes gardent leur propre cadence.

La régie vise moins de 220 000 triangles, ou 64 % de ce plafond en qualité basse. Les passants actifs de la réserve sont tous comptés. Un orant supplémentaire ne sort du compte de la passe principale que si sa boîte d'animation est entièrement hors du champ. La marge de 20 cm au départ évite les oscillations en bord de cadre. Elle réduit le plus lointain jusqu'au dernier niveau avant de passer au suivant. Sous 5 m, chacun garde le niveau fin, y compris si ces voisins suffisent à dépasser le plafond. La géométrie lointaine ne projette plus d'ombre et le fil fin disparaît avant 4,5 m. Le tissage et le relief utilisent les réglages de lumière communs. La simulation des panneaux reste dans l'atelier.

## Appui des mains

L'ancien réglage ajoutait la même hauteur de poignet au genou pour une robe et une tunique sur pantalon. Il laissait le pouce replié sous la paume. En outre, l'appui spécifique à la couture disparaissait aux deux derniers niveaux et sur les talons.

À l'import, `outils/repassage.gd` comprime le seroual sous la tunique, détend le milieu du pan et pose le tablier par-dessus. L'ourlet et son retour suivent la même courbe. Aux niveaux 2 et 3, le lissage suit les fils du patron, regroupe les points communs aux coutures et corrige la courbure des épaules. Les indices et les nombres de sommets sont conservés.

Dans le jeu, le pli arrive avant le poids de la main. Le coude suit le poignet et le pouce s'ouvre. Sur les talons, les tuniques empruntent le pli du banc pendant que les guides suivent les jambes. La tête et le bassin libèrent les mains à la prosternation. Quand un squelette est partagé, il retient l'épaisseur maximale des coupes portées. Une main peut donc être un peu plus haute sur l'habit le plus fin. Les gestes dirigés et les gros plans du récit gardent la priorité.

Après modification des patrons, lancer `appuis.tscn`. Dans le signal `skeleton_updated`, le test relève la pose finale et applique les poids du squelette aux sommets des vêtements et des mains. Pour le banc, le tailleur, le repos sur les talons et la position accroupie, il projette verticalement les sommets et les centres de triangles de chaque main sur les épaisseurs de tissu, hors manches. Il refuse une pénétration, une main sans appui détecté ou un écart minimal supérieur à 14 mm au premier niveau. L'option de jeu `--detail` affiche les écarts en millimètres pour régler la table `CONTACTS` de `pans.gd`. Ces calculs ne tournent jamais pendant le jeu.

Les 1 472 contrôles d’appui passent. Au niveau le plus fin, le point de contact le plus proche se trouve entre 2,0 et 11,5 mm du tissu selon la main et la pose. Les vues retenues sont dans `outils/couture/vues-appuis`, avec la nouvelle vue `mos-5`. Sur les deux premiers niveaux, il vérifie les quatre variantes des 18 tenues de passants et le héros. Aux niveaux suivants, chaque tenue utilise un seul portrait fusionné. La scène `res://corps/couture/outils/photos_appuis.tscn` requiert une carte graphique et la variable `VUES`. Elle rapproche aussi la caméra des maillages normalement distants pour examiner les dos des niveaux 1, 2 et 3 sous le même éclairage.

## Vérification et images

```sh
node outils/godot.mjs lancer res://foule/outils/essai_details.tscn 120
node outils/godot.mjs lancer res://foule/outils/essai_village.tscn 200
node outils/godot.mjs lancer res://foule/outils/essai_gestes.tscn 90
node outils/godot.mjs lancer res://foule/outils/mesure.tscn 60
node outils/godot.mjs lancer res://corps/couture/outils/appuis.tscn 120
node outils/godot.mjs lancer res://corps/couture/outils/controle.tscn 60
node outils/godot.mjs lancer res://corps/couture/outils/mesure.tscn 60
node outils/godot.mjs lancer res://cheval/outils/essai_barq.tscn 120
node outils/godot.mjs lancer res://essais/tournee.tscn 165 --partie=2
node outils/godot.mjs lancer res://recit/outils/essai_recit.tscn 165
node outils/godot.mjs lancer 90 --essai
node outils/godot.mjs verifier
```

La scène `essai_details` cadre 54 orants et 36 passants en prière, avec une lumière directionnelle et ses ombres. Le relevé va d'une image à la suivante sur 300 images, après 60 images de chauffe. Sans fenêtre, la durée exclut le rendu. Pour chronométrer le dessin, lancer directement le moteur en fenêtre avec `--disable-vsync --fixed-fps 60` et la scène `res://foule/outils/essai_details.tscn`. Le décor de la ville est exclu de cette mesure. Les coupes, le changement de caméra et les rangs serrés sont testés après le chronométrage. L'option de jeu `--mesure-seule` s'arrête après la mesure. L'option `--temoin-fixe` ajoute une série à maillages et caméra inchangés, sans avancer le mouvement ni recalculer les distances.

À 9 h, `essai_village` contrôle les coiffes individuelles et rejoue les 17 ordres d'arrivée aux postes. Avant la correction, un départ attribuait le même turban aux quatre anciens. Quand l'un d'eux travaillait près du banc, le filtre anti-sosies refusait les trois autres pour ce siège. Les 17 départs remplissent désormais les dix places. À chaque nouvelle visite, le temps d'attente de l'ancien voyageur est remis à zéro avant le tirage suivant.

La scène `res://lumiere/outils/photos_mosquee.tscn` utilise le vrai décor et enregistre ses huit vues dans le dossier indiqué par `VUES`. Les preuves sont dans `outils/couture/vues-mosquee` à la racine du dépôt.

Ouvrir séparément `outils/photos_couture.tscn` et `outils/photos_tous.tscn` sous ce dossier. La variable d'environnement `VUES` indique le dossier des JPEG de 1 600 × 900. Sans elle, les scènes utilisent `.moteur/revue/couture/`. Les tirages livrés viennent de Forward+. Sans écran, les scènes projettent les mêmes poses sur processeur, avec un éclairage simplifié et des ombres approximatives.

- `cou-1` à `cou-8` comparent l'ancien et le nouveau personnage dans le même cadre, jusqu'au banc.
- `tou-1` à `tou-6` montrent les quatre groupes, le repos et le héros à pied et en selle.
- `tou-7` tire douze personnes par `passant` avec une graine reproductible. Les tirages de coupes déjà présentes sont écartés pour cette seule photo.
- `tou-8` montre le pied à l'étrier, le franchissement de la selle, l'assise et la descente. La scène utilise le contrôleur de transfert du jeu et les appuis de Barq.

Le contrôle de la réserve installe désormais le modificateur de geste de chaque figurant sur son squelette. C'était l'origine des 48 objets non libérés à la fermeture de l'essai. Le contrôle parcourt aussi les cinq paires de coupes, le berger et la reprise d'un squelette dans la salle.


## Coût mesuré sans carte graphique

La scène `mesure` compare l'ancien et le nouveau personnage proches avec la même graine, les mêmes poses et les mêmes pas. Une surface compte pour un appel de dessin de la passe principale. Les temps sont des médianes de neuf séries de 60 pas, après amorçage. Le coût des huit guides est mesuré séparément, puis ajouté à celui de l'animation. Ces mesures excluent le monde, le travail du pilote et les ombres.

| Personne | Triangles avant → après | Appels avant → après | Animation et guides avant → après |
| --- | ---: | ---: | ---: |
| Marchand | 11 700 → 11 969 | 1 → 2 | 109 → 143 µs |
| Porteuse | 11 698 → 10 899 | 1 → 2 | 116 → 138 µs |
| Héros | 11 699 → 11 909 | 1 → 2 | 92 → 98 µs |
| Moyenne des 14 profils principaux | 11 699 → 11 178 | 1 → 2 | 100 → 121 µs |

Les 19 tenues et leurs portraits demandent de 9 544 à 11 969 triangles au premier niveau. Les quatre niveaux du héros comptent 11 909, 5 079, 2 181 et 1 096 triangles. Une tenue principale utilise 4,33 Mio de cartes en comptant les 3,00 Mio partagés, une seconde coupe 3,33 Mio. La somme des cartes de tous les profils passe de 3,00 Mio à 23,33 Mio avec les niveaux de texture réduits. Ces 24 467 520 octets ne comprennent ni les maillages ni les images du décor. Les couleurs de chaque passant sont des paramètres d'instance.

Le contrôle `controle` compte directement les triangles visibles, y compris les objets portés. Le plafond est partagé par les tenues d'une même vue. Le contrôle calcule séparément le coût incompressible des personnes à moins de 5 m avec tout le reste au niveau le plus bas. En cas de dépassement, seule cette valeur est admise.

| 48 passants | Triangles | Surfaces |
| --- | ---: | ---: |
| Marche | 219 484 | 94 |
| Rang serré haute | 363 097 | 104 |
| Rang serré basse | 363 097 | 104 |

### Prière

Avec 90 priants cadrés, la passe visible de Godot indique 219 594 primitives et 230 appels. Le test utilise Forward+ sous Vulkan, une fenêtre de 1 600 × 900 en arrière-plan, le réglage Belle et une échelle de rendu de 67 %. Sur la série initiale de 300 images, les intervalles ont atteint 9,59 ms en médiane, 1 014,96 ms au 95e centile et 4 225,63 ms au pire. Les temps de rendu mesurés par Godot sur la puce graphique étaient de 5,37 et 4 120,14 ms. Les pics varient fortement selon la charge. Une répétition a été interrompue au bout de 228 secondes avant la 120e image. Ces chiffres ne permettent pas de promettre une cadence en jeu.

Le pic de 4,23 s correspond à une série où la carte graphique a pris jusqu'à 4,12 s. Les maxima sont enregistrés séparément et Godot remonte les durées graphiques avec retard. Aucun journal de cette série ne permet de distinguer avec certitude une attente du pilote, une contention ou une compilation. Les essais suivants ont parfois perdu le périphérique Vulkan à l'initialisation et le moteur a basculé sur Direct3D 12.

Le contrôle distingue désormais les compilations à l'amorçage, les variations du nombre de ressources et de nœuds, le temps d'animation et le rendu. Pendant la mesure, les 90 corps sont déjà construits. La boucle ne charge aucun fichier de couture. Après les 60 premières images, aucune compilation supplémentaire et aucune variation des effectifs ou du nombre de ressources n'ont été relevées. Aucun changement de pilote ni de réglage global du jeu.

Sur la dernière série Vulkan, l’amorçage a compté huit compilations, avec une image à 375 ms. Les 300 images animées suivantes ont pris 8,38 ms en médiane, 10,86 ms au 95e centile et 13,44 ms au pire. La carte graphique a pris 3,06 ms en médiane et 5,41 ms au pire. Le calcul des poses a pris au plus 4,03 ms. Le témoin fixe donne 3,34 et 5,64 ms pour la médiane et la pire image. Une autre série Vulkan sous charge avait atteint 37,65 ms, et le premier démarrage à froid a pris 15,59 s. Le pic initial de 4,23 s après chauffe ne s’est pas reproduit.

Dans la scène complète de midi, les 8 appelés ont rejoint les 54 orants, puis tous sont repartis. Les vues de la mosquée sont distinctes du chronométrage. Dans le gros plan `mos-2`, les yeux des premiers rangs sont de nouveau visibles. Dans `mos-5`, les dos éloignés restent anguleux lorsque la priorité va aux premiers rangs.

### Foule

Dans `res://foule/outils/mesure.tscn`, le relevé de départ est passé de 106 693 à 103 034 triangles et de 62 à 60 surfaces pour la réserve, hors accessoires. Sur 720 pas, la médiane de la foule était de 1,80 ms avant la correction. Les trois relevés après correction ont donné 1,58, 1,67 et 2,56 ms. Le 95e centile variait de 2,45 à 4,14 ms contre 2,69 ms au départ. La charge de la machine empêche de conclure à un gain de temps. Ces mesures n'incluent ni le rendu ni la régie de détail. Les dix contrôles de gestes sont restés valides. Les ressources et leur coût en textures sont inchangés.

Sur un premier passage, le catalogue et les variantes de marche ont été chargés en 643 ms. La médiane de création des 48 personnes était de 7,88 ms et le 95e centile de 9,08 ms. Sur la machine chargée, les temps augmentent.
Avec la bibliothèque de marche et les gestes, le préchargement du catalogue prend 1139 ms au départ. Sur les 48 créations suivantes, la médiane est de 15,48 ms et le 95e centile de 21,04 ms. La scène mesure la partie visuelle, hors recherche de trajet et création de l’agent de navigation.

Une répétition sous forte charge a donné 9,88 ms en médiane et 35,44 ms au 95e centile pour l'entrée en réserve. La durée moyenne du pas d'animation des 14 profils est alors montée à 321 µs avant et 491 µs après. Ces durées sont des temps écoulés sur une machine partagée. Elles varient avec la charge des autres tâches.
Il reste donc un risque de saccade à 60 images par seconde sur une machine occupée. Le remplissage de la réserve au chargement permet de réutiliser les personnes en jeu.
Les mesures ne prédisent pas à elles seules la cadence en jeu. Le premier affichage sur une nouvelle carte peut encore compiler des programmes graphiques.


## Lecture suivant les douze refus de HABITS

Les références sont les photographies du marché dans `VUES` et les tirages Cycles sous `.moteur/revue/couture`. La numérotation reprend [HABITS](../../../Docs/HABITS.md).

| Point | Constat |
| --- | --- |
| 1. Contour | Sur `tou-7`, le pantalon, le tablier, le gilet, la robe droite et le burnous donnent des silhouettes distinctes. Les deux robes à foulard ont encore des masses proches. |
| 2. Appuis | Sur `cou-1` à `cou-3`, le manteau part des clavicules. Sur `tou-1`, le haut du gilet descend sur le torse et le capuchon rouge suit le col. Le revers du burnous se soulève encore un peu trop en marche. |
| 3. Plis | La ceinture et l'épaule donnent les plis principaux. Le coude marque plus près du poignet, mais le tissu paraît encore tendu sur le haut des bras. |
| 4. Bords | Le voile a un retour continu en gros plan. La mère porte le haïk en biais. Certains bords paraissent polygonaux dans les virages. |
| 5. Galons | Le fil de couleur est réservé au marchand, au lettré, à l'ancien et à la mère en fête. Les autres ourlets reprennent une teinte usée de la pièce. |
| 6. Reflets | La trame produit une variation de relief et de couleur. En plein soleil, le lin et la laine clairs restent parfois difficiles à distinguer. |
| 7. Usure | Bas poudrés irréguliers sur `cou-1`, `cou-5` et `cou-6`. La patine du cuir reste discrète. |
| 8. Traversées | Sur `tou-7`, il reste une petite traversée de pantalon à la cuisse du berger. Au sol, des plis de tunique s'enfoncent parfois dans le pantalon. |
| 9. Marche | Les huit guides cèdent devant les appuis. La reprise après un demi-tour est amortie. Dans la prière les guides suivent les tibias, avec un réglage distinct pour les tuniques. |
| 10. Assis | Sur `cou-8` et `tou-5`, les paumes s'approchent des genoux et l'étoffe se creuse entre les cuisses. Les attaches de la ceinture montent avec le nœud. Le flanc du héros agenouillé garde une cassure. |
| 11. Selle | `tou-6` et `tou-8` emploient la même assise. La sacoche pivote avec la taille. La chausse se déploie au franchissement de la selle. La jambe libre traverse encore un pli à la poussée et l'ourlet reste raide lors de la descente. |
| 12. Distance | Les quatre mailles gardent la dominante et la coiffe. Aux deux derniers niveaux le visage est commun aux quatre variantes. Les petits ornements se simplifient. |

Les contrôles numériques ne couvrent pas chaque contact entre deux images. La prière, le tour et les poses basses ont aussi été examinés de profil. Le raccord des trois dernières lignes dans la partie complète reste à la charge de l'intégration de la foule et de l'estive.

## Cas particuliers du récit

Rachid conserve son ocre, ses prises et la commande pour se déchausser. L'effet sur les babouches est une teinte de peau sur la forme existante. Les coureurs d'une même route ralentissent si le compagnon qui précède occupe déjà le passage. Dans la tente, les deux orateurs restent au sol et le troisième acteur reste debout. La première surface du plan comprend désormais le vêtement dans sa pose de dialogue et le portrait. Les deux autres surfaces gardent les traits et les mèches. Les racines de la barbe sont retrouvées par les coordonnées des points d'origine. Le livre d'expressions partagé n'est pas réécrit.

La fabrique ne contient pas de nouvelle position de ville. Le reportage retrouve le départ dans `Monde.DEPART` et les dimensions de la plaque de rues dans la scène de ville. Les coordonnées de la place et du banc sont calculées au moment de la prise.


## Relevé de la livraison

Les deux séries de photos en rendu Forward+ ont pris 150 s pour les comparaisons et 89 s pour les groupes, ouverture et fermeture du jeu comprises. Les deux séries sont dans `.moteur/revue/couture`. Le tirage des douze personnes est reproductible. Il ne garantit pas que deux passants pris au hasard dans la foule n'auront jamais la même silhouette.

- `essai_barq` valide les 52 points. Le test du défilé `essai_recit --armee` valide aussi les appuis des deux cavaliers de tête. Sur 4 668 relevés le plus grand écart à l'étrier mesuré dans le défilé est de 0,11 mm.
- `essai_recit` sans option valide la poursuite, avec 4 144 poses de route. La balade générale et la balade complémentaire de la faune passent toutes les deux.
- `essai_recit --contacts`, `--priere2` et `--tente` ont été lancés séparément. La vérification de la tente sur processeur relève 7,86 mm au maximum entre paume et tissu, une pénétration maximale de 2,81 mm et un décalage maximal de 0,59 mm aux racines de la barbe.
- Dans la deuxième partie de `tournee`, le contrôle du poignet au stand d'épices lit 2,43 cm entre les poses restaurées pour 3 cm attendus. La mesure faite au signal `Skeleton3D.skeleton_updated` sur les mêmes six instants donne 22,32 cm. En lisant seulement ce poignet au signal, le diagnostic séparé valide les 1 311 points. Le scénario officiel reste inchangé. Le figurant de cet essai utilise toujours `Corps.passant`.
- Le contrôle complémentaire `essais/pieds` valide les pieds du héros à l'arrêt, en marche, en course et dans le virage. Il refuse les sabots au trot, au galop et au galop en virage. Avec l'ancien cavalier il refusait déjà le trot et le galop en virage. La locomotion du cheval n'a pas été modifiée.
- Le contrôle complémentaire des mèches dans `photos_tente` sur carte graphique échoue avec les deux versions de l'acteur. La prise de contrôle du seuil compte 5 828 pixels verts pour 5 770 sommets sur l'ancien, 5 698 sur le nouveau. Cette série annexe a dépassé son délai après quatre images. Le résultat de la vérification sur processeur ne vaut donc pas validation des mèches sur la carte.

Le contrôle de couture en mode détaillé ferme les 48 passants sans fuite. Le chargement de toutes les scènes signale deux autres corps physiques. En instanciant puis en libérant chaque scène sans entrer dans l'arbre, les deux orphelins apparaissent à `res://sons/outils/bilan_sons.tscn`. Le script de cette scène construit les deux doublures de test `_heros` et `_barq` avant son entrée dans l'arbre. Les scripts du son sont restés intacts.

Pour ne pas écrire d'imports dans les répertoires des autres équipes, les contrôles ont utilisé une copie de travail temporaire des scripts et des ressources du jeu. L'accès au magasin de certificats de Windows a échoué. Les racines publiques intégrées à Node ont servi de repli pendant la seconde vérification hors ligne. Cette configuration est limitée à la copie de contrôle. Les 982 fichiers ont été chargés sans erreur de ressource. La commande globale sort avec une erreur car l'importeur signale encore l'accès aux certificats et le contrôle signale les deux doublures du bilan sonore.

## Manteaux et arrêt après la course

Deux techniques ont guidé le choix. [Remedy décrit les attaches de la veste d’Alan Wake](https://www.gamedeveloper.com/programming/the-secrets-of-cloth-simulation-in-i-alan-wake-i-), avec compensation de la rotation des épaules et mouvement contraint du bas. [Naughty Dog explique comment The Last of Us Part II entraîne le détail par une représentation simplifiée](https://80.lv/articles/how-naughty-dog-created-the-immersive-world-of-the-last-of-us-part-ii). Ici deux chaînes de trois points suffisent au mouvement du manteau.

Le défaut principal existait avant le premier pas. Le patron du héros mesurait 71,8 cm, avec un décalage supplémentaire de 5,1 cm vers le dos après détente. La moyenne du bord dans la maille au repos se trouvait à 75,9 cm du sol, à 33 cm derrière l'origine. Une fois habillé, le bassin et les guides de la jupe entraînaient aussi ce bord. Une seconde après un arrêt lancé à 5,8 m/s, il restait à 72,6 cm du sol. Le regard et le changement de distance reproduisaient la même bosse.

La reprise des ressources existantes part des lés déjà cousus et de leurs coordonnées de coupe. Elle conserve les portraits, les cartes de relief et les appuis des poses assises. `tombe.gd` applique ce travail lors de l'import. Le patron de la prochaine fabrication Blender mesure 1,101 m et le recul forcé a été supprimé. Les ressources livrées ici ont été reprises sur les mailles existantes, sans refaire de simulation Blender.

Dans `suspension.gd`, les deux attaches hautes suivent la poitrine. Le bassin transporte les deux autres points de chaque côté sans leur imposer sa rotation. L'amortissement critique est intégré analytiquement. Une enveloppe de jambe repousse les guides et la jupe reste sous le manteau. Les limites s'appliquent avant la déformation des sommets. Les replis assis et de selle restent dans le repère du bassin. Les six guides existent aussi sur les squelettes de partage, car une même pose peut porter plusieurs vêtements. Un sujet sans manteau ni invité en manteau ne résout pas la suspension.

Les 48 identités de la réserve se partagent quatre vêtements extérieurs différents. Le berger garde la cape courte, l'ancien porte le burnous fermé, le lettré l'étole et le marchand le manteau à manches. Les autres anciens et lettrés gardent leur jebba seule, préparée à l'import. Le choix des groupes tient compte des passants déjà placés et des membres réservés pour le groupe. Un départ ne déshabille personne en cours de plan. La règle d'un sur six concerne le peuplement, elle ne garantit pas une proportion pour un cadrage arbitraire. Les costumes demandés explicitement dans le récit restent prioritaires.

- `res://corps/couture/outils/retombee.tscn` examine les bords réellement indexés à la fin de la pose. L'option `--detail` imprime les mesures et `--seul` limite le défilé au héros. Les quatre niveaux utilisent les mêmes transformations finales, appliquées aux sommets et aux poids propres à chaque maille. Les quatre visages d'une coupe portent le même habit.
- `outils/couture/vues-capes/freinage.csv` indique la hauteur moyenne du bord, le recul moyen depuis la surface du dos et le jeu maximal au mollet, en millimètres. La référence du dos est à 11 cm de la colonne. Le mollet est représenté par une capsule de rayon 7,2 cm, relevée à 36 % du tibia en partant du genou. Le contrôle utilise l'angle maximal des sommets de l'ourlet arrière. Les voiles, capuches et pans ont un contrôle de déplacement par rapport à leur repos et au bassin.
- Avec `VUES` défini, `res://corps/couture/outils/photos_capes.tscn` enregistre huit vues du jeu et dix vues du freinage lues de gauche à droite. `--coupes` ajoute les quatre vêtements extérieurs de face et de dos. `res://corps/couture/outils/photos_draps.tscn` reprend les trois angles de la tente, à partir de la dernière seconde de mouvement avant chaque prise.

### Contrôle de la chute

À 30 pas par seconde, les 58 320 relevés des 21 tenues sur quatre niveaux passent. Le bord du héros revient à 33,4 cm du sol après une seconde. Pour les manteaux longs, l'écart maximal au mollet à l'arrêt atteint 11,2 cm et le dernier retour dans les limites survient à 0,933 seconde. L'angle maximal relevé en course est de 18,54°. Sur la même scène, l'option `--foulees` reprend le héros à sept phases différentes, à 60 pas par seconde. Les 48 384 relevés passent avec des maxima de 11,73 cm, 0,967 seconde et 20,11°. Le délai est mesuré depuis la commande d'arrêt, en conservant la décélération du corps. Le mollet est un volume de contact simplifié.

Le contrôle de la réserve reprend maintenant les identités et les métiers de la rue. En marche il donne 219 561 triangles et 96 surfaces pour 48 personnes, avec 23,33 Mio de textures partagées. En rang très serré, la priorité aux visages à moins de 5 m maintient 347 153 triangles et 104 surfaces. Les six guides de manteau ne demandent ni texture ni surface supplémentaire.

### Lecture des prises

Les [huit vues du jeu](../../../outils/couture/vues-capes/) montrent le profil, le dos, la face, la marche, la course, le demi-tour, douze passants et la selle. Les photos proviennent de plusieurs passages. Les vues 1 et 2 sont les plus récentes. Les vues 3 à 5 précèdent le dernier pli du col. Les vues 6 à 8 et la [planche](../../../outils/couture/vues-capes/arret.jpg) précèdent les dernières reprises de l'épaule, de l'étole et de la pose sur la croupe. La planche livrée va du départ à 0,9 seconde, par dixièmes. Le script prend désormais les instants de 0,1 à 1 seconde.

Les trois photos de la tente précèdent la dernière reprise des manches et des plis. Sans rendu, `photos_draps.tscn` contrôle les trois poses et sonde aussi la jonction de la manche de Tamerlan. Les 4 212 rayons du plan 3 rencontrent le tissu du manteau. Il reste à vérifier visuellement ces plis sous l'éclairage du feu et le contact avec la croupe en selle.

## Contrôle de la cape, des manches et des bains

Les [dix prises de l’arrêt](../../../outils/couture/vues-etoffes/arret.jpg) vont du dernier pas de course à 0,9 s, par dixièmes. Le studio de Godot conserve les mailles, les matières, le squelette et les gestes du jeu sur fond neutre. Il permet de lire [le coude](../../../outils/couture/vues-etoffes/epaule.jpg), [le profil](../../../outils/couture/vues-etoffes/profil.jpg), [le col](../../../outils/couture/vues-etoffes/col.jpg) et [le dos](../../../outils/couture/vues-etoffes/dos.jpg).

Le haut du burnous suivait le buste et laissait le bras traverser le revers. Au départ en course, le poignet peut même partir derrière le coude. Le patron du héros se referme sur la clavicule. Le bord extérieur reçoit une partie du mouvement du bras. Les guides du dos prennent appui sur le coude et le poignet, chacun de son côté. Les triangles restent entiers. La limite du bas de robe suit le pli intérieur de la cape. La chausse a été resserrée au-dessus du soulier. Les traits au sommet des plis venaient du retournement de la normale par pixel sous un angle rasant.

Le masque du dessus recouvrait une partie du rectangle réservé à la deuxième jambe. La position de ce rectangle varie avec la capuche et le manteau. À l’import, `coupons.gd` inscrit le bain dans les deux bits de poids fort du canal alpha. Les six autres portent l’occlusion. Les codes 0 à 3 désignent les accessoires non teints, la tunique, le dessus et le seroual. La teinture du seroual reste celle du patron. Le capuchon porté reçoit le bain de la tunique. Voir [les deux apprentis](../../../outils/couture/vues-etoffes/apprentis.jpg).

### Essais sans rendu

Depuis le projet Godot, lancer les scènes de `res://corps/couture/outils/` avec `--headless --fixed-fps 30`. Les options propres à une scène viennent après `--`.

| Scène | Options | Résultat observé |
|---|---|---|
| `manches.tscn` | `--foulees` | 0 sur 1 344 images à 30 Hz |
| `manches.tscn` | `--foulees --fin` | 0 sur 2 688 images à 60 Hz |
| `manches.tscn` | `--foulees --arret` | 0 sur 336 images de freinage après la marche et la course |
| `bains.tscn` | | 84 maillages, 149 070 triangles d’habit et 120 paires vérifiés |
| `retombee.tscn` | `--foulees` | Héros à 60 Hz, 19,68° au maximum, écart au mollet de 111,9 mm au maximum et retour en 0,95 s |
| `appuis.tscn` | | 1 472 appuis conformes |
| `photos_draps.tscn` | | Trois plans conformes, 4 212 rayons sur le manteau de Tamerlan |

Le contrôle de manche sonde les arêtes des deux maillages dans les deux sens après mélange des formes et application des os. Une seule intersection sur un seul des quatre niveaux fait échouer le contrôle. Le pas est simulé, indépendamment de la vitesse de rendu. Les sept départs donnent pour chaque mouvement 336 images à 30 Hz et 672 à 60 Hz. Le test de selle couvre la pose montée. Une animation de bras différente demande un nouveau contrôle.

Les 300 configurations comparées aux fichiers de début de passe gardent les mêmes triangles, sommets et surfaces. Le héros compte 11 909, 5 079, 2 181 puis 1 096 triangles. `controle.tscn` compte en marche 219 561 triangles et 96 surfaces pour 48 personnes, avec 24 467 520 octets de textures partagées. Le cas serré à moins de 5 m garde ses 347 153 triangles et 104 surfaces. Sur un passage de `mesure.tscn`, le héros demande 66,2 µs pour l’animation et 23,3 µs pour les guides. Ce temps dépend de la charge de la machine. Le banc ne mesure ni le pilote ni le rendu.

### Planches

Définir `VUES` sur un dossier de sortie existant. Lancer `essayage.tscn` hors écran une fois avec `--revue`, puis séparément avec `--noms`. Lancer ensuite `--headless --script res://corps/couture/outils/planche.gd` avec le même dossier. Les pages numérotées gardent la résolution d’inspection.

La [planche générale](../../../outils/couture/vues-etoffes/catalogue.jpg) montre les 19 tenues puis les 47 entrées des fiches du récit et des cercles. Les index [tenues](../../../outils/couture/vues-etoffes/tenues.txt) et [portraits](../../../outils/couture/vues-etoffes/portraits.txt) donnent l’ordre. Le studio emploie les profils et les variantes imposés lorsqu’ils existent. Pour les rôles sans acteur défini, il présente une proposition par métier. Dans la tente, le studio montre les couleurs des costumes sur les corps debout, sans le remplacement de tête propre au film.
