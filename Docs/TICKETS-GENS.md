# Tickets : les gens (habitants et héros)

**Remplacé le 2 janvier 2027 par `METHODE-GENS.md` pour tout ce qui touche aux corps, aux mouvements et aux habits.** Les tickets restent comme liste de défauts à ne plus revoir.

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
| **G1** ✅ | Arrêter les gestes vides | Un homme bras tendu 8 s devant la fontaine | Fait le 2 janvier : un geste demande un interlocuteur présent ou un objet en main, et la fin d'un échange relâche les bras en 0,3 s | fait |
| **G2** ✅ | Se séparer proprement | L'un traverse l'autre après l'échange des pains | Fait le 2 janvier : sortie réservée, un seul part à la fois. Le pain reste au boulanger tant que la remise n'est pas une vraie animation à deux (G5) | fait |
| **G3** | Faire retomber la cape à cheval | La cape se lève, s'élargit et garde deux pointes figées | Prouvée : en selle, le tissu calculé est remplacé à 100 % par une forme unique fixée au bassin, élargie de 58 à 88 cm et relevée de 28 à 47 cm | L, 6-10 h |
| **G4** | Donner du poids à la cape à pied | Une boîte aux épaules carrées, aucun pli ne bouge | Prouvée : deux chaînes de trois os pour tout le dos, qui ne vont que d'avant en arrière. Ni poids ni vent dans le calcul | L, 12-18 h, outil commun |
| **G5** ½ | De vraies petites scènes | Des gens debout qui ne font rien | Deux faites le 2 janvier (`jeu/foule/solo.gd`) : le buveur à la fontaine et le porteur qui pose son seau, souffle et repart. Images : `planche-5-buveur.jpg`, `planche-6-porteur.jpg`. Quatre places de chaque dans Tunis : encore peu. Restent le balayeur, le marchand de fruits et la lectrice, puis les scènes à deux. Refait le 2 janvier au soir après le refus de l'auteur : plus aucun bout de film collé, une seule partition pour tout le corps (`jeu/corps/naturel/acteur.gd` et `partitions.gd`). Ajouter une scène = écrire ses repères dans `partitions.gd` | L pour la suite |
| **G6** ✅ | Recouper les manches et les bustes | Des habits comme une seconde peau | Prouvée : l'habit est resserré de 16 à 25 % vers l'axe à l'import et suit les os du corps. Presque aucun jeu au bras du porteur. Fait le 2 janvier : `couture/outils/ampleur.gd` recoupe les 19 habits avec de l'aisance, sans gonfler, et `couture/manches.gd` donne leur poids aux manches (elles pendent, traînent et glissent quand la main monte). Contrôle : `manches` | L, 10-16 h puis 8-12 h |
| **G7** ½ | Rendre aux bras et au torse la même foulée | Bras écartés, coudes déportés, épaules de travers | Prouvée : bassin et jambes viennent d'un film de marche, les bras d'un autre, décalé d'un demi-pas, puis `passage.gd` les écarte jusqu'à 26° pour éviter l'habit. `corps.md` 2. Commencé le 2 janvier : le bras libre se balance à l'opposé de la jambe (`acteur.gd`, `balancer`) | L, 6-10 h, après G8a, G4 et G6 |
| **G8a** | Un répertoire de vrais mouvements complets | Même démarche pour tous, arrêt net, demi-tour du buste | Prouvée : départ, arrêt et demi-tour n'existent pas dans nos deux banques de mouvements. À créer. `corps.md` 6 | L, 3-5 h et 2 à 4 jours d'animation |
| **G8b** | Commencer, finir et tourner le pas | Arrivée brusque, pieds qui rattrapent | Prouvée : la vitesse passe à zéro d'un coup, sans dernier pas. `corps.md` 4 | L, 6-10 h, après G7 |
| **G8c** | Détendre les mains vides | Paume en avant, doigts raides et parallèles | Prouvée : l'index garde le même angle pendant tout le pas, et les bras qui portent ne gardent que 3 % de leur mouvement. Un panier rétrécit quand les mains se rapprochent. `corps.md` 3 | L, 4-7 h, après G7 |
| **G8d** ½ | Ne plus marcher dans le vide | Piétiner contre un mur, semelle au-dessus du sol | En partie prouvée : un pied sans sol dessous est compté comme posé, et une personne bloquée peut emprunter le mouvement d'un marcheur. `corps.md` 5. Murs : fait le 2 janvier, les trajets partaient d'un autre niveau ou de trop loin et coupaient les virages (`foule/trajet.gd`). Contrôle : `murs`. Reste la semelle au-dessus du sol | L, 5-8 h |
| **G9** | Libérer le bas des robes et des tuniques | La robe suit la cuisse comme une plaque | Prouvée : aucun retard propre sur les tuniques courtes. Vu le 2 janvier : quand le porteur s'accroupit et se relève, sa tunique gonfle comme un ballon et la pointe de sa ceinture part à l'horizontale. Même famille : un grand voile se soulève tout entier quand le bras monte ; en attendant, ces habits ne jouent plus les scènes à main levée. Reste aussi, vu le 2 janvier : assis au sol, la tunique du paysan garde une forme de boîte derrière lui | L, 9-14 h |
| **G10** | Lire les plis | Grandes surfaces sombres et plates | Supposée : la trame du fil couvre les plis | M à L |
| **G11** | Finir les détails de la rue | Sosies, forgeron qui ne frappe pas, scribe qui ne touche pas la page, passants transparents | **Enquête coupée** avant ces points, à reprendre | à dire |
| **G13** ½ | Poser les étoles et les ceintures sur le corps | Une bande de tissu devant et derrière qui flotte autour de la personne | Étole retirée le 2 janvier. Restent, mesurés loin du corps : manteau ouvert 17 cm, burnous fermé 9 cm, ceintures 8 cm. Manteaux reposés sur la robe le 2 janvier, avec les mêmes attaches qu'elle : plus de tonneau ni d'ourlet déchiré | L pour les refaire avec G4 |
| **G12** ½ | Changer les contrôles | Tout est vert et c'est raté | Commencé le 2 janvier : `gens` compte les gestes vides, les bras levés, les croisements et les étoles ; `aiguillage` refuse de parler seul. Reste : compter la vie par lieu et par seconde (`vie.md` V3), le tissu qui bouge | M, puis L |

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
1. ~~Retirer l'étole (G13), puis G1, G2 et le début de G12.~~ Fait le 2 janvier 2027, images relues. Pas encore dans la version jouable.
2. ~~G5, deux scènes solo d'abord, le buveur et le porteur.~~ Fait le 2 janvier 2027. La vente du pain demande une animation à deux, à créer.
3. **G4 puis G3 sur le héros seul.** C'est le personnage qu'on voit tout le temps. Montrer la vidéo à l'auteur avant d'aller plus loin.
4. **G8a, puis G6, G7, G8b à G8d et G9 sur trois habitants.** Nouvelle vidéo, nouvel accord.
5. Étendre aux autres, en gardant seulement les tenues réussies.

Repli peu coûteux si les tokens manquent avant G3 : à cheval, rouler ou raccourcir la cape plutôt que de montrer une forme figée. C'est un pansement : le noter comme tel.

## État des enquêtes
- [x] Habits : complète.
- [x] Corps et démarches : complète, six tickets.
- [ ] Vie des gens : mesures et quatre tickets écrits, dont les huit scènes. Restent les détails de G11.
