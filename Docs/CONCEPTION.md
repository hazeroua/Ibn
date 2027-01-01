# IBN — conception du premier jeu jouable

Monde ouvert à la troisième personne dans le Maghreb du XIVe siècle. On joue Abd al-Rahman Ibn Khaldoun, 15 ans, à Tunis en 1347.
Priorité absolue : **la sensation de voyage et de liberté** (marcher dans une médina vivante, sortir au galop, voir l'horizon), puis l'envie de connaître la suite.

## 1. Techno

- **Three.js, modules ES, aucun build.** `index.html` + import map vers `vendor/three/`. `Jouer.bat` lance `serveur.mjs` (Node, zéro dépendance) et ouvre le navigateur.
- JavaScript moderne avec JSDoc, code et commentaires en français, fichiers courts. Aucune ressource téléchargée à l'exécution : la géométrie et les motifs sont générés par le code, à partir de deux bases libres embarquées (corps MakeHuman, matières Poly Haven). Les sons sont de vrais enregistrements libres, embarqués ; aucun n'est calculé.
- Cible : la beauté d'abord. Au moins 30 images/s en 1080p, qualité haute, sur l'ordinateur de l'auteur (**Intel Arc 140V**), et 60 sur une bonne carte. Les réglages pour petits ordinateurs viendront plus tard. On évite quand même le gaspillage que personne ne voit. Repères, à dépasser si l'image le mérite : `InstancedMesh` ou géométries fusionnées, moins de 250 draw calls, moins de 600 000 triangles visibles, une seule lumière à ombres (carte 2048 qui suit le joueur), `pixelRatio` plafonné à 1.5 et baissé tout seul si ça rame, aucune allocation dans les boucles `maj`.

### Alléger sans que ça se voie

Une illusion qu'on remarque est ratée. De près, on ne retire rien ; on n'économise que sur ce que l'œil ne peut pas voir. Tout nouvel objet, lieu ou personnage suit ces règles :

- **Mémoire.** But : moins de 2,5 Go pour toute la fenêtre du jeu, puis 1,5. Un nouveau lieu ajoute 100 Mo au plus, un nouvel objet 2 Mo au plus. Au-delà, on le dit et on explique pourquoi.
- **Loin.** Tout objet de plus de 2 000 triangles, ou répété plus de vingt fois, a au moins deux versions : la belle, et une légère (un quart des triangles ou moins) quand il devient petit à l'écran. On passe de l'une à l'autre en fondu, jamais d'un coup.
- **Caché.** Ce qui est derrière un mur ou dans une maison fermée n'est pas dessiné. Un petit objet lointain ne projette pas d'ombre.
- **Partagé.** Deux objets semblables utilisent la même forme et les mêmes images ; seules la taille, la couleur et l'usure changent.
- **Rendu.** Une fois sur la carte graphique, une forme ou une image fixe ne garde pas de copie en mémoire vive (`src/coeur/optique/`). Un code qui doit la relire plus tard le signale. Les grandes images de couleur sont compressées d'avance (`outils/fabriquer_bc7.mjs`) ; on ne compresse jamais un relief sans comparer à l'œil, surtout la peau et la pierre taillée.
- **Preuve.** Mémoire et images par seconde avant et après, deux captures au même endroit, puis marche et galop. Si quelque chose saute ou s'abîme, on retire.

## 2. Direction artistique : « clair-obscur »

Un monde **grave, tactile et habité par la lumière**. Références : Georges de La Tour et Rembrandt pour les intérieurs, les peintres orientalistes (Fromentin, Guillaumet) pour la poussière et le soleil, *Ghost of Tsushima* pour le vent et la couleur du ciel. Ni dessin animé, ni jouet, ni image de synthèse lisse et brillante.

**Lumière : elle raconte la scène**
- Toute lumière a une **source visible ou nommée** : soleil, lune, braise, lampe à huile, porte entrouverte. Aucun éclairage d'ambiance uniforme.
- Intérieurs et nuit : **l'ombre domine**. Au moins 60 % de l'image sous 20 % de luminosité, une source principale, un seul contre-jour froid. Un visage a un côté éclairé et un côté perdu.
- Le feu vacille, décroît vite avec la distance, projette de vraies ombres et teinte ce qu'il touche. La fumée et la poussière rendent les rayons visibles.
- Extérieurs : ombres longues, profondes, bleutées ; occlusion dans les creux ; ruelles sombres coupées de lames de soleil ; éblouissement en sortant d'un passage.

**Couleur : des pigments, pas des feutres**
- Chaux salie, ocre, terre d'ombre, garance sourde, indigo passé, vert-de-gris, noyer, or vieilli. Saturation moyenne sous 45 %. **Une seule couleur vive par image**, et elle a un sens : le foulard safran de Rachid, le burnous bleu du héros.
- Motifs petits, usés, irréguliers : jamais de grands losanges ni d'aplats.

**Matière : on doit deviner le toucher**
- Matières photographiées et libres (Poly Haven, CC0), teintées par notre palette : chaux, pierre, laine, cuir, tapis, bois, sable. Relief et rugosité partout. Usure, taches, réparations, plis, neige qui fond sur la laine.

**Corps et visages : des adultes crédibles**
- Proportions réelles (7,5 têtes), crâne, orbites, paupières et mains justes, à partir du corps libre de MakeHuman (CC0). Âge, fatigue et caractère lisibles. Pas de grands yeux ronds, pas de sourire figé. Tissus lourds qui tombent.

**Image**
- Exposition filmique, étalonnage par lieu et par heure, léger grain, vignettage discret. Cadres décentrés, avant-plans, silhouettes. Interface presque invisible, polices Amiri et Reem Kufi, parchemin sombre et or vieilli.

## 3. Repère et géographie

Mètres. `+X` = est, `-Z` = nord, `+Y` = haut. Monde de 4 × 4 km (`x`, `z` de -2000 à 2000), limites naturelles (mer au nord et à l'est, montagnes à l'ouest et au sud, dunes sans fin au sud-est : on y est doucement ramené).

| id | Lieu | x, z | Rayon aplati | Description |
|---|---|---|---|---|
| `tunis` | Tunis | 0, 0 | 230 | Ville close, enceinte ocre crénelée d'environ 340 × 300 m. Portes : Bab el-Bhar (170, 0), Bab Jedid (0, 150), Bab Souika (0, -150). Kasbah à l'ouest (-130, -20) |
| `lac` | Lac de Tunis | 620, 40 | — | Eau calme d'environ 380 × 300 m, barques, flamants roses |
| `carthage` | Ruines de Carthage | 1150, -750 | 110 | Colonnes et arches romaines sur la colline, face à la mer |
| `sebkha` | Sebkha | -750, -520 | 260 | Lac de sel blanc craquelé, mirages |
| `oliveraie` | Oliveraies | -350, 330 | — | Rangées d'oliviers, murets, pressoir |
| `village` | Village de l'Ariana | -180, -640 | 80 | Maisons blanches, jardins, noria |
| `puits` | Le Vieux Puits | -420, 640 | 45 | Puits à balancier, abreuvoirs, trois palmiers |
| `aqueduc` | Aqueduc de Zaghouan | de (-160, 230) à (-820, 1420) | — | Arches romaines géantes en ligne, repère visible de partout |
| `montagne` | Djebel Zaghouan | -1000, 1550 | — | Sommet d'environ 280 m, accessible à pied, vue sur tout le monde |
| `campement_armee` | Bivouac abandonné | -980, 720 | 90 | Foyers éteints, piquets, traces de l'armée mérinide |
| `marabout` | Le marabout | 360, 470 | 30 | Coupole blanche seule sur sa butte |
| `nomades` | Campement des Awlad Mhalhal | 640, 940 | 80 | Tentes noires en poil de chèvre, dromadaires, feu |
| `oasis` | L'oasis | 1180, 1280 | 110 | Palmeraie dense, source turquoise, ksar en ruine, au milieu des dunes |
| `caravane` | La caravane | mobile sur la piste Tunis – oasis | — | Douze dromadaires chargés et leurs guides |

Biomes : `ville`, `olivier`, `steppe`, `cote`, `sebkha`, `montagne`, `dune`. Niveau de la mer et du lac : `y = 0`. Sol de Tunis : `y = 12`. Les pistes (Tunis – Carthage, Tunis – Ariana, Bab Jedid – puits – bivouac, Bab el-Bhar – marabout – nomades – oasis) sont teintées dans le sol.

## 4. Contrats entre modules (à respecter à la lettre)

Chaque module exporte une fabrique `creerX(ctx)` qui renvoie un objet, avec `maj(dt)` s'il s'anime. Personne ne modifie le fichier d'un autre ; un besoin manquant se note dans le compte rendu.

```js
ctx = {
  scene, camera, renderer,                       // Three.js
  qualite: { niveau: 0|1|2, ombres: bool },      // 0 bas, 2 haut
  temps:   { heure, jour, vitesse, dt, ecoule, reglerHeure(h) },          // heure 0..24
  evenements: { on(nom, fn) -> desabonner, emettre(nom, donnees) },
  terrain: { hauteur(x,z), normale(x,z,cible), biome(x,z), LIEUX },       // LIEUX[id] = {id, nom, x, z, rayon}
  collisions: {
    ajouterBoite({x,y,z, lx,ly,lz, rotY=0, marchable=true}) -> id,        // y = base ; l* = tailles totales
    ajouterCylindre({x,y,z, r,h}) -> id, retirer(id),
    sol(x, y, z) -> hauteur de la surface marchable la plus haute sous y + 0.6 (terrain compris),
    deplacer(position, vitesse, dt, rayon, taille) -> { auSol, mur },     // modifie position
    rayon(origine, direction, distance) -> distance libre                 // pour la caméra
  },
  entrees: { avant, cote, courir, saut, action, monter, siffler, observer, carnet, carte, pause, valider, annuler, choix, regardX, regardY, geler(bool) },
  joueur:  { groupe, humain, position, angle, vitesse, etat, aCheval, teleporter(x,z,angle=0,y), figer(bool), monter(), descendre(), jouerGeste(nom) },
  cheval:  { groupe, position, allure, endurance, venir(), teleporter(x,z,angle) },
  cameraJeu: { cible, reprendre(), prendre() },  // prendre() : une cinématique pilote ctx.camera ; reprendre() : la rend au jeu
  pnj:     { creer({id, nom, tenue, x, z, angle, geste, role}) -> pnj, obtenir(id), retirer(id) },
  interface: { dialogue(...), objectif(...), notification(...), fondu(...), bandes(bool), ... },
  son:     { jouer(nom, options), ambiance(biome, heure), musique(theme) },
  recit:   { demarrer(), etat, reperes }         // reperes : cibles à montrer sur la boussole et la carte
}
```

Fabriques : `src/coeur/*` et `src/monde/{terrain,ciel,eau,vegetation}.js` (SOCLE) · `src/personnages/{humain,cheval,dromadaire}.js` (PERSONNAGES) · `src/monde/{tunis,lieux}.js` (VILLE) · `src/recit/*`, `src/interface/*`, `src/audio/*` (RÉCIT) · `src/main.js`, `src/personnages/{joueur,monture,pnj}.js` (SOCLE, puis intégration).

**`creerHumain(options)`** (pur Three.js, sans `ctx`) : `options = { tenue: 'etudiant'|'gamin'|'savant'|'marchand'|'porteur'|'femme'|'nomade'|'soldat'|'tamerlan'|'vieil_ibn'|'garde', couleurs?, taille?, barbe?, graine? }` renvoie `{ groupe, maj(dt, { vitesse, auSol, vy, assis, monte, tourne }), geste(nom, {boucle}), regarder(point|null), parler(bool), ancre(nom) }`. Gestes : `saluer, parler, montrer, prendre, assis, prier_non, applaudir, corde, balayer, marteler, porter, peur, rire, reflechir, embrasser_epaule`. Origine aux pieds, regarde vers `+Z` local, taille d'environ 1,75 m.

**`creerCheval(options)`** : `{ groupe, maj(dt, { vitesse, tourne, auSol }), selle: Object3D, cabrer(), brouter(bool), hennir() }`. Allures fondues : arrêt, pas (1,7 m/s), trot (4), galop (9), sprint (14). `creerDromadaire(options)` : même principe.

## 5. Commandes

ZQSD et WASD (par `event.code`) ou stick : bouger · souris : caméra (pointer lock) · Maj : courir, galoper · Espace : sauter, grimper un muret · E : agir, parler · F : monter, descendre · H : siffler Barq · C (maintenu) : observer · Tab : Carnet · I : sac · L : lanterne · M : carte · clic gauche : frapper · clic droit : parer · Échap : pause. Manette standard prise en charge.

## 6. Histoire jouable

### Prologue — La corde (Damas, janvier 1401) — cinématique d'environ 75 s, passable
1. Nuit, neige fine, remparts de Damas, mer de feux de camp au loin. Texte : *« Damas, hiver 1401. L'armée du sultan s'est enfuie cette nuit. »*
2. Un vieil homme de 69 ans descend au bout d'une corde. *« Il reste un vieil homme, un juge que tout le monde croit fini. »*
3. Il marche seul entre les feux et les soldats immobiles.
4. La tente. Tamerlan assis, un échiquier devant lui. TAMERLAN : *« On dit que tu sais pourquoi les empires naissent et meurent. »* — *« Raconte. Si ton histoire me plaît, je t'écoute. Sinon, Damas brûle. »*
5. Une silhouette sort de l'ombre. RACHID : *« Tu as vieilli, Abd al-Rahman. »* Gros plan sur le vieil homme, qui le reconnaît.
6. IBN KHALDOUN : *« Alors il faut commencer par les figues. »* Fondu au blanc, soleil : **Tunis, 1347**.

### Mission 1 — Les toits de Tunis (courir, sauter) — apprend les déplacements
- Sur la terrasse de la maison familiale, Rachid, 15 ans, attend. *« Le vieux Hamdan a reçu des figues de Djerba. Tu viens, ou tu lis ? »*
- Suivre Rachid au souk. Prendre les figues à l'étal pendant que Rachid distrait Hamdan (geste, puis cri : *« Voleurs ! Fils de juristes et voleurs ! »*).
- **Poursuite** : Hamdan et un garde aux trousses, monter un escalier, courir et sauter de terrasse en terrasse derrière Rachid (planches, auvents, trois sauts). Rattrapé ou tombé : on reprend au dernier point de passage, avec une pique de Rachid.
- Arrivée au **toit du serment**, le plus haut, coucher de soleil. Ils partagent les figues. RACHID : *« D'ici, on dirait que tout nous appartient. »* ABD AL-RAHMAN : *« Rien n'appartient à personne très longtemps. C'est mon maître qui le dit. »* RACHID : *« Ton maître n'a jamais volé de figues. »* Au loin, une colonne de poussière à l'ouest.

### Mission 2 — Trois cent mille cavaliers (enquêter, chevaucher) — le monde ouvert
- Place de la Zitouna. Un conteur, Bou Saïd, terrifie la foule : *« Le sultan de Fès arrive avec trois cent mille cavaliers ! »* Des gens emballent leurs affaires.
- Le maître **Ibn Abd al-Salam**, juge sec et redouté, qui rit en dedans. Abd al-Rahman arrive encore en retard à la leçon, sous les nefs de la Zitouna : *« Trois cent mille. Et toi, tu y crois ? »* — *« Tout le monde le dit. »* — *« Tout le monde disait aussi que tu savais lire. Prouve-le-moi. Un cheval mange, un cheval boit, un homme dort quelque part. »* Il lui prête **Barq**, jeune étalon trop nerveux pour lui.
- Bab Jedid, première monte : moment de grâce, musique, le monde s'ouvre.
- **Trois preuves, dans l'ordre qu'on veut** : l'eau (gardienne du Vieux Puits : *« En une journée, je tire de l'eau pour quatre cents chevaux. Pas un de plus. »*) ; les feux (bivouac abandonné : compter les foyers, 60 cercles de pierres, dix hommes par feu, avec la touche observer) ; les hommes (chef des Awlad Mhalhal : *« J'ai vu passer leur avant-garde. Ils ne se parlent pas entre eux. Une armée qu'on paie, ce n'est pas une armée qui s'aime. »*, première graine de la 'asabiyya).
- Retour à Tunis : **le duel devant la foule**. Bou Saïd ment de plus en plus gros ; à chaque mensonge, le joueur sort ce qu'il a vu (le puits, les feux, les hommes). Bonne réponse : la foule bascule. Mauvaise : elle éclate de rire, et on réessaie. Pas de tableau à remplir : l'idée d'Ibn Khaldoun (un récit doit d'abord être possible) se gagne en jouant.
- Devant la foule, convaincre Bou Saïd par trois arguments à choix. La panique retombe.
- **Retournement** : tambours. Sur le rempart, Abd al-Rahman et Rachid voient l'armée arriver. Pas trois cent mille, mais trente mille, et c'est assez pour prendre Tunis. RACHID : *« Tu avais raison. »* ABD AL-RAHMAN : *« Ça ne sert à rien d'avoir raison. »* RACHID, les yeux brillants : *« Regarde-les. Moi, je veux être de ce côté-là. »* Rachid regarde les étendards ; Abd al-Rahman, lui, voit à la queue du cortège **un vieil homme qui lit sur une mule**, le seul que rien n'impressionne. C'est **al-Abili**, qui entre à Tunis avec l'armée [H]. Première rencontre courte et drôle, qui donne envie de la suite.
- Retour dans la tente : TAMERLAN : *« Ton ami avait compris avant toi. »* — *« Non. Il avait choisi avant moi. »* Carton : **Fin du premier chapitre**. Puis on rend la main : **balade libre**.

