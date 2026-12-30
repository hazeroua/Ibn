// Corps du dromadaire : longues jambes sèches, genoux calleux, pied mou à deux doigts, bosse ferme et penchée, cou en S, lèvre fendue.
// La peau est posée sur la chair (chair_bete.js) ; la laine de la bosse, du cou et des épaules est faite de vraies mèches.
import { Batisseur, MATIERES, eclat, melerOs, niveau, nuance, teinte, virer } from './batisseur.js';
import { planOs, MEMBRES } from './quadrupede.js';
import { BANDE } from './matiere.js';
import { TAU, adoucir, bosse, hasard, mixer } from './maths.js';
import { bruit } from './cheval_chair.js';
import { creerChair, places, suite } from './chair_bete.js';
import { Meches, croix, unite } from './cheval_crins.js';

export const MESURES = {
  hanche: [0, 1.52, -0.62], epaule: [0, 1.45, 0.5], dos: [1.5, -0.08], selle: [1.87, 0.42],
  cou: [[1.4, 0.78], [1.5, 1.22]], tete: [2.05, 1.5], machoire: [2.0, 1.56], oreille: [0.062, 2.12, 1.47], oeil: [0, 2.07, 1.63],
  queue: [[1.55, -0.9], [1.35, -0.98], [1.12, -1.0]], couche: 0.62,
  ant: { x: 0.17, y: [1.12, 0.63, 0.2, 0.08], z: [0.42, 0.47, 0.43, 0.5] },
  post: { x: 0.17, y: [1.4, 1.02, 0.68, 0.2, 0.08], z: [-0.62, -0.46, -0.76, -0.7, -0.63] },
};
export const INCL = -1.2;
const NUQUE = [2.1, 1.43], AXE = [-Math.cos(INCL), -Math.sin(INCL)], K = (l, v, x) => [x, NUQUE[0] + AXE[0] * l + AXE[1] * v, NUQUE[1] + AXE[1] * l - AXE[0] * v], DT = 111.2;
export const TETE = [[-0.005, 0.045, 0.04, 0.06], [0.06, 0.074, 0.068, 0.092], [0.14, 0.08, 0.078, 0.102], [0.22, 0.068, 0.068, 0.092], [0.29, 0.053, 0.056, 0.073], [0.36, 0.047, 0.054, 0.056], [0.42, 0.051, 0.052, 0.046], [0.465, 0.047, 0.042, 0.038], [0.49, 0.034, 0.027, 0.028]];

