// Chair des équidés : un seul volume fondu (tronc, encolure, tête, membres) creusé et gonflé par les muscles.
// Les mailles sont posées dessus : là où deux morceaux se croisent, ils ont la même surface, la même normale et la même pesée.
import { adoucir, borner, mixer } from './maths.js';

// Repère de la tête : axe incliné du sommet du crâne vers le bout du nez, v vers le chanfrein.
export const NUQUE = [1.795, 0.905], AXE = [-0.8, 0.6], CHANFREIN = [0.6, 0.8];
export const surTete = (l, v, x = 0) => [x, NUQUE[0] + AXE[0] * l + CHANFREIN[0] * v, NUQUE[1] + AXE[1] * l + CHANFREIN[1] * v];
export const longTete = (y, z) => (y - NUQUE[0]) * AXE[0] + (z - NUQUE[1]) * AXE[1];
export const hautTete = (y, z) => (y - NUQUE[0]) * CHANFREIN[0] + (z - NUQUE[1]) * CHANFREIN[1];

// Anneaux le long de l'axe de chaque morceau : y, z, x, demi-largeur, côté v+, côté v-.
// v+ est à droite de la marche : le dos pour le tronc, la crinière pour l'encolure, le chanfrein pour la tête, l'avant pour les membres.
export const TRONC = [
  [1.2, -0.755, 0, 0.075, 0.07, 0.09], [1.175, -0.7, 0, 0.15, 0.14, 0.2], [1.15, -0.58, 0, 0.202, 0.25, 0.2], [1.14, -0.42, 0, 0.222, 0.306, 0.225], [1.135, -0.28, 0, 0.222, 0.302, 0.232],
  [1.11, -0.12, 0, 0.244, 0.315, 0.262], [1.1, 0.05, 0, 0.252, 0.318, 0.298], [1.1, 0.2, 0, 0.236, 0.383, 0.325], [1.11, 0.33, 0, 0.208, 0.4, 0.32], [1.12, 0.45, 0, 0.182, 0.36, 0.275], [1.12, 0.56, 0, 0.145, 0.24, 0.215], [1.11, 0.625, 0, 0.095, 0.14, 0.15],
];
export const ENCOLURE = [
  [1.17, 0.36, 0, 0.17, 0.27, 0.28], [1.29, 0.5, 0, 0.142, 0.238, 0.245], [1.42, 0.62, 0, 0.116, 0.216, 0.205], [1.55, 0.725, 0, 0.096, 0.193, 0.166], [1.665, 0.81, 0, 0.08, 0.158, 0.125], [1.745, 0.866, 0, 0.06, 0.086, 0.085], [1.79, 0.9, 0, 0.05, 0.05, 0.055],
];
/** Tête en longueurs : l, demi-largeur, chanfrein, ganache. */
export const TETE = [[-0.012, 0.042, 0.028, 0.045], [0.04, 0.068, 0.05, 0.085], [0.1, 0.08, 0.062, 0.12], [0.165, 0.083, 0.067, 0.138], [0.22, 0.076, 0.067, 0.132], [0.28, 0.061, 0.066, 0.102], [0.34, 0.051, 0.064, 0.074], [0.41, 0.045, 0.059, 0.059], [0.465, 0.047, 0.052, 0.053], [0.51, 0.045, 0.043, 0.047], [0.535, 0.034, 0.029, 0.033]];
const FACE = TETE.map(([l, rx, a, b]) => { const p = surTete(l, 0); return [p[1], p[2], 0, rx, a, b]; });
export const ANTERIEUR = [
  [1.16, 0.42, 0.108, 0.085, 0.13, 0.13], [1.03, 0.42, 0.122, 0.09, 0.125, 0.135], [0.92, 0.405, 0.134, 0.08, 0.097, 0.118], [0.82, 0.402, 0.142, 0.067, 0.08, 0.088], [0.7, 0.408, 0.145, 0.051, 0.059, 0.06],
  [0.585, 0.415, 0.145, 0.039, 0.043, 0.04], [0.535, 0.42, 0.145, 0.043, 0.047, 0.041], [0.485, 0.422, 0.145, 0.0445, 0.047, 0.043], [0.445, 0.418, 0.145, 0.036, 0.037, 0.04], [0.4, 0.414, 0.145, 0.028, 0.0255, 0.0375],
  [0.3, 0.412, 0.145, 0.025, 0.0235, 0.0365], [0.225, 0.41, 0.145, 0.0265, 0.0255, 0.04], [0.18, 0.411, 0.145, 0.0335, 0.032, 0.046], [0.15, 0.424, 0.145, 0.031, 0.03, 0.037], [0.112, 0.449, 0.145, 0.028, 0.0285, 0.028], [0.078, 0.466, 0.145, 0.037, 0.038, 0.034],
];
export const POSTERIEUR = [
  [1.22, -0.5, 0.108, 0.1, 0.17, 0.17], [1.08, -0.49, 0.122, 0.115, 0.185, 0.22], [0.96, -0.455, 0.134, 0.108, 0.155, 0.232], [0.86, -0.43, 0.14, 0.09, 0.112, 0.18], [0.77, -0.475, 0.142, 0.067, 0.076, 0.106],
  [0.69, -0.545, 0.142, 0.049, 0.053, 0.057], [0.62, -0.61, 0.142, 0.04, 0.042, 0.043], [0.565, -0.655, 0.142, 0.041, 0.046, 0.047], [0.51, -0.662, 0.141, 0.0365, 0.04, 0.043], [0.45, -0.655, 0.14, 0.0305, 0.0305, 0.038],
  [0.34, -0.641, 0.14, 0.027, 0.0265, 0.038], [0.24, -0.627, 0.14, 0.0285, 0.0275, 0.041], [0.185, -0.62, 0.14, 0.035, 0.034, 0.047], [0.15, -0.605, 0.14, 0.032, 0.031, 0.038], [0.112, -0.579, 0.14, 0.029, 0.0295, 0.029], [0.078, -0.562, 0.14, 0.038, 0.039, 0.035],
];

