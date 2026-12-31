# Intégrité du décor

Three plaçait séparément le dessin, les supports et les collisions. Godot ajoutait des rampes invisibles superposées. Les raccords et la carte de retour se calculent désormais en atelier sur les faces exportées. Le jeu charge les lots en parallèle.

## Où les pièces se séparaient

- **Porte** — Dans `interieurs.js`, tableau jusqu’à z 48,900 m, ais à 48,979 de près et 48,975 au niveau moyen. Après import, 48,97876 à 49,92089. Recul de 12,9 cm et décalage de 4,5 cm calculés depuis le montant. Collision de 9 cm par battant ouvert. Les quatre vantaux surélevés de la cour se rabattent dans le tableau.
- **Lanterne et auvent** — Bras de `elements.js` à 48,406, mur à 48,400. Aucun jour reproduit sur ce bras précis. Après sondage de `debord.js` par pas de 16 puis 4 cm, racines des perches à 48,400 et 48,349. Chaque fixation sonde maintenant sa façade. Prise du fer de 3,6 cm.
- **Escalier** — Rive à x 62,40 et marche à 62,45, désormais jointes. Quinze marches identiques de 29,33 cm, giron 45,33 cm, collision 47 cm. `rampes.gd` prolongeait quatre pentes de 1,75 fois la hauteur cumulée jusqu’à z 62,722–62,902 devant le nez à 62,21. Blocage à 62,647. En haut, les pentes partaient déjà en hauteur. La capsule franchit maintenant les vrais nez. Sur 256 volées de patio, 42 sans approche libre relient deux terrasses proches, déplacement maximal de 23,43 m.
- **Creux** — `maisons.js` vérifiait le plan avant les hauteurs. Joint maçonné sous 1,20 m entre façades. Creux probable de la photo en (64,1 / 12 / 68,3), comblé jusqu’à 17,24 m.

`exporter.mjs` soude au millimètre. `importer_three.gd` conserve les niveaux Three, proche, simplifié à 34 m, murs seuls à 66 m avant réglage. Pas de décimation supplémentaire trouvée.

## [Témoin, origines et vingt pires positions](../jeu/ville/lieux/controle_tunis.json)

| Règle | Avant → après | Contrôle |
|---|---:|---|
| Appui | 4 293 → 1 493 | Chaînes à 3 cm entre pièces soudées. 477 alertes hors emprise. |
| Attache | 431 → 0 | Contact latéral ou suspente, perches obliques comprises. |
| Fente | 1 393 → 324 | Jours de 2 à 35 cm. Trémies 1 → 0. |
| Trou | 541 → 495 | Rayons à hauteur d’œil vers murs et sols. Murs 40 → 10. |
| Collision | 3 897 → 3 761 | Écarts au-delà de 6 cm. Murs à hauteur de rue 826 → 803. Parois traversables 10 → 0. |
| Escalier | 515 → 0 échecs | 528 passages sur 264 volées, héros réel sans saut ni arrêt de 0,32 s. Aucune exception. |
| Piège | 346 → 0 | Cases de 20 cm à plusieurs hauteurs, marche, chutes et sauts dans douze directions, retour vers la rue. |

Les 3 883 écarts initiaux précédaient le contrôle inverse et les petites faces. Les 28 fonds de boutique de 30 cm avaient une collision de 1,20 m, désormais séparée des 84 tablettes. Restent notamment le zellige décalé de 31 mm au-dessus de la porte et des écarts sur l’encadrement et le limon. Les boîtes et rayons échantillonnés ne couvrent pas intégralement convexes, objets animés, dessous de toit et niveaux lointains.

**Mesures sans GPU** — Montage moyen sur quatre lancements alternés 2,517 → 2,015 s, déchargement plus long. 19 630 927 → 19 709 477 triangles proches (+0,40 %), aucun décor retiré. 9 279 surfaces, estimation des appels, et 126,04 Mio de textures inchangés. CPU de l’analyse Node 27,44 → 29,88 s.

## Vérifier et ajouter un lieu

`node outils/integrite.mjs` à côté de `verifier` prend 54,46 s et sort avec 1 si des alertes restent. `--avant` rejoue le témoin, `--sabotage` détecté par les règles 1, 2, 4 et 5, `--assembler` régénère les ressources. Déclarer le lieu dans `Monde.LIEUX`, adapter `jeu/ville/lieux/tunis.json` sous un nouveau nom avec scène, sol, bornes, rue, source Three ou liste `volees`, puis passer `--lieu=jeu/ville/lieux/nom`.

`node outils/godot.mjs integrite --seul --secours --trajets --photos` valide 14 essais de secours et 21 trajets. Le signet garde le dernier appui sûr. Ancienne reprise corrigée en (64,1 / 16,4 / 66,9), sortie à pied vérifiée. Les huit caméras prennent 22,80 s sans fenêtre, arrêt compris. Seul le rendu réel de `photos_integrite.tscn` écrit `$VUES/int-1.jpg` à `int-8.jpg`, délai non vérifié.

Références — [Quake III](https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/bg_slidemove.c) pour le balayage montée, avance et descente. [Doom 3](https://raw.githubusercontent.com/id-Software/DOOM-3/master/neo/tools/compilers/dmap/portals.cpp) pour la propagation depuis un espace habité.