export const CHAIR = creerChair({
  m: MESURES, nuque: NUQUE, axe: AXE, tete: TETE, cou1: [0.8, 2.4], cou2: [3, 4.6], crane: [6.1, 7], fusion: { cou: 0.14, bosse: 0.2, tete: 0.04, ant: 0.07, post: 0.08 },
  tronc: [[1.47, -0.95, 0, 0.06, 0.07, 0.1], [1.43, -0.86, 0, 0.155, 0.15, 0.2], [1.41, -0.68, 0, 0.212, 0.19, 0.2], [1.4, -0.48, 0, 0.232, 0.22, 0.2], [1.37, -0.25, 0, 0.275, 0.26, 0.3], [1.34, -0.02, 0, 0.3, 0.3, 0.365], [1.32, 0.2, 0, 0.294, 0.32, 0.4], [1.32, 0.4, 0, 0.262, 0.335, 0.4], [1.33, 0.58, 0, 0.218, 0.305, 0.35], [1.35, 0.74, 0, 0.155, 0.22, 0.26], [1.36, 0.84, 0, 0.08, 0.11, 0.13]],
  bosse: [[1.48, -0.06, 0, 0.215, 0.43, 0.4], [1.62, -0.075, 0, 0.2, 0.36, 0.335], [1.74, -0.105, 0, 0.178, 0.29, 0.275], [1.83, -0.13, 0, 0.145, 0.215, 0.205]],
  cou: [[1.42, 0.56, 0, 0.165, 0.2, 0.28], [1.345, 0.8, 0, 0.12, 0.17, 0.2], [1.335, 1.02, 0, 0.095, 0.142, 0.155], [1.42, 1.2, 0, 0.083, 0.125, 0.135], [1.6, 1.325, 0, 0.074, 0.11, 0.115], [1.82, 1.4, 0, 0.069, 0.1, 0.1], [2.0, 1.45, 0, 0.066, 0.086, 0.085], [2.09, 1.475, 0, 0.055, 0.06, 0.06]],
  ant: [[1.42, 0.5, 0.12, 0.1, 0.15, 0.16], [1.22, 0.46, 0.145, 0.1, 0.13, 0.15], [1.05, 0.43, 0.16, 0.083, 0.095, 0.108], [0.88, 0.447, 0.168, 0.059, 0.065, 0.068], [0.75, 0.462, 0.17, 0.047, 0.052, 0.049], [0.67, 0.47, 0.17, 0.055, 0.062, 0.05], [0.6, 0.47, 0.17, 0.054, 0.06, 0.05], [0.53, 0.462, 0.17, 0.041, 0.042, 0.045], [0.4, 0.447, 0.17, 0.034, 0.035, 0.041], [0.28, 0.436, 0.17, 0.035, 0.036, 0.043], [0.2, 0.432, 0.17, 0.044, 0.045, 0.053], [0.13, 0.465, 0.17, 0.042, 0.045, 0.045], [0.07, 0.505, 0.17, 0.058, 0.064, 0.06]],
  post: [[1.45, -0.62, 0.1, 0.1, 0.16, 0.19], [1.28, -0.6, 0.13, 0.115, 0.17, 0.2], [1.13, -0.54, 0.15, 0.1, 0.145, 0.17], [1.0, -0.5, 0.162, 0.077, 0.1, 0.13], [0.88, -0.59, 0.168, 0.055, 0.06, 0.076], [0.77, -0.69, 0.17, 0.045, 0.045, 0.05], [0.69, -0.755, 0.17, 0.047, 0.052, 0.055], [0.6, -0.758, 0.17, 0.041, 0.043, 0.047], [0.45, -0.735, 0.17, 0.033, 0.034, 0.042], [0.3, -0.715, 0.17, 0.034, 0.035, 0.042], [0.2, -0.7, 0.17, 0.043, 0.044, 0.053], [0.13, -0.67, 0.17, 0.041, 0.044, 0.045], [0.07, -0.635, 0.17, 0.056, 0.062, 0.058]],
  muscles: [
    // Omoplate, bras, coussin du poitrail, flanc rentré, hanche, cuisse
    [[0.21, 1.42, 0.44], [0.12, 0.22, 0.09], 165, 0.02], [[0.25, 1.38, 0.24], [0.12, 0.2, 0.05], 172, -0.016], [[0.2, 1.14, 0.33], [0.09, 0.1, 0.08], 20, 0.022], [[0, 0.93, 0.36], [0.12, 0.05, 0.13], 0, 0.03], [[0, 1.1, 0.72], [0.022, 0.15, 0.1], 0, -0.022],
    [[0.25, 1.28, -0.36], [0.11, 0.16, 0.08], 12, -0.036], [[0.2, 1.56, -0.42], [0.07, 0.05, 0.07], 0, 0.026], [[0.2, 1.28, -0.7], [0.08, 0.17, 0.03], 5, -0.014], [[0, 1.3, -0.95], [0.03, 0.2, 0.12], 0, -0.045], [[0.19, 1.05, -0.4], [0.07, 0.08, 0.05], 0, 0.014],
    [[0.17, 0.72, -0.8], [0.02, 0.04, 0.025], 25, 0.024], [[0.205, 0.82, -0.66], [0.02, 0.08, 0.014], 45, -0.01],
    // Genoux noueux, tendons détachés
    [[0.17, 0.645, 0.53], [0.04, 0.04, 0.02], 0, 0.009], [[0.17, 0.655, 0.418], [0.018, 0.028, 0.02], 0, 0.013], [[0.202, 0.4, 0.426], [0.015, 0.13, 0.009], 6, -0.0105], [[0.138, 0.4, 0.426], [0.015, 0.13, 0.009], 6, -0.0105], [[0.202, 0.42, -0.753], [0.015, 0.14, 0.009], -6, -0.0105], [[0.138, 0.42, -0.753], [0.015, 0.14, 0.009], -6, -0.0105], [[0.21, 0.95, 0.44], [0.04, 0.12, 0.014], 0, -0.008],
    // Cou : trachée et gouttière
    [[0.075, 1.5, 1.32], [0.04, 0.22, 0.025], 30, -0.01], [[0.1, 1.33, 0.95], [0.04, 0.05, 0.2], 0, -0.01],
    // Tête : arcade lourde, orbite, joue, nez plongeant, narine en fente, lèvre fendue
    [K(0.155, 0.055, 0.07), [0.02, 0.042, 0.016], DT, 0.016], [K(0.165, 0.022, 0.085), [0.016, 0.03, 0.02], DT, -0.009], [K(0.08, 0.05, 0.075), [0.02, 0.03, 0.02], DT, -0.008], [K(0.17, -0.06, 0.075), [0.03, 0.06, 0.04], DT, 0.009], [K(0.3, -0.03, 0.055), [0.03, 0.06, 0.02], DT, -0.009], [K(0.27, 0.075, 0), [0.04, 0.05, 0.03], DT, -0.006], [K(0.41, 0.045, 0.028), [0.02, 0.035, 0.016], DT, 0.008], [K(0.425, 0.045, 0.038), [0.008, 0.026, 0.006], DT + 20, -0.014], [K(0.488, 0.0, 0), [0.0065, 0.05, 0.05], DT, -0.016],
  ],
});
const { surTete, longTete, hautTete, muscle, pente, poser, degager, surMorceau, surface, peau } = CHAIR;
export { surTete };
/** Point de la peau de la tête : longueur l, angle a (0 = dessus), écart e. */
export const surfaceTete = (l, a, e = 0) => { let u = 0; while (u < TETE.length - 2 && TETE[u + 1][0] < l) u++; return poser(surMorceau('tete', u + Math.min(1, Math.max(0, (l - TETE[u][0]) / (TETE[u + 1][0] - TETE[u][0]))), a), e, 0.05); };