/** Anneau à la place u (en numéros d'anneaux), adouci en Catmull-Rom. */
function lire(T, u, r = [0, 0, 0, 0, 0, 0]) {
  const n = T.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(u))), t = u - i, a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(n, i + 2)];
  for (let k = 0; k < 6; k++) r[k] = b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * b[k] - a[k] - 3 * c[k] + d[k])));
  return r;
}
/** Découpe un morceau en tronçons courts : [y, z, dy, dz, longueur, x0, x1, rx0, rx1, a0, a1, b0, b1, ymin, ymax]. */
function troncons(T, sub) {
  const S = [], n = (T.length - 1) * sub; let p = lire(T, 0);
  for (let i = 1; i <= n; i++) {
    const q = lire(T, i / sub), l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(p[4], p[5], q[4], q[5]);
    S.push([p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, l, p[2], q[2], p[3], q[3], p[4], q[4], p[5], q[5], Math.min(p[0], q[0]) - m, Math.max(p[0], q[0]) + m]);
    p = q;
  }
  return S;
}
const PIECES = { tronc: troncons(TRONC, 2), cou: troncons(ENCOLURE, 3), tete: troncons(FACE, 2), ant: troncons(ANTERIEUR, 2), post: troncons(POSTERIEUR, 2) };

/** Distance à un morceau (négative dedans). x est pris du côté positif : la bête est symétrique. */
function distance(S, x, y, z) {
  let m = 9;
  for (let i = 0; i < S.length; i++) {
    const s = S[i]; if (y < s[13] - m || y > s[14] + m) continue;
    const dy = y - s[0], dz = z - s[1]; let w = dy * s[2] + dz * s[3], t = w / s[4], e = 0;
    if (t < 0) { e = w; t = 0; } else if (t > 1) { e = w - s[4]; t = 1; }
    const X = x - (s[5] + (s[6] - s[5]) * t), v = dy * s[3] - dz * s[2], rx = s[7] + (s[8] - s[7]) * t, rv = v > 0 ? s[9] + (s[10] - s[9]) * t : s[11] + (s[12] - s[11]) * t, re = Math.min(rx, rv);
    const a = X / rx, b = v / rv, c = e / re, k1 = Math.sqrt(a * a + b * b + c * c), a2 = a / rx, b2 = b / rv, c2 = c / re, k2 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
    const d = k2 > 1e-6 ? (k1 * (k1 - 1)) / k2 : -re; if (d < m) m = d;
  }
  return m;
}
const fondre = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// Muscles, os et creux : centre [x, y, z], rayons [x, long, court], direction du grand axe (degrés, 0 = vers le haut, 90 = vers l'avant), relief en mètres.
const T3 = (l, v, x) => surTete(l, v, x), INCL_TETE = 143.13;
const MUSCLES = [
  // Épaule, bras, poitrail
  [[0.19, 1.24, 0.4], [0.12, 0.2, 0.075], 143, 0.02], [[0.21, 1.2, 0.215], [0.12, 0.17, 0.045], 160, -0.014], [[0.16, 1.31, 0.475], [0.1, 0.17, 0.04], 143, -0.016], [[0.2, 1.05, 0.29], [0.1, 0.08, 0.08], 40, 0.024], [[0.21, 1.09, 0.41], [0.08, 0.11, 0.022], 155, -0.01],
  [[0.14, 1.08, 0.6], [0.07, 0.07, 0.06], 0, 0.016], [[0.075, 1.0, 0.6], [0.05, 0.09, 0.07], 0, 0.02], [[0, 1.03, 0.64], [0.02, 0.13, 0.09], 0, -0.024],
  // Garrot, dos, côtes, passage de sangle, flanc
  [[0.1, 1.43, 0.27], [0.05, 0.045, 0.14], 0, -0.02], [[0.075, 1.45, -0.2], [0.045, 0.05, 0.16], 0, 0.009], [[0, 1.45, -0.2], [0.016, 0.06, 0.24], 0, -0.008], [[0.12, 0.8, 0.19], [0.16, 0.1, 0.055], 0, -0.014],
  [[0.2, 1.335, -0.3], [0.055, 0.045, 0.06], 0, 0.024], [[0.23, 1.2, -0.235], [0.09, 0.13, 0.065], 12, -0.03],
  // Croupe, cuisse, fesse, grasset
  [[0.15, 1.35, -0.5], [0.09, 0.1, 0.13], 0, 0.012], [[0.2, 0.92, -0.315], [0.09, 0.07, 0.05], 0, 0.018], [[0.21, 1.04, -0.6], [0.09, 0.2, 0.024], 8, -0.014], [[0.22, 1.12, -0.46], [0.08, 0.17, 0.09], 25, 0.012],
  [[0.1, 1.08, -0.7], [0.07, 0.14, 0.06], 5, 0.018], [[0, 1.07, -0.76], [0.028, 0.2, 0.12], 0, -0.05],
  // Jambe, corde et pointe du jarret
  [[0.18, 0.78, -0.47], [0.05, 0.09, 0.045], 38, 0.011], [[0.14, 0.705, -0.615], [0.03, 0.05, 0.02], 45, 0.01], [[0.172, 0.68, -0.575], [0.02, 0.06, 0.012], 45, -0.009], [[0.112, 0.68, -0.575], [0.02, 0.06, 0.012], 45, -0.009],
  [[0.14, 0.612, -0.702], [0.018, 0.034, 0.02], 25, 0.022], [[0.172, 0.555, -0.655], [0.02, 0.03, 0.022], 0, 0.004], [[0.17, 0.585, -0.685], [0.016, 0.03, 0.01], 20, -0.006],
  // Avant-bras, genou plat, os crochu
  [[0.18, 0.82, 0.44], [0.04, 0.1, 0.03], 0, 0.009], [[0.2, 0.78, 0.4], [0.04, 0.13, 0.013], 0, -0.007], [[0.19, 0.8, 0.345], [0.05, 0.09, 0.03], 0, 0.006], [[0.145, 0.5, 0.478], [0.03, 0.03, 0.014], 0, -0.004],
  [[0.145, 0.52, 0.373], [0.016, 0.022, 0.016], 0, 0.011], [[0.182, 0.5, 0.432], [0.014, 0.022, 0.018], 0, 0.0045], [[0.108, 0.5, 0.432], [0.014, 0.022, 0.018], 0, 0.0045],
  // Gouttière entre le canon et le tendon, ergot
  [[0.17, 0.32, 0.393], [0.013, 0.1, 0.0075], 0, -0.0085], [[0.12, 0.32, 0.393], [0.013, 0.1, 0.0075], 0, -0.0085], [[0.167, 0.355, -0.661], [0.013, 0.11, 0.0075], -7, -0.0085], [[0.113, 0.355, -0.661], [0.013, 0.11, 0.0075], -7, -0.0085],
  [[0.145, 0.168, 0.368], [0.018, 0.018, 0.014], 0, 0.006], [[0.14, 0.172, -0.664], [0.018, 0.018, 0.014], 0, 0.006],
  // Encolure : gouttière jugulaire, muscle, gorge
  [[0.11, 1.37, 0.71], [0.06, 0.26, 0.022], 38, -0.016], [[0.1, 1.49, 0.64], [0.05, 0.17, 0.06], 38, 0.012], [[0.08, 1.33, 0.78], [0.05, 0.2, 0.03], 38, 0.007],
  // Tête : ganache, crête faciale, joue creuse, arcade, salière, orbite, chanfrein busqué, naseaux, commissure
  [T3(0.175, -0.075, 0.082), [0.03, 0.06, 0.055], INCL_TETE, 0.009], [T3(0.265, -0.004, 0.068), [0.025, 0.075, 0.011], INCL_TETE, 0.0075], [T3(0.3, -0.04, 0.06), [0.03, 0.05, 0.022], INCL_TETE, -0.011], [T3(0.262, -0.075, 0.06), [0.03, 0.02, 0.05], INCL_TETE, -0.006],
  [T3(0.132, 0.047, 0.078), [0.018, 0.032, 0.012], INCL_TETE, 0.013], [T3(0.083, 0.044, 0.074), [0.018, 0.018, 0.014], INCL_TETE, -0.012], [T3(0.158, 0.02, 0.088), [0.014, 0.026, 0.018], INCL_TETE, -0.007], [T3(0.17, -0.012, 0.082), [0.02, 0.03, 0.01], INCL_TETE, 0.005],
  [T3(0.3, 0.068, 0), [0.03, 0.09, 0.03], INCL_TETE, 0.007], [T3(0.35, 0.04, 0.046), [0.014, 0.07, 0.014], INCL_TETE, -0.006], [T3(0.482, 0.024, 0.044), [0.014, 0.026, 0.02], INCL_TETE, 0.011], [T3(0.497, 0.018, 0.053), [0.012, 0.013, 0.008], INCL_TETE + 25, -0.017], [T3(0.44, -0.028, 0.046), [0.02, 0.04, 0.006], INCL_TETE, -0.006], [T3(0.515, 0.03, 0), [0.012, 0.03, 0.03], INCL_TETE, -0.004],
].map(([c, r, a, h]) => { const t = (a * Math.PI) / 180; return [...c, 1 / r[0], 1 / r[1], 1 / r[2], Math.cos(t), Math.sin(t), h, 2.7 * Math.max(r[1], r[2])]; });

