/**
 * Ce que fait un pied, ou un sabot, sur chaque sol : un poids qui s'enfonce, une surface qui répond, des grains qui roulent.
 */
import { hasard } from '../dsp.js';
import { vide, souffle, filtrer, modeler, chute, ajouter, frapper, semer, finir, entre } from './matiere.js';

/**
 * poids : [Hz, s, force] · dur : résonances de la surface [Hz, s, force] · mat : bruit du contact [Hz, qualité, s, force]
 * frotte : glissement de la semelle [Hz, s, force] · grains : [nombre, grave, aigu, court, long, étalement, force] · clop : part du sabot de corne
 */
const SOLS = {
  terre: { poids: [72, 0.03, 0.6], dur: [], mat: [430, 0.8, 0.026, 1], frotte: [1900, 0.05, 0.16], grains: [38, 900, 4200, 0.0005, 0.002, 0.12, 0.3], clop: 0.28 },
  sable: { poids: [60, 0.03, 0.3], dur: [], mat: [520, 0.5, 0.045, 0.7], frotte: [2700, 0.11, 0.3], grains: [150, 2600, 8000, 0.0002, 0.0007, 0.2, 0.1], clop: 0.04 },
  pierre: { poids: [105, 0.014, 0.35], dur: [[760, 0.006, 0.5], [1480, 0.004, 0.42], [2550, 0.0028, 0.28]], mat: [1150, 0.7, 0.012, 0.9], frotte: [3100, 0.045, 0.1], grains: [9, 1800, 6000, 0.0004, 0.0015, 0.1, 0.16], clop: 1 },
  terrasse: { poids: [92, 0.022, 0.6], dur: [[340, 0.012, 0.45], [690, 0.007, 0.3]], mat: [760, 0.7, 0.018, 0.9], frotte: [2500, 0.06, 0.2], grains: [26, 1500, 5200, 0.0004, 0.0016, 0.13, 0.26], clop: 0.8 },
  tuile: { poids: [120, 0.012, 0.25], dur: [[610, 0.016, 0.6], [1130, 0.014, 0.5], [1890, 0.01, 0.4], [2960, 0.006, 0.2]], mat: [1400, 0.8, 0.01, 0.7], frotte: [3300, 0.05, 0.14], grains: [12, 1600, 4800, 0.001, 0.005, 0.14, 0.24], clop: 0.9 },
  bois: { poids: [98, 0.035, 0.6], dur: [[172, 0.035, 0.7], [318, 0.024, 0.55], [545, 0.014, 0.35], [910, 0.008, 0.2]], mat: [620, 0.7, 0.016, 0.7], frotte: [1700, 0.05, 0.1], grains: [0], clop: 0.8 },
  herbe: { poids: [66, 0.03, 0.4], dur: [], mat: [380, 0.7, 0.03, 0.7], frotte: [3600, 0.09, 0.32], grains: [58, 1900, 7200, 0.0003, 0.0011, 0.17, 0.24], clop: 0.12 },
  sel: { poids: [84, 0.022, 0.4], dur: [], mat: [900, 0.7, 0.018, 0.6], frotte: [4200, 0.05, 0.12], grains: [85, 1500, 6500, 0.0005, 0.002, 0.13, 0.55], clop: 0.25 },
  neige: { poids: [70, 0.03, 0.22], dur: [], mat: [420, 0.6, 0.05, 0.45], frotte: [1700, 0.12, 0.2], grains: [260, 600, 3000, 0.0006, 0.0018, 0.23, 0.22], clop: 0.03 },
  tapis: { poids: [80, 0.03, 0.8], dur: [], mat: [260, 0.6, 0.03, 0.8], frotte: [900, 0.08, 0.16], grains: [0], clop: 0.1 },
  eau: { poids: [70, 0.03, 0.4], dur: [], mat: [600, 0.6, 0.05, 0.6], frotte: [1500, 0.12, 0.3], grains: [46, 420, 1900, 0.004, 0.012, 0.3, 0.3], clop: 0 },
};
export const NOMS_SOLS = Object.keys(SOLS);