const laineux = (x, y, z) => Math.max(adoucir(1.68, 1.86, y) * adoucir(0.3, 0.15, Math.abs(z + 0.05)), adoucir(0.72, 1.0, z) * adoucir(2.06, 1.96, y), bosse((z - 0.48) ** 2 + (y - 1.55) ** 2, 0.2));

function peindre(c, graine) {
  const sombre = nuance(c.robe, '#4a3b2f', 0.4), clair = nuance(c.robe, '#ded2ba', 0.55), feu = nuance(c.robe, '#8c7355', 0.3), cal = nuance(c.robe, '#40332a', 0.75), k = [0, 0, 0], g = graine * 2.3;
  return (x, y, z, nx, ny) => {
    const dedans = adoucir(0.1, 0.8, -nx * Math.sign(x)) * adoucir(1.3, 1.1, y), t = teinte(c.robe), m = muscle(x, y, z), b1 = bruit(x * 5 + g, y * 5, z * 5), b2 = bruit(x * 19, y * 19 + g, z * 19), w = laineux(x, y, z), av = z > -0.1, tete = longTete(y, z), surT = z > 1.42 && y > 1.8 ? adoucir(0, 0.08, tete) * adoucir(0.2, 0.13, Math.abs(hautTete(y, z))) : 0;
    k[0] = t[0]; k[1] = t[1]; k[2] = t[2];
    virer(k, feu, 0.5 * b1); virer(k, clair, 0.7 * adoucir(-0.2, -0.9, ny) * (1 - surT) + 0.4 * adoucir(0.9, 0.5, y) * adoucir(0.15, 0.4, y)); virer(k, clair, 0.75 * dedans); virer(k, sombre, 0.3 * adoucir(0.35, 0.95, ny) * adoucir(1.3, 1.6, y) + 0.32 * w);
    // Laine usée : plaques pâles et rases sur les flancs
    virer(k, clair, 0.22 * adoucir(0.45, 0.9, b1) * (1 - w) * adoucir(1.0, 1.2, y)); eclat(k, 0.92 + 0.16 * b2);
    if (surT > 0) { virer(k, clair, 0.3 * surT); virer(k, nuance(c.robe, '#4a3028', 0.6), surT * (0.6 * adoucir(0.36, 0.47, tete) + 0.6 * bosse((tete - 0.165) ** 2 + (hautTete(y, z) - 0.025) ** 2, 0.032))); eclat(k, 1 - 0.7 * surT * bosse((tete - 0.425) ** 2, 0.022) * bosse((Math.abs(x) - 0.035) ** 2, 0.014) * adoucir(0.02, 0.04, hautTete(y, z))); }
    // Callosités : genoux, jarrets, coussin du poitrail
    if (y < 1.1) virer(k, cal, Math.min(0.85, (av ? bosse((y - 0.64) ** 2, 0.055) * adoucir(0.49, 0.525, z) : 0.6 * bosse((y - 0.7) ** 2, 0.045) * adoucir(-0.77, -0.8, z)) + bosse((y - 0.92) ** 2 + (z - 0.36) ** 2, 0.09) * adoucir(-0.3, -0.8, ny)));
    virer(k, '#8c7658', (0.1 + 0.25 * b1) * adoucir(0.35, 0.03, y)); eclat(k, 1 + 7 * Math.max(-0.035, Math.min(0.02, m))); eclat(k, 1 - 0.12 * adoucir(0.15, 0.04, Math.abs(x)) * adoucir(1.12, 0.9, y));
    return k;
  };
}