/** Relief des muscles en un point : positif sur une bosse, négatif dans un creux. */
export function muscle(x, y, z) {
  x = Math.abs(x); let s = 0;
  for (let i = 0; i < MUSCLES.length; i++) {
    const m = MUSCLES[i], dy = y - m[1], dz = z - m[2]; if (dy > m[9] || dy < -m[9] || dz > m[9] || dz < -m[9]) continue;
    const a = (x - m[0]) * m[3], b = (dy * m[6] + dz * m[7]) * m[4], c = (dz * m[6] - dy * m[7]) * m[5], d = a * a + b * b + c * c;
    if (d < 7) s += m[8] * Math.exp(-d);
  }
  // Côtes à peine devinées
  if (y > 0.92 && y < 1.3 && z > -0.2 && z < 0.2) s += 0.0016 * Math.sin((z + (y - 1.1) * 0.25) * 84) * adoucir(-0.2, -0.1, z) * adoucir(0.2, 0.1, z) * adoucir(0.92, 1, y) * adoucir(1.3, 1.18, y);
  return s;
}

/** Le volume entier : négatif dedans, positif dehors, en mètres. torse : sans les membres (le tapis et la sangle ne descendent pas dans les cuisses). */
export function champ(x, y, z, torse = false) {
  x = Math.abs(x); let d = 9;
  if (y > 0.55) d = distance(PIECES.tronc, x, y, z);
  if (z > 0.1 && y > 0.8) d = fondre(d, distance(PIECES.cou, x, y, z), 0.1);
  if (z > 0.7 && y > 1.15) d = fondre(d, distance(PIECES.tete, x, y, z), 0.045);
  if (!torse && y < 1.45) d = z > -0.1 ? fondre(d, distance(PIECES.ant, x, y, z), 0.07) : fondre(d, distance(PIECES.post, x, y, z), 0.08);
  return d - muscle(x, y, z);
}
const E = 0.0025, G = [0, 0, 0, 0];
/** Valeur et pente du champ : [gx, gy, gz (unitaires), valeur], tableau réutilisé. */
export function pente(x, y, z, torse = false) {
  const a = champ(x + E, y - E, z - E, torse), b = champ(x - E, y - E, z + E, torse), c = champ(x - E, y + E, z - E, torse), d = champ(x + E, y + E, z + E, torse);
  const gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = Math.hypot(gx, gy, gz) || 1;
  G[0] = gx / l; G[1] = gy / l; G[2] = gz / l; G[3] = (a + b + c + d) / 4; return G;
}
/** Pose sur place le point p à la distance e de la peau, sans le déplacer de plus de `max`. */
export function poser(p, e = 0, max = 0.07, torse = false) {
  let reste = max;
  for (let k = 0; k < 3; k++) {
    const g = pente(p[0], p[1], p[2], torse), d = borner(e - g[3], -reste, reste); if (Math.abs(d) < 0.0004) break;
    p[0] += g[0] * d; p[1] += g[1] * d; p[2] += g[2] * d; reste -= Math.abs(d); if (reste < 1e-4) break;
  }
  return p;
}
/** Repousse sur place un point qui serait à moins de e de la peau. */
export function degager(p, e, torse = false) { for (let k = 0; k < 4; k++) { const g = pente(p[0], p[1], p[2], torse), d = e - g[3]; if (d < 0.0005) break; for (let i = 0; i < 3; i++) p[i] += g[i] * d; } return p; }