### Balade libre
- Douze **observations** à découvrir dans le monde (une par lieu, plus la caravane), chacune avec une phrase d'Abd al-Rahman. Une observation est une surprise, une blague ou un secret, jamais une maxime.
- Rencontres : le porteur d'eau, la marchande d'épices, le berger, le pêcheur du lac, le guide de la caravane, l'enfant au chat.
- Cycle jour-nuit de 24 minutes, s'asseoir et contempler, siffler Barq n'importe où, pas de danger de mort.

## 7. Rigueur

Statuts : [H] historique, [P] plausible, [F] fiction. [H] la rencontre avec Tamerlan, Ibn Abd al-Salam, al-Abili et son arrivée avec l'armée, la prise de Tunis par Abu al-Hasan en 1347, la critique des chiffres d'armées. [F] Rachid, Hamdan, Bou Saïd, Barq. Le Carnet affiche ce statut. Lieux de culte et prière : section 11.

## 8. Musique : rare, et toujours au bon moment

**L'idée centrale vient d'Ibn Khaldoun.** Dans la *Muqaddima*, il écrit que l'art du chant est le dernier qu'une civilisation acquiert, et le premier qu'elle perd quand elle décline [H]. Dans le jeu, **la musique est donc la santé du monde** : une ville prospère joue, une ville qui a peur baisse la voix, une ville frappée par la peste se tait. Le joueur l'entend avant de le comprendre.

