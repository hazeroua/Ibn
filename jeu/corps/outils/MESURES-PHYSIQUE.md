# Physique humaine dans Tunis

[Voir les six séquences](sortie/planche-physique.html) · [Scène de prise de vues](physique.tscn) · [Essai sans fenêtre](essai_physique.tscn)

## Mouvement au marché à 10 h

| Qualité | Moment | Appuis observés | Dérive maximale (mm) | Pénétration maximale (mm) | Pic articulaire (rad/s) | Contacts involontaires |
|---|---|---:|---:|---:|---:|---:|
| Haute | Avant | 45 | 271,2 | 24,7 | 22,92 | 0 |
| Haute | Après | 43 | 13,4 | 5,5 | 26,69 | 0 |
| Basse | Avant | 87 | 318,4 | 36,6 | 27,80 | 0 |
| Basse | Après | 89 | 12,0 | 17,0 | 24,89 | 0 |

Pendant chaque appui, le contrôle suit le point le plus bas entre talon et plante, à moins de 12 mm du sol. Il renouvelle l’origine au changement de point. Le pic porte sur les rotations locales du torse, des bras, des avant-bras, des tibias et des pieds du héros. La traversée compte les épisodes de contact entre héros et passant. Le contrôle de pente à 12° relève 4 mm à l’arrêt.

Le choc frontal imposé est distinct du frôlement photographié. Après une perte de 3,40 m/s, le contrôleur engage une seule reprise de 317 ms. La version initiale ne déclenchait pas cette reprise. La durée est celle de la correction programmée. Elle ne mesure pas la stabilité dynamique.

## Répartition du travail

Une répétition par configuration sous Godot 4.8 sans fenêtre, graine 1347, après 100 pas de chauffe par lieu. Chaque ligne regroupe 600 images à cadence simulée fixe. La physique tourne à 60 Hz. En Haute, une image correspond à un pas. En Basse, elle en regroupe deux et le parcours est répété deux fois. Les commandes sont les mêmes avant et après. Le freinage avant pivot modifie légèrement la position finale.

Les temps sont en millisecondes, dans l’ordre **médiane / 95ᵉ centile / maximum**. Le jeu est chronométré entre deux signaux de trame, avec la navigation et les modificateurs du squelette. Le témoin sans foule conserve le héros, Barq et le décor. La dernière colonne isole le dernier pas des scripts de foule. Le processeur est partagé et les fichiers de ville ont évolué entre les essais. Les écarts ne peuvent donc pas être attribués entièrement à la physique.

| Qualité et lieu | Série | Triangles | Appels couleur + ombre | Jeu par image | Sans foule par image | Scripts foule par pas |
|---|---|---:|---:|---|---|---|
| Haute · marché | Avant | 64008 | 48,5 + 16,9 | 8,870 / 15,488 / 43,886 | 2,363 / 5,496 / 56,690 | 4,492 / 8,236 / 25,928 |
| Haute · marché | Après | 61695 | 38,1 + 15,4 | 5,511 / 8,287 / 14,010 | 1,575 / 3,518 / 6,586 | 3,132 / 4,417 / 9,115 |
| Haute · escalier | Avant | 42603 | 55,1 + 18,6 | 8,323 / 12,194 / 17,288 | 2,346 / 4,713 / 8,142 | 4,844 / 7,240 / 11,543 |
| Haute · escalier | Après | 51815 | 51,6 + 18,4 | 4,755 / 6,479 / 8,011 | 1,382 / 3,148 / 5,849 | 2,800 / 3,661 / 5,286 |
| Haute · salle | Avant | 90364 | 103,3 + 48,5 | 6,773 / 10,065 / 15,210 | 2,674 / 5,410 / 12,608 | 3,051 / 4,876 / 8,833 |
| Haute · salle | Après | 99947 | 101,3 + 31,8 | 4,514 / 6,124 / 7,247 | 1,659 / 3,371 / 6,718 | 1,941 / 2,756 / 3,606 |
| Basse · marché | Avant | 38738 | 25,8 + 6,9 | 14,582 / 21,022 / 26,637 | 5,443 / 19,054 / 76,928 | 3,864 / 6,535 / 11,080 |
| Basse · marché | Après | 41372 | 18,0 + 8,5 | 8,447 / 11,786 / 17,119 | 3,028 / 5,624 / 8,708 | 2,312 / 3,536 / 8,630 |
| Basse · escalier | Avant | 27374 | 30,6 + 1,9 | 11,871 / 17,557 / 43,048 | 4,509 / 8,669 / 44,571 | 2,918 / 4,922 / 13,427 |
| Basse · escalier | Après | 32576 | 23,2 + 3,0 | 7,152 / 9,473 / 12,571 | 2,558 / 4,756 / 6,406 | 2,010 / 2,844 / 4,016 |
| Basse · salle | Avant | 76753 | 76,5 + 1,0 | 11,787 / 17,603 / 34,856 | 5,181 / 9,785 / 16,877 | 2,082 / 4,306 / 11,488 |
| Basse · salle | Après | 81892 | 68,0 + 1,4 | 7,373 / 10,485 / 14,865 | 3,200 / 5,483 / 6,815 | 1,301 / 2,242 / 3,446 |

