# Mouvements des habitants

[Images et journaux](../../../.moteur/revue/naturel/general/) · [Film de 30 secondes](../../../.moteur/revue/naturel/general/film.mp4) · [Licence des prises](LICENCE.md)

## Ce que joue le moteur

Le branchement est actif dans `PassantFoule.preparer` pour toute la réserve, villages compris. Dans `priere_foule.gd`, les meneurs qui fournissent le squelette commun aux rangs reçoivent la même bibliothèque et le même relais. Les corps qui empruntent un squelette suivent leur meneur. Le héros et le cavalier conservent leurs arbres.

* `foule/gestes/donnees/foulee.gd` remplace la bibliothèque du passant. Les prises incluent clavicules, bras, avant-bras, poignets et trois os par doigt. Le miroir permute aussi les phalanges. Le bassin passe sur une jambe, les talons restent dans la largeur du bassin. Les deux appuis et les entrées décalées alternent. Le fondu dure 0,32 s. Le rythme individuel reste entre 0,9 et 1,1.
* Les jambes suivent la distance parcourue, le cap et les contacts de la marche du jeu. Les bras viennent des marches ordinaire et formelle mises en phase, avec un demi-cycle de décalage pour le miroir. La robe conserve le plafond d’allure de 1,12 dans `CorpsAnime`. Les doigts restent fléchis, la paume vers la cuisse. Le verrou de semelle suit le point qui porte réellement entre le talon et l’avant-pied.
* `actions.gd` lit les gestes de métier, manipulations et réponses du jeu conservés dans `locaux.res` quand la prise complète manque. Les 85 pistes ou groupes de pistes locaux sont déjà transférés. `adapter.gd` permet de reprendre les doigts des prises d’objets. Les autres séquences du jeu passent par `limites.gd` à la construction de la bibliothèque partagée. Les doigts éloignés des prises locales ne sont pas recalculés. L’assise en tailleur et la prière viennent des animations du jeu.
* Pour le ballot, la largeur et l’orientation suivent les deux mains de la marche chargée. La charge incline le dos. `mouler` prépare les creux du tissu pour chaque coupe. `charge.gd` applique seulement les sommets modifiés et réutilise le résultat. `empreinte` contrôle les deux paumes et les dix doigts à 60 instants sur 18 patrons. Les minima par zone sont de l’ordre de 2 à 4,3 mm dans le repère du ballot. Il s’agit d’une marge de contact, pas d’une preuve de tangence parfaite. Le contrôle ne couvre pas tous les autres objets.
* `relais.gd` laisse les guides et la déformation de l’habit à Pans et lui signale que les bras sont déjà animés. Une capsule de main et une d’avant-bras par côté sont fournies par `tissu.gd` via les contacts de couture. Au repos, une tangente issue de la peau limite le flanc. Les poses d’attente et d’écoute gardent aussi leurs contours de paume. En cas de changement du code de `laine.gdshader`, vérifier les deux points d’insertion dans `_cuir` et relancer les mesures.

## Ancienne chaîne

Les anciennes cibles de coude, les appuis inventés des mains et la table `gestes/donnees/appuis.gd` ont été retirés de la foule. `attitudes.gd` choisit les entrées de clips et les changements d’appui. `maintien.gd` règle la démarche et l’identité. `nuances.gd` garde la planification, les expressions, les objets, les réactions et le regard.

Les dépendances suivantes restent utiles hors de cette chaîne.

- `foule/gestes/bras.gd` est encore appelé par les scènes du récit dans `serment.gd`, `prise.gd`, `lecture.gd`, `etendard.gd` et `damas_mains.gd`.
- `corps/souplesse.gd` garde les mouvements de buste et les réactions. Son travail sur les bras est désactivé pour la foule, comme celui du drapé. Le calage du bassin et l’ouverture des jambes en tailleur restent actifs.
- Les routines de couture qui placent les mains sur les genoux ou devant un pan restent dans `couture/pans.gd` pour les autres utilisateurs. Le relais les évite. Aucun fichier de couture n’a été modifié ici.

## À transmettre au couturier

[Film du prototype](../../../.moteur/revue/naturel/film.mp4), vers **12,5 s**, vieil homme en manteau orange, trois quarts gauche. Le pan extérieur suspendu se détache du dos tandis que la robe verte suit la cuisse. Les guides de ces deux couches ne maintiennent pas leur ordre sur le flanc. Le volume se gonfle puis le vert ressort. Vérifier le mouvement des guides de cape par rapport à l’ourlet et aux guides de jambe sur cette vue. Diagnostic visuel de la version filmée. La coupe évolue séparément. Des facettes restent visibles au bord de certaines manches en gros plan.

## Refaire les essais

Depuis la racine, lancer chaque ligne séparément. Le lanceur utilise le verrou commun, une fenêtre hors écran pour le rendu et une limite de 59 secondes par essai. Les journaux vont dans `.moteur/revue/naturel/general`.

