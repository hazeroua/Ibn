/**
 * La leçon à la Zitouna. [H] Ibn Abd al-Salam a enseigné le droit à Ibn Khaldoun ; [P] le cercle sur les nattes ; [F] la scène et les mots.
 * On rit entre élèves : jamais de la prière, ni du Coran, ni du lieu.
 * `plan` : le cadre (lecon.js) · `fait` : ce qui se passe quand la phrase commence.
 */
export const LECON = [
  { qui: 'abd_salam', texte: 'Khaldoun.', plan: 'large', fait: 'tombe' },
  { qui: 'ibn', texte: '… Bonjour, maître.', plan: 'debout' },
  { qui: 'abd_salam', texte: 'Tes babouches sont arrivées. Et toi ?', plan: 'maitre' },
  { qui: 'ibn', texte: 'Moi aussi, maître. Juste derrière.', plan: 'ibn', fait: 'asseoir' },
  { qui: 'abd_salam', texte: 'J’attends la réponse.', plan: 'maitre' },
  { qui: 'ibn', texte: 'Younes ! Quelle réponse ?', plan: 'voisins', fait: 'pencher' },
  { qui: 'younes', texte: 'Quatorze.', plan: 'voisins', choix: [
    { texte: 'Quatorze !', suite: [{ qui: 'abd_salam', texte: 'J’ai demandé où tu étais.', plan: 'maitre', fait: 'rire' }] },
    { texte: 'Quatorze… chameaux ?', suite: [{ qui: 'abd_salam', texte: 'J’ai demandé où tu étais. Pas avec qui.', plan: 'maitre', fait: 'rire' }] },
    { texte: 'Je n’ai pas entendu la question.', suite: [{ qui: 'abd_salam', texte: '« Où étais-tu ? » Voilà la question.', plan: 'maitre' }, { qui: 'younes', texte: 'Tu vois. Ce n’était pas quatorze.', plan: 'voisins', fait: 'rire' }] },
  ] },
  { qui: 'ibn', texte: 'Sur la place, maître. Un homme crie que trois cent mille cavaliers arrivent.', plan: 'ibn', fait: 'silence' },
  { qui: 'younes', texte: 'Trois cent… MILLE ?', plan: 'cercle', fait: 'peur' },
  { qui: 'abd_salam', texte: 'Personne ne rit plus ? Dommage.', plan: 'maitre' },
  { qui: 'abd_salam', texte: 'Khaldoun. Dehors.', plan: 'maitre' },
  { qui: 'ibn', texte: 'C’est ma punition ?', plan: 'ibn' },
  { qui: 'abd_salam', texte: 'Non. Va l’écouter. La punition vient après.', plan: 'maitre' },
  { qui: 'younes', texte: 'J’étais sûr, pour quatorze.', plan: 'voisins' },
];