Les triangles et les appels sont des moyennes estimées sur une image sur dix, d’après les indices des niveaux retenus, les accessoires et les lots, avec une ombre par corps éligible. Ils ignorent occultation GPU, profondeur et cascades. Le héros passe de 5 800 à 11 699 triangles sur le parcours. La mémoire des textures propres aux corps reste à 3 145 968 octets (3,00 Mio) pour les deux planches compressées, niveaux réduits compris. Les textures communes de la ville et les copies en mémoire centrale sont exclues.

### Budget de 1,5 ms par image

La médiane des scripts de foule par image dépasse à elle seule la cible. Le chronomètre de départ relevait seulement le dernier pas, donc le cumul exact en Basse est disponible après modification uniquement. Les essais ne certifient ni les fréquences de rendu à 1080p ni l’absence d’allocations internes du moteur.

| Qualité et lieu | Scripts de la foule après, ms par image | Images au-dessus de 1,5 ms |
|---|---:|---:|
| Haute · marché | 3,132 / 4,417 / 9,115 | 600 / 600 |
| Haute · escalier | 2,800 / 3,661 / 5,286 | 600 / 600 |
| Haute · salle | 1,941 / 2,756 / 3,606 | 584 / 600 |
| Basse · marché | 4,686 / 6,801 / 12,527 | 600 / 600 |
| Basse · escalier | 4,024 / 5,496 / 6,557 | 600 / 600 |
| Basse · salle | 2,643 / 4,139 / 5,805 | 588 / 600 |

## Contrôles complémentaires

Les deux séries valident chacune huit contrôles fonctionnels, avec les 54 places de la salle occupées. Les contrôles du corps, du drapé, des six phases de prière, des gestes (10/10), des liens (3/3, version brève) et de Barq (48/48) passent. L’essai de ruelle conserve 2,24 m de passage et zéro contact. Son contrôle de coût échoue sur le relevé à 3,67 ms par pas pour 92 corps.

Le tirage des 24 images prend 8,20 s en Haute et 7,84 s en Basse avec repères. Le plan de l’escalier montre l’ascension sur la rampe de collision sous les marches visibles. La pente régulière est vérifiée séparément. Le plan de croisement impose les intentions de marche pour reproduire le même face-à-face. La distance minimale entre axes y atteint 81,5 cm. La navigation complète est active dans le trajet de mesure.

Le partage de pose lointaine reste limité aux meneurs compatibles. Quand le plafond est atteint sans meneur compatible, le figurant conserve sa dernière pose en continuant à cumuler la distance. L’interpolation complète de ces silhouettes et le respect du plafond CPU restent à résoudre. L’essai de portage contrôle les gestes et l’objet, sans certifier la tolérance de 2 cm des paumes sur les prises.

## Reproduire sans fenêtre depuis la racine

```powershell
$env:VUES = Join-Path (Get-Location) 'jeu/corps/outils/sortie/physique'
$godot = '.\.moteur\Godot_v4.8-stable_win64_console.exe'
& $godot --headless --path jeu res://corps/outils/physique.tscn --fixed-fps 60
& $godot --headless --path jeu res://corps/outils/essai_physique.tscn --fixed-fps 60
& $godot --headless --path jeu res://corps/outils/essai_physique.tscn --fixed-fps 30 -- --basse
```

Ajouter `--sans-foule` après le séparateur `--` pour le témoin. Les options `--court` et `--choc` isolent respectivement le marché et la collision. Le verdict fonctionnel est distinct de l’alerte de coût.

Les images 1–4 montrent le départ, 5–8 le freinage, 9–12 le demi-tour, 13–16 la montée sur la rampe et les marches, 17–20 le contact d’épaule et 21–24 l’évitement. La ville et les poses proviennent du jeu. Sans carte graphique, le tirage logiciel simplifie les matériaux, le pavage, les lots et l’éclairage. Ajouter `-- --reperes` à la commande des vues pour superposer la grille centimétrique, les articulations et le temps en secondes.
