// La Zitouna entre deux prières : cercles d'étudiants autour d'un maître adossé à sa colonne, lecteurs, un copiste, un dormeur. [H] l'enseignement dans la salle ; [F] les personnes.
import { COLONNES, FEMMES, LIGNES, NEFS, SALLE, libre } from '../../monde/batiments/mosquee_plan.js';

const colonne = (i, j) => COLONNES.find((c) => c.i === i && c.j === j);
/** Cercles d'étude : colonne du maître (nef, ligne), nombre d'étudiants, heures où il se tient. Le premier est celui d'Abd al-Rahman. */
export const CERCLES = [
  { id: 'abd_al_rahman', i: 11, j: 1, n: 10, heures: [7.2, 11.6, 13.2, 15.1, 16.4, 17.7] },
  { id: 'cercle_ouest', i: 4, j: 2, n: 9, heures: [7.6, 11.4, 16.3, 17.6] },
  { id: 'cercle_sud', i: 9, j: 4, n: 7, heures: [8.4, 11.5, 13.4, 15] },
  { id: 'cercle_soir', i: 6, j: 3, n: 8, heures: [13.3, 15.1, 16.5, 17.8, 18.6, 19.2] },
];
/** La place vide d'Abd al-Rahman, au premier rang de son cercle : personne ne la prend. RÉCIT y écrira ses scènes. */
export const ANCRES_ECOLE = {};
const r3 = (a, b) => { const v = Math.sin(a * 91.7 + b * 37.3) * 43758.5453; return v - Math.floor(v); };

/** @returns {Array<{x, z, angle, geste, heures, maitre?}>} places tenues dans la journée */
export function placesDuJour() {
  const l = [];
  for (const [k, C] of CERCLES.entries()) {
    const c = colonne(C.i, C.j), x = c.x, z = c.z - 0.72; l.push({ x, z, angle: Math.PI, geste: 'ecouter', heures: C.heures, maitre: true, cercle: k });
    ANCRES_ECOLE[C.id + '_maitre'] = { x, y: SALLE.sol, z, angle: Math.PI };
    // Deux arcs devant lui ; jamais tout à fait réguliers
    let reste = C.n; for (const [R, places] of [[1.75, 5], [2.6, 6]]) for (let i = 0; i < places && reste > 0; i++) {
      const a = (i - (places - 1) / 2) * (R < 2 ? 0.5 : 0.42) + (r3(k, i + R) - 0.5) * 0.08, q = R * (0.96 + r3(i, k + R) * 0.1), px = x + Math.sin(a) * q, pz = z - Math.cos(a) * q, angle = Math.atan2(x - px, z - pz);
      if (k === 0 && R < 2 && i === 3) { ANCRES_ECOLE.place_abd_al_rahman = { x: px, y: SALLE.sol, z: pz, angle }; continue; }
      if (!libre(px, pz) || pz < SALLE.z0 + 0.4) continue; reste--; l.push({ x: px, z: pz, angle, geste: r3(i * 3, k) < 0.22 ? 'ecrire' : 'ecouter', heures: C.heures, cercle: k });
    }
  }
  // Lecteurs et vieux habitués, adossés çà et là, tournés vers la lumière de la cour ou vers le mihrab
  for (const [i, j, h] of [[2, 3, [6, 20]], [7, 0, [6.5, 19.6]], [10, 2, [6, 12, 13, 19.8]], [13, 0, [8, 18]], [5, 4, [6, 20]], [12, 3, [7, 19]], [8, 4, [5.4, 20]], [3, 1, [30, 30]], [14, 1, [9, 17.6]], [9, 1, [10, 12, 14, 17.5]]]) {
    const c = colonne(i, j), dos = r3(i, j) < 0.6; const z = c.z + (dos ? -0.72 : 0.62); if (c.x < FEMMES.x1 && z < FEMMES.z1) continue;
    l.push({ x: c.x + (r3(j, i) - 0.5) * 0.2, z, angle: (dos ? Math.PI : 0) + (r3(i, 8) - 0.5) * 0.5, geste: 'ecouter', heures: h });
  }
  // Quelqu'un prie seul, dans un coin, loin des cercles
  for (const [x, z, h] of [[6.3, 18.6, [6.4, 12, 13.2, 15.2, 16.4, 17.8]], [-42.3, 15.2, [7.4, 11.8, 14, 15.2]], [-13.2, 19.6, [9.5, 12, 16.3, 17.9]]]) l.push({ x, z, angle: 0, geste: 'prier', heures: h });
  l.push({ x: 2.9, z: 3.55, angle: 1.2, geste: 'ecrire', heures: [7.5, 12, 13, 17.8], copiste: true });
  l.push({ x: NEFS[1].cx, z: LIGNES[3] + 1.4, angle: 1.4, geste: 'dormir', heures: [9.5, 12, 12.9, 15.2], dormeur: true });
  l.push({ x: NEFS[3].cx + 0.4, z: LIGNES[4] - 1.2, angle: -1.2, geste: 'dormir', heures: [13, 15.1], dormeur: true });
  return l;
}
placesDuJour();
