// Le tambour des chevaux-jupons et les gobelets du feu de nuit, modelés sur l'établi des décors. Formes supposées [P].
import { Etabli, MAT } from '../../../monde/decors/etabli.js';
import { meler } from '../../../monde/damas/mailleur.js';
import { fbm } from '../../../coeur/hasard.js';

const FORMES = {
  /** Tambour de terre cuite, peau de chèvre lacée. Origine au milieu, peau vers +y. [H] pour les tambours de terre */
  darbouka(A) {
    A.matiere(MAT.terre).tour(0, -0.2, 0, [[0.085, 0], [0.078, 0.02], [0.058, 0.1], [0.056, 0.17], [0.09, 0.26], [0.118, 0.33], [0.12, 0.385]], 26, (x, y, z) => meler(0x8a4e30, 0x5a3422, 0.5 + fbm(x * 14, y * 18 + z * 9, 3)), { sub: 3 });
    A.matiere(MAT.peau).tour(0, 0.183, 0, [[0.124, -0.035], [0.124, 0], [0.112, 0.007], [0, 0.008]], 26, (x, y, z) => meler(0xb09a74, 0x7a6040, 0.35 + 1.1 * fbm(x * 12, z * 12, 3)), { sub: 2 });
    A.matiere(MAT.cuir); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = a + 0.26; A.tube([[Math.sin(a) * 0.125, 0.155, Math.cos(a) * 0.125, 0.003], [Math.sin(b) * 0.085, 0.03, Math.cos(b) * 0.085, 0.003], [Math.sin(a + 0.52) * 0.125, 0.155, Math.cos(a + 0.52) * 0.125, 0.003]], 4, 0x4a3424); }
  },
  /** Coupe de terre vernissée, pleine de rouge. */
  gobelet(A) { A.matiere(MAT.satin).tour(0, -0.035, 0, [[0.02, 0], [0.023, 0.006], [0.034, 0.03], [0.041, 0.062], [0.043, 0.07], [0.038, 0.069], [0.035, 0.055]], 20, (x, y, z) => meler(0x3e6650, 0x24402f, 0.4 + fbm(x * 40, z * 40 + y * 30, 2)), { sub: 2 }); A.tour(0, 0.02, 0, [[0.0365, 0], [0, 0.0005]], 16, 0x5e0a14); },
  gobelets(A) { for (const [x, z] of [[0, 0], [0.1, 0.05], [0.03, 0.12], [-0.08, 0.1]]) { A.poser(x, 0.036, z, A.r(0, 6)); FORMES.gobelet(A); A.fin(); } },
};
/** Lu par les scènes (accessoires_scenes.js), demandé par la porte de nuit (vivant/porte_nuit.js). */
export const DECORS_SPECTACLES = { gobelets: FORMES.gobelets };
/** Un objet à tenir. */
export function fabriquer(nom) { const A = new Etabli({ finesse: 0, graine: 21 + nom.length }); FORMES[nom](A); return A.maille({ ombre: true, nom: 'spectacle:' + nom }); }
