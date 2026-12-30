// Les cinq heures de prière, lues dans le soleil du jeu et non sur une pendule. [H] pour les repères, [P] pour les angles du matin et du soir.
import { Vector3 } from 'three';
import { directionSoleil } from '../../monde/ciel.js';

const v = new Vector3(), RAD = Math.PI / 180;
/** Hauteur du soleil au-dessus de l'horizon, en radians. */
export const hauteurSoleil = (h) => Math.asin(directionSoleil(h, v).y);
/** Première heure, entre a et b, où la hauteur du soleil franchit `angle`. */
function franchit(angle, a, b) {
  const monte = hauteurSoleil(b) > hauteurSoleil(a);
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (hauteurSoleil(m) > angle === monte) b = m; else a = m; }
  return (a + b) / 2;
}
// L'après-midi commence quand l'ombre d'un bâton dépasse son ombre de midi d'une fois sa hauteur [H, rite malikite]
const midi = 12, ombreMidi = 1 / Math.tan(hauteurSoleil(midi));

/** Dans l'ordre du jour : heure du jeu, et nombre d'unités [H]. */
export const PRIERES = [
  { nom: 'aube', heure: franchit(-18 * RAD, 2, 6), unites: 2 },
  { nom: 'midi', heure: midi + 0.25, unites: 4 },
  { nom: 'apres_midi', heure: franchit(Math.atan(1 / (ombreMidi + 1)), midi, 18), unites: 4 },
  { nom: 'coucher', heure: franchit(-0.8 * RAD, 17, 20), unites: 3 },
  { nom: 'nuit', heure: franchit(-17 * RAD, 18, 22), unites: 4 },
];
/** Le premier jour du jeu est un mardi : le vendredi revient tous les sept jours. [F] */
export const estVendredi = (jour) => ((jour - 1) % 7 + 7) % 7 === 3;
/** Prochaine prière après l'heure h. */
export function prochaine(h) { for (const p of PRIERES) if (p.heure > h) return p; return PRIERES[0]; }
/** La prière dont l'heure est tombée entre a et b (moins d'une demi-heure de jeu), sinon null : une nuit sautée ne rattrape rien. */
export function franchie(a, b) {
  const d = (b - a + 24) % 24; if (d === 0 || d > 0.5) return null;
  for (const p of PRIERES) if ((p.heure - a + 24) % 24 <= d && p.heure !== a) return p;
  return null;
}