**Couleur.** Tradition arabo-andalouse de Tunis (malouf et ses modes, les *tubû'*), chants et flûtes bédouins, musique de cour persane chez Tamerlan, dont le grand théoricien Abd al-Qadir al-Maraghi fréquenta la cour [H]. Oud, ney, gasba, qanun, rebab, bendir, darbuka, naqqara. Vrais quarts de ton, ornements, respiration, rythmes boiteux. Presque aucune partition d'époque n'existe : c'est une évocation [P], jamais une reconstitution. Pas de nappes de film, pas d'orchestre, pas d'exotisme de carte postale.

**Des thèmes qui racontent**

| Qui, quoi | Instrument | Ce que ça raconte |
|---|---|---|
| Abd al-Rahman | Oud | Cinq notes qui montent et restent en suspens : une question |
| Rachid | Ney | **Les mêmes cinq notes, renversées**. Les deux thèmes s'accordent sur le toit du serment, et ne s'accordent plus à la fin du chapitre |
| Al-Abili | Qanun | Vif, moqueur, plein de fausses pistes |
| Barq | Aucun | Ses sabots, son souffle et le cuir de la selle suffisent |
| Tamerlan | Luth grave seul, tambour très espacé | Du silence, surtout. On attend la note suivante comme on attend sa décision |
| L'armée | Naqqara et trompes au loin | D'abord une vibration dans le sol |

**La règle : le silence d'abord.** Par défaut, on n'entend que le monde : vent, pas, sabots, souffle du cheval, cuir, eau, voix. La musique n'entre que si le moment le mérite, avec **un seul instrument**, elle dit une chose, puis elle s'en va. Si une scène tient sans elle, on l'enlève. C'est parce qu'elle est rare qu'elle touche.

**Deux familles, à ne pas mélanger**
- **Les sons du monde, de vrais enregistrements libres** : chacun a une cause visible (un pied, une bête, un étal, une fontaine, un feu), vient de son endroit et faiblit avec la distance. Un son qui manque se tait ; on n'en calcule aucun.
- **Les grands moments, de vrais morceaux enregistrés**, choisis par l'auteur du jeu. Chacun a un emplacement prêt dans `ressources/musiques/`. Tant que le fichier manque, le moment se joue avec les seuls sons du monde. Un morceau n'entre dans le jeu qu'avec sa source et ses droits notés dans `ressources/LICENCES.md`.

| Emplacement | Moment | Durée | Ce qu'il doit porter |
|---|---|---|---|
| `titre` | Écran titre | 1 à 2 min | Gravité, attente ; une voix ou un oud seul |
| `serment` | Le toit, le coucher de soleil, les figues | 60 à 90 s | L'amitié, déjà un peu perdue |
| `premiere_sortie` | L'horizon s'ouvre après Bab Jedid, une seule fois | 30 à 40 s | La liberté |
| `idee` | La foule bascule pendant le duel | 20 à 30 s | La clarté |
| `armee` | L'armée apparaît | 40 à 60 s | Le poids, la peur |
| `separation` | « Je veux être de ce côté-là. » | 30 à 45 s | La rupture |
| `generique` | Fin du premier chapitre | 2 à 3 min | Ce qui reste |

**Aucune musique calculée** : ni notes en arrière-plan, ni musiciens de synthèse. Entre deux vrais morceaux, on entend le monde.

**Dans le monde ouvert** : galoper, marcher et explorer se font **sans musique**. Un musicien croisé ne joue que s'il a un vrai enregistrement. Devant la Zitouna, aucune musique.

## 9. Donner envie de revenir

Tiré de l'étude [09-monde-vivant.md](09-monde-vivant.md). Le but : que le joueur se sente bien, et qu'en éteignant le jeu il ait **une bonne raison d'y retourner**. On le retient par l'envie, jamais par l'obligation.

**Cinq questions avant d'ajouter quoi que ce soit** (mission, lieu, personnage, mécanique, son)
1. **Quelle question laisse-t-il ouverte ?** Une chose qu'on voudra savoir demain.
2. **Qui s'en souviendra ?** Une personne, une rue, un animal ou un lieu change, et le joueur le voit.
3. **Le joueur est-il libre ?** Il peut l'ignorer, le faire autrement ou plus tard, sans être puni.
4. **Que comprend-il, ou que sait-il mieux faire ?** La récompense est là, pas dans un objet de plus.
5. **Est-ce qu'on s'y sent bien ?** Un temps calme suit un temps fort, rien ne presse, l'écran reste dégagé.

Il faut un vrai oui à la première ou à la deuxième, et aucun non aux questions 3 et 5. Sinon, on simplifie ou on retire. Entre agrandir le monde et faire réagir ce qui existe, on fait réagir.

**Un jeu d'aventure pour tout le monde, jamais un cours.** On vient pour l'amitié, le danger, les secrets, le rire et les chevauchées. On peut finir le jeu sans avoir ouvert le Carnet une seule fois, et sans avoir l'impression de rater quelque chose.
- Une question est **une intrigue**, pas une réflexion : « Qui a prévenu Hamdan ? », « Où va Rachid, la nuit ? », « Pourquoi ce puits est-il gardé ? ». Un enfant de douze ans la comprend du premier coup.
- La réponse se **vit** : quelqu'un l'avoue, on la surprend, on la découvre sur place. Elle n'est jamais expliquée par un texte.
- Les idées d'Ibn Khaldoun passent dans ce qui arrive aux gens, sans être nommées. Les livrets restent dans un coin, pour les curieux.
- Pas plus d'une phrase pensive par mission. À voix haute, si ça sonne comme une leçon ou une maxime, on coupe.

**Dans chaque mission** : elle se termine sur une question ou un lien, jamais sur un simple « terminé ». Au moins un habitant en reparle ensuite. Quand on relance le jeu, on retrouve sa dernière question.

**Ce qu'on refuse** : récompenses de connexion, peur de rater, hasard payant, corvées répétées, missions fabriquées à la chaîne, carte couverte d'icônes, tours qui révèlent la carte, faim et soif du héros.

**Où en sont les dix idées**

| Quand | Idées |
|---|---|
| Premier chapitre | La rue sait ce que tu as fait ; le Carnet des questions ; Tunis a des heures |
| Juste après | Bou Saïd raconte ta journée en l'exagérant ; des signes dans le paysage plutôt que des icônes ; le toit du serment, un lieu à soi |
| Ensuite | Barq te fait confiance ; une ville marquée par les événements ; des rencontres de route uniques ; le jour de siroco |

**Comment on vérifie** : à chaque version jouable, l'auteur joue librement, puis répond à deux questions : « Qu'est-ce que tu voulais faire ensuite ? » et « As-tu envie d'y retourner demain ? » S'il n'a rien à répondre à la première, on corrige avant d'ajouter du contenu.

**L'histoire est libre** (décision de l'auteur, 30 décembre 2026) : on ne rejoue pas la vie d'Ibn Khaldoun à l'identique, on s'ennuierait. Quand l'aventure et l'exactitude se contredisent, l'aventure gagne, quitte à faire des erreurs d'histoire. On écrit une mission en partant de ce qui accroche (un enjeu, un danger, un choix, une surprise), puis on y accroche le vrai. Ce qui est inventé reste marqué [F], pour savoir où on en est. Le respect de la foi (section 11) ne se négocie pas.

