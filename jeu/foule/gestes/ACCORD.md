# Bras des passants

## Du pas au geste

L’étude de départ est [Physique humaine au marché](../../../Docs/PHYSIQUE-HUMAINE.md). Deux présentations GDC précisent comment conserver la locomotion pendant une action.

* [Ryan James, Uncharted 4, pages 84–85](https://media.gdcvault.com/gdc2017/Presentations/James_Ryan_Realistic-Performances-In-Games.pdf#page=84) décrit des gestes partiels déclenchés par une réplique. Le regard suit l’interlocuteur. On peut exclure du geste le bras qui porte déjà un objet.
* [David Therriault, Watch Dogs, page 157](https://media.gdcvault.com/gdc2015/presentations/Therriault_David_InYourHands.pdf#page=157) sépare mouvement, action, posture et manipulation. [Page 218](https://media.gdcvault.com/gdc2015/presentations/Therriault_David_InYourHands.pdf#page=218), il dose les rotations additives par os et par vitesse.

Ici l’arbre du corps garde l’horloge. Les cycles de marche sont partagés par maintien et par port des bras. Les poses assises et debout combinent quatre placements du coude et trois orientations par poignet. Les clés des épaules, des coudes et des demi-rotations sont préparées à l’entrée dans la réserve. Le souffle garde sa propre phase. Au talon gauche, le bras gauche est en arrière. Le maximum d’écartement des pieds mesuré vient environ 6 % de cycle après ce marqueur. L’avant-bras suit avec 0,22 radian de phase supplémentaire, la main avec 0,44. Les pistes ne modifient aucune ressource partagée avec le héros.

Une intention ponctuelle ouvre le masque du bras disponible. Le regard a environ 150 ms d’avance. L’épaule prépare, le coude pousse, la paume tourne puis les doigts s’ouvrent. La tenue chevauche la fin de l’ouverture. Chaque poids rejoint zéro avant la fin. Lors d’une interruption, le raccord rejoint le film à 11,4 rad/s au maximum. Une charge à deux mains occupe les deux bras. La position de l’objet se déduit des prises réalisées sur cette pose.

## Coût et rythme

[Hitman Absolution, GDC Europe, diapositive 28](https://media.gdcvault.com/gdceurope2012/Presentations/Programming/Kasper_Fauerby_Programming_CrowdsInHitman.pdf#page=28) superpose de petits gestes du haut du corps à la marche. [Assassin’s Creed Unity, GDC](https://gdcvault.com/play/1022411/Massive-Crowd-on-Assassin-s) conserve les personnages en réserve et échange leurs niveaux de détail. Ici le même acteur garde son allure et ses prises. Le premier profil court attribuait environ 2,5 ms aux appuis et aux jambes, 0,85 ms aux gestes et 1,08 ms au drapé, instrumentation comprise.

Sur le plat, après stabilisation, les passants reprennent les appuis du cycle. L’approche du héros à 2,5 m, un choc, une accélération, un virage ou un relief rendent les ancres aux pieds. Les doigts gardent leur pose entre deux intentions. Seul le geste proche anime les phalanges sous 6 m. Les prises permanentes restent attachées quand les gestes de parole cessent au-delà de 20 m.

L’interlocuteur garde le regard, hoche la tête et attend le retour avant de répondre. Pendant une offre, la main arrive en moins de 0,5 s, le poignet bat pendant la tenue et la descente prend plus de temps que la montée. La balance reçoit ou cède une pincée à mi-course. Le banc contrôle alors la distance entre le point de prise et le plateau.

## Reproduire sans fenêtre

```
node outils/godot.mjs lancer res://foule/outils/accord.tscn 200
node outils/godot.mjs lancer res://foule/outils/accord.tscn 30 --court --raccords
node outils/godot.mjs lancer res://foule/outils/film_mains.tscn 120
```

Définir `VUES` avant la troisième commande. Quatre séries de douze vues espacées de 0,15 s se suivent dans l’ordre marche, conversation, panier et pesée. Le serveur sans écran utilise le tirage logiciel du jeu sur les maillages et les poses finales. Les éclairages et tissus du rendu matériel peuvent différer.

Le banc à 30 Hz comprend vingt marcheurs sans charge, quatre personnes debout, sept en conversation, six avec accessoires et trois artisans. Après une seconde d’amorçage, 180 secondes donnent 216 000 poses. La phase est celle de la fondamentale du déplacement longitudinal de chaque poignet par rapport au thorax, comparée à l’écart longitudinal des pieds du même côté puis de l’autre. Une amplitude sous 1 cm est comptée à part. Avant modification, 18 bras sur 40 n’avaient pas de phase mesurable. Les 22 autres étaient déjà entre 177 et 180°. La médiane du poignet gauche avant le modificateur était de 151,5°.

Le pic porte sur les rotations locales de la clavicule aux phalanges, radius compris. Le temps levé additionne les bras libres à l’arrêt dont le poignet remonte à moins de 20 cm sous l’origine du thorax, sans geste. Le contrôle de traversée reprend l’ellipse habillée de l’essai de foule et un segment de 157 mm. Il ne teste pas chaque pli du maillage. La distance d’une prise à deux mains part du centre de la paume. Le résidu à la surface utilise le décalage intérieur de 14 mm. Le tissu plié est désormais contrôlé sur les deux bords.

La durée mesurée compte les poses du geste de parole complet, hors délai du regard et hors gestes interrompus. Sa vitesse de pointe est le plus grand déplacement du poignet libre par seconde dans le repère du thorax, à l’échelle de l’acteur. Le pic angulaire reste distinct.

Le chronométrage additionne l’appel de l’animation et le passage des modificateurs entre souplesse et drapé. Il exclut navigation, lecture des mesures et rendu. Les triangles et appels potentiels additionnent les maillages proches, hors ombres et regroupement. Aucune texture supplémentaire. Les mesures de la ville dans `mains.tscn` ont un autre périmètre. Ce test compte aussi comme sosies deux voisins dont les poignets se trouvent à moins de 6 cm et 30° l’un de l’autre, même pendant un seul instant de repos.

La médiane porte sur le total des 40 corps à chaque pas, après amorçage. Les 4,24 ms de HEAD et les 8,06 ms de la première passe sont les repères fournis. Le banc court avant reprise donnait 7,69 ms de médiane. Le profil détaillé (--profil) ajoute des sondes entre modificateurs, il faut donc lancer la mesure du budget séparément. Le compteur de textures additionne une fois les couches de tissages et de sillons.
