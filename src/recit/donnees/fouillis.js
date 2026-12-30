/**
 * Le fouillis d'Abd al-Rahman, et ce que Rachid écrit par-dessus. Conditions : voir paroles.js.
 * Chaque croquis : { dessin, si, x, y (centre, en % de la double page), t (taille, en % de la largeur), mot, rachid }.
 */
export const CROQUIS = [
  { dessin: 'figues', si: { preuve: 'figues' }, x: 39, y: 19, t: 11, mot: 'Neuf figues. Partagées.', rachid: 'Tu en as mangé six.' },
  { dessin: 'plan', si: { histoire: true, apres: 'm2_matin' }, x: 17, y: 38, t: 25, mot: 'Notre chemin, par les toits', rachid: 'Menteur. C’est moi qui ai trouvé le raccourci.' },
  { dessin: 'hibou', si: { apres: 'm2_barq' }, x: 13.5, y: 79.5, t: 10.5, mot: 'Le maître', rachid: 'S’il voit ça, tu es mort.' },
  { dessin: 'renard', si: { fait: 'abili' }, x: 31.5, y: 58.5, t: 7.5, mot: 'Al-Abili' },
  { dessin: 'barq', si: { apres: 'm2_porte' }, x: 28, y: 79.5, t: 11.5, mot: 'Barq. Il a mangé le coin.', rachid: 'Il a du goût.' },
  { dessin: 'puits', si: { preuve: 'eau' }, x: 40.5, y: 48, t: 8, mot: 'Quatre cents chevaux' },
  { dessin: 'feux', si: { preuve: 'feux' }, x: 40.5, y: 67, t: 8.5, mot: 'Soixante feux', rachid: 'Compté sur tes doigts ?' },
  { dessin: 'cavalier', si: { preuve: 'hommes' }, x: 41, y: 87, t: 8.5, mot: 'Personne ne l’a relevé' },
  { dessin: 'bousaid', si: { apres: 'm2_envoi' }, x: 86, y: 68, t: 21, mot: 'Bou Saïd', rachid: 'Plus grande, la bouche.' },
];
/** Un mot de Rachid en travers de la page : le dernier qui convient. */
export const EN_TRAVERS = [
  { si: {}, texte: 'Ce carnet est nul. Rachid.' },
  { si: { preuve: 'figues' }, texte: 'Écris que j’ai couru le plus vite.' },
  { si: { idee: 'possible' }, texte: 'Et qui t’a soufflé, devant tout le monde ? MOI.' },
  { si: { apres: 'libre' }, texte: 'Je sais où tu caches ce carnet.' },
  { si: { fait: 'secret_rachid' }, texte: 'Si ma mère lit ça, je te jette du toit.' },
];
