# Visages du Maghreb au XIVᵉ siècle — le portrait par grands plans

**Décision pour Godot 4.8.** Sculpter des adultes aux volumes souples, peindre les transitions en larges touches mates et laisser la lumière de la rue dessiner le relief. Le premier détail net sera le bord de la paupière supérieure. Le second sera le joint des lèvres. Tout le reste doit soutenir une intention lisible.

Sur la référence de la cour, le jeune homme écoute. Le turban abrite les yeux, le regard descend légèrement, un seul côté de la joue prend le jour. La bouche reste un trait sombre, même là où les lèvres semblent se séparer. Le cou disparaît progressivement dans le col. Garder cette douceur sans perdre le visage du fond droit dans le noir.
Au souk, le marchand est minuscule. On comprend qu’il répond grâce à son inclinaison, à son bras et à la masse sombre sous la coiffe. Cette vue juge la rencontre à distance. Elle ne permet pas de trancher la forme de ses yeux.

## Ce que les sources disent

| Lecture | Fait rapporté |
|---|---|
| [MacDorman et Chattopadhyay, résumé de l’étude](https://pubmed.ncbi.nlm.nih.gov/26435049/) | Chez 548 participants, désaccorder le réalisme du groupe yeux, cils et bouche avec celui de la peau, du nez et des sourcils rend les humains représentés plus froids et étranges. |
| [Kätsyri et coll., revue des expériences](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.00390/full) | L’effet dépend des manipulations. Les yeux agrandis sur un visage humain et le décalage entre l’œil et le reste du visage sont deux cas documentés. Aucune taille idéale universelle n’en découle. |
| [Dishonored 2, Mitton](https://www.pcgamer.com/dishonored-2-gallery-character-portraits-from-karnaca/) et [Dragan, artiste textures](https://80.lv/articles/crafting-the-characters-of-dishonored-2-a-detailed-guide-and-strategy) | L’argile fixe l’anatomie entre dessin et 3D. L’équipe partage notamment yeux et dents, personnalise sourcils, barbes et coiffures et peint la peau comme un portrait. |
| [Charlotte Johnson, étude de sculpture](https://80.lv/articles/forgotten-story-sculpting-stylized-characters) | L’artiste pose la tête entière, les changements de plan des orbites et des pommettes et la place des oreilles avant la finition. |
| [Arcane, Fortiche](https://forticheprod.com/blog/the-art-and-making-of-arcane-artbook-arcane/) et [Sifu, Paul-Émile Boucher](https://peboucher.artstation.com/projects/OmE5n6) | La série marie volumes 3D, textures peintes et effets 2D. Le jeu associe volumes simplifiés, textures brossées rapidement, lumière et étalonnage de cinéma. |
| [Kena, Hunter Schmidt](https://80.lv/articles/ember-lab-on-art-animation-behind-kena-bridge-of-spirits) | Avec trois ou quatre animateurs dédiés à la fois, le directeur insiste sur les appuis. Quand Kena pose la tête dans sa main, le coude repose déjà sur le genou. Le poids donne de la chaleur à la pose. |
| [Zelda, GDC 2017](https://gdcvault.com/play/1024562/Change-and-Constant-Breaking-Conventions), [compte rendu de l’intervention de Takizawa](https://www.thumbsticks.com/gdc17-designing-zelda-breath-of-the-wild/) | La clarté de Wind Waker était précieuse. Breath of the Wild réintroduit assez d’indices de matière pour que le joueur anticipe les réactions physiques. |
| [Ni no Kuni, Hino sur la collaboration avec Ghibli](https://www.theguardian.com/technology/gamesblog/2012/may/17/ni-no-kuni-ps3-preview) | Le moteur supprime certaines ombres gênantes sur les visages pour conserver la lisibilité du dessin. |
| [Sable, Shedworks](https://mcvuk.com/business-news/when-we-made-how-shedworks-went-from-a-north-london-shed-to-the-stunning-dunes-of-sable/) | La difficulté d’animer chaque visage a donné naissance aux masques qui indiquent les rôles sociaux. Leur conception a elle-même demandé du travail. |
| [A Plague Tale, Asobo](https://news.xbox.com/en-us/2022/09/28/powering-the-astounding-journey-of-a-plague-tale-requiem/) | Innocence captait déjà le corps. Requiem ajoute la capture faciale pour transmettre les émotions de l’interprète. |
| [Ben Cloward, GDC, Automated Emotion](https://media.gdcvault.com/gdc10/slides/Cloward_Ben_StarWarsFacialAnimation.pdf#page=11) | BioWare sépare parole, expression et mouvements tête-yeux. En superposant parole et émotion, l’équipe limite le mouvement de bouche et confie l’essentiel aux paupières et sourcils. |
| [Assassin’s Creed Mirage, Boudon](https://www.gamesradar.com/assassins-creed-mirage-is-bringing-the-series-back-to-its-roots-for-the-modern-era/) et [Kingdom Come, présentation de développement](https://www.digitaldigging.net/kingdom-come-deliverance-dan-vavra-interview-video/) | Mirage rend moins prévisible le regroupement des passants, avec dissimulation possible auprès de trois personnes. Kingdom Come décrit des assemblages de visages, corps et vêtements et des routines individuelles. Ces sources ne donnent aucun budget facial. |

**Ce que j’en déduis.** La hiérarchie des détails compte davantage que leur nombre. Le risque ici tient au contraste entre des détails presque photographiques et des masses qui expriment peu. Vérifier la personne en argile grise, puis son regard à taille de jeu. Consacrer le travail individuel au profil, à la pilosité et à la posture. Pour guider l’animation, relever sur une courte scène jouée trois poses d’écoute, au moment où le regard accroche, où la tête suit et où la réponse se prépare. Tous les chiffres de conception ci-dessous sont des cibles locales.

## Pourquoi la planche gêne

**Périmètre vérifié.** Dans `jeu/corps`, `corps.gd::_habiller` puis `corps_anime.gd:106–137` chargent les maillages Three réunis, puis leurs versions `donnees/fins` hors rangs de prière. Suivre `outils/exporter_personnages_three.mjs`, `outils/traits.mjs`, `outils/modelage.mjs` et `three_corps.gdshader`. Le matériau `peau.gdshader` du montage de secours ne suffit pas à expliquer ces vues.

**Prise de vue.** `outils/portraits.gd` fixe la tête, rassemble les regards vers (0, 1,63, −3), annule le clignement et cadre en orthographique. Le héros est au repos. L’ancien et la porteuse écoutent avec un sourire à 0,79. Le forgeron parle au 21ᵉ pas. Cela permet de comparer les formes, mais fabrique aussi quatre regards de pose.
Le tirage logiciel local `sortie/etude/portrait-1.jpg` diffère de la planche fournie. `outils/epreuve.gd:258–291` ajoute grain écran et point blanc fixe de force 0,85 en plus du spéculaire. La voie 3D suit un autre calcul. La version exacte de la capture reste inconnue. Les mécanismes ci-dessous existent dans le dépôt, leur poids dans le malaise est mon diagnostic.

**Contrôle géométrique sans rendu.** Relevé du 31/12/2026 entre 14 h 24 et 14 h 27, heure de Paris, sur les versions fines des quatre portraits, après régénération du catalogue pendant l’étude. Projection frontale au repos, sans déformation par les os ni mimique, par intersections tous les 0,2 mm avec la peau et les globes. Largeur visible et plus grande ouverture verticale de l’œil, hors cils. Pour le cou et la joue, largeur de la peau en avant de Z = 0 aux hauteurs 1,515 et 1,585 m, avant mise à l’échelle. Ces coupes ne mesurent ni le tour de cou ni la photo.

| Modèle de la planche | Œil en mm | Cou / joue en mm | Triangles de poils¹ | Corps entier | Niveaux réduits 1 / 2 |
|---|---:|---:|---:|---:|---:|
| Héros | 22 × 7,8 | 88 / 129 | 2 396 | 37 609 | 9 250 / 3 345 |
| Ancien, burnous 0 | 21,8 × 6,2 | 82 / 131 | 13 276 | 45 584 | 12 880 / 4 827 |
| Porteuse, foulard 0 | 23,8 × 7,6 | 78 / 124 | 332 | 30 995 | 8 310 / 3 250 |
| Forgeron, tablier 1 | 22,2 × 6,2–6,4 | 133 / 139 | 4 720 | 36 003 | 9 650 / 3 664 |

¹ Matière 18 entière, cheveux et sourcils compris. Dernier comptage après réimportation, par somme des indices de chaque surface divisée par trois. Les deux globes ajoutent 912 triangles et les cils 270 pour chacun.

### Héros — il paraît retenir son souffle

Les deux yeux luisent sur une joue très claire. Les sourcils semblent tracés à la plume, les incisives forment un pointillé sous une lèvre tendue. Le long pan de gorge aussi lumineux que le menton sépare la tête de la cape. À l’ombre, le pointillé subsiste.
- `traits.mjs:25–30` grossit le sourcil à 1,12. `modelage.mjs::peigner` double ses cartes fines sur un fond déjà assombri par `teint`. `galbe.mjs:7–18` subdivise les côtés au-delà de 53 mm de l’axe, laissant la bouche centrale hors de cette finition.
- `teint` rapproche les lèvres de 0,87 et 0,82 mm au maximum autour d’une hauteur fixe de 1,5706 m. L’intérieur généré par `src/personnages/corps/bouche.js` suit les lèvres individuelles. `finir` recule les dents claires de 1 mm et les remonte de 1,6 mm. Ces corrections ne garantissent pas le contact.
- `corps_anime.gd::_exprimer` garde un sourire oscillant et jusqu’à 0,008 de mâchoire au souffle. Sur les quatre maillages neutres, la coupe détecte localement jusqu’à 0,4 / 0,2 / 0,4 / 0 mm d’intérieur visible, dans l’ordre du tableau. Aucun jour au centre. Le large trait clair de la photo reste à vérifier en pose et de trois quarts.
- **Retouche.** Garder le menton fin et le nez droit. Abaisser le bord supérieur de 0,6 mm, réunir les sourcils en deux arcs doux, fermer la bouche et remonter le col de 12 mm. Orienter les yeux vers la personne qui parle.

### Ancien — la barbe et les poches prennent toute la lumière

L’œil presque fermé, les sourcils gris relevés et la bouche claire sous la moustache suggèrent l’épuisement malgré le sourire demandé. Les joues orange se creusent de violet. Les filaments en rideau masquent le menton et l’attache du cou.
- À 70 ans (`outils/gens.mjs`), `traits.mjs:36–47` donne une force de rides proche de 0,92. Les cernes déjà teintés dans `src/personnages/corps/tete.js:59–63` reçoivent l’ombre de paupière de `teint`, puis le relief et l’assombrissement des sillons dans le shader. `finir` remonte le bord inférieur jusqu’à 2,95 mm avant pondération.
- `peigner` multiplie par cinq les cartes longues, éclaircit le gris et allonge les pointes. L’export rattache l’os de barbe à la tête. Une multitude de lignes suit le même mouvement.
- **Retouche.** Conserver la paupière lourde, ouvrir de 0,5 mm au centre et garder deux plis interrompus au coin externe. Faire tourner la barbe en trois lobes gris mats sous la mâchoire. Dégager les commissures et ménager une ombre entre barbe et burnous.

### Porteuse — l’écoute ressemble à une alerte

Le blanc latéral et les éclats jumeaux ressortent devant les orbites. Les sourcils très fins se perdent. La bouche ouverte et le bord dur du foulard sous la joue font lire un sursaut. Son ouverture verticale est pourtant inférieure à celle du héros.
- `traits.mjs:42,60–61` applique un facteur 0,87 au sourcil féminin et choisit le teint par groupe. `globe` puis `three_corps.gdshader::oeil` donnent un blanc presque indépendant du teint. Le centre vaut (0,29, 0,24, 0,212) en linéaire avant ombrage. Le même éclat sur une joue plus sombre gagne en contraste.
- Le sourire forcé vise 0,79 × 0,82 ≈ 0,65. `traits.mjs::mimiques` additionne trois déformations dans ce canal. Le joint de `teint` est réglé avant la mimique, sans contrainte de contact pendant le sourire. `exporter_personnages_three.mjs` impose le voile court. La coupe confirme une gorge étroite derrière lui.
- **Retouche.** Garder son teint et la largeur de ses yeux. Adoucir le blanc sous la paupière, donner du corps à la queue du sourcil et relever une commissure de 1 mm à lèvres jointes. Faire tourner le foulard sous la mâchoire avec 6 mm de retrait visible sur le côté éclairé.

### Forgeron — le visage semble crispé en permanence

La moustache forme des piquants, les poils s’arrêtent par plaques. Une ride verticale, les arcades hautes et la fente sombre de parole se disputent l’attention. Le cou presque aussi large que la joue efface l’angle mandibulaire.
- `traits.mjs:45–53` impose à cette variante de 36 ans une balafre de force 0,96 et une barbe courte. `peigner` décale les racines de 1,55 mm et tire six cartes par mèche. Le fond de duvet ajouté dans `teint` laisse subsister ces pointes.
- `outils/gens.mjs:21` donne une carrure large et musclée. L’export transmet poids et muscle au modèle Three, la coupe confirme le résultat. `_exprimer` ajoute 0,22 d’arcade pendant la phrase. La bouche ouverte ici est légitime.
- **Retouche.** Préserver la carrure, ramener la coupe haute du cou à 118 mm et l’élargir aux trapèzes. Fondre la barbe courte dans la joue, couper la moustache au-dessus de la lèvre, localiser la cicatrice et réserver le froncement au coup de marteau.

### Ce qui amplifie les quatre défauts

Dans la voie 3D de `portraits.gd`, exposition 1,17, ambiance chaude 0,49 et deux directions lumineuses. Au soleil, les énergies valent 1,84 et 1,18. À l’ombre, le renvoi chaud de 0,51 dépasse la clé froide de 0,43. Les joues perdent leur côté sombre et les coiffes claires attirent l’œil. Dans l’ancien `src/personnages/corps/lumiere_visage.js:12–21`, l’apport latéral décroît avec la distance et l’ouverture au ciel. Garder cette modulation par le décor.
La peau exportée porte déjà la rougeur du nez et des pommettes. `three_corps.gdshader::fragment` remultiplie localement le rouge par 1,058 et le bleu par 0,951 à masque plein. Les trois bruits de fréquences 58, 156 et 427 modulent couleur, normale et rugosité. Le grain se remarque surtout à côté des aplats lisses. L’œil cumule un reflet direct et une émission de ciel. Le cou cumule ombre peinte et occlusion centrée à 1,495 m. Ces couches peuvent durcir les raccords même quand la face est trop éclairée.

## Recette de production

### Sculpter le visage avant de le colorer

- **Gabarit.** 7,3 à 7,8 têtes sans coiffe. Pour 1,74 m, viser 232 mm du sommet au menton, 145–160 mm de largeur crânienne et 185–205 mm de profondeur hors nez. Poser l’œuf du crâne sur les deux tiers supérieurs, puis emboîter la mâchoire. Ligne des yeux à 48–52 % de la hauteur depuis le sommet. Base du nez à 69–73 %, bouche à 79–82 %.
- **Plans.** En trois quarts, faire tourner la tempe de 20–30° depuis le front. Enfoncer l’orbite de 5–8 mm derrière l’arcade. La pommette revient vers la lumière puis la joue tourne de 25–40° jusqu’à la mâchoire. Séparer dos, ailes et dessous du nez. Projeter la pointe de 16–24 mm devant les ailes. Passages arrondis sur 4–9 mm, normales continues. Réserver les arêtes courtes au bord de l’œil, à la narine et au joint labial.
- **Cou.** Largeur de la coupe haute égale à 62–85 % de celle des joues, base élargie de 15–25 %. Dessiner deux obliques de l’arrière de l’oreille aux clavicules. Garder 35–55 mm de gorge apparente entre menton et col au repos. Faire pénétrer le cou de 8 mm sous l’étoffe.
- **Individualité.** Composer 16 profils adultes dessinés de face et de côté, puis varier indépendamment largeur mandibulaire ±8 %, projection nasale ±3 mm, hauteur de joue ±4 mm, épaisseur des lèvres ±1,5 mm et dissymétrie d’arcade 0–1,5 mm. Recaler paupières et lèvres après chaque mélange. Conserver la même identité quand l’habit change. Écarter les doublons de profil, barbe et coiffe dans un rayon de 10 m.
- **Ancrage.** Pour la ville maghrébine du XIVᵉ siècle, distinguer les gens par le port du turban, le tombé du voile, le travail du lin et de la laine, l’âge et la façon de tenir l’outil ou de recevoir le client. Croiser librement carnations, traits, métiers et aisance. Retirer le couplage teint–sexe–métier de `inciser`. Les mesures guident la sculpture et ne définissent aucun type de population.

### Faire tenir le regard et le silence

- **Œil.** Globe de 23–25 mm de diamètre, centres espacés de 58–66 mm. Fente de 26–29 mm entre les coins, dont 22–25 mm de globe visible. Hauteur au repos 6,5–8 mm. Iris 11–12 mm, pupille 3,5–5 mm. En regard horizontal, couvrir 2–3 mm d’iris en haut, 1–2 mm en bas. Aucun croissant blanc vertical.
- **Paupières.** Trois boucles autour de l’ouverture. Bord supérieur épais de 0,9–1,2 mm, inférieur de 0,5–0,8 mm. Plaquer les bords sur le globe, point haut légèrement nasal et point bas légèrement temporal. Peindre le départ des cils dans le bord supérieur. Recalculer les deltas de fermeture sur ces bords pour chaque visage et remplacer ainsi le facteur vertical commun de 0,89 dans `finir`. Assombrir de 30–45 % les 2 mm supérieurs du globe, coins fondus.
- **Blanc et reflet.** Ivoire grisé (0,22, 0,20, 0,17) en RVB linéaire avant éclairage. Sur la photo, viser une luminance du blanc découvert ≤ 1,6 fois la pommette éclairée, en ajustant l’ombre de l’orbite. Cornée de rugosité 0,22–0,28. Un seul reflet de la source dominante, même quadrant dans les deux yeux, diamètre 6–10 % de l’iris. Couper l’ajout émissif, occulter avec la paupière et fondre le point sous 1 pixel interne.
- **Sourcils et barbe.** Sourcil en un fuseau peint de 35–48 × 4–8 mm, tête diffuse, queue amincie, deux ruptures au plus. Barbe courte en dégradé de 4–7 mm à la racine, sans brins détachés. Barbe longue en coque opaque de 3 à 5 masses, 6 à 10 mèches de contour intégrées. Racines enfouies de 1 mm, écart de valeur entre mèches voisines ≤ 12 %. Deux masses de moustache suivent la lèvre.
- **Lèvres.** Largeur 43–56 mm. Apparier 12 points par bord dans le repère de chaque bouche. Au repos, écart nul, recouvrement interne de 0,3 mm, ombre de contact brisée de 0,5–0,9 mm. Vérifier de face, profil et à ±45°. Une arcade ivoire mate continue, en retrait de 9–12 mm, s’efface complètement sous 3 mm d’ouverture. Garder les coins fermés en parole.
- **Jeu maximal après addition des canaux.** Repos à zéro, respiration dans le torse. Sourire fermé, commissures +2,5 mm et joues +1,5 mm. Sourcils ±3 mm, sursaut +4 mm au plus. Ouverture supplémentaire des yeux ≤ 1,5 mm. Parole ordinaire ≤ 8 mm entre lèvres, accent ≤ 12 mm. Fermer sur M, B, P et aux pauses. Faire retomber l’effort en 200–350 ms.
- **Attention.** Une cible commune dans le monde, tenue 1,2–3,5 s. Regard limité à ±15° horizontal et ±9° vertical, puis tête jusqu’à ±30°. Les yeux partent 60–100 ms avant la tête. Une correction de 0,3–0,8° entre deux fixations suffit. La paupière haute suit 30 % du déplacement vertical de l’iris. Cligner toutes les 2,8–6 s, phases indépendantes, 65 ms de fermeture, 15 ms de contact, 110 ms de retour. Répartir la course 80 % en haut et 20 % en bas.

### Éclairer une peau mate et vivante

- **Palette.** En HSV sur albédo sRGB, tester H 14–32°, S 28–56 %, V 28–81 %. Repères de valeur `#493029`, `#704939`, `#98694F`, `#BC906F`, `#CEA887`. Convertir une fois en linéaire. Même base sur visage, oreilles, cou et mains. Peindre une seule fois les joues et le nez, S +2 à +4 points, front S −3, lèvre supérieure V −6 à −10. Garder les variations larges de 15–35 mm.
- **Matière.** Rugosité joue 0,66–0,74, front et nez 0,55–0,62, lèvres 0,50–0,57, barbe 0,85. Dans `ambiance/surface.gdshaderinc`, conserver le reflet direct GGX avec `v_reflet` de 0,35–0,50 pour la peau. Deux plis significatifs par zone, relief de normale ≤ 4°, ombre locale ≤ 12 %. Retirer les trois bruits du visage. Grain peint ±2 % uniquement sous 1,5 m.
- **Jour.** Une clé latérale à 35–55° et 25–40° de hauteur pour le contrôle. Ciel diffus froid et renvoi ocre du sol. Sur une même joue en lumière linéaire, viser un rapport clair/ombre de 2,5 à 3,5 au soleil et 1,5 à 2 sous l’auvent. Comparer à exposition fixe avec le mur et le linge. Préserver la pénombre du turban et une ombre douce de 4–8 mm sous le menton.
- **Diffusion.** Dans la lumière directe déjà ombrée, mélanger 12 % de diffus élargi `max(0,(N·L + 0,2)/1,2)` au Lambert. Limiter le retour chaud à 5 % du diffus local, 10 % aux oreilles à contre-jour. Une seule occlusion de contact peinte, plafonnée à 18 % sur la peau. En basse qualité, précalculer la chaleur aux sommets et garder le même rapport entre ciel et sol.

## Ce que paie chaque distance

Hauteur approchée d’une tête de 23 cm à 60° verticaux, en pixels de sortie 1080p, soit 215 / distance en mètres. L’œil de 24 mm n’occupe que 2,8 px à 8 m, environ 1,9 px avant reconstruction en qualité Belle.

| Distance caméra | Tête à l’entrée | Triangles du personnage, dont tête et cou | Ce qui reste visible |
|---|---:|---:|---|
| Moins de 3 m | 215 px à 1 m | 12 000 dont 4 200 | Paupière en volume, regard, lèvres, reflet résolu, plis choisis et contour de barbe. |
| 3 à moins de 8 m | 72 px | 6 000 dont 1 500 | Direction des yeux, clignement, bouche simplifiée, barbe pleine. Retirer dents, cils isolés, rides et grain. |
| 8 à moins de 15 m | 27 px | 3 000 dont 480 | Orbites, sourcils et bouche peints, profil du nez, inclinaison de tête. Aucun globe séparé. |
| 15 à moins de 30 m | 14 px | 1 300 dont 180 | Coiffe, tache du visage, barbe, épaules et geste. |
| 30 à 60 m | 7 px | 600 dont 64 | Silhouette, allure et aplats de costume en instances. Au-delà, retirer dans les masques de rue. |

Au premier plan, répartir les 4 200 triangles en 2 300 pour crâne, oreilles et cou, 800 pour orbites et globes, 500 pour bouche et nez et 600 pour pilosité. Réserver les 7 800 autres au corps, aux mains, à la tenue et aux accessoires. Une surface opaque par personnage, y compris les yeux. Intégrer les outils portés au lot ou décompter leur appel séparément.
Dans l’export, réduire après ajout des mèches et subdivision. Verrouiller contours et joints, puis contrôler le nombre final d’indices divisé par trois. Aujourd’hui, `simplifier` vise 8 200 / 3 250 / 1 450 / 750 avant réinsertion des mèches. `galber` enrichit encore le niveau initial.
Le [LOD de Godot](https://docs.godotengine.org/en/stable/tutorials/3d/mesh_lod.html) dépend de la projection. Imposer en plus le plafond par distance avec des maillages distincts allégés en sommets. Anticiper la bascule à 7,5 m, finir avant 8 m, remonter sous 7 m. Compter les deux silhouettes pendant le fondu. Regrouper les silhouettes lointaines par cellule et pose dans un [MultiMesh](https://docs.godotengine.org/en/stable/classes/class_multimesh.html), avec teinte et phase par instance. Écarter d’abord les cellules cachées.

### Avant et après estimé, sans carte graphique

**Cas comparable.** 40 personnes visibles debout à échelle 1, vus de face, sans occultation. Par bande, 2 à 2 m, 4 à 5 m, 6 à 8 m, 16 à 16 m et 12 à 35 m. Une passe couleur. Pour estimer le coût moyen, les 141 ressources fines du catalogue, enfants inclus, donnent en moyenne 35 511 / 9 950 / 3 699 / 1 634 / 835 triangles par niveau.
Selon `jeu/essais/poids.gd:118–153`, à 60°, échelle 0,67, biais 1,22, distance au bord avant de la boîte ≈ d − 1,2 m, on obtient 6 / 6 / 16 / 0 / 12 corps dans les niveaux actuels. À 8 m le seuil calculé vaut 0,0089, entre 0,0065 et 0,013. Le premier niveau réduit reste donc probable.

| Poste pour ces 40 personnes | Avant, modèle de calcul | Après, cible |
|---|---:|---:|
| Triangles visibles | ≈ 342 000 | 24 000 + 24 000 + 18 000 + 20 800 + 7 200 = **94 000** |
| Appels couleur | 40 surfaces | 28 individuelles + 4 lots de 3 = **32** |
| Avec une passe d’ombre par lanceur | 40 + 40 = 80 | 32 + 28 = **60** |
| Textures partagées, niveaux réduits inclus | 3 sillons + 8 tissus = 3,67 Mio | 1 atlas de peau + 8 tissus = **3,00 Mio** |
| Processeur, poses par pas de 60 Hz | 24 poses ≈ 1,20 ms | 10 poses et 2 mises à jour simples ≈ **0,51 ms** |

- `outils/importer_personnages_three.gd` compresse en BC7. Chaque couche 512² à 1 octet/texel × 4/3 vaut environ 0,333 Mio. Réunir trois motifs de plis en cases de 256² avec marges. La mémoire exclut maillages, ombres et tampons.
- Estimation CPU illustrative, sans chronométrage. Supposer 50 µs par pose complète et 5 µs par mise à jour d’instance. Les cadences de `corps_anime.gd` donnent 12 + 16/2 + 12/3 poses. Prévoir 2 + 4/2 + 6/3 + 16/4 poses et 12/6 mises à jour, interpolées. Hors IA, physique et soumission. À vérifier avec `outils/controle_temps.gd`. Les appels excluent prépasse et cascades supplémentaires.
- **Plafond global.** Viser les 220 000 triangles de `jeu/CONTRATS.md`, héros et rangs compris. Par exemple 2 / 4 / 6 / 28 / 60 personnes coûtent 138 400 triangles. Réserver 20 000 aux transitions. Avant chaque promotion, additionner les coûts réels, rétrograder les moins visibles puis retirer les lots occultés ou les plus lointains. Refuser toute somme ≥ 300 000.
- **Haute** correspond ici à « Belle » dans `jeu/commun/reglages.gd`. Viser 60 i/s, 16,7 ms à 1080p sur GTX 1660 / RTX 3050, 6 Go. Ombres personnages jusqu’à 24 m, carte 2 048, tissu simulé à moins de 5 m. **Basse** correspond à « Légère », échelle 0,50, 30 i/s, 33,3 ms sur puce intégrée, 16 Go de RAM. Demi-foule, portée 36 m, ombres à 10 m, carte 1 024, plis et vent aux sommets.
- Garder brume volumétrique, SSIL, SDFGI et parallaxe désactivés dans ces deux budgets. Brume de profondeur, ciel et sol teintés, contacts peints, normales compressées et ombre de pied prennent le relais. Les cadences visées concernent le jeu entier et restent à valider.

**Épreuve de décision.** Reprendre les quatre personnes à l’arrêt, puis dans leur occupation, à 1, 3 et 8 m. Même focale et même exposition pour la paire avant/après, sous l’arcade, au soleil rasant et à l’étal. Examiner chaque photo à taille de jeu avant le recadrage. Rejeter une prise qui échoue au premier ou au dernier critère.

## Dix critères sur photo
1. « rien ne gêne au premier regard » · 2. On voit qui ou quoi attire son attention.<br>
3. La paupière touche l’iris sans liseré blanc vertical. · 4. Les deux yeux reflètent la même lumière.<br>
5. Au repos, les lèvres se touchent sans dent visible. · 6. Les sourcils et la barbe forment des masses attachées à la peau.<br>
7. La joue tourne dans l’ombre sans tache rouge ni éclat de cire. · 8. La tête repose sur un cou qui rejoint les épaules.<br>
9. On distingue chaque adulte de ses voisins même en cachant les coiffes. · 10. « on a envie de lui parler »