/** Point d'un morceau, avant pose : u en numéros d'anneaux, a = 0 du côté v+. */
export function surMorceau(T, u, a, s = 1, k = 1) {
  const r = lire(T, u), p = lire(T, Math.max(0, u - 0.25)), q = lire(T, Math.min(T.length - 1, u + 0.25)), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dy = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, c = Math.cos(a), v = c * (c > 0 ? r[4] : r[5]) * k;
  return [s * (r[2] + Math.sin(a) * r[3] * k), r[0] + dz * v, r[1] - dy * v];
}
export const MORCEAUX = { tronc: TRONC, cou: ENCOLURE, tete: FACE, ant: ANTERIEUR, post: POSTERIEUR };

/** Avancée le long de l'encolure, de 0 (garrot) à 0,8 m (nuque). */
export const longCou = (y, z) => (y - 1.17) * 0.78 + (z - 0.36) * 0.62;
const poidsTronc = (z, P) => {
  if (z < -0.42) P.bassin = 1; else if (z < -0.12) { P.tronc = (z + 0.42) / 0.3; P.bassin = 1 - P.tronc; } else if (z < 0.12) P.tronc = 1; else if (z < 0.36) { P.poitrail = (z - 0.12) / 0.24; P.tronc = 1 - P.poitrail; } else P.poitrail = 1;
};
/** Fait glisser une part k de toute la pesée vers l'os n. */
const verser = (P, n, k) => { if (k <= 0) return; for (const o in P) P[o] *= 1 - k; P[n] = (P[n] || 0) + k; };
/** Pesée d'un point de la peau sur les os : [nom, poids...], quatre au plus. Ne dépend que de la place du point. */
export function peser(x, y, z) {
  const P = {}, ax = Math.abs(x), c = x > 0 ? 'G' : 'D'; poidsTronc(z, P);
  if (z > 0.25 && y > 1.0) {
    const s = longCou(y, z), l = longTete(y, z);
    verser(P, 'cou1', adoucir(0.06, 0.38, s)); verser(P, 'cou2', adoucir(0.42, 0.68, s));
    if (z > 0.7) verser(P, 'tete', Math.max(adoucir(0.72, 0.84, s), adoucir(0.045, 0.005, distance(PIECES.tete, ax, y, z)) * adoucir(-0.02, 0.05, l)));
  }
  if (y < 1.4) {
    const av = z > -0.1, d = distance(av ? PIECES.ant : PIECES.post, ax, y, z), k = adoucir(av ? 0.055 : 0.09, 0.005, d) * adoucir(0, 0.045, ax), A = av ? 'A' : 'P';
    if (k > 0) {
      verser(P, 'haut' + A + c, k * (av ? adoucir(1.12, 0.88, y) : adoucir(1.4, 0.92, y)));
      if (av) verser(P, 'milieu' + A + c, k * adoucir(0.555, 0.445, y)); else { verser(P, 'milieu' + A + c, k * adoucir(0.92, 0.75, y)); verser(P, 'canon' + A + c, k * adoucir(0.63, 0.5, y)); }
      verser(P, 'boulet' + A + c, k * adoucir(0.215, 0.15, y)); verser(P, 'sabot' + A + c, k * adoucir(0.1, 0.072, y));
    }
  }
  return Object.entries(P).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4).flat();
}

/** Bruit doux de l'espace, de 0 à 1 : la robe n'est jamais unie. */
export function bruit(x, y, z) {
  const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), l = (t) => t * t * (3 - 2 * t), u = l(x - i), v = l(y - j), w = l(z - k);
  const c = (b, d) => mixer(h(i, j + b, k + d), h(i + 1, j + b, k + d), u); return mixer(mixer(c(0, 0), c(1, 0), v), mixer(c(0, 1), c(1, 1), v), w);
}