```
node outils/gestes/general.mjs angles --sans
node outils/gestes/general.mjs empreinte --sans
node outils/gestes/general.mjs aiguillage --sans
node outils/gestes/general.mjs appuis
node outils/gestes/general.mjs contacts --bref
node outils/gestes/general.mjs liens --bref
node outils/gestes/general.mjs allures
node outils/gestes/general.mjs postures --mesures
node outils/gestes/general.mjs postures --double --mesures
node outils/gestes/general.mjs village
node outils/gestes/general.mjs pieges
node outils/gestes/general.mjs budget --sans
node outils/gestes/general.mjs reportage --tout --mains --attente=3
node outils/gestes/general.mjs reportage --mosquee
node outils/gestes/general.mjs reportage --film --angle=0 --de=0 --nb=240 --attente=2
node outils/gestes/general.mjs reportage --film --angle=1 --de=240 --nb=240 --attente=12
node outils/gestes/general.mjs reportage --film --angle=4 --de=480 --nb=240 --attente=22
```

La caméra reprend les cadrages existants. Les trois plans de dix secondes à 24 images/s sont des passages séparés de la rue à 10 h. Aucun acteur n’est dirigé. La caméra du jeu peut estomper un passant qui la frôle. La mosquée utilise le signal de prière de l’après-midi. Les mains sont tirées dans la foule visible, graine 2857, un seul sujet par numéro. Sur vingt prises éclaircies, la sélection conserve les tirages 1, 2, 3, 7, 8, 9, 12, 14, 15, 17, 18 et 20. Les numéros des personnes et leurs gestes sont dans `gros-plans.txt`. La circulation peut varier d’une exécution à l’autre.

## Fabrication

Pour reconstruire les prises à partir des deux GLB locaux, lancer `node outils/gestes/transfert.mjs`, puis `node outils/gestes/general.mjs importer`. Le binaire intermédiaire de transfert n’est pas destiné au jeu. Les rotations globales relatives au repos sont ramenées dans la base de chaque parent, avec répartition de la torsion de l’avant-bras. Les longueurs du squelette cible sont conservées. Les tables de coupe et de paume se reconstruisent avec `carrures` et `contour`. Les sources GLB ne sont pas distribuées.

