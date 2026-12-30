// Les heures de Tunis : combien de monde dehors, et qui, à chaque heure du jour. [P]
// Aucune dépendance : le récit peut lire ces fonctions directement.

/** Part des passants dehors (0 à 1) selon l'heure. */
const COURBE = [[0, 0], [4.6, 0], [5.3, 0.08], [6.5, 0.2], [8, 0.5], [9.5, 0.85], [10.6, 1], [12, 0.95], [12.9, 0.5], [13.6, 0.24], [14.8, 0.22], [15.8, 0.55], [17, 0.85], [17.9, 0.7], [18.8, 0.36], [19.7, 0.14], [20.8, 0.03], [21.5, 0], [24, 0]];

/** @returns {number} densité de la foule, de 0 (nuit) à 1 (fin de matinée) */
export function densite(h) {
  for (let i = 1; i < COURBE.length; i++) {
    const a = COURBE[i - 1], b = COURBE[i];
    if (h <= b[0]) return a[1] + ((b[1] - a[1]) * (h - a[0])) / (b[0] - a[0]);
  }
  return 0;
}

const MOMENTS = [[4.5, 'nuit'], [7.2, 'aube'], [12.7, 'matin'], [15.2, 'sieste'], [18.2, 'soir'], [20.4, 'crepuscule'], [24.1, 'nuit']];
/** @returns {'nuit'|'aube'|'matin'|'sieste'|'soir'|'crepuscule'} */
export function moment(h) {
  for (let i = 0; i < MOMENTS.length; i++) if (h < MOMENTS[i][0]) return MOMENTS[i][1];
  return 'nuit';
}

/** Vrai si h tombe dans l'une des plages [début, fin, début, fin…] ; une plage peut passer minuit. */
export function dansPlages(h, p) {
  for (let i = 0; i < p.length; i += 2) if (p[i] <= p[i + 1] ? h >= p[i] && h < p[i + 1] : h >= p[i] || h < p[i + 1]) return true;
  return false;
}

/** Au crépuscule, ceux qui ont une lampe l'allument. */
export const heureDesLampes = (h) => h > 18.4 || h < 5.6;
