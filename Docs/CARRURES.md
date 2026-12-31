# Carrure des treize gens

Mesures prises par `outils/mesurer_corps.mjs` : chaque corps MakeHuman est composé, posé bras le long du corps par `chair.mjs`, puis ramené à sa vraie taille dans `gens.mjs`. Tout en centimètres, arrondis.

Repères humains ordinaires, en ordres de grandeur (pas des sources) : cou 37-42 (homme) / 32-35 (femme) ; épaules 44-50 / 39-44 ; bras détendu 30-36 / 26-31 ; poignet 17-19 / 15-16 ; poitrine 92-104 / 84-95 ; taille 78-92 / 68-82 ; hanches 92-100 / 92-105 ; cuisse 50-60 ; mollet 35-40 ; tête 22-24 cm (≈1/7,5 de la taille) ; bras ≈1/3 de la taille ; main 18-20 / 17-19.

```
cm          stature épaules cou haut bras biceps coude poignet poitrine taille hanches cuisse mollet bras main tête
marchand        174      46  38        38     32    30      17       98     89      95     53     38   52   19   25
porteur         184      59  42        42     41    33      17      105     78      91     55     39   54   21   27
boulanger       171      46  42        38     32    30      17      101    101     118     54     37   51   18   25
paysan          187      48  37        35     27    27      16       97     73      90     49     39   55   21   27
forgeron        161      49  47        46     46    38      19      104     81      82     52     37   48   18   24
ancien          166      39  32        25     20    18      12       78     59      76     36     29   49   17   24
lettre          162      40  38        32     25    22      13       85     80      89     46     34   48   17   24
apprenti        175      42  34        30     23    22      14       86     61      79     43     33   52   19   26
tisseuse        161      40  29        29     25    23      13       83     66      89     50     34   48   16   23
mere            156      40  32        28     27    25      15       86     76     113     62     35   46   16   22
porteuse        173      41  28        28     25    24      14       88     65      88     48     33   51   18   25
garcon          136      35  29        25     19    18      11       71     57      65     36     28   40   14   22
fillette        131      31  26        24     21    20      11       64     53      73     41     29   39   14   21
silhouettes les plus proches : porteuse et tisseuse (5.5 cm)
```

## Verdicts

- marchand — crédible : ventre (89) et cou (38) normaux pour 42 ans assis.
- porteur — à corriger : bras trop gonflés (biceps 41, haut du bras 42). Viser ~37. `muscle: 1 → 0,7`, `upperarm-circ-incr: 0,4 → 0,15`.
- boulanger — à corriger : hanches 118 plus larges que la poitrine (101), bras 32 un peu minces pour ce poids. Viser hanches ~108, biceps ~33. `hips-circ-incr: 0,5 → 0,25`, `muscle: -0,1 → 0,1`.
- paysan — crédible : sec (taille 73), épaules 48 larges, bras 27 cohérents avec sa maigreur.
- forgeron — à corriger : bras 46 et cou 47 excessifs pour 1,61 m. Viser biceps ~40, cou ~44. `muscle: 1 → 0,75`, `upperarm-circ-incr: 0,8 → 0,4`, `neck-circ-incr: 0,9 → 0,6`.
- ancien — à corriger : amaigrissement excessif (taille 59, poignet 12). Viser taille ~66, poignet ~14. `poids: -0,85 → -0,6`, `muscle: -0,9 → -0,7`.
- lettre — à corriger : bras trop minces pour un poids quasi normal (biceps 25, poignet 13), épaules 40 un peu étroites. Viser biceps ~28, poignet ~15, épaules ~42. `muscle: -0,95 → -0,55`, `shoulder-dist-decr: 0,6 → 0,3`.
- apprenti — crédible : épaules 42 étroites mais voulues (« poussé trop vite ») ; à 1,75 m c'est sous la normale adulte, alors `shoulder-dist-decr: 0,6 → 0,35` (viser 44) si on veut l'atténuer.
- tisseuse — à corriger : cou 29 et poignet 13 trop fins pour une adulte. Viser cou ~32, poignet ~15. `poids: 0,05 → 0,2`, ajouter `neck-circ-incr: 0,2`.
- mere — crédible : ronde (hanches 113), bras 27 corrects ; taille 76 un peu mince pour son poids mais poire acceptable.
- porteuse — à corriger : cou 28 trop fin, bras 25 minces pour une porteuse. Viser cou ~31, biceps ~27. `muscle: 0,4 → 0,55`, ajouter `neck-circ-incr: 0,25`.
- garcon — crédible : proportions d'enfant, tête 22 cm (16 % de la taille, normale à 10 ans).
- fillette — à corriger : hanches 73 trop larges pour 9 ans. Viser ~65. `poids: 0,35 → 0,05`.

## Points communs

- Tête trop grande : les adultes font 24-27 cm, soit ≈14,5 % de la taille (≈6,9 têtes), au lieu de ~13,5 %. Le champ `taille` des têtes de `morphologies.mjs` (22-24 cm) n'est pas appliqué par `chair.mjs` : le réglage est dans `chair.mjs` (réduire le groupe tête d'environ 8 %), pas dans `gens.mjs`.
- Bras un peu courts : 52 cm à 175 cm (29,6 % de la taille) au lieu de ~33 % ; c'est le squelette commun (`squelette.mjs`), hors `gens.mjs`.
- Personnes trop semblables : porteuse et tisseuse (silhouettes à 5,5 cm d'écart), marchand et boulanger (épaules 46 identiques) ; les corrections ci-dessus les écartent.
