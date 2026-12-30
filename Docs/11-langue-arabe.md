# 10. Le jeu en arabe

Le jeu se joue entièrement en français ou en arabe. On choisit sur l'écran titre ou dans les réglages, à tout moment, et le jeu s'en souvient.

**À relire par quelqu'un dont l'arabe est la langue.** Les textes ont été écrits par une machine. Ils sont faits pour sonner juste à voix haute, mais aucun lecteur arabophone ne les a encore validés.

## Corriger une phrase, sans savoir coder

1. Ouvrir `src/langue/ar/corrections.txt` avec le Bloc-notes.
2. Y écrire la phrase française, exactement comme dans le jeu. À la ligne, un signe `=`, puis l'arabe. Laisser une ligne vide après.

   ```
   Je paie en courant.
   = أدفع الثمن ركضا.
   ```

3. Enregistrer, puis recharger le jeu.

Ce fichier passe après tous les autres : ce qu'on y écrit gagne toujours. Une ligne qui commence par `#` est une remarque. Un morceau entre accolades, comme `{n}`, se recopie tel quel : le jeu y met un nombre ou un nom.

Une phrase oubliée s'affiche en français, sans erreur. Pour en avoir la liste : `node outils/langue_manquants.mjs`. Quand un texte français change dans le jeu, sa traduction ne le reconnaît plus : la même commande le signale, et `--inutiles` montre les anciennes.

## Le ton

- **Un conte lu à voix haute** : arabe littéral, simple, phrases courtes. Ni arabe de journal, ni arabe d'école, ni dialecte de comédie.
- **Quelques mots du Maghreb** quand la chose est d'ici : بلغة (babouche), زربية (tapis), حومة (quartier), لالّة (madame), نهج et زنقة (rue et impasse à Tunis), درب et طالعة (à Fès), بالك (« attention », le cri des muletiers de Fès).
- **Les blagues sont refaites**, pas traduites. Quand un jeu de mots mourait, une autre chute le remplace.
- **Pas de voyelles écrites**, sauf quand on peut se tromper de mot. Le tanwîn final n'est pas noté.
- **Chiffres 1, 2, 3** : ce sont ceux de l'usage maghrébin.
- **La foi** : les formules restent celles de la vie courante (إن شاء الله, تقبّل الله). Aucun verset, nulle part, et jamais le nom de Dieu en décor.

## Les noms

| Français | Arabe | Remarque |
|---|---|---|
| Ibn Khaldoun, Abd al-Rahman | عبد الرحمن بن خلدون | [H] |
| Al-Abili | الآبلي | [H] |
| Ibn Abd al-Salam | ابن عبد السلام | [H] |
| Abu al-Hasan | أبو الحسن المريني | [H] |
| Tamerlan | تيمور | [H] nom employé seul, sans surnom moqueur |
| Al-Idrissi | الإدريسي | [H] |
| La Zitouna | جامع الزيتونة | [H] |
| La Qarawiyyin | جامع القرويين | [H] |
| Bab Jedid, Bab Souika, Bab el-Bhar | باب الجديد، باب سويقة، باب البحر | [H] |
| Bab Mahrouk, Guissa, Ftouh, Khoukha | باب المحروق، باب الجيسة، باب الفتوح، باب الخوخة | [H] |
| Fès la Neuve | فاس الجديد | [H] au masculin, comme on dit à Fès |
| L'aqueduc de Zaghouan | حنايا زغوان | nom courant en Tunisie |
| Awlad Mhalhal | أولاد مهلهل | [H] |
| Rachid, Younes, Hamdan, Nour, Mbarka | رشيد، يونس، حمدان، نور، مباركة | [F] |
| Bou Saïd | بو سعيد | [F] |
| Lalla Mannoubia, Lalla Zohra | لالّة المنّوبية، لالّة زهرة | [F] |
| Barq, le chat Sultan, la chamelle Patience | برق، سلطان، صبورة | [F] |

**À vérifier** : Bab es-Sebaa et Bab al-Amer à Fès (écrits باب السبع et باب الآمر), Bab Semmarine (باب السمّارين), et les petites rues inventées des deux villes.

## Les vingt phrases dont je suis le moins sûr

