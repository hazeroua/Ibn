# La suite

Ce qui existe au 30 décembre 2026, ce qu'il reste à faire, et dans quel ordre. Le plan des missions du jeu complet est dans [04-missions.md](04-missions.md) ; ici, on dit seulement par quoi continuer.

## La règle qui décide de l'ordre

1. **Une carte qui vit** passe avant tout nouveau système (décision de l'auteur, 30 décembre 2026).
2. **Faire réagir** ce qui existe passe avant agrandir.
3. **L'auteur joue** entre deux étapes, et répond à deux questions : « Qu'est-ce que tu voulais faire ensuite ? » et « As-tu envie d'y retourner demain ? ». Sans réponse à la première, on corrige avant d'ajouter.

## En ce moment : le monde ouvert seul

Décision de l'auteur, 30 décembre 2026 : on travaille Tunis, les champs, Fès et la carte, avec toutes leurs mécaniques. L'histoire attend. Le jeu s'ouvre directement sur Tunis, le matin, en balade libre. **Rien de nouveau** : on rend solide, beau et fluide ce qui est là.

### Ce qui est mis de côté, et comment le ramener

| Quoi | Pourquoi | Pour le ramener |
|---|---|---|
| **L'histoire** : prologue, missions 1 et 2, films | On finit d'abord le monde où elle se passe | Rien n'est effacé : passer `HISTOIRE` à `true` dans `src/regions/region.js` |
| **Sept spectacles** : serpents, musiciens du soir, beignets, jus de grenade, singe, porteur d'eau, échecs. Les chevaux-jupons restent | Trop de détails, donc trop de défauts | Dans Git, au commit `820cb27` : `src/personnages/ville/spectacles/` et `ressources/sons/spectacles/` |
| **Les événements du jour** : grand marché, noce, caravane, navire, mur à refaire… | Même raison | Dans Git, au commit `820cb27` : `src/vivant/` (`evenements_ville.js`, `signes.js`, `calendrier.js`, `journee.js`, `actes.js`, `paroles_ville.js`) |
| **La vie calculée des passants** : horaires et caractère de chacun, gens qui marchent ensemble, marchands absents, saluts de ceux qui te reconnaissent, souvenirs d’un jour à l’autre, l’étal de fruits renversé, la porte qui bat, la balle, le chat et le bois du veilleur | Ce sont des figurants : ils doivent être beaux, bien marcher et ne rien traverser. C’est tout | Dans Git, au commit `820cb27` : `src/personnages/ville/` (`liens.js`, `absences.js`, `souvenirs.js`, `habitants.js`, `vie.js`) et `src/vivant/` (`memoire.js`, `actes.js`, `paroles_ville.js`) |
| **Les petites scènes à plusieurs**. Il en reste six, où chacun reste à sa place : l’écrivain public, le forgeron, le barbier, le puits, la halte des voyageurs, le feu des nomades. Moissonneurs et pêcheurs travaillent, sans dialogue | Elles s’enchaînaient mal et se cassaient | Dans Git, au commit `820cb27` : `scenes_place.js`, `scenes_rues.js`, `scenes.js`, et `src/personnages/campagne/scenes_champs.js` |

L'histoire et la balade ont **chacune leur sauvegarde**. La partie d'histoire déjà commencée n'est ni lue ni changée : elle reprendra où elle en était.

## Ce qui existe

| | |
|---|---|
| **Histoire** | Le prologue à Damas (1401), la mission 1 « Les toits de Tunis », la mission 2 « Trois cent mille cavaliers » avec son duel, le retour dans la tente, puis la balade libre. **Mise de côté** |
| **Le joueur** | Marcher, courir, sauter, grimper ; Barq à cheval ; la besace, la lanterne, le Carnet, la carte, les voyages |
| **La ville** | Tunis habitée : marchands à leur étal, passants tirés au hasard selon l’heure, la prière et l'école, le temps qu'il fait, les chevaux-jupons en fin d'après-midi |
| **La campagne** | Pistes, champs, bivouac, camp des nomades, Carthage, lac salé, bêtes chacune dans son milieu |
| **Ailleurs** | Fès et la route qui y mène (premier état), la grande carte de Séville à Damas |
| **Langues** | Français et arabe |

## Étape 1 — Finir le monde ouvert

Rien de nouveau tant que cette liste n'est pas finie.

- **Les passants** (décision de l’auteur, 30 décembre) : des figurants. Beaux, variés, une marche juste, et ils ne traversent rien. Pas de vie calculée. Les gestes calculés sont remplacés peu à peu par des mouvements enregistrés sur de vraies personnes.

- **Fluidité** : 30 images par seconde partout en qualité haute sur l'ordinateur de l'auteur. La place l'après-midi, Bab Jedid et Fès sont les plus lourdes.
- **Mémoire** : une partie est passée de 7,7 à 6 Go sur la place de Tunis (mesuré le 30 décembre). L'objectif reste 2,5 Go, par des illusions d'optique (moins de triangles au loin, rien de dessiné quand c'est caché, un seul endroit gardé en mémoire à la fois).
- **Réactions sur le moment** : tourner la tête vers le joueur, s’écarter devant Barq, protester. Rien n’est retenu. Ce qui demandera plus longtemps : de nouveaux gestes, des visages plus fins, des voix.
- **Fès** : le carnet y est presque vide et on ne peut pas montrer un objet du sac. Laissé tel quel pour l’instant.
- **À-coups** : pas d'image figée, ni au début d'une partie, ni en arrivant dans un nouveau lieu.
- **Sons** : personne ne les a encore écoutés. Une séance d'écoute avec l'auteur, casque sur les oreilles : pas, rue, bêtes, orage, musique.
- **Arabe** : relecture par un arabophone (phrases douteuses listées dans [11-langue-arabe.md](11-langue-arabe.md)), puis les deux missions jouées entièrement en arabe.
- **Prière, à faire relire par un imam** : le salut unique vers la droite, les vieillards qui prient assis, le sermon en deux temps avec le bâton, la petite mosquée vide le vendredi midi.
- **Mosquées, à faire relire par un historien** : les chapiteaux, les nattes au sol et aux murs, les lampes et les tapis. La mosquée de quartier est inventée [F], y compris sa légère différence d'orientation. Tout ce qui n'est pas sûr est marqué [P].

## Étape 2 — Donner envie de revenir


- **Bou Saïd raconte ta journée**, en l'exagérant.
- **Prier avec les autres dans la petite mosquée**, si on le veut.
- **Le toit du serment**, un endroit à soi.
- **Barq te fait confiance** : il vient plus vite, ose davantage, se vexe.
- **Les lieux encore vides** : la porte de la mer d'abord.
- **Une économie toute simple** : à quoi servent les dirhams. À décider avant d'en donner davantage.

## Étape 3 — Finir l'acte I

Les missions 3 à 9 : l'entrée de l'armée, le cheval gagné aux échecs, la course de nuit et Amina, la peste, le serment, le sceau, la bataille perdue. Une mission à la fois, jouée par l'auteur avant de commencer la suivante.

Avant de les écrire, **relire toute l'histoire avec une seule question : est-ce que je décroche ?** Ce qui traîne se coupe, se déplace ou s'invente : le jeu doit accrocher tout le monde, même au prix d'une erreur d'histoire ([CONCEPTION.md](CONCEPTION.md), section 9).

La peste change la ville entière : c'est le plus gros morceau, et le meilleur test de « la carte qui vit ».

## Étape 4 — Fès, puis les autres villes

Fès s'ouvre avec l'acte II, quand elle est aussi habitée que Tunis. Viennent ensuite Grenade, Béjaïa, Biskra et Le Caire, dans l'ordre de l'histoire. Une ville vide vaut moins qu'une ville absente.

## Ce que l'auteur doit décider

| Question | Où on en est |
|---|---|
| **L'appel à la prière** | Quatre vrais enregistrements marocains repérés (Marrakech, Azemmour, Tanger, Aroumd). En choisir un, ou un muezzin tunisien. Jamais de voix de synthèse |
| **Les musiques principales** | De vraies musiques, rares, au bon moment. À choisir, avec les droits |
| **Les voix** | Remises après la V1. Le jeu est prêt à les jouer et les 196 répliques en arabe sont écrites ; il reste à fabriquer les voix et à les juger à l'oreille ([10-plus-tard.md](10-plus-tard.md)) |
| **Les combats** | En pause. Les règles sont prêtes dans [CONCEPTION.md](CONCEPTION.md), section 12 |

## Le jeu en dehors du navigateur

- **Un programme Windows à double-cliquer** : possible sans réécrire le jeu, en l'emballant avec un navigateur intégré (Electron ou Tauri). À faire quand l'acte I est jouable, avant de le montrer.
- **Petits ordinateurs** : trois niveaux de qualité essayés sur de vraies machines, et un choix automatique au premier lancement.
- **Téléphone et tablette** : pas maintenant. Il faudrait une version allégée et des commandes tactiles.
- **Changer de moteur** : seulement si, une fois allégé, Fès ne tient pas 30 images par seconde. C'est la ville qui dira si la technique suffit.
