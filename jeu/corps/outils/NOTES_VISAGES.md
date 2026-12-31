# Huit visages au premier regard

Le montage joint ne montrait que les mains et trois silhouettes. J’ai repris les tirages individuels de la même séance pour examiner les huit visages. Le détail du marteau ne montre que le bas d’un autre visage.

| Lumière | Avant en jeu | Après, projection logicielle des maillages Godot |
|---|---|---|
| Matin | [Planche initiale](sortie/avant-matin.jpg) | [Planche révisée](sortie/portrait-3.jpg) · [Gros plan](sortie/portrait-1.jpg) |
| Ombre | [Planche initiale](sortie/avant-ombre.jpg) | [Planche révisée](sortie/portrait-4.jpg) · [Gros plan](sortie/portrait-2.jpg) |

## Lecture de la grille

Chaque colonne reprend un critère de [VISAGES.md](../../../Docs/VISAGES.md#dix-critères-sur-photo), dans l’ordre du document. J’accorde 1 point si le critère me paraît rempli, 0,5 s’il reste une réserve et 0 en cas de défaut manifeste ou d’éclat absent. Un chiffre seul vaut pour les deux versions. La direction du regard reste en partie incertaine sans interlocuteur dans le cadre. Pour la bouche au repos, le contrôle du contact des lèvres sur le maillage neutre complète la photo du forgeron en train de parler.

| Visage | 1. Impression | 2. Attention | 3. Paupière | 4. Reflet | 5. Lèvres | 6. Pilosité | 7. Joue | 8. Cou | 9. Identité | 10. Envie de parler | Sur 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Héros | 0 → 1 | 0,5 | 1 | 0 → 1 | 1 | 0,5 → 1 | 1 | 0,5 | 1 | 0,5 → 1 | **6 → 9** |
| Porteuse | 0,5 → 1 | 0,5 | 1 | 0 → 1 | 1 | 0,5 → 1 | 1 | 0,5 → 1 | 0,5 → 1 | 1 | **6,5 → 9,5** |
| Ancien | 0 → 1 | 0,5 | 1 | 0 → 0,5 | 1 | 0 → 0,5 | 0,5 → 1 | 0,5 | 1 | 0,5 → 1 | **5 → 8** |
| Forgeron | 0 → 1 | 0,5 | 1 | 0 → 0,5 | 1 | 0 → 1 | 0,5 → 1 | 0,5 | 0,5 → 1 | 0 → 0,5 | **4 → 8** |
| Tisseuse | 0,5 → 1 | 0,5 | 1 | 0 → 1 | 1 | 0,5 → 1 | 1 | 0,5 → 1 | 0,5 → 1 | 0,5 | **6 → 9** |
| Paysan | 0 → 1 | 1 | 1 | 0 → 0,5 | 1 | 0 → 0,5 | 0,5 → 1 | 0,5 | 1 | 0 → 0,5 | **5 → 8** |
| Mère | 0,5 → 1 | 0,5 | 1 | 0 → 0,5 | 1 | 0,5 → 1 | 0,5 → 1 | 0,5 → 1 | 0,5 → 1 | 0,5 → 1 | **5,5 → 9** |
| Porteur | 0 → 1 | 0,5 | 1 | 0 → 0,5 | 1 | 0 → 1 | 0,5 → 1 | 0,5 | 0,5 → 1 | 0,5 | **4,5 → 8** |

## Ce que je remarque

- **Héros** — Le regard est posé et le joint des lèvres reste sombre. Le cou paraît encore long sur le gros plan.
- **Porteuse** — Le sourire se lit sans le pointillé clair. Le visage se détache du foulard jusque dans l’ombre.
- **Ancien** — Le sourire et les paupières lourdes vont ensemble. La barbe grise reste un peu raide et cache une partie du col.
- **Forgeron** — La moustache suit la lèvre. La mâchoire large et le regard sérieux le rendent plus réservé.
- **Tisseuse** — Le menton fin et les coins externes relevés la distinguent de la mère. Son attention reste discrète.
- **Paysan** — La direction du regard est claire de trois quarts. La masse sombre de la barbe domine encore le profil à l’ombre.
- **Mère** — Les joues pleines, l’arcade basse et la lèvre légèrement relevée adoucissent l’expression.
- **Porteur** — La barbe se fond dans la peau. La ligne de la mâchoire demeure anguleuse et les yeux perdent un peu de contraste sous le turban.

Dans la cour Three.js, l’ombre de la coiffe et le regard baissé font comprendre que le jeune homme écoute. Le héros s’en rapproche par le dessin des paupières et la bouche au repos. Son cou reste plus exposé. La vue du souk permet surtout de juger les [silhouettes](sortie/portrait-6.jpg) et le [geste](sortie/portrait-5.jpg). Elle ne donne pas assez de pixels pour comparer les yeux du marchand.

Les notes après retouche sont provisoires. L’épreuve sans fenêtre utilise les sommets et les poses du jeu. Elle reproduit approximativement la lumière du matin et de l’ombre. Les reflets et les raccords sous la coiffe restent à confirmer en jeu.

## Vérifications sans carte graphique

Comparaison avec la version présente au début de cette reprise. Les 141 ressources incluent les changements de tenue. Le contrôle automatique de leur géométrie complète l’examen des huit portraits.

| Mesure | Avant | Après |
|---|---:|---:|
| Maximum par corps à moins de 3 m, puis à 8 et 25 m | 11 700 / 2 780 / 664 | 11 700 / 2 780 / 664 |
| 40 personnes réparties selon VISAGES.md | 89 100 triangles | 89 094 triangles |
| 40 au premier plan, après arbitrage des distances | 219 878 triangles | 219 886 triangles |
| 40 à 25 m | 26 524 triangles | 26 535 triangles |
| Appels couleur pour la répartition de référence | 32 | 32 |
| Textures partagées avec mipmaps | 3,00 Mio | 3,00 Mio |
| Pas de physique entier pour 40 marcheurs | 0,97 ms | 0,56 ms |
| Animation seule dans ce même essai | 0,53 ms | 0,34 ms |

Les appels couleur sont déduits des surfaces et des lots actifs, hors ombres. Le marteau tenu ajoute 280 triangles et un appel de près. Le test CPU de `controle_temps.tscn` utilise une répartition de marcheurs différente de la scène de comptage. Le temps varie avec la charge de la machine. Le code de pose n’a pas changé et ces deux passages ne prouvent aucun gain de vitesse. Aucun débit d’images n’a été mesuré.

Après importation, `controle_portraits.gd` trouve au maximum 4 200 / 1 500 / 480 / 180 / 64 / 64 triangles par tête. Aucun triangle de tête d’aire nulle au repos. Onze paires de points du joint labial coïncident et les deux commissures sont communes. Ouverture maximale de 7,83 mm. Les essais du corps, des passants et de la prière passent.

Pour garder les écritures dans `jeu/corps`, la commande `node outils/godot.mjs verifier` a été exécutée sur une copie locale du projet et du moteur sous `outils/sortie`. Le vérificateur charge 677 fichiers sans erreur de contenu. La commande renvoie un échec en raison des diagnostics de Godot concernant les certificats racine et les ressources Jolt et ObjectDB encore présentes à la fermeture.