/**
 * @param {{ robe: string }} c
 * @param {(b, outils, detail) => void} plus harnais posé par dessus
 * @param {boolean} couvert la bosse est sous une selle ou une charge
 */
export function modelerDromadaire(c, couvert, plus, graine, detail) {
  const b = new Batisseur(planOs(MESURES).map((l) => l[0])), r = hasard(graine), robe = peindre(c, graine), N = (a, m, p) => niveau(detail, a, m, p), L = places, Q = MATIERES.poil, nez = nuance(c.robe, '#4a3028', 0.55);
  b.matiere = Q; b.parCouleur = { '#160d0a': MATIERES.oeil, '#3a2d25': MATIERES.cuir };
  peau(b, 'tronc', N(L([0, 1.6, 3.1, 4.2, 5.3, 7.4, 10]), L([0, 1, 2, 2.7, 3.4, 4.1, 4.8, 5.6, 6.5, 7.6, 8.8, 10]), suite(0, 10, 3.2)), N(7, 14, 32), robe, Q, { debut: true, fin: true, monter: detail < 2, tout: true });
  if (detail > 1) peau(b, 'bosse', suite(0, 3, 4), 26, robe, Q, { fin: true });
  peau(b, 'cou', N(L([0.6, 2, 3.4, 5, 7]), L([0.6, 1.5, 2.4, 3.3, 4.4, 5.7, 7]), suite(0, 7, 4.5)), N(5, 8, 22), robe, Q);
  peau(b, 'tete', N(L([0, 2, 4.6, 7.6]), L([0, 1, 2, 3.2, 4.5, 6, 7.6]), suite(0, 8, 4)), N(6, 8, 26), robe, Q, { debut: true, fin: true });
  for (const n of MEMBRES) {
    const av = n[0] === 'A', s = n[1] === 'G' ? 1 : -1;
    peau(b, av ? 'ant' : 'post', N(L([1, 3, 5.4, 8, 10, 12]), L([0.4, 1.6, 3, 4, 5.4, 6.6, 8.2, 10, 12]), suite(0, 12, 3)), N(4, 6, 16), robe, Q, { s, debut: detail < 2, tout: true, prise: 0.09 }); pied(b, n, s, c, robe, detail);
  }
  // Lèvre du bas, molle et tombante
  if (detail) b.fuseau([[0.27, 0.032, 0.026, -0.062], [0.34, 0.034, 0.026, -0.052], [0.41, 0.036, 0.024, -0.047], [0.45, 0.033, 0.024, -0.047], [0.478, 0.022, 0.016, -0.045]].slice(detail > 1 ? 0 : 1).map(([l, w, a, v]) => ({ c: surTete(l, v), rx: w, av: a, ar: a * 1.1, incl: INCL })), { n: N(5, 6, 14), sub: N(1, 1, 3), couleur: nez, os: 'machoire', haut: 'rond', nuancer: (q, a, p, k) => virer(k, c.robe, 0.7 * adoucir(0.42, 0.33, longTete(p[1], p[2]))) });
  for (const s of [1, -1]) {
    const o = poser(surTete(0.165, 0.026, s * 0.09), -0.009, 0.06), nb = N(3, 4, 12), nl = N(1, 1, 4), w0 = 0.03;
    b.boule(o, 0.019, 0.0225, 0.0245, '#160d0a', 'tete', N(4, 6, 14), N(3, 4, 9)); if (detail > 1) b.boule([o[0] + s * 0.017, o[1] + 0.008, o[2] + 0.009], 0.002, 0.003, 0.003, '#d8d0c4', 'tete', 6, 4);
    const lid = (q0, q1, e, os) => b.grille(nl, nb, (i, j) => { const u = -1 + (2 * j) / nb, q = q0 + (i / nl) * (q1 - q0), w = Math.sqrt(1 - u * u * 0.9); return [o[0] + s * (0.0205 + e) * Math.max(0.12, Math.cos(q)) * (0.35 + 0.65 * w), o[1] + (0.0245 + e) * Math.sin(q) * w - 0.004 * u, o[2] + u * (w0 + e)]; }, nuance(nez, c.robe, 0.4), os, { ferme: false });
    if (detail) lid(0.3, 1.45, 0.0025, 'paupieres'); if (detail > 1) {
      lid(-0.6, -1.4, 0.0015, 'tete');
      for (let i = 0; i < 9; i++) { const u = -0.85 + (1.7 * i) / 8, w = Math.sqrt(1 - u * u * 0.9), a = [o[0] + s * 0.021 * (0.35 + 0.65 * w), o[1] + 0.009 * w, o[2] + u * w0]; b.meche([[...a, 0.0011], [a[0] + s * 0.016, a[1] - 0.003, a[2] + u * 0.006, 0.0008], [a[0] + s * 0.027, a[1] - 0.012, a[2] + u * 0.011, 0.0002]], { n: 3, sub: 1, couleur: '#2a1c15', os: 'paupieres' }); } // longs cils
    }
    // Petite oreille ronde
    const P = (d, t, z, rx, av) => ({ c: [s * (0.06 + d), 2.1 + 0.088 * t, 1.462 + z], rx: 0.027 * rx, av: 0.027 * av }), creux = nuance(c.robe, '#e0c8a4', 0.4);
    b.fuseau([P(-0.006, -0.25, 0.004, 0.7, 0.6), P(0.006, 0.3, -0.004, 1, 0.6), P(0.014, 0.75, -0.01, 0.75, 0.42), P(0.014, 1, -0.01, 0.15, 0.12)], { n: N(3, 5, 14), sub: N(1, 1, 3), couleur: c.robe, bas: false, os: s > 0 ? 'oreilleG' : 'oreilleD', forme: (a) => 1 - 0.75 * bosse((Math.cos(a) - 1) ** 2, 0.25), nuancer: (q, a, p, k) => { virer(k, creux, 0.7 * adoucir(0.6, 0.95, Math.cos(a))); eclat(k, 1 - 0.4 * adoucir(0.88, 1, Math.cos(a))); } });
  }
  // Queue : corde rase, houppe au bout
  b.fuseau([[1.56, -0.92, 0.034, 'bassin'], [1.42, -0.985, 0.026, melerOs('bassin', 'queue1', 0.7)], [1.25, -1.0, 0.02, melerOs('queue1', 'queue2', 0.5)], [1.08, -1.005, 0.018, 'queue2'], [0.96, -1.005, N(0.035, 0.03, 0.017), 'queue3'], [0.78, -1.0, 0.004, 'queue3']].map(([y, z, w, os]) => ({ c: [0, y, z], rx: w, av: w, os })), { n: N(4, 5, 10), sub: N(1, 1, 3), couleur: c.robe, bas: false, nuancer: (q, a, p, k) => virer(k, nuance(c.robe, '#2a1a12', 0.6), 0.8 * adoucir(1.15, 0.98, p[1])) });
  plus?.(b, r, detail);
  const g = b.geometrie();
  if (detail > 1) { g.userData.crins = laine(b.rang, robe, r, couvert); g.userData.triangles += g.userData.crins.index.count / 3; }
  return g;
}