/** Un appui : `force` 0..1, `t` instant dans le signal. */
function appui(s, sr, al, S, t, force, ton = 1) {
  const [pf, pt, pg] = S.poids, [mf, mq, mt, mg] = S.mat, [ff, ft, fg] = S.frotte;
  frapper(s, sr, t, pf * ton, pt, pg * force, 0.5, 0.002);
  for (const [f, tau, g] of S.dur) frapper(s, sr, t + al() * 0.0008, f * ton * entre(al, 0.96, 1.04), tau, g * force * entre(al, 0.6, 1));
  ajouter(s, modeler(filtrer(souffle(sr, mt * 7, al), sr, 'bande', mf * ton, mq), sr, chute(0.0012, mt)), sr, t, mg * force * 1.6);
  ajouter(s, modeler(filtrer(souffle(sr, ft * 5, al), sr, 'bande', ff * entre(al, 0.85, 1.15), 0.8), sr, chute(ft * 0.4, ft)), sr, t + 0.004, fg * force * 1.3);
}

/**
 * Un pas. `chausse` : cuir (babouche, semelle souple), nu, botte.
 * Le talon se pose, la semelle se déroule, la pointe pousse ; en courant, tout se resserre.
 */
export function pas(sr, v, { sol = 'terre', chausse = 'cuir', course = false }) {
  const S = SOLS[sol] || SOLS.terre, al = hasard(v * 97 + sol.length * 13 + (course ? 5 : 0) + chausse.length), s = vide(sr, 0.5), nu = chausse === 'nu', ton = (chausse === 'botte' ? 0.86 : nu ? 1.12 : 1) * entre(al, 0.94, 1.06);
  const K = nu ? { ...S, dur: S.dur.map(([f, t, g]) => [f * 0.8, t, g * 0.25]), mat: [S.mat[0] * 0.8, S.mat[1], S.mat[2], S.mat[3] * 0.8] } : S;
  const ecart = course ? entre(al, 0.028, 0.045) : entre(al, 0.085, 0.12);
  appui(s, sr, al, K, 0.002, course ? 1 : 0.85, ton); appui(s, sr, al, K, 0.002 + ecart, course ? 0.6 : 0.42, ton * 1.15);
  if (chausse === 'cuir' && S.clop > 0.2) ajouter(s, modeler(filtrer(souffle(sr, 0.03, al), sr, 'bande', 1700, 1.4), sr, chute(0.0006, 0.005)), sr, 0.002 + ecart * 1.6, 0.35);    // la semelle claque sous le talon
  const [n, a, b, c, d, e, g] = S.grains; if (n) semer(s, sr, al, { n: course ? Math.round(n * 1.4) : n, t: 0.004, d: e * (course ? 0.8 : 1.15), p: 1.3, f: [a, b], tau: [c, d], g });
  return finir(s, sr, 0.8, 0.05);
}

/** Un sabot de Barq. `v` : 4 pieds × 3 prises ; chaque pied a sa corne. `course` : l'élan creuse le sol. */
export function sabot(sr, v, { sol = 'terre', course = false }) {
  const S = SOLS[sol] || SOLS.terre, pied = v % 4, al = hasard(v * 131 + sol.length * 17 + (course ? 3 : 0) + 7), s = vide(sr, 0.6), corne = [1, 1.09, 0.94, 1.04][pied] * entre(al, 0.97, 1.03), lourd = pied < 2 ? 1 : 0.88;
  frapper(s, sr, 0.002, 56 * corne, 0.05 + (S.clop < 0.3 ? 0.02 : 0), (S.clop > 0.7 ? 0.45 : 0.95) * lourd, 0.8, 0.003);
  frapper(s, sr, 0.003, 118 * corne, 0.024, 0.5 * lourd, 0.4, 0.002);
  appui(s, sr, al, S, 0.002, 1, 0.82 * corne);
  // La corne : deux bords qui touchent l'un après l'autre
  for (const [t, g] of [[0, 1], [entre(al, 0.007, 0.016), 0.55]]) for (const [f, tau, k] of [[520, 0.012, 1], [1010, 0.008, 0.6], [1690, 0.005, 0.35]]) frapper(s, sr, 0.002 + t, f * corne * entre(al, 0.97, 1.03), tau, k * g * S.clop * 0.75);
  if (sol === 'pierre') for (const f of [2710, 3980, 5350]) frapper(s, sr, 0.002, f * corne, 0.02, 0.09);                                                                          // le fer
  const [n, a, b, c, d, e, g] = S.grains; if (n) semer(s, sr, al, { n: Math.round(n * (course ? 2.2 : 1.3)), t: 0.006, d: e * (course ? 1.9 : 1.3), p: 1.5, f: [a * 0.8, b], tau: [c, d * 1.3], g: g * (course ? 1.25 : 1) });
  if (course && S.clop < 0.5) ajouter(s, modeler(filtrer(souffle(sr, 0.26, al), sr, 'bande', S.mat[0] * 2, 0.6), sr, (t) => Math.min(1, t / 0.03) * Math.exp(-t / 0.05)), sr, 0.035, 0.4);   // la terre arrachée
  return finir(s, sr, 0.85, 0.08);
}