## 10. Des lieux habités

Un lieu où il n'y a que l'utile sonne faux. Partout, le joueur doit sentir que **des gens vivent là, et qu'ils étaient là il y a une minute**. Un lieu n'est pas fini tant qu'il ne répond pas à trois questions : qui vit ici ? que faisait-on juste avant ? qu'est-ce qu'on a oublié ?

**Six couches, à poser dans cet ordre**
1. **Les gros volumes** : meubles, ballots, charrettes, tas de bois, murets.
2. **Le travail en cours** : un métier laissé au milieu d'un geste, un repas entamé, du linge qui sèche.
3. **Les petites choses** : bols, cordes, chiffons, outils, épluchures, sandales près d'une porte.
4. **L'oubli et l'accident** : une jarre cassée, un panier renversé, une roue sans charrette, un jouet d'enfant sur un toit.
5. **L'usure** : traces de pas, suie au-dessus des lampes, coulures, plâtre tombé, marche creusée, mur réparé avec d'autres pierres, herbe dans les fissures.
6. **Le vivant** : mouches, poules, chat endormi, rideau qui bouge, fumée, quelqu'un qui passe au fond.

**Règles de pose**
- Des groupes qui racontent, jamais un semis régulier. Rien d'aligné, rien de parfaitement droit, pas deux objets pareils côte à côte.
- En ville, aucun mur nu sur plus de trois mètres au niveau des yeux. À la campagne, quelque chose à regarder tous les trente à quarante mètres, une trace humaine tous les cent mètres.
- Le vide se mérite : la sebkha et le grand désert restent nus, mais le sol y vit (rides, cailloux, empreintes, os, buisson sec).
- On garde un passage libre pour courir et sauter, et des zones de repos pour l'œil.
- **Personne n'est fait en série.** Deux personnes visibles ensemble ne partagent jamais la même silhouette, la même tenue et la même pose. On reconnaît un métier à son corps, à ses mains et à ses taches avant de lire son étal. Chacun a sa place à lui, son heure et sa manie ; aucun rang de gens tournés du même angle.
- **Rien d'anachronique** : pas de figuier de Barbarie, d'agave, de tomate, de piment, de maïs, de pomme de terre, d'eucalyptus ni de bougainvillier ; ni thé, ni café, ni tabac.
- Fluidité : objets regroupés par zone, simplifiés avec la distance, sans apparition visible.