/** Pied mou et large : deux doigts, un ongle à chacun, une semelle qui s'étale. */
function pied(b, n, s, c, robe, detail) {
  const av = n[0] === 'A', x = s * 0.17, z = av ? 0.5 : -0.64, k = av ? 1 : 0.92, corne = nuance(c.robe, '#4a3b30', 0.6);
  b.fuseau([[0.1, 0.0, 0.052, 0.056, 0.055], [0.06, 0.012, 0.07, 0.092, 0.068], [0.025, 0.02, 0.09, 0.122, 0.082], [0, 0.02, 0.088, 0.12, 0.08]].slice(detail ? 0 : 1).map(([y, dz, rx, a, ar]) => ({ c: [x, y, z + dz], rx: rx * k, av: a * k, ar: ar * k })), {
    n: niveau(detail, 5, 8, 22), sub: niveau(detail, 1, 1, 2), bas: false, haut: true, couleur: c.robe, os: 'sabot' + n, forme: (a) => 1 - (detail ? 0.2 : 0) * bosse(Math.sin(a / 2) ** 2, 0.12),
    nuancer: (q, a, p, l) => { const t = robe(p[0], p[1], p[2], 0, 0.2); l[0] = t[0]; l[1] = t[1]; l[2] = t[2]; virer(l, corne, 0.75 * adoucir(0.028, 0.008, p[1])); eclat(l, 1 - 0.45 * bosse(Math.sin(a / 2) ** 2, 0.09)); },
  });
  if (detail > 1) for (const d of [1, -1]) b.boule([x + d * 0.036 * k, 0.026, z + 0.02 + 0.112 * k], 0.021, 0.014, 0.017, '#3a2d25', 'sabot' + n, 8, 5);
}