/** Graviers lancés par le galop : ils retombent, rebondissent, roulent. */
export function gravier(sr, v) {
  const s = vide(sr, 0.9), al = hasard(v * 53 + 11), n = 7 + Math.floor(al() * 9);
  for (let k = 0; k < n; k++) { let t = entre(al, 0.03, 0.45), g = entre(al, 0.2, 1), saut = entre(al, 0.05, 0.13); const f = entre(al, 1100, 3600), tau = entre(al, 0.0012, 0.004); for (let r = 0; r < 4 && t < 0.8; r++) { frapper(s, sr, t, f * entre(al, 0.92, 1.08), tau, g, 0, 0.0002); t += saut; saut *= 0.55; g *= 0.45; } }
  semer(s, sr, al, { n: 40, d: 0.4, p: 0.9, f: [2200, 7000], tau: [0.0003, 0.001], g: 0.16 });
  return finir(s, sr, 0.6, 0.1);
}

/** Tout le corps retombe : le sol, puis les genoux et l'étoffe. */
export function reception(sr, v, { sol = 'terre' }) {
  const al = hasard(v * 71 + 29), s = vide(sr, 0.7);
  ajouter(s, pas(sr, v, { sol, course: true }), sr, 0, 1); ajouter(s, pas(sr, v + 3, { sol, course: true }), sr, entre(al, 0.02, 0.05), 0.8); frapper(s, sr, 0.004, 62, 0.055, 0.9, 0.7, 0.004);
  ajouter(s, modeler(filtrer(souffle(sr, 0.3, al), sr, 'bande', 900, 0.7), sr, (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.07)), sr, 0.05, 0.3);
  return finir(s, sr, 0.85, 0.1);
}

/** Eau traversée ou versée : une masse qui s'ouvre, puis des gouttes, chacune une petite bulle qui chante en montant. */
export function eclabousser(sr, v, { verse = false } = {}) {
  const s = vide(sr, verse ? 1.6 : 1.1), al = hasard(v * 61 + 5);
  ajouter(s, modeler(filtrer(souffle(sr, 0.7, al), sr, 'bande', (u) => 700 + 1500 * u, 0.6), sr, (t) => Math.min(1, t / 0.02) * Math.exp(-t / 0.12)), sr, 0, verse ? 0.35 : 1);
  bulles(s, sr, al, verse ? 90 : 42, 0.02, verse ? 1.4 : 0.85, 0.3); return finir(s, sr, 0.8, 0.1);
}
export function bulles(s, sr, al, n, t0, d, g) {
  for (let k = 0; k < n; k++) { const f = 380 * Math.pow(9, al() * al()), tau = 5.5 / f + 0.003, o = Math.floor((t0 + al() * d) * sr), m = Math.min(s.length - o, Math.floor(tau * 6 * sr)), h = g * (0.2 + 0.8 * al() ** 2); let ph = 0; for (let i = 0; i < m; i++) { const u = i / sr; ph += 6.2832 * f * (1 + u / tau * 0.1) / sr; s[o + i] += Math.sin(ph) * h * Math.min(1, u / 0.0008) * Math.exp(-u / tau); } }
}
