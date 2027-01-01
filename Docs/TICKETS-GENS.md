# Tickets : les gens (habitants et héros)

Ouvert le 1er janvier 2027, après la bande-annonce. **C'est la priorité n° 1, avant tout autre chantier.** À reprendre dès qu'il y a des tokens.

Ce que dit l'auteur : le reste du jeu est bien, mais les habits défient la gravité, ils sont collés au corps au lieu d'être portés, les mains se tendent ou se lèvent sans rien tenir, les démarches sont bizarres, et les gens ne font rien. Ils n'ont pas d'âme. Le héros a les mêmes défauts.

Images de départ : `tickets-gens/planche-1.jpg` (gros plans), `planche-2.jpg` (cheval, prière, puits, scribe), `planche-3.jpg` (mouvements image par image), `planche-4-etole.jpg` (étole qui flotte).
Détail technique de chaque ticket (fichiers, lignes, mesures, sources) : `tickets-gens/habits.md`, `corps.md`, `vie.md`.

## Pourquoi c'est revenu à chaque fois
1. **Nos contrôles mesurent autre chose que ce que l'œil voit.** Ils comptent des millimètres et des noms de gestes. Ils étaient verts pendant que l'auteur voyait des défauts. Certains exigent même le défaut : `naturel/aiguillage.gd` demande qu'une personne sans interlocuteur continue de parler.
2. **On a empilé des retouches** sur les mouvements et sur les habits. Chaque couche corrige la précédente et raidit un peu plus le corps.
3. **Trop de variété pour être solide :** 19 tenues, des dizaines de gestes, aucun vraiment fini.

## Règles pour tout ce chantier
- **Moins mais mieux.** Le héros et trois habitants parfaits d'abord, puis on étend. Aucune nouvelle tenue ni aucun nouveau geste avant.
- **Remplacer, pas ajouter.** Chaque ticket dit ce qui est supprimé. Un ticket qui n'enlève rien est refusé.
- **Jugement sur vidéo.** De près, de face, de profil et de dos, au moins 8 secondes, comparé à la vidéo du 1er janvier (`.jouable/video/`). Les chiffres viennent après. Rien n'est dit « réparé » avant.
- Chaque contrôle ajouté doit d'abord échouer sur la version actuelle.
- Les gestes de la prière ne changent jamais pour arranger un habit.

## Les tickets, dans l'ordre

| N° | Ticket | Ce que voit le joueur | Cause | Taille |
| --- | --- | --- | --- | --- |
| **G1** | Arrêter les gestes vides | Un homme bras tendu 8 s devant la fontaine | Prouvée : quand un échange se termine, `liens.gd` (`rompre`) ne stoppe ni le geste ni la pose. « Vendre » joue en boucle le film de la parole, même seul (`foulee.gd`) | L, 3-5 h |
| **G2** | Se séparer proprement | L'un traverse l'autre après l'échange des pains | Prouvée : aucune sortie réservée, chacun repart selon sa propre minuterie, le pain n'est jamais transmis. Traversée exacte à confirmer | avec G1 |
| **G3** | Faire retomber la cape à cheval | La cape se lève, s'élargit et garde deux pointes figées | Prouvée : en selle, le tissu calculé est remplacé à 100 % par une forme unique fixée au bassin, élargie de 58 à 88 cm et relevée de 28 à 47 cm | L, 6-10 h |
| **G4** | Donner du poids à la cape à pied | Une boîte aux épaules carrées, aucun pli ne bouge | Prouvée : deux chaînes de trois os pour tout le dos, qui ne vont que d'avant en arrière. Ni poids ni vent dans le calcul | L, 12-18 h, outil commun |
| **G5** | De vraies petites scènes | Des gens debout qui ne font rien | Prouvée : 1 059 observations, 20 travaux confirmés avec un objet, 0 dialogue réel. Les objets changent tout seuls, rien ne quitte l'étal | L |
| **G6** | Recouper les manches et les bustes | Des habits comme une seconde peau | Prouvée : l'habit est resserré de 16 à 25 % vers l'axe à l'import et suit les os du corps. Presque aucun jeu au bras du porteur | L, 10-16 h puis 8-12 h |
| **G7** | Rendre les bras au mouvement | Bras écartés, coude cassé | Prouvée dans le code : `passage.gd` peut écarter le bras jusqu'à 26° pour éviter l'habit. À confirmer personne par personne | L, 4-7 h, après G4 et G6 |
| **G8** | Mains, démarches, arrêts, virages | Doigts tendus, marche raide, arrêt net | **Enquête en cours** : `corps.md` | à dire |
| **G9** | Libérer le bas des robes et des tuniques | La robe suit la cuisse comme une plaque | Prouvée : aucun retard propre sur les tuniques courtes | L, 9-14 h |
| **G10** | Lire les plis | Grandes surfaces sombres et plates | Supposée : la trame du fil couvre les plis | M à L |
| **G11** | Finir les détails de la rue | Sosies, forgeron qui ne frappe pas, scribe qui ne touche pas la page, passants transparents | **Enquête en cours** : `vie.md` | à dire |
| **G13** | Poser les étoles et les ceintures sur le corps | Une bande de tissu devant et derrière qui flotte autour de la personne | Prouvée : l'étole est dessinée par une formule, sans regarder le corps (détail plus bas) | S pour la retirer, L pour la refaire avec G4 |
| **G12** | Changer les contrôles | Tout est vert et c'est raté | Prouvée, voir plus haut. Compter ce qui se voit : objet en main, interlocuteur présent, tissu qui bouge | M, puis L |

