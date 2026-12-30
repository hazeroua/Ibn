import { HISTOIRE } from '../../regions/region.js';

/** Les scènes qu'on surprend. Tout est fiction [F] ; une armée impayée qui se défait est plausible [P]. */
export const SECRETS = {
  /** La nuit, près de la kasbah. */
  rachid: [
    { qui: 'ziyan', texte: 'Plus haut, la pointe ! Tu veux arrêter un cavalier, ou ses sandales ?', geste: 'montrer' },
    { qui: 'rachid', texte: 'C’est lourd ! … Abd al-Rahman ? Tu ne dors pas ?' },
    { qui: 'ibn', texte: 'Et toi, tu balaies la rue avec une lance ?' },
    { qui: 'rachid', texte: 'Lui, c’est Ziyan. Il m’apprend. Je le paie en figues.', choix: [
      { texte: 'Tu les voles toujours ?', suite: [{ qui: 'rachid', texte: 'Je les achète. C’est horrible, hein ?' }] },
      { texte: 'Il t’apprend quoi ?', suite: [{ qui: 'rachid', texte: 'À ne pas tomber de cheval. Tomber, je savais déjà.' }] },
    ] },
    { qui: 'ibn', texte: 'Rachid. Ce sont eux qui ont pris la ville.' },
    { qui: 'rachid', texte: 'Je sais. … Ne le dis pas à ma mère.', choix: [
      { texte: 'Juré.', suite: [{ qui: 'rachid', texte: 'On jure beaucoup, en ce moment.' }] },
      { texte: 'Et si elle demande ?', suite: [{ qui: 'rachid', texte: 'Dis que je suis tombé d’un toit. Elle a l’habitude.' }] },
    ] },
  ],
  /** La nuit, au Vieux Puits. */
  idriss: [
    { qui: 'idriss', texte: 'Ne crie pas ! Je bois, et je m’en vais.', geste: 'peur' },
    { histoire: true, qui: 'ibn', texte: 'Il te manque une babouche.' },
    { histoire: true, qui: 'idriss', texte: '… Tu l’as trouvée ?' },
    { histoire: true, qui: 'ibn', texte: 'Au camp des soixante feux. C’est ton armée ?' },
    { histoire: true, qui: 'idriss', texte: 'C’était. Trois mois sans paye. Une nuit, je suis sorti faire pipi, et j’ai continué tout droit.' },
    { qui: 'idriss', texte: 'S’ils me trouvent, je suis mort. Tu vas leur dire ?', choix: [
      { texte: 'Dire quoi ? Je n’ai vu personne.', suite: [{ qui: 'idriss', texte: 'Tu mens très mal. Merci.' }] },
      { texte: 'Mbarka cherche des bras pour sa corde.', suite: [{ qui: 'idriss', texte: 'Elle est gentille ?' }, { qui: 'ibn', texte: 'Non.' }, { qui: 'idriss', texte: 'Ça me changera des gens polis.' }] },
    ] },
  ].filter((l) => HISTOIRE || !l.histoire),
  /** Dans le conduit de l'aqueduc, dans le noir. */
  tunnel: ['Quelque chose a bougé. … C’était mon pied.', 'Ça sent la chauve-souris. Et maintenant, moi aussi.', 'Si j’éternue, on m’entend jusqu’à Carthage.'],
};