L’étude part de [Physique humaine au marché](../../../Docs/PHYSIQUE-HUMAINE.md). [Uncharted 4](https://gamesbeat.com/how-planning-and-technology-helped-naughty-dog-animate-uncharted-4-a-thiefs-end/) réutilise les mouvements entre personnages. [The Last of Us Part II](https://media.gdcvault.com/GDC%2B2021/Motion_Matching_In_TLOU2.pdf#page=45) illustre la continuité des appuis.

Les amplitudes de référence viennent de la [planche I du 38 CFR §4.71](https://www.govinfo.gov/content/pkg/CFR-2022-title38-vol1/pdf/CFR-2022-title38-vol1-sec4-71.pdf#page=3) et du [§4.71a](https://www.law.cornell.edu/cfr/text/38/4.71a). Le coude fléchit de 0 à 145°, le poignet de −70 à 80° et sa déviation de −45 à 20°. Les critères de repos sont propres au jeu. Les 12 cm se mesurent du centre de la paume à une enveloppe de cuisse de 9 cm de rayon, avec correction d’échelle.

## Résultats sans rendu

- `angles` donne 140 604 poses et zéro écart, dont 48 544 lectures de prises, de prière et de transitions sur les huit profils initiaux. La seconde partie contrôle les coupes, les gestes locaux et les fondus de 0,32 s sur une suite d’états. Il s’agit d’un échantillonnage, pas de toutes les combinaisons de gestes et de chocs. Le [relevé de la chaîne refusée](../../../.moteur/revue/naturel/angles--ancien.txt) donnait 580 défauts cumulés sur 101 poses. Cette chaîne a été retirée de la foule.
- `postures` donne 0 écart sur 768 contacts. Avec `--double`, 0 sur 1 536, entre 3,22 et 12,86 mm. La limite reste 15 mm, à la taille de référence et après mise à l’échelle. Le test projette les sommets de peau vers les triangles habillés et reproduit sur processeur le déplacement du flanc par le nuanceur de proximité. Il couvre le repos une fois le transfert de poids terminé. Il ne garantit pas chaque pli pendant la marche. Le mode `--brut` permet d’observer le résultat avant déformation du flanc.
- `appuis` donne 179 376 lectures à 30 et 60 Hz sans écart, maximum 8,79 mm. `allures` donne 541 présences, 479 appuis, zéro défaut de cap et zéro glissade détectée, maximum 0,20 mm. La détection d’une pose neutre inclut maintenant l’immobilité des deux poignets. Un déplacement de plus de 5 mm dans le repère du corps interrompt la seconde de pose figée. Les critères de cap, de pied et de durée restent en place.
- Les contrôles brefs passent pour les contacts (12 sur 12) et les liens (3 sur 3). Les pièges passent 22 sur 22. Cinq passages complets du village ont rendu le verdict OK (4, 6, 7, 8 et final), ainsi que cinq passages brefs. Le délai a parfois expiré à la fermeture après le verdict, notamment au dernier passage. Les essais coupés avant leur verdict sont exclus du décompte.

### Coût pour 48 personnes

Même lot de 24 marcheurs et 24 personnes arrêtées, niveaux 7 / 9 / 16 / 16. Le banc chauffe 60 pas puis en mesure 600 à 60 Hz fixes. Les cadences réduites sont conservées. Les appels correspondent aux surfaces de la passe couleur hors ombres, décor et accessoires. Les textures comptent les planches et les cartes de relief dédoublonnées. Le temps du pas inclut les modificateurs différés, hors chargement et navigation. La charge du poste partagé varie. Ces mesures n’évaluent ni le débit graphique ni le coût du nuanceur sur une carte donnée.

| Mesure | Avant | Après |
|---|---:|---:|
| Triangles | 154 811 | 154 755 |
| Appels couleur | 64 | 64 |
| Textures, octets | 23 069 392 | 23 069 392 |
| Animation, médiane | 1,064 ms | 0,831 ms |
| Pas complet, médiane | 2,916 ms | 1,842 ms |

Le premier passage de `budget-avant.txt` est le témoin. `controle-budget.txt` donne le relevé de la foule intégrée. Les trois répétitions suivantes donnent 1,348, 1,219 et 1,101 ms pour l’animation et 3,002, 2,772 et 2,500 ms pour le pas. Sur les quatre relevés, les médianes de ces valeurs sont 1,160 et 2,636 ms. La hausse de la partie animation sur trois passages empêche de garantir le budget CPU malgré la baisse médiane du pas complet. Voir `budget-charge.txt`, `budget-1.txt` et `budget-2.txt`.

### Données de lieu rencontrées

Reporter auprès de `Monde.LIEUX` les repères de marché et de rue dans `foule/rues.gd` lignes 39 à 45, ceux de la place et de la fontaine dans `foule/place_foule.gd` lignes 27 et 97 à 109 et la demi-largeur de 6,6 m dans `foule/priere_foule.gd`. Les prises de vue partent des cadrages et des repères du jeu.

### Dernières retouches de la foule

La prière continue à lire les huit temps du jeu. Pendant l’inclinaison et le repos sur les talons, `salut.gd` fond les rotations du clip vers un jeu de rotations par coupe et par niveau de détail. Les costumes qui partagent un squelette de prière partagent aussi la coupe. Le calcul des rotations et la reconstruction des triangles restent dans les essais. Les quatre fichiers `salut*.cfg` sont des données de jeu.

L’ancien contrôle vérifiait les angles et le contact avec le sol sans mesurer les mains contre le tissu de la prière. À 15 et 29 secondes, `essai_appuis.gd` mesure maintenant la peau de chaque paume et des doigts sur les triangles habillés à 30 et 60 Hz. Il refuse un appui manquant, une pénétration ou un jeu de plus de 15 mm. `prosternation` reprend ces deux temps sur les quatre mailles. Pour recalculer une table après un changement de coupe, remplacer `--tous` par `--cuire` dans la commande du niveau correspondant puis relancer le contrôle.

Sur une pente, le déplacement latéral de récupération pouvait annuler chaque premier pas. Au démarrage, `liens.gd` conserve l’avancée dans le cap si la correction transversale reste inférieure à 1,5 mm. Après deux tentatives infructueuses, le marcheur seul et sans tâche attend avant de repartir. L’animation de l’objet léger suit l’allure effective.

Les prises locales de la jarre, du panier, du rouleau et du seau sont enregistrées dans `locaux.res`. Le rouleau repose en travers de la paume. Les anses gardent leur orientation propre. `portages --sans --mesurer --chercher` aide à choisir les flexions des doigts autour de la section de chaque poignée. Le rayon d’atelier est une approximation de la courbe réelle. `adapter --sans` réécrit les prises à partir des valeurs retenues.

Pour reproduire les vues éclaircies et les mesures dans `.moteur/revue/naturel/final`, lancer ces commandes depuis la racine. Le garçon est suivi dans la circulation du jeu. Les quatre objets sont présentés successivement par le même passant habillé pour faciliter la comparaison.

```powershell
node outils/gestes/general.mjs finale --mosquee
node outils/gestes/general.mjs enfant --film --angle=1 --attente=12
node outils/gestes/general.mjs portages --film --angle=1
node outils/gestes/general.mjs appuis --final
foreach ($niveau in 0..3) {
    node outils/gestes/general.mjs prosternation --sans --tous --niveau=$niveau
}
```