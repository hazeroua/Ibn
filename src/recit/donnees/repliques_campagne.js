/**
 * Ceux qu'on rencontre hors les murs. Conditions : voir paroles.js.
 * Statut : H historique, P plausible, F fiction.
 */
const D = (qui, ...textes) => textes.map((t) => (typeof t === 'string' ? { qui, texte: t } : t));
const moi = (texte) => ({ qui: 'ibn', texte });
const mot = (s) => (qui, si, t, suite) => ({ s, qui, si, ...(Array.isArray(t) ? { d: t } : { t }), ...(suite ? { suite } : {}) });
const P = mot('P'), F = mot('F');

export const CAMPAGNE = [
  // ---- Othman, berger ----
  F('berger', {}, D('berger', 'Chut. Je compte.', moi('Tes brebis ?'), 'Non, les choses que je pourrais dire à ma femme. J’en suis à zéro.'), 1),
  P('berger', {}, D('berger', 'Celle-là, c’est la chef. Elle ne sait pas où elle va, mais elle y va la première.', moi('Et les autres la suivent ?'), 'Moi aussi, des fois.'), 2),
  P('berger', {}, 'Le vent tourne au sud. Demain, tout le monde sera de mauvaise humeur, et personne ne saura pourquoi.'),
  F('berger', { cheval: true }, 'Ton cheval regarde mes brebis comme un prince regarde le peuple.'),
  P('berger', { heure: [18, 21] }, 'Compte-les avec moi, au retour. À deux, on ne trouve jamais le même nombre.'),
  F('berger', { quand: 'panique' }, 'Trois cent mille ? Ils auraient tout brouté jusqu’à la mer. J’ai encore de l’herbe, moi.'),
  { ...F('berger', { observe: 'marabout', pasFait: 'peintre' }, D('berger', 'Montre ta manche. … Zut. Je croyais que ça avait séché.', moi('C’est toi, le peintre ?'), 'Chut. Ma femme croit que je garde les brebis.')), note: 'peintre' },
  P('berger', { dernier: 'oliveraie' }, 'Tu viens des oliviers ? Le vieux du pressoir t’a donné à goûter ? Non ? Il m’a fait ça aussi.'),
  F('berger', { quand: 'libre', absent: 20 }, 'J’ai trouvé ce que je pourrais dire à ma femme. Une chose. Je la garde pour l’hiver.'),

  // ---- Am Brahim, pêcheur du lac ----
  F('pecheur', {}, D('pecheur', 'Le lac donne deux sortes de poissons : ceux que je prends, et ceux que je raconte.', moi('Lesquels sont les plus gros ?'), 'À ton avis ?'), 1),
  F('pecheur', {}, 'Les oiseaux roses, là-bas, ils dorment sur une patte. J’ai essayé. On ne pêche rien, mais on se couche tôt.', 2),
  P('pecheur', {}, 'Mon grand-père disait que le lac était plus grand. Son grand-père aussi. À ce compte-là, c’était la mer.'),
  P('pecheur', { heure: [5, 8] }, 'Parle doucement. Pas pour les poissons : pour moi.'),
  F('pecheur', { observe: 'lac' }, 'Tu cherches leur chef ? Moi aussi, j’ai cherché. Trente ans. Je crois que c’est celui qui a froid aux pattes.'),
  { ...P('pecheur', { observe: 'montagne', pasFait: 'coquillage' }, D('pecheur', moi('Je l’ai trouvé tout en haut du djebel.'), 'Un coquillage ? Là-haut ? … Ne me regarde pas. Moi, j’ai mal aux genoux.')), note: 'coquillage' },
  F('pecheur', { quand: 'panique' }, 'Une armée ? Elle sait nager ? Alors je suis tranquille.'),
  P('pecheur', { quand: 'libre' }, 'Les soldats n’aiment pas l’anguille. Ils font une tête ! Ça valait le déplacement.'),
  P('pecheur', { heure: [17, 20] }, 'Assieds-toi si tu veux. À cette heure-ci, je ne pêche plus. Je regarde l’eau changer de couleur, et je dis que je pêche.'),

  // ---- Moussa, guide de la caravane ----
  F('guide', {}, D('guide', 'Tu marches à côté d’une caravane, tu fais partie de la caravane. C’est la règle.', moi('Et si je m’en vais ?'), 'Alors tu n’en fais plus partie. C’est l’autre moitié de la règle.'), 1),
  P('guide', {}, 'L’oasis est à une journée. Ou à trois. Le désert ne promet rien.', 2),
  P('guide', {}, 'La nuit, je lis les étoiles. Le jour, je lis les crottes. Les crottes sont plus précises.'),
  F('guide', { observe: 'caravane', quand: 'libre' }, [{ qui: 'guide', texte: 'Patience t’a craché dessus ? Alors elle t’accepte. On passe par l’oasis, tu montes ?', choix: [
    { texte: 'Je monte.', trace: 'partir_oasis', suite: D('guide', 'Accroche-toi. Non, pas à l’oreille.') },
    { texte: 'Une autre fois.', suite: D('guide', 'Elle va être vexée.') },
  ] }]),
  P('guide', { dernier: 'oasis' }, 'L’eau était bonne, là-bas ? Alors tu as bu avant les bêtes. Ne le leur dis pas.'),
  F('guide', { quand: 'panique' }, 'Une armée devant, une ville qui tremble derrière. Je vends des dattes. Tout le monde mange des dattes.'),

  // ---- Mbarka, gardienne du Vieux Puits ----
  F('gardienne', { preuve: 'eau' }, 'Ah, le compteur. Tire donc un seau, ça fera un.', 1),
  P('gardienne', { preuve: 'eau' }, 'L’eau est gratuite. La conversation, c’est deux seaux.'),
  { ...F('gardienne', { quand: 'libre', pasFait: 'idriss' }, D('gardienne', 'Quelqu’un me vole mon eau. La nuit.', moi('Beaucoup ?'), 'Un seau. Et il le repose propre. Ça m’énerve encore plus.')), note: 'corde_mouillee' },
  F('gardienne', { fait: 'idriss' }, 'Il casse mes seaux, il chante faux, et il tire comme deux mulets. Si on demande, c’est mon neveu.'),
  F('gardienne', { preuve: 'eau', cheval: true }, 'Ton cheval boit avant toi. C’est lui qui t’a porté, non ?'),
  P('gardienne', { preuve: 'eau', heure: [12, 15] }, 'En plein soleil ! Assieds-toi là. Non, là. L’autre côté, c’est ma place.'),
  F('gardienne', { preuve: 'eau', absent: 20 }, 'Tu as mis le temps. J’ai tiré trois cents seaux, depuis. Tu vois, moi aussi je compte.'),

  // ---- Cheikh Yahya ----
  F('chef', { preuve: 'hommes' }, 'Le feu est à toi, le lait aussi. Le cheval, c’est non.', 1),
  F('chef', { preuve: 'hommes' }, D('chef', 'Ma mère a gardé la pièce du soldat. Elle la lance aux poules, quand elle est fâchée.', moi('Et elles la mangent ?'), 'Elles la rapportent. Elles ont peur d’elle aussi.')),
  F('chef', { observe: 'nomades' }, D('chef', 'L’autre nuit, le vent a pris la tente de la vieille Aïcha.', moi('Et vous l’avez rattrapée.'), 'Moi ? J’ai crié. Le chef crie. Les autres courent.')),
  F('chef', { preuve: 'hommes', dernier: 'campement_armee' }, 'Tu as trouvé une babouche, là-bas ? Une seule ? Alors l’autre court encore.'),
  P('chef', { preuve: 'hommes', heure: [19, 5] }, 'Assieds-toi. Mon oncle va raconter le chacal. Ris au bon moment, il vérifie.'),
];