| Sens français | Arabe | Le doute |
|---|---|---|
| Je paie en courant. | أدفع الثمن ركضا. | En français, « courant » fait la blague. En arabe elle tient par l'image seule. |
| C'est là qu'on lit le mieux. (al-Abili, derrière l'armée) | هناك تطيب القراءة. | Un peu soutenu. |
| Elle refuse de le dire. (la mule et son nom) | ترفض أن تقوله. | Correct, peut-être trop sec. |
| Une nuit, je suis sorti faire pipi, et j'ai continué tout droit. | وذات ليلة خرجت لأقضي حاجتي، ثم واصلت السير. | Plus poli que le français. |
| Une bosse. C'est la lanterne qui a commencé. | فيه طعجة. رشيد يقول إن القنديل هو البادئ. | طعجة est plutôt d'Orient. |
| Le blé a pris un dirham. Mon mari, lui, n'a rien pris. | زاد القمح درهما آخر. أما زوجي فلم يزد شيئا. | Le double sens de « prendre » est perdu. |
| Un dirham, c'est carré. Le sien est rond. | درهمنا مربّع. ودرهمه مدوّر، ويريدني أن أشكره عليه. | Il faut savoir que les dirhams d'ici étaient carrés. |
| Rentre, le soir tombe. Ta soupe aussi, si je lâche la marmite. | ادخل، نزل الليل. وسينزل عشاؤك أيضا إن أفلتّ القدر. | Jeu de mots refait sur « descendre ». |
| Même mon grand-père le sème ! | حتى جدّي يسبقه! | « Le devance » plutôt que « le sème ». |
| La Zitouna manque de coussins. | لم تعد الحُصر تكفي في الزيتونة. | Les coussins sont devenus des nattes. |
| On cherche deux garçons et une poignée de figues ! | نبحث عن ولدين وحفنة تين! | Le comique du crieur passe-t-il ? |
| Trois figues. Et je compte avec les intérêts. (Hamdan) | ثلاث تينات. وأنا لا أنسى ديوني. | Changé exprès : l'intérêt sur un prêt est mal vu. Sens : « je n'oublie pas ce qu'on me doit ». |
| Elle dira que je bois. (le matelot génois) | ستقول إنني كنت سكران. | À adoucir si cela gêne. |
| Dieu te le rende. Moi, je ne rends rien. | ردّها الله إليك. أما أنا فلا أردّ شيئا. | Plaisanterie près du nom de Dieu : à juger. |
| La première est pour Dieu. La deuxième est pour moi. | الأولى لوجه الله. والثانية لي. | Veut dire « la première est offerte ». Même remarque. |
| Hier, le caillou, c'était « il a coulé ». (le singe) | أمس كانت الحصاة تعني «غرقت». | Tournure un peu lourde. |
| Je l'avais bien dit, moi : le fou. (aux échecs) | الفيل | Nom juste de la pièce, mais on perd le double sens. |
| Elle a pris le soleil, puis ton sac. (l'huile) | ذاق الشمس، ثم ذاق كيسك. | Image peut-être étrange. |
| Il est cassé, ton nœud. | عقدتك خربانة. | Mot familier, voulu : c'est Rachid. |
| J'ai le vertige. | أنا أصاب بالدوار. | Correct, mais personne ne le dit ainsi à quinze ans. |

## L'arabe écrit sur la ville

Le même dans les deux langues. `ctx.langue.enseigne(texte, style)` rend une image peinte, usée, prête à poser. Quatre styles : `peinte`, `encre`, `etiquette`, `gravee`. Quatorze emplacements sont proposés dans `ctx.langue.LIEUX`, à poser par les décors.

Règles : peu, usé, jamais au sol, jamais de verset ni du nom de Dieu, jamais de lettres isolées ni à l'envers.

## Pour qui écrit du code

- Tout texte affiché reste écrit en français dans le code. S'il passe par `ctx.interface`, il n'y a rien à faire. Sinon : `ctx.langue.t('La phrase')`.
- Ajouter ensuite la phrase et son arabe dans le fichier de `src/langue/ar/` qui lui ressemble.
- `ctx.langue.changer('ar')` change tout de suite ; l'événement `langue` prévient ceux qui dessinent leurs textes eux-mêmes.
- La mise en page retournée est dans `src/langue/langue.css`.
