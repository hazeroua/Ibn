// Plan de la Zitouna, en mètres du monde : lu par les murs (mosquee_salle.js) et par ceux qui y prient (personnages/priere).
// [H] 15 nefs, 6 travées, nef centrale plus large, colonnes antiques remployées, cour au nord avec sa seule galerie sud. [P] les mesures.
// Le jeu oriente la qibla plein sud (+Z) ; le vrai mur de prière regarde le sud-est.
import { SOL } from './plan.js';

export const EMPRISE = { x0: -46, x1: 9.4, z0: -30, z1: 22 };
/** Salle : intérieur des murs. `sol` : dessus des nattes. */
export const SALLE = { x0: -45.2, x1: 8.6, z0: -1.2, z1: 21.2, axe: -18.3, sol: SOL + 0.05, plafond: 6.3 };
/** Cour à ciel ouvert, jusqu'à la galerie sud. */
export const COUR = { x0: -45.2, x1: 8.6, z0: -29.2, z1: -5.6 };
const LARGE = 4.6, COTE = (SALLE.x1 - SALLE.x0 - LARGE) / 14, FOND = 5, TRAVEE = (SALLE.z1 - SALLE.z0 - FOND) / 5;

/** Nefs d'ouest en est : { x0, x1, cx, l, axiale }. */
export const NEFS = []; { let x = SALLE.x0; for (let i = 0; i < 15; i++) { const l = i === 7 ? LARGE : COTE; NEFS.push({ x0: x, x1: x + l, cx: x + l / 2, l, axiale: i === 7 }); x += l; } }
/** Lignes de colonnes, du mur de la cour vers la qibla. La dernière borde la travée large du mihrab. */
export const LIGNES = [1, 2, 3, 4, 5].map((k) => SALLE.z0 + k * TRAVEE);
export const PAS_TRAVEE = TRAVEE, TRAVEE_QIBLA = FOND;
/** Portes de la place vers la cour : z du monde. La première ouvre dans la galerie sud, la seconde en pleine cour. */
export const PORTES = [{ x: 9, z: -4, l: 2 }, { x: 9, z: -15.54, l: 2 }];

const bruit = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Colonnes : aucune n'est la sœur de sa voisine. r : rayon du fût ; t, u : tirages stables pour la pierre et le chapiteau. */
export const COLONNES = [];
for (let i = 1; i < 15; i++) for (let j = 0; j < 5; j++) {
  const x = NEFS[i].x0, z = LIGNES[j], double = i === 7 || i === 8;
  for (const d of double ? [-0.27, 0.27] : [0]) COLONNES.push({ x, z: z + d, r: (double ? 0.155 : 0.175) + bruit(i, j + d) * 0.055, t: bruit(i + 3, j * 2 + d), u: bruit(i * 3, j + 5 + d), i, j, double });
}
/** Meubles que les rangs contournent : { x0, x1, z0, z1 }. La chaire est à droite du mihrab quand on lui fait face. */
export const CHAIRE = { x: -21.95, z0: 17.3, z1: 21.1, l: 0.95 };
/** Coin des femmes : derrière les hommes, à l'ouest, derrière une claire-voie de bois ; on y entre par la galerie. */
export const FEMMES = { x0: SALLE.x0, x1: NEFS[5].x0, z0: SALLE.z0, z1: LIGNES[1] - 0.6 };
export const OBSTACLES = [
  { x0: CHAIRE.x - 0.7, x1: CHAIRE.x + 0.7, z0: CHAIRE.z0 - 1, z1: SALLE.z1 },
  ...COLONNES.map((c) => ({ x0: c.x - 0.36, x1: c.x + 0.36, z0: c.z - 0.85, z1: c.z + 0.42 })),
];
/** Vrai si quelqu'un peut prier ici sans heurter colonne ni meuble (le corps prosterné s'étend vers +Z). */
export function libre(x, z) {
  for (const o of OBSTACLES) if (x > o.x0 - 0.12 && x < o.x1 + 0.12 && z > o.z0 && z < o.z1) return false;
  return true;
}
export const MIHRAB = { x: SALLE.axe, z: SALLE.z1 };
export const IMAM = { x: SALLE.axe, z: 19.75 };
export const PAS_RANG = 1.3, PREMIER_RANG = 18.25, COUDE = 0.6;
