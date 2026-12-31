# Lecture des huit bandes de physique

Les paniers de l’étal masquaient le visage et le haut du torse dans la planche d’origine. La caméra fixe est passée de l’autre côté de l’allée. La dernière bande est en plongée pour séparer les silhouettes. Les vues sans fenêtre projettent les poses et les mailles du jeu dans le décor de Tunis à 10 h. La lumière et le tissu y sont approximés sur processeur.

| Contrôle de PHYSIQUE-HUMAINE | Lecture et vérification |
| --- | --- |
| 1. Semelle | Sur les photos d’origine, les robes cachent trop souvent le talon pour juger 2 cm. Sur la dalle, l’essai suit le même point de contact après correction du squelette. Les enfants perdaient l’appui trop tôt, car le seuil dépendait de leur taille. Le maximum est maintenant de 9,1 mm pour les passants. |
| 2. Pente | La photo de l’escalier ne permet pas de mesurer une pente. Sur le plan incliné à 12°, le plus grand écart à l’arrêt est de 4 mm. |
| 3. Escalier | Vue 14, la gauche porte. Vue 15, la droite atteint le dessus de la marche. Vue 16, elle porte. Le bord de la robe gêne la lecture de la pointe. Le posé à plat et la descente restent à juger séparément. |
| 4. Départ et freinage | Le bassin passe de 12 mm à droite à 2,5 mm à gauche avant la levée du pied droit. Un pas correctif de 210 ms faisait flotter le héros pendant le départ. Ce premier rattrapage à la marche dure maintenant 130 ms. Chaque vue de marche présente au moins un appui. Au freinage, la foulée reste longue, avec un double appui en vue 6 et une reprise à gauche en vue 7. |
| 5. Demi-tour | Le héros passe de gauche à droite, pivote sur la droite aux vues 10 et 11, puis retrouve la gauche. Le bassin se déporte à droite de 18 mm en vue 11. |
| 6. Regard et bras | Les paniers suspendus rendaient le départ du regard illisible. Le contrôle isolé trouve l’œil à 4° de la cible et la tête à 11°. Quatre cases ne permettent pas de chronométrer le retard du poignet. |
| 7. Croisement | Auparavant, le marchand en bleu gardait la pose et le client au tablier semblait verrouillé des coudes. En bande 6, chacun conserve son côté. En vue 22, le paysan porte à droite et le marchand a les deux pieds posés. Les axes passent à 79,5 cm au plus près. Le tablier garde une marge sur la robe. |
| 8. Choc | À la marche, le marchand prend le poids sur la gauche, puis transfère à droite en vue 20. En course, le héros freine sur la droite et le marchand ouvre ses bras, porte à gauche puis retrouve ses deux appuis. Le rattrapage dure 0,32 s à la marche et jusqu’à 0,49 s en course pour deux pas. Le vendeur et la personne assise absorbent le choc du buste. |
| 9. Étoffes et charge | La main du marchand ressortait au travers du flanc du burnous. La coupe laisse désormais passer les avant-bras. Les ourlets des deux personnages se superposent encore en projection au choc. Les capsules ne simulent pas la collision de chaque pli. Le contrôle du panier compare les deux paumes aux prises pendant le choc. |
| 10. Prière | Sept orants, dont un retardataire, restent synchronisés aux six instants du contrôle. La salle de l’essai de ville accueille 54 personnes. Ce contrôle ne rejoue pas le parcours monté le long de chaque rang. |

## Protocole reproductible

- `res://corps/outils/physique.tscn` écrit 32 images, `planche.jpg` et `appuis.csv` dans le dossier `VUES`. Sans cette variable, les fichiers vont dans `res://corps/outils/sortie/physique`. Les colonnes d’appui du fichier indiquent les verrouillages du solveur. La dernière colonne donne le décalage latéral du bassin, négatif à gauche. L’option `--reperes` ajoute la grille, les points et le temps au tirage logiciel.
- `res://foule/outils/essai_contacts.tscn` utilise une dalle, une zone navigable et les vrais contrôleurs. Deux passages longent les 40 mêmes personnes à 1 m et à 60 cm entre axes. Les trois séries suivantes imposent chacune 40 contacts, sur trajet transversal, à la marche puis en courant. Le contrôle distingue les collisions du moteur de la réaction animée. Une pression de trois secondes contre un mur termine l’essai.
- `res://corps/outils/essai_physique.tscn` avec `--court` rejoue le marché sur 600 images. Employer `--headless --fixed-fps 60` en Haute, puis `--headless --fixed-fps 30` avec l’option de jeu `--basse`. La physique reste à 60 Hz. Les temps sont des médianes de scripts de foule par image, avec deux pas en Basse. Les triangles et appels sont estimés à partir des niveaux retenus pour les humains, hors ville. Les deux planches de textures occupent 3 145 968 octets au total. Les soumissions d’ombre sont estimées à une par maille projetant une ombre, hors cascades.


## Résultats sans fenêtre

Sur la dalle, aucun départ pendant les 80 passages. Sur 40 routes coupées, 40 chocs à la marche et 40 en course, aucune traversée et 120 reprises de pose ou de trajet. Les 16 personnes assises ou à leur étal ont conservé leur poste. Les 64 autres chocs frontaux ont entraîné des pas de rattrapage. Le héros a dévié dans les 80 cas frontaux et a perdu jusqu’à 2,62 m/s. Dos au mur, une seule impulsion et aucun déplacement. En Haute, 797 appuis suivis, aucune dérive de 2 cm, aucune prise perdue sur 134 observations du panier. En Basse, 799 appuis suivis et le même maximum de 9,1 mm. Le test ne mesure pas toutes les étoffes ni toutes les transitions de détail.

| Marché, humains | Triangles moyens | Appels moyens avec ombres | Textures | CPU foule médian par image |
| --- | ---: | ---: | ---: | ---: |
| Haute avant | 61 831 | 53,5 | 3,00 Mio | 3,01 ms |
| Haute après | 61 026 | 52,8 | 3,00 Mio | 3,27 ms |
| Basse avant | 41 363 | 26,6 | 3,00 Mio | 4,58 ms |
| Basse après | 41 342 | 26,5 | 3,00 Mio | 5,02 ms |

Les appels incluent couleur et ombre. La répartition des passants et le temps de calcul fluctuent entre passages. La médiane dépasse le budget de 1,5 ms dans les deux qualités. Après correction, le 95ᵉ centile et le maximum atteignent 4,80 et 12,73 ms en Haute, 6,43 et 7,59 ms en Basse. Le contrôle de caméra conserve le tramage et le cap, mais son essai à 92 personnes dépasse aussi son seuil de 3 ms. Les fréquences de 60 et 30 i/s restent à confirmer sur carte graphique.

Pour le héros au marché, les maxima de dérive, de pénétration et de vitesse articulaire atteignent respectivement 13,4 mm, 5,5 mm et 26,7 rad/s en Haute, 12,0 mm, 17,0 mm et 24,9 rad/s en Basse. Aucun choc involontaire sur ce trajet.

Le contrôle global charge 699 fichiers sans erreur de script. La commande renvoie un échec avec des erreurs d’accès aux certificats et des ressources non libérées à la fermeture. Avant la lecture de la consigne de travail, une tentative de consulter l’état Git a échoué sur un refus d’accès à Git LFS. Aucune autre commande Git n’a été lancée.