### G13, l'étole qui flotte
Signalée par l'auteur le 1er janvier 2027 au soir. Image : `tickets-gens/planche-4-etole.jpg` (homme en vert au souk, vidéo du 1er janvier vers 48 s).
- **Ce qu'on voit.** De profil, l'étole rouge fait un arc loin du dos, puis un autre devant le ventre. Elle ne tombe pas et ne touche le corps qu'à l'épaule. La ceinture du même homme ne touche pas non plus son dos.
- **Cause, prouvée.** `jeu/corps/couture/outils/tombe.gd`, fonction `_jete` : chaque pan est placé à une distance fixe de l'axe du corps, environ 18 cm derrière et 20 cm devant, du haut de la poitrine jusqu'en bas. La forme simulée à l'atelier est jetée, le corps n'est jamais consulté. Dans `_dos`, un renflement de 9 cm est encore ajouté au milieu. Ensuite `suspension.gd` ne fait qu'avancer ou reculer le pan en bloc et le garde au moins à 15,7 cm derrière le tibia.
- **Pourquoi aucun contrôle ne l'a vu.** `retombee.gd` refuse un pan trop haut ou qui s'envole, jamais un pan qui reste loin du corps à l'arrêt.
- **Autres tenues concernées.** Le même calcul par formule sert au manteau ouvert et au burnous fermé (`ouvert`, `ferme`) : les vérifier en même temps.
- **Tout de suite.** Retirer l'étole des tenues tirées au hasard. Un habit en moins vaut mieux qu'un habit qui flotte.
- **Ensuite.** La reposer avec l'outil de G4 : tissu simulé sur la robe, posé sur l'épaule, qui suit la poitrine, le ventre et le dos. Supprimer `_jete` et les formules de `_dos`. La ceinture doit serrer l'habit sur tout le tour.
- **Contrôle à ajouter, qui doit échouer aujourd'hui.** Personne debout et immobile, écart entre chaque bande ou ceinture et l'habit du dessous : au plus 2 cm sur les épaules, la poitrine et le dos, contact sur tout le tour pour la ceinture. En dessous, le pan pend à la verticale.
- **Preuve.** Profil, face et dos, arrêt puis marche, 8 secondes.

### La solution retenue pour les habits
Le calcul du tissu se fait une fois pour toutes dans l'atelier (Blender), avec une coupe ample, un vrai corps et la gravité. Le jeu rejoue ensuite ce mouvement au rythme des pas ou du galop. C'est léger, donc compatible avec les ordinateurs moyens, et cela vaut pour toute ville future. Les ressorts et formes figées d'aujourd'hui sont supprimés. Total estimé par l'agent : 57 à 92 heures d'agent pour tout, 18 à 28 heures pour voir le héros juste à pied et à cheval. Estimation, pas une promesse.

## Par quoi commencer
1. **Retirer l'étole (G13), puis G1, G2 et le début de G12.** Le moins cher, et cela se voit partout : plus de bras tendu dans le vide, plus de traversée.
2. **G5, mais deux scènes seulement,** la vente du pain et le puits, complètes du début à la fin.
3. **G4 puis G3 sur le héros seul.** C'est le personnage qu'on voit tout le temps. Montrer la vidéo à l'auteur avant d'aller plus loin.
4. **G6, G7, G8, G9 sur trois habitants.** Nouvelle vidéo, nouvel accord.
5. Étendre aux autres, en gardant seulement les tenues réussies.

Repli peu coûteux si les tokens manquent avant G3 : à cheval, rouler ou raccourcir la cape plutôt que de montrer une forme figée. C'est un pansement : le noter comme tel.

## État des enquêtes
- [x] Habits : complète.
- [ ] Corps et démarches : ticket 1 écrit, suite prévue dans la nuit du 1er au 2 janvier.
- [ ] Vie des gens : mesures et trois tickets écrits, liste des scènes prévue cette nuit.