/** Laine de la bosse, de la nuque et de la gorge : mèches fines et serrées, couchées vers le bas, du ton de la peau où elles naissent ; toupet et houppe de la queue. */
function laine(rang, robe, r, couvert) {
  const M = new Meches(rang);
  const touffe = (p, d, l, large, bande, chute = 0.35, seg = 3, os = null, fonce = 1) => {
    const q = [...p], P = [[...q]], F = []; let g = pente(q[0], q[1], q[2]); F.push([g[0], g[1], g[2]]); const t = [...robe(p[0], p[1], p[2], g[0], g[1])]; d = unite(d);
    for (let i = 0; i < seg; i++) { for (let k = 0; k < 3; k++) q[k] += (d[k] * l) / seg; if (!os) degager(q, 0.003 + 0.004 * (i + 1)); g = pente(q[0], q[1], q[2]); P.push([...q]); F.push(os ? unite([q[0], 0.2, q[2] + 1.005]) : [g[0], g[1], g[2]]); d[1] -= chute; d = unite(d); }
    const C = P.map((_, i) => { const a = P[Math.max(0, i - 1)], e = P[Math.min(seg, i + 1)]; return unite(croix(F[i], [e[0] - a[0], e[1] - a[1], e[2] - a[2]])); }), e = (0.88 + 0.24 * r()) * fonce, w = os ?? CHAIR.peser(...p);
    M.carte(P, C, F, large, bande, t.map((x) => x * e * 0.8), t.map((x) => x * e * 1.12), () => w, r() < 0.5);
  };
  const bande = () => (r() < 0.6 ? BANDE.fourrure : BANDE.fourrure2);
  // Bosse : courte au pied, longue au sommet, elle retombe de tous les côtés
  if (!couvert) for (let i = 0; i < 460; i++) { const u = 0.5 + 2.7 * Math.sqrt(r()), a = r() * TAU, p = poser(surMorceau('bosse', Math.min(3, u), a, 1, u > 3 ? 1 - (u - 3) * 4 : 1), 0.001, 0.12), g = pente(...p), h = adoucir(0.6, 2.6, u); touffe(p, [g[0] * 0.55 + (r() - 0.5) * 0.25, -0.35, g[2] * 0.5 - 0.3], (0.05 + 0.075 * h) * (0.75 + 0.5 * r()), 0.06 + 0.03 * r(), bande(), 0.4); }
  // Cou : barbe serrée dessous, crête courte dessus ; elle s'éteint vers les joues et le poitrail
  for (let i = 0; i < 420; i++) {
    const devant = i % 3 > 0, u = 0.7 + 5.7 * r(), a = (devant ? Math.PI : 0) + (r() + r() - 1) * (devant ? 1.2 : 1.0), p = poser(surMorceau('cou', u, a), 0.001, 0.05), g = pente(...p), k = Math.sin((Math.PI * (u - 0.4)) / 6.4);
    touffe(p, [g[0] * 0.3 + (r() - 0.5) * 0.15, -0.8, g[2] * 0.25 - (devant ? 0.1 : 0.4)], ((devant ? 0.05 : 0.035) + 0.05 * k) * (0.75 + 0.5 * r()), 0.045 + 0.025 * r(), bande(), 0.5);
  }
  for (let i = 0; i < 34; i++) { const p = poser(surTete(0.0 + 0.07 * r(), 0.07, (r() - 0.5) * 0.09), 0.001, 0.05), g = pente(...p); touffe(p, [g[0] * 0.8 + (r() - 0.5) * 0.4, g[1] * 0.35, g[2] * 0.4 - 0.4], 0.025 + 0.025 * r(), 0.035, bande(), 0.35, 2); }
  for (let i = 0; i < 26; i++) { const y = 1.12 - 0.2 * r(), a = r() * TAU; touffe([Math.sin(a) * 0.016, y, -1.005 + Math.cos(a) * 0.016], [Math.sin(a) * 0.2, -1, Math.cos(a) * 0.2], 0.16 + 0.12 * r(), 0.035, BANDE.cheveux, 0.3, 3, melerOs('queue2', 'queue3', adoucir(1.1, 0.95, y)), 0.6); }
  return M.geometrie();
}
