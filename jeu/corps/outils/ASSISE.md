# Le vêtement quand le bassin descend

[Héros en tailleur à 2,5 m](sortie/cor-1.jpg) · [Vendeur](sortie/cor-2.jpg) · [Garçons](sortie/cor-3.jpg) · [Orants](sortie/cor-4.jpg) · [Banc](sortie/cor-5.jpg) · [Barq de côté](sortie/cor-6.jpg)

## Du bassin au sol

La robe debout s’écarte des jambes sur des couronnes horizontales. Quand le bassin descend, les genoux s’écartent et la cheville revient sous la cuisse. Le calcul conservait la hauteur de coupe debout, poussait chaque couronne vers le genou le plus éloigné et relevait encore le bord. Il manquait le passage du dessus de la cuisse à la chute devant le genou.

Les retours de production de [Ryse](https://www.fxguide.com/fxfeatured/the-tech-of-cryteks-ryse-son-of-rome/) et de [The Last of Us Part II](https://80.lv/articles/how-naughty-dog-created-the-immersive-world-of-the-last-of-us-part-ii) ont guidé le choix de séparer la forme qui pilote le tissu de la maille détaillée. Ici une forme corrective continue dépend du bassin, des deux genoux et des chevilles déjà transmis au vêtement. La hauteur du bassin règle la transition. L’écartement des genoux, leur hauteur et l’appui au sol permettent de distinguer les jambes croisées, le siège, les talons et la selle.

Le patron reste attaché à la ceinture. La partie haute s’étend entre les deux genoux, puis le revers rejoint les chevilles ou le sol. La tunique courte utilise aussi l’étoffe déjà présente sous le pan. Les sommets de peau cachés du haut du mollet sont resserrés à l’intérieur. Le retour de manche se rapproche du poignet et le nœud rejoint son support. Les mains sont placées avant les gestes dirigés. Au terme du geste, une pression au voisinage d’un genou abaisse localement le pli.

La coupe debout et les pas ordinaires gardent leurs indices. Seules les variantes pliées reprennent des sommets perdus lors de la réduction, notamment aux genoux, aux attaches et aux semelles. Les mailles nécessaires sont préparées une fois à l’inscription et partagées. Cela coûte de la mémoire géométrique supplémentaire pour les niveaux repris. Aucun atlas, aucune passe de dessin ni simulation de tissu supplémentaire. Le patron de contrôle `patron_plie.gd` fournit aussi les expressions du nuanceur et du tirage logiciel.

## Résultats sans carte graphique

Les 141 tenues du catalogue, héros compris, donnent 1 267 niveaux individuels. Aucun retour à une ancienne coupe. Le tableau compte des cas, soit une tenue, un niveau et une pose. Un même cas peut présenter plusieurs défauts.

| Mesure | Témoin | Corrigé |
|---|---:|---:|
| Cas en échec sur 8 869 | 6 963 | 0 |
| Cas avec peau détectée au-dessus du mollet | 1 997 | 0 |
| Cas avec des pieds sous le sol | 4 932 | 0 |
| Cas avec une pièce isolée | 101 | 0 |
| Écart maximal aux cuisses, tous niveaux | 183,44 mm | 80,22 mm |
| Écart médian en tailleur, niveau le plus fin | 36,99 mm | 9,88 mm |
| Hauteur maximale de l’ourlet avant en tailleur | 345,39 mm | 33,85 mm |
| Triangles cumulés sur 1 267 niveaux | 3 868 632 | 3 870 286 |
| Surfaces par maille | 1 | 1 |

La variation par niveau atteint au plus 1,9892 %. En tailleur, le point bas des pieds se trouve entre 1 et 4,7 mm du sol. Au niveau le plus fin, le plus grand écart à la cuisse dans cette pose atteint 31,39 mm. L’écart médian augmente sur le siège, sur les talons, en selle et accroupi. Il reste respectivement à 30,54, 29,96, 62,08 et 63,63 mm. On mesure cet écart à partir d’une enveloppe estimée de la cuisse. La peau sous le vêtement est en grande partie absente de la maille.

Les seize cas supplémentaires du serment passent. Avec le geste du récit, les doigts les plus proches du pan en vue fine restent à 3,21 mm pour le héros et 7,27 mm pour Rachid. Le contrôle utilise une cible de geste fixe. Il ne couvre ni toute la séquence de la poignée de main ni les contacts entre personnages.

## Coût sur 40 passants

La référence est la médiane de la [série précédente](CARRURE.md). Les trois nouveaux relevés donnent 1,21, 1,16 et 1,00 ms pour un pas de physique complet à distances variées. Ils dépendent de la charge de la machine partagée. Les deux séries donnent 77 275 triangles, 32 appels couleur et 3,00 Mio de textures. Les chiffres mesurent les passants ordinaires. Ils ne mesurent ni le coût graphique du patron plié ni un groupe de 40 personnages tous assis.

| Temps processeur médian par pas | Avant | Après |
|---|---:|---:|
| Animation seule | 0,75 ms | 0,65 ms |
| Pas complet à distances variées | 1,51 ms | 1,16 ms |
| Tous à 6 m | 3,57 ms | 3,05 ms |
| Tous à 20 m | 0,67 ms | 0,46 ms |
| Tous à 35 m | 0,49 ms | 0,36 ms |
| Tous au travail à 6 m | 2,36 ms | 1,85 ms |
| Tous cachés | 0,03 ms | 0,02 ms |

Le contrôle de marche passe, avec un écart maximal de carrure de 0,00 mm sur 140 variantes entre niveaux individuels et lots. Les six tirages logiciels ont pris 20,60 s. La commande de vérification a chargé 837 fichiers avec zéro erreur de projet. Le lanceur a renvoyé 1 en raison des diagnostics du moteur sur le magasin de certificats Windows, deux corps Jolt et deux instances ObjectDB à la fermeture.

## Refaire les mesures depuis la racine

Le lanceur limite le temps de chaque exécution. Répartir les profils en cinq lots, puis refaire la boucle avec `--avant` pour retrouver le défaut. Le retour de la scène vaut 1 dès qu’un cas échoue. Chaque lot écrit ses mesures dans `sortie/plis_N.csv` ou `sortie/plis_avant_N.csv`. Les fichiers assemblés de la revue sont [le témoin](sortie/plis_avant.csv), [le patron corrigé](sortie/plis.csv) et [le serment](sortie/plis_serment.csv).

```powershell
for ($lot = 0; $lot -lt 5; $lot++) {
    node outils/godot.mjs lancer res://corps/outils/controle_plis.tscn 90 "--lot=$lot"
}
node outils/godot.mjs lancer res://corps/outils/controle_plis.tscn 90 --serment
node outils/godot.mjs lancer res://corps/outils/photos_foule_corps.tscn 95
node outils/godot.mjs lancer res://corps/outils/controle_temps.tscn 90
node outils/godot.mjs verifier
```

Le contrôle rejoue les squelettes du jeu pour chaque profil. Il emploie les sommets pondérés et les indices de chaque tenue à chaque niveau. Le témoin reprend le calcul cylindrique au repos, sans les nouvelles corrections. Les deux calculs excluent les oscillations du vent. La mesure porte sur sept instants stabilisés, hors transitions. La position accroupie est prise pendant la descente de la prière. La vente assise représente le travail au sol.

- Chaque cuisse fournit deux points à 53 et 84 % de sa longueur, décalés vers la surface. Le plus grand des quatre écarts au triangle le plus proche doit rester sous 90 mm, niveaux très réduits compris.
- Quatre rayons par sommet de peau au-dessus du mollet cherchent la robe ou le pantalon. Une direction dégagée suffit à signaler un défaut.
- Le point le plus bas des pieds ne doit jamais passer sous le plan local du sol. Hors selle, on vérifie aussi qu’il reste à 15 mm au plus. En tailleur et à la vente au sol, le bord avant doit rester à 50 mm au plus.
- Les accessoires sont décomposés en morceaux connexes après soudure des doublons. Chaque morceau doit toucher le corps, un vêtement ou une autre pièce déjà tenue, avec une tolérance de 26 à 50 mm selon le niveau. Ce test ne certifie pas chaque extrémité d’un ruban.
- Les doigts sont contrôlés au niveau fin en tailleur, sur le siège, sur les talons et à la vente. Une distance signée positive indique une pénétration. La main la plus proche doit rester entre 0 et 25 mm du pan. Les zéros des autres lignes indiquent un contrôle inactif. Le test du serment reprend le geste du récit sur le héros et Rachid.
- Le coût de chaque niveau est comparé aux indices d’origine. Un écart supérieur à 2 % ou une surface supplémentaire fait échouer le contrôle.

## Refaire les coutures après une nouvelle exportation

Conserver les fichiers habillés `sortie/fin_*.bin` correspondant aux ressources importées. Quand le patron change, régénérer son inclusion avec `node jeu/corps/outils/coudre_pose.mjs`. Quand les indices changent, refaire la coupe puis la table utilisée par le jeu. La passe de coupe produit les choix de sommets, puis le contrôle ordinaire doit être rejoué sur le résultat.

```powershell
node outils/godot.mjs lancer res://corps/outils/controle_plis.tscn 90 --couper
node jeu/corps/outils/reprises_plis.mjs
```
