# Ibn · Tunis, 1347

## Choix recommandé

**Je retiens B, le manuscrit enluminé.** La ville peinte en pleine page donne envie d’ouvrir le livre. On la retrouve à l’échelle d’une vignette en pause, puis d’un repère sur la carte. En marchant, il suffit du signet rouge pour se souvenir du livre. C’est le seul des trois partis où le même dessin raconte quelque chose de différent à chaque échelle.

A offre la carte la plus lisible de loin, mais son vantail accapare le regard à chaque pause. C laisse le mieux voir le souk. Dès que la moulure disparaît, le jeu perd une partie de son identité. B demande davantage de travail d’illustration. Je garderais ce budget pour les lieux importants, en réemployant leurs miniatures comme ici.

**Point à éprouver en jeu** — Sur B, le sud est en haut de la carte. Le joueur regardant vers le nord, sa flèche descend sur le feuillet et le nord reste devant lui en jeu. Faire essayer le trajet Tunis–Carthage sans explication pour voir si le passage de l’un à l’autre désoriente.

## Relecture des douze écrans

Chaque planche se lit dans le même ordre. En haut, titre et carte. En bas, pause et jeu. Les maquettes HTML sont statiques. Les mouvements et sons décrits plus bas sont des intentions pour Godot.

### [A · Zellige et cèdre](planche-a.jpg)

- **Titre** — La mosaïque brillante et les séparateurs empilés donnaient à la porte un air de borne de jeu. L’arc élargi laisse du bois autour des mots. Les deux étoiles de laiton désignent le choix actif et le seul grand filet sépare la date des actions.
- **Carte** — La frise pesait autant que les routes. Le nom de Carthage coupait sa piste et les icônes de Tunis se confondaient. La bordure amincie, les noms décalés et la flèche turquoise au pied de la porte rendent le trajet continu.
- **Pause** — La photo s’arrêtait au-dessus du bord inférieur. Le cadran et la prière se disputaient le sommet de l’arc. Le champ remplit désormais le cadre, l’heure tient dans le cercle intérieur et la prière a ses deux lignes.
- **Jeu** — La boussole sortait du cadre et les trois taches noires semblaient flotter sur la scène. L’arc gradué tient dans le ciel. Le laiton revient sous l’action, au-dessous des sabots.

### [B · Manuscrit enluminé](planche-b.jpg)

- **Titre** — Le sceau touchait le « b » et les deux disques vides de la miniature évoquaient des emplacements à remplir. Le sceau a sa propre ligne, les écoinçons portent deux étoiles et les fleurs encadrent la rubrique active.
- **Carte** — La montagne disputait sa place au titre, les arbres mordaient sur le lac et le retour flottait près de Carthage. La marge de droite rassemble désormais légende, rose, échelle et retour. La flèche de la légende suit celle de Tunis.
- **Pause** — Le médaillon répété et la fleur isolée en pied de page ressemblaient à deux récompenses. Une vue de Tunis ouvre maintenant le feuillet. La tranche courbe et le signet donnent une raison à son apparition sur le paysage.
- **Jeu** — L’heure blanche se perdait dans la façade, sous une grosse pastille. Le signet tient ensemble boussole et heure. L’invite reprend le papier et le vermillon de la sélection.

### [C · Stuc et lumière](planche-c.jpg)

- **Titre** — La navigation horizontale faisait site web, avec « Choisir » abandonné en bas à gauche. Les quatre choix et leur commande occupent l’ombre de l’arc. Le jour reste sur le lac et l’aqueduc.
- **Carte** — La photo sous la légende brouillait les pistes. Les triangles du djebel ressemblaient à des morceaux de papier. Le fond de chaux, la crête taillée en clair-obscur et le rebord mouluré donnent un relief commun à la carte.
- **Pause** — Le voile gris noyait la rue et la prochaine prière tenait dans une petite ligne. L’ombre se concentre à gauche, le marché retrouve sa profondeur et l’horaire s’aligne sur les choix.
- **Jeu** — Les petites graduations et l’heure se fondaient dans le ciel. Un seul axe porte le nord et l’heure. Une ombre progressive au sol soutient la commande sans entourer le cheval d’un halo.

Les commandes montrent les deux périphériques pour la comparaison. Le cercle désigne la manette et le rectangle la touche du clavier. En jeu, je ne garderais que le dernier périphérique utilisé.

## Repères de production


### A — Zellige et cèdre

**Idée** — On entre dans Tunis par une porte du souk. En pause, le même vantail revient de l’autre côté.  
**Palette** — Émail vert #008273, bleu nuit #0B2842, miel #D49439, ivoire #F1DFB6 et cèdre #411C10.  
**Formes** — Arc outrepassé, claveaux de laiton, tesselles taillées sur un réseau de triangles équilatéraux. Les joints varient au bord des pièces.  
**Mouvement** — Le reflet court entre les deux étoiles de la sélection. En jeu, le cap pâlit après deux secondes et l’invite disparaît en quittant Barq.  
**Sons** — Frottement du bois à l’ouverture, petit choc de laiton au choix, voix du souk dans l’embrasure.  
**Coût Godot** — Moyen. Cuire le bois et le zellige dans une texture, garder le laiton dans un masque de nuanceur et les pistes en Curve2D.

### B — Manuscrit enluminé

**Idée** — Le joueur ouvre un livre illustré de Tunis. La pause garde une page sous le pouce, la carte se lit le sud en haut.  
**Palette** — Chiffon #F2E0B8, encre #301F18, lapis #193C59, vermillon #9B3021 et feuille d’or #F8D980.  
**Formes** — Médaillon à vingt-quatre lobes, tiges en marge, mer striée, montagnes peintes en chapelets et silhouettes de villes à la plume.  
**Mouvement** — La rubrique rougit au changement de ligne. En jeu, le médaillon s’estompe quand le cap se stabilise et l’invite se résorbe après la montée.  
**Sons** — Fibre de la page tournée, pointe du calame au déplacement, note sèche du bois quand le repère se pose.  
**Coût Godot** — Élevé en illustration. Précomposer les feuillets et les reliefs, isoler la dorure et projeter les repères en inversant les deux axes.

### C — Stuc et lumière

**Idée** — Le regard reste au bord du lac. Les choix se lisent en colonne dans la pénombre de la galerie.  
**Palette** — Chaux #FFF5D8, sable #D6B98B, ombre #191815, eau #72A9A7 et soleil #FFDA87.  
**Formes** — Une moulure sculptée au bord de l’image, trois coupoles au-dessus du souk et des pistes en creux dans le plâtre.  
**Mouvement** — L’ombre du moucharabieh glisse lentement. Le cap s’efface à l’arrêt de la caméra, l’invite dès que Barq est hors de portée.  
**Sons** — Eau et feuillage au titre, marché assourdi en pause, souffle discret au déplacement du choix.  
**Coût Godot** — Faible. Superposer à la scène un relief en image et un masque ajouré dont le nuanceur décale les coordonnées de texture.
