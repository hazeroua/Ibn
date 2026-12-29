# IBN — conception du premier jeu jouable

Monde ouvert à la troisième personne dans le Maghreb du XIVe siècle. On joue Abd al-Rahman Ibn Khaldoun, 15 ans, à Tunis en 1347.
Priorité absolue : **la sensation de voyage et de liberté** (marcher dans une médina vivante, sortir au galop, voir l'horizon), puis l'envie de connaître la suite.

## 1. Techno

- **Three.js, modules ES, aucun build.** `index.html` + import map vers `vendor/three/`. `Jouer.bat` lance `serveur.mjs` (Node, zéro dépendance) et ouvre le navigateur.
- JavaScript moderne avec JSDoc, code et commentaires en français, fichiers courts. Aucune ressource téléchargée à l'exécution : la géométrie, les motifs et les sons sont générés par le code, à partir de deux bases libres embarquées (corps MakeHuman, matières Poly Haven).
- Cible : 60 images/s en 1080p sur une puce **Intel Arc intégrée**. Donc : `InstancedMesh` ou géométries fusionnées, moins de 250 draw calls, moins de 600 000 triangles visibles, une seule lumière à ombres (carte 2048 qui suit le joueur), `pixelRatio` plafonné à 1.5 et baissé tout seul si ça rame, aucune allocation dans les boucles `maj`.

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

ZQSD et WASD (par `event.code`) ou stick : bouger · souris : caméra (pointer lock) · Maj : courir, galoper · Espace : sauter, grimper un muret · E : agir, parler · F : monter, descendre · H : siffler Barq · C (maintenu) : observer · Tab : Carnet · M : carte · Échap : pause. Manette standard prise en charge.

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
- Le maître **al-Abili**, malicieux : *« Trois cent mille. Et toi, tu y crois ? »* — *« Tout le monde le dit. »* — *« Tout le monde disait aussi que tu savais lire. Prouve-le-moi. Un cheval mange, un cheval boit, un homme dort quelque part. »* Il lui prête **Barq**, jeune étalon trop nerveux pour lui.
- Bab Jedid, première monte : moment de grâce, musique, le monde s'ouvre.
- **Trois preuves, dans l'ordre qu'on veut** : l'eau (gardienne du Vieux Puits : *« En une journée, je tire de l'eau pour quatre cents chevaux. Pas un de plus. »*) ; les feux (bivouac abandonné : compter les foyers, 60 cercles de pierres, dix hommes par feu, avec la touche observer) ; les hommes (chef des Awlad Mhalhal : *« J'ai vu passer leur avant-garde. Ils ne se parlent pas entre eux. Une armée qu'on paie, ce n'est pas une armée qui s'aime. »*, première graine de la 'asabiyya).
- Retour chez al-Abili : **le tableau des idées**. Relier les bonnes observations. Une mauvaise combinaison ne punit pas : *« Non… il manque quelque chose. »* L'idée naît : **« Avant de croire un récit, demande-toi s'il est possible. »**, livret 16.
- Devant la foule, convaincre Bou Saïd par trois arguments à choix. La panique retombe.
- **Retournement** : tambours. Sur le rempart, Abd al-Rahman et Rachid voient l'armée arriver. Pas trois cent mille, mais trente mille, et c'est assez pour prendre Tunis. RACHID : *« Tu avais raison. »* ABD AL-RAHMAN : *« Ça ne sert à rien d'avoir raison. »* RACHID, les yeux brillants : *« Regarde-les. Moi, je veux être de ce côté-là. »*
- Retour dans la tente : TAMERLAN : *« Ton ami avait compris avant toi. »* — *« Non. Il avait choisi avant moi. »* Carton : **Fin du premier chapitre**. Puis on rend la main : **balade libre**.

### Balade libre
- Douze **observations** à découvrir dans le monde (une par lieu, plus la caravane), chacune avec une phrase d'Abd al-Rahman. Quatre d'entre elles forment une deuxième idée au tableau : *« L'homme ne peut pas vivre seul »* (livret 1).
- Rencontres : le porteur d'eau, la marchande d'épices, le berger, le pêcheur du lac, le guide de la caravane, l'enfant au chat.
- Cycle jour-nuit de 24 minutes, s'asseoir et contempler, siffler Barq n'importe où, pas de danger de mort.

## 7. Rigueur

Statuts : [H] historique, [P] plausible, [F] fiction. [H] la rencontre avec Tamerlan, al-Abili, la prise de Tunis par Abu al-Hasan en 1347, la critique des chiffres d'armées. [F] Rachid, Hamdan, Bou Saïd, Barq. Le Carnet affiche ce statut. Lieux de culte traités avec respect : la Zitouna se voit et se longe, on n'y court pas ; aucun appel à la prière synthétisé.
