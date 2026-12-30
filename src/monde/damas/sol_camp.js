/**
 * Le sol du camp de Damas, là où marche le vieil homme : neige tassée, pas gelés, boue et glace (sol_neige.js), et ce que les
 * bottes en apportent dans la tente. Le trajet du récit reste à la hauteur 0 : la neige tassée n'y monte que de cinq centimètres.
 */
import { fbm } from '../../coeur/hasard.js';
import { creerSolNeige } from '../sol_neige.js';
import { AXE, BANDE, FEUX_CHEMIN, neigeau, sol } from './dehors.js';
import { lisse } from './mailleur.js';

/** tente : { z, r }. Renvoie { objet, hauteur } ; au-delà de la bande, la grande plaine reprend et la bande passe dessous. */
export function solDuCamp(tente) {
  const base = (x, z) => sol(x, z) - 0.03 - 0.4 * lisse(0, 1.3, Math.abs(x) - BANDE + 1.7 - 0.9 * fbm(z * 0.31 + (x > 0 ? 40 : 0), 3, 3)) - (Math.hypot(x, z - tente.z) < tente.r + 0.1 ? 0.5 : 0);
  const mur = (x, z) => Math.min(z - 2.2, Math.hypot(x, z - tente.z) - tente.r);
  const passage = (x, z) => {
    let p = 1 - lisse(1.0, 2.7, Math.abs(x - AXE(z)) + 0.7 * fbm(x * 0.7, z * 0.7, 2)); if (z > 132) p = Math.max(p, 1 - lisse(2.2, 3.8, Math.abs(x)));
    for (const [fx, fz] of FEUX_CHEMIN) if (Math.abs(fz - z) < 4) p = Math.max(p, 1 - lisse(1.4, 3.4, Math.hypot(fx - x, fz - z))); return p;
  };
  const { objet, hauteur } = creerSolNeige({ x0: -BANDE, z0: 2.3, lx: BANDE * 2, lz: 139, pas: 0.16, base, mur, passage, vent: 0.9 });
  return { objet, hauteur: (x, z) => (Math.abs(x) < BANDE - 2 && z > 2.4 && z < 141 ? hauteur(x, z) - 0.015 : neigeau(x, z)) };
}

/** Le sol de la tente vit : miettes, cendre soufflée du brasero, neige qui fond sous les bottes. Repère de la tente. */
export const SOL_TENTE = { nom: 'ce que les bottes ont apporté', x: 0, z: 0, a: 0, ombre: false, sale: [0.2, 0.1, 0], objets: [
  ['brins', 0.5, -6.4, { k: 0.7, n: 60, y: 0.05 }], ['brins', -1.3, -4.1, { k: 0.5, n: 34, y: 0.06 }], ['brins', 1.7, -0.6, { k: 0.4, n: 26, y: 0.06 }], ['cailloux', 0.7, -5.2, { n: 5, k: 0.4, t: 0.3, y: 0.05 }], ['cailloux', -2.2, -1.2, { n: 4, k: 0.3, t: 0.25, y: 0.06 }], ['os', 2.3, 0.2, { n: 2, t: 0.7, y: 0.06 }],
], traces: [
  ['tache', 0.1, -7.1, 1.0, 'eau', { y: 0.05, etire: 1.3, angle: 0.3, force: 0.9 }], ['tache', -0.7, -6.4, 0.7, 'mouille', { y: 0.066 }], ['tache', 0.75, -6.7, 0.2, 'neige_sale', { y: 0.06, force: 0.6 }], ['tache', -0.55, -7.4, 0.17, 'neige_sale', { y: 0.06, force: 0.7 }], ['tache', 0.2, -6.1, 0.09, 'neige_sale', { y: 0.07, force: 0.6 }], ['tache', 0.35, -5.6, 0.6, 'mouille', { y: 0.075 }],
  ['pas', [[0.15, -7], [0.25, -5], [-0.1, -3], [0, -0.4]], 'mouille', { y: 0.078, force: 1 }], ['pas', [[-0.5, -6.8], [-1.6, -4.6], [-2.6, -2.6]], 'boue', { y: 0.078, force: 0.6 }], ['pas', [[0.6, -6.6], [2.2, -4.4], [3.2, -2]], 'mouille', { y: 0.078, force: 0.8 }],
  ['tache', 1.4, 1.3, 0.55, 'cendre', { y: 0.07, etire: 1.8, angle: 0.5, force: 0.7 }], ['tache', -1.2, -2.9, 0.3, 'vin', { y: 0.08 }], ['tache', 2.4, 0.7, 0.35, 'graisse', { y: 0.075 }], ['tache', -2.6, 0.4, 0.3, 'cire', { y: 0.078, force: 0.6 }],
] };