### Des gens qui ont une âme

« Ils s'en foutent, c'est juste des PNJ » (l'auteur, 30 décembre 2026). Une âme, pas une biographie : rien à lire, tout se voit dans l'instant.
- **Chacun fait attention à quelque chose** : ses mains, un visage, un bruit, toi. Jamais un regard dans le vide.
- **Le corps pèse** : poids sur une jambe, mains occupées, fatigue et âge dans le dos. Jamais un piquet.
- **On est avec quelqu'un** : des paires et des petits groupes serrés, avec de vrais vides entre eux.
- **Le visage dit ce que fait le corps** : effort, rire, agacement, tendresse. Jamais une humeur tirée au sort.
- **Le monde les touche** : on court, on renverse, il pleut, un enfant tombe, des têtes se tournent, chacune avec son retard.

L'épreuve : cacher le décor sur une image, et pouvoir dire ce que chacun est en train de vivre.

**La grille, devant huit images d'une scène, sans le son.** 8 oui sur 10 pour valider ; un échec à la 1, la 3 ou la 10 suffit à refuser.
1. Sait-on qui parle ?
2. Celui qui écoute fait-il quelque chose ?
3. Les yeux visent-ils un point précis ?
4. Yeux, tête et buste ont-ils des directions différentes ?
5. Le poids est-il sur une jambe ou une fesse ?
6. Les deux mains font-elles des choses différentes ?
7. Une image montre-t-elle une préparation, avant l'action ?
8. Devine-t-on leur lien par la distance ou le toucher ?
9. Devine-t-on l'émotion en cachant la bouche, puis les yeux ?
10. Chacun a-t-il une pose bien à lui ? Deux poses pareilles, c'est raté.

### Le feu, l'eau, la fumée, la poussière

Le jeu ne peut pas calculer un vrai feu soixante fois par seconde, mais il peut en rejouer un. On calcule le mouvement une fois, hors du jeu (`outils/elements/`), et le jeu rejoue une courte boucle qu'il éclaire et déforme. Jamais une forme lisse, jamais une tache ronde, jamais une masse blanche.

## 11. La foi, dans la vie de tous les jours

Demande de l'auteur : « des mosquées remplies, les habitants qui laissent leurs affaires pour faire la prière, comme la réalité ». La prière n'est pas un décor : elle donne son rythme à la ville, dans chaque région du jeu.

- **Cinq fois par jour, la ville change** : l'appel, les affaires laissées sur place, les ablutions, les rangs, puis chacun reprend où il s'était arrêté. Les heures suivent le soleil du jeu.
- **Les mosquées sont pleines** à la prière et vivantes le reste du temps : cercles d'élèves, lecteurs, dormeurs. On peut entrer à la Zitouna, en marchant.
- **Tout le monde ne fait pas la même chose** : boutique, terrasse, champ, maison ; gardes, malades, voyageurs ; habitants juifs, marchands chrétiens.
- **Le joueur est libre** : regarder, attendre, se joindre au rang ou passer son chemin. Ni point, ni récompense, ni punition, ni mini-jeu, ni reproche.
- **Respect** : l'appel et les récitations sont de vrais enregistrements, jamais une voix de synthèse ; aucune musique par-dessus ; aucune plaisanterie sur la prière ou le Coran ; ni verset affiché, ni fausse écriture arabe.
- **Justesse** : rite malikite à Tunis et à Fès, usages différents au Caire et à Damas. Ce qui n'est pas sûr est noté [P] et relu par quelqu'un qui connaît.
- **L'école fait partie de l'histoire** : Ibn Khaldoun a été cet élève-là, sur ces nattes-là. On la montre par la vie du groupe, les retards et les fous rires, jamais par un cours donné au joueur.

## 12. Les grands systèmes (décidés le 30 décembre 2026)

Demandés par l'auteur. Chacun sert l'aventure, aucun ne devient une corvée. Pas de chiffres partout, pas de menus en grille : ce qu'on voit doit ressembler à un objet du XIVe siècle.

### La priorité : une carte qui vit
- Avant tout nouveau système, **ce qui existe doit bouger, réagir et changer** : le temps qu’il fait, l’heure, le jour de la semaine, les habitants, les bêtes, et la trace de ce que le joueur a fait.
- **Le test** : la même vue de la place, à douze moments pris sur trois jours. On doit deviner l’heure, le temps et le jour sans aucun texte.
- Les choses arrivent même si le joueur n’est pas là, et on lui en parle ensuite. Ni icône ni message d’événement : on le voit, on l’entend, on suit la foule.
- Contrats : `ctx.meteo = { etat, vent, pluie, forcer(etat) }`, `ctx.jour = { numero, evenements, lancer(id) }`, événements `meteo`, `jour`, `portes`.

### Le sac
- Une **besace de cuir** qu'on vide sur une étoffe : les objets sont posés là, en volume, éclairés, et on les prend en main. Une douzaine de places, jamais de poids ni de jauge.
- **Un objet sert à quelque chose dans une mission** ou raconte quelqu'un. Il se montre, se donne, s'échange, s'utilise ou se perd. On ne ramasse pas pour remplir.
- Un objet **montré à un habitant** le fait réagir. Dans la mission 2, les preuves sont de vrais objets, et on les sort devant la foule pendant le duel.
- Contrat : `ctx.sac = { ajouter(id, n), retirer(id, n), possede(id), nombre(id), ouvrir(), montrer(id, pnj) }`, événement `objet`. Touche I.

### La lanterne
- Une **lampe à huile dans sa lanterne**, tenue à la main, accrochée à la selle quand on monte. Touche L. Lumière chaude, courte, vivante, avec de vraies ombres ; elle attire les papillons de nuit et fait tourner les têtes.
- Même sans elle, on doit distinguer le chemin, les portes et les gens. Contrat : `ctx.lanterne = { allumee, allumer(), eteindre() }`.

### Se battre (en pause)
**Mis de côté par l’auteur le 30 décembre 2026 : « on se focus sur l’essentiel, qui est le dynamisme, une map qui vit ». Rien à construire avant qu’il le redemande ; ces règles sont gardées pour ce jour-là.**

- Ibn Khaldoun est un lettré : il se bat **pour se dégager**, et presque toujours il peut parler, payer, ruser ou fuir. Un combat est court, lisible, tendu. Bâton, poings, plus tard le sabre.
- Clic gauche frapper, clic droit parer, Espace esquiver, E bousculer. L'adversaire annonce son coup par son corps, jamais par une icône.
- Les adversaires n'ont pas de points de vie mais du **courage** : ils reculent, lâchent leur arme, s'enfuient, ou se rendent. Ni sang, ni mise à mort. Si l'on tombe, l'histoire continue : on se réveille dépouillé, ou secouru.
- Jamais dans une mosquée, jamais contre un passant ou un enfant. Contrat : `ctx.combat = { defier(adversaires, options) -> Promise<'gagne'|'fuite'|'tombe'|'parole'>, enCours }`.

### La carte et les voyages
- **Deux cartes** dans l'esprit d'al-Idrissi : celle du pays où l'on est, et la **grande carte** du monde d'Ibn Khaldoun, de Séville à Damas. On peut la retourner, sud en haut, comme au XIIe siècle [H].
- Le monde est fait de **régions** compactes, une ou deux villes chacune, chargées une par une (`src/regions/<id>/`). L'Ifriqiya de Tunis est la première.
- **On voyage à cheval** : dans une région, toujours possible. Entre deux régions, on choisit : chevaucher une étape de la route, avec ses rencontres, ou laisser la carte raconter le trajet.
- **On ne se transporte d'un coup que vers un lieu déjà visité**, et jamais pendant une poursuite, un combat ou une prière. Le temps passe quand même.
- Contrat : `ctx.voyage = { region, lieuxConnus, aller(region, lieu, 'route'|'carte'), decouvrir(lieu) }`.

### Les villes suivantes
Construites pour les missions à venir, dans l'ordre de l'histoire : **Fès** (acte II), **Grenade** (acte III), **Béjaïa** puis **Biskra** (acte IV), **Le Caire** (acte VI). Chacune a sa silhouette, sa pierre, sa lumière, ses métiers et ses bruits : on la reconnaît d'un seul regard. Une ville ouverte trop tôt et vide vaut moins qu'une ville absente.

### Les bêtes
- Chaque espèce vit **là où elle vivrait vraiment** : milieu, heure, saison, eau, voisinage des hommes. Elle mange, dort, fuit, chasse, suit son troupeau. Personne ne doit la voir apparaître.
- Le vivant se mérite : un lion ou une hyène est une rencontre rare, pas une décoration.

### La langue arabe
- Le jeu se joue **en français ou en arabe**, au choix, dans toute l'interface, les dialogues et le Carnet, écrit de droite à gauche. Un arabe clair et vivant, pas une traduction mot à mot. `ctx.langue = { code, t(cle) }`.
- Dans les deux langues, la ville est **écrite en arabe** : enseignes, stucs, manuscrits. Aucune inscription inventée au hasard, et aucun verset en décor de pacotille ni par terre.

### Les cinq questions, système par système

| | Question ouverte | Qui s'en souvient | Libre | Ce qu'on sait mieux faire | S'y sent-on bien |
|---|---|---|---|---|---|
| **Sac** | À qui était cet objet ? | Celui à qui on l'a montré ou pris | On peut finir sans presque rien ramasser | Choisir quoi montrer, et à qui | Peu d'objets, beaux, sans tri |
| **Lanterne** | Qui marche là, sans lumière ? | Le veilleur salue ou se méfie | On peut s'en passer | Lire la nuit | Un cercle chaud dans le noir |
| **Temps et jours** | Pourquoi cette boutique est-elle fermée ? | Les passants, le marchand dont on a renversé l’étal | Rien à attendre, rien à rater | Lire le ciel et les habitudes de la ville | L’orage passe, la rue brille |
| **Combat** (en pause) | Qui les a envoyés ? | Un adversaire épargné revient autrement | Parler, payer, ruser, fuir | Lire un corps avant qu'il frappe | Court, rare, jamais puni |
| **Voyage** | Qu'y a-t-il au bout de la route ? | L'aubergiste, le caravanier | Route ou carte, au choix | S'orienter sans flèche | Le trajet repose |
| **Villes** | Que devient-on, ailleurs ? | Les gens parlent d'où l'on vient | On entre et on repart | Reconnaître un pouvoir à sa ville | Chacune a son coin tranquille |
| **Bêtes** | Que fuient-elles ? | Le chien qu'on a nourri | Rien à chasser d'obligatoire | Lire une trace, un vol d'oiseaux | Elles tiennent compagnie |
| **Arabe** | — | — | Se change à tout moment | Lire les mots de la ville | On joue dans sa langue |

## 13. Garde-fous

L'auteur ne doit jamais signaler deux fois le même défaut (1er janvier 2027). Chaque remarque devient une règle générale, et chaque règle a son contrôle. `node outils/garde-fous.mjs` les lance tous ; **une version ne part pas sur son bureau si l'un d'eux échoue**. Un contrôle n'est valable que s'il échoue sur l'ancien défaut.

**Le monde**
1. Tout ce qu'on voit est un volume fermé : rien ne disparaît vu de derrière, rien n'est transparent.
2. Tout objet touche ce qui le porte, et il est entier : ni flottant, ni enfoncé, ni sans pied.
3. On sort de partout : aucun creux, toit ou bassin ne retient le joueur.
4. Une même qualité partout : ce qui est soigné à Tunis l'est aussi au village et sur la route. Aucune limite de ville écrite en dur.
5. Aucune frontière visible : ni carré, ni bord de zone, ni objet qui apparaît sous les yeux.
6. Rien ne change d'un coup : pluie, lumière, vent et ciel ont un début, une montée et une fin.
7. Toute lumière a une source visible, et un visage reste lisible à l'ombre.

**Les gens**
8. On marche dans la direction où l'on regarde, et les pieds ne glissent pas.
9. Personne ne montre la pose neutre du squelette, ni ne reste debout sans raison visible.
10. Une main levée ou occupée tient quelque chose qu'on voit.
11. Le tissu tombe : ni cape qui remonte, ni vêtement gonflé, ni jambes de deux couleurs.
12. Deux voisins n'ont ni la même tenue, ni la même posture, ni le même geste.
13. On se touche vraiment, on ne se traverse pas et on ne fuit pas le joueur en glissant.

**Le regard**
14. De près, aucun objet ne se réduit à quelques plaques ou à un tambour à facettes.
15. Toute nouveauté est jugée en image, de face, de dos et de près, avant d'être livrée.
