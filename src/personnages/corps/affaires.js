// Les affaires de tous les jours, cousues dans la géométrie de celui qui les porte : aucun appel de dessin de plus.
// À la ceinture et à l'épaule : besace, bourse, couteau, gourde, torchon. En main : canne, couffin, livre. Sur soi : ballot, fagot, tapis, bébé, panier et cruche.
// Ce qui se pose quand on prie ou qu'on s'assied suit trois os (charge, portee, pendant et outil) que humain.js replie.
import { MATIERES, eclat, niveau, nuance, plein, virer } from './batisseur.js';
import { laize, onde } from './pieces.js';
import { PAUME, D, phalange } from './squelette.js';
import { section } from './vetements.js';
import { PIECE } from './etoffes.js';
import { adoucir, hasard } from './maths.js';

const CORDE = '#7a6440', ALFA = '#a08a56', TERRE = '#9c6b48', BOIS = '#5a4029';
const TAILLE = ['bassin', 0.6, 'ventre', 0.4], HABIT = [PIECE.robe, PIECE.gilet];
/** Pose à la ceinture, sur l'habit fini : { milieu, distance à l'étoffe } de chaque affaire. */
const PENDUS = { besace: (t, o) => [[(o.cote ?? 1) * auTour(t, 0.96, Math.PI / 2, 0.028)[0], 0.875, 0.012], 0.039], bourse: (t, o) => [auTour(t, 1.0, 0.62 * (o.cote ?? 1), 0.03), 0.025], couteau: (t, o) => [auTour(t, 1.03, 1.05 * 1.06 * (o.cote ?? 1), 0.03), 0.018], gourde: (t) => [auTour(t, 0.965, 2.35, 0.055), 0.05] };
const pendre = (nom, faire) => (b, t, o, detail) => { const [c, e] = PENDUS[nom](t, o); b.accrocher(c, e, HABIT, () => faire(b, t, o, detail)); };

/** Point de la ceinture à l'angle a (0 devant, positif à gauche), écarté de e. */
function auTour(t, y, a, e) { const s = section(t, y), G = t.gilet ? 0.018 : 0, z = Math.cos(a); return [Math.sin(a) * (s.rx + e + G), y, z * ((z > 0 ? s.av : s.ar) + e + G)]; }

/** Sangle en travers du buste, posée sur le corps tel qu'il est : gros, maigre ou bossu. m : hanche où pend le sac. */
export function sangle(b, t, couleur, m, detail, large = 0.014) {
  const n = niveau(detail, 6, 12, 22), P = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 * Math.PI, devant = Math.cos(u - Math.PI / 2), h = (1 - Math.cos(u)) / 2; // u = 0 à la hanche, pi à l'épaule opposée
    const y = 0.99 + 0.462 * h, x = m * (0.172 - 0.247 * h ** 0.9), s = section(t, Math.min(1.44, y)), q = Math.min(0.96, Math.abs(x) / (s.rx * (y < 1.1 ? 1 : 1) + 0.012)), z = Math.sqrt(1 - q * q) * ((devant > 0 ? s.av : s.ar) + 0.014) * Math.tanh(devant * 4);
    P.push([x * (y < 1.15 ? Math.max(1, (s.rx / 0.165)) : 1), y + 0.012 * Math.max(0, h - 0.92) * 12, z, large, 0, y > 1.2 ? 'torse' : TAILLE]);
  }
  b.ruban(P, couleur, 'torse', { sub: 1, galbe: 0.003, nuancer: (i, j, p, k) => eclat(k, 0.85 + 0.15 * Math.sin(p[1] * 60)) });
}
/** Besace de laine tissée : le sac pend à la hanche, gonflé d'on ne sait quoi, rabat rayé et franges. */
function besace(b, t, o, detail) {
  const m = o.cote ?? 1, x = auTour(t, 0.96, Math.PI / 2, 0.028)[0], N = { n: niveau(detail, 6, 10, 16), m: niveau(detail, 3, 4, 6) }, tisser = (i, j, p, c) => { if (o.bande && Math.sin(p[1] * 230) > 0.55) virer(c, o.bande, 0.75); eclat(c, 0.74 + 0.3 * Math.min(1, Math.max(0, (p[1] - 0.8) / 0.16)) + 0.05 * Math.sin(p[2] * 90)); };
  b.matiere = MATIERES.laine;
  b.coussin([m * x, 0.875, 0.012], 0.07, 0.2, 0.225, o.couleur, TAILLE, { ...N, eff: 0.86, carre: 3, nuancer: tisser });
  b.coussin([m * (x + 0.024), 0.925, 0.012], 0.034, 0.105, 0.232, nuance(o.couleur, '#d8cbb0', 0.12), TAILLE, { ...N, eff: 0.94, carre: 3.4, nuancer: tisser });
  if (detail > 1) for (let k = 0; k < 7; k++) { const z = 0.012 + (k - 3) * 0.031; b.tige([m * (x + 0.036), 0.874, z], [m * (x + 0.038), 0.846 - 0.006 * (k % 2), z + 0.003], 0.0035, 0.002, o.bande || o.couleur, TAILLE, 4); }
}
function bourse(b, t, o, detail) {
  const p = auTour(t, 1.0, 0.62 * (o.cote ?? 1), 0.03), n = niveau(detail, 5, 7, 11), k = niveau(detail, 3, 4, 7);
  b.matiere = MATIERES.cuir; b.boule(p, 0.032, 0.041, 0.024, o.couleur, TAILLE, n, k, (i, j, q, c) => eclat(c, 0.8 + 0.25 * Math.max(0, (q[1] - p[1] + 0.03) / 0.06)));
  b.boule([p[0], p[1] + 0.045, p[2] - 0.002], 0.021, 0.013, 0.015, nuance(o.couleur, '#1d1410', 0.2), TAILLE, n, 3);
  if (detail > 1) b.meche([[p[0] - 0.01, p[1] + 0.036, p[2] + 0.014, 0.0028], [p[0] + 0.004, p[1] + 0.012, p[2] + 0.027, 0.0026], [p[0] - 0.002, p[1] - 0.02, p[2] + 0.027, 0.0018]], { n: 4, sub: 1, couleur: CORDE, os: TAILLE });
}
function couteau(b, t, o, detail) {
  const a = 1.05 * (o.cote ?? 1), h = auTour(t, 1.1, a, 0.024), m = auTour(t, 1.03, a * 1.06, 0.03), f = auTour(t, 0.93, a * 1.14, 0.03), N = { n: niveau(detail, 4, 5, 8), sub: 1, os: TAILLE, bouts: true };
  b.matiere = MATIERES.cuir; b.meche([[...m, 0.0135], [...f, 0.007]], { ...N, couleur: o.couleur, aplat: 0.6 });
  b.matiere = MATIERES.bois; b.meche([[...m, 0.0095], [(h[0] + m[0]) / 2, (h[1] + m[1]) / 2 + 0.01, (h[2] + m[2]) / 2 + 0.004, 0.0105], [h[0], h[1] + 0.01, h[2] + 0.004, 0.0125]], { ...N, couleur: '#8d7a58' });
}
/** Calebasse séchée, bouchée d'un tampon de feuilles, pendue par une corde sur les reins. */
function gourde(b, t, o, detail) {
  const p = auTour(t, 0.965, 2.35, 0.055), n = niveau(detail, 5, 8, 13), k = niveau(detail, 3, 5, 8); b.matiere = MATIERES.bois;
  b.boule(p, 0.05, 0.053, 0.048, o.couleur, TAILLE, n, k, (i, j, q, c) => eclat(c, 0.85 + 0.12 * Math.sin(q[0] * 130) * Math.sin(q[1] * 70)));
  b.boule([p[0], p[1] + 0.066, p[2]], 0.027, 0.033, 0.026, o.couleur, TAILLE, n, k); b.tige([p[0], p[1] + 0.09, p[2]], [p[0], p[1] + 0.113, p[2]], 0.009, 0.007, BOIS, TAILLE, 5);
}
/** Linge jeté sur l'épaule : froncé en haut, il s'ouvre en plis devant et derrière, et suit la poitrine. */
function torchon(b, t, o, detail) {
  const s = o.cote ?? 1, g = t.carrure, S = (y, z) => { const q = section(t, y); return (z > 0 ? q.av : -q.ar) + Math.sign(z) * 0.018; }, x = s * 0.096 * g, os = ['torse', 0.9, 'bras' + (s > 0 ? 'G' : 'D'), 0.1]; b.matiere = MATIERES.laine;
  const v = 0.03 * Math.sin((t.graine || 0) * 2.1), P = [[x + s * 0.016, 1.17 + v, S(1.17 + v, 1), 0.066, 0, 0, 'torse'], [x + s * 0.008, 1.28, S(1.28, 1), 0.056, 0, 0, 'torse'], [x, 1.385, S(1.385, 1) - 0.01, 0.045, 0, 0, os], [x, 1.45, 0.03, 0.037, -0.004 * s, 0, os], [x, 1.464, -0.022, 0.036, -0.004 * s, 0, os], [x, 1.42, -0.082, 0.042, 0, 0, os], [x + s * 0.004, 1.3, S(1.3, -1), 0.056, 0, 0, 'torse'], [x + s * 0.014, 1.19 - v, S(1.19 - v, -1), 0.066, 0, 0, 'torse']];
  // Le tissu épouse le buste au lieu de rester à plat devant lui
  const mouler = (p) => { if (p[1] > 1.36) { if (p[1] < 1.45) { const q = section(t, p[1]), f = 0.017 * (1 - 0.4 * adoucir(1.4, 1.45, p[1])), R = Math.hypot(p[0] / (q.rx + f), p[2] / ((p[2] > 0 ? q.av : q.ar) + f)) || 1; if (R < 1) { p[0] /= R; p[2] /= R; } } return p; } const q = section(t, p[1]), k = Math.min(0.94, Math.abs(p[0]) / (q.rx + 0.016)), z = Math.sqrt(1 - k * k) * ((p[2] > 0 ? q.av : q.ar) + 0.016); p[2] += (Math.sign(p[2]) * z - p[2]) * Math.min(1, (1.36 - p[1]) / 0.06); return p; };
  const plis = detail ? { creux: 0.014, n: 2.6, g: t.graine || 1 } : null; let nu, nv; const mesurer = () => { nu = niveau(detail, 7, 10, 20); nv = niveau(detail, 2, 5, 10); }; if (detail > 1) plein(mesurer); else mesurer();
  laize(b, P, nu, nv, o.couleur, { galbe: 0.004, plis, mouler, nuancer: (i, j, p, c) => { if (i === 0 || i === nu) virer(c, '#4a3b2c', 0.35); if (plis) virer(c, '#120d11', 0.12 - 0.12 * onde(plis, (i / nu) * 7, (2 * j) / nv - 1)); } });
}

/** Bâton de marche : branche écorcée, un peu tordue, lustrée là où la main l'a tenue. */
function canne(b, t, o, detail) {
  const [x, y, z] = PAUME, L = [], r = hasard(o.graine + 1), haut = o.sorte === 0 ? 0.42 : 0.1, w = 0.008 * (r() - 0.5); b.matiere = MATIERES.bois;
  for (const [h, e, k] of [[-0.93, 0.0085, 0], [-0.6, 0.0105, 1], [-0.25, 0.0125, -1], [0, 0.0128, 0], [haut * 0.6, 0.013, 0.5], [haut, 0.0145, 0]]) L.push([x + k * w * 1.4, y + h, z + k * (0.006 + w), e]);
  if (o.sorte === 2) L.push([x, y + haut + 0.022, z + 0.03, 0.0135], [x, y + haut + 0.012, z + 0.072, 0.0115]); // crosse
  b.meche(L, { n: niveau(detail, 4, 6, 9), sub: detail > 1 ? 2 : 1, couleur: o.sorte === 1 ? '#6d4f33' : '#806444', os: 'outil', bouts: true, nuancer: (u, a, p, c) => { eclat(c, 0.86 + 0.16 * Math.sin(p[1] * 34 + a)); if (p[1] < y - 0.86) virer(c, '#3a2c20', 0.5); } });
}
/** Couffin d'alfa au bout du bras : tresse, anses de corde, et ce qu'on rapporte du marché. */
function couffin(b, t, o, detail) {
  const [hx, hy, hz] = phalange(5), r = hasard(o.graine + 3), os = 'pendant', y0 = hy - 0.2, X = hx + 0.015, n = niveau(detail, 7, 11, 18); b.matiere = MATIERES.laine;
  const forme = [[-0.2, 0.05], [-0.195, 0.095], [-0.12, 0.128], [-0.04, 0.14], [0, 0.142]];
  b.fuseau(forme.map(([h, q]) => ({ c: [X, y0 + h, hz], rx: q * 0.68, av: q * 1.12 })), { n, couleur: (i) => (i === 2 && o.sorte ? nuance(ALFA, o.bande, 0.55) : ALFA), os, haut: false, bas: true, nuancer: (q, a, p, c) => eclat(c, 0.82 + 0.16 * Math.sin(p[1] * 520) * Math.sin(a * 26)) });
  b.fuseau([{ c: [X, y0 - 0.012, hz], rx: 0.088, av: 0.146 }, { c: [X, y0 - 0.02, hz], rx: 0.08, av: 0.135 }], { n, couleur: '#4a3a26', os, haut: false, bas: true }); // le fond, dans l'ombre
  if (detail) for (const s of [-1, 1]) b.meche([[X + s * 0.07, y0 - 0.01, hz - 0.06, 0.0055], [X + s * 0.04, y0 + 0.1, hz - 0.035, 0.005], [hx + s * 0.006, hy - 0.004, hz, 0.0055], [X + s * 0.04, y0 + 0.1, hz + 0.035, 0.005], [X + s * 0.07, y0 - 0.01, hz + 0.06, 0.0055]], { n: niveau(detail, 3, 4, 6), sub: detail > 1 ? 3 : 1, couleur: CORDE, os });
  const pose = [[-0.05, 0.02], [0.0, -0.02], [0.055, 0.015], [-0.085, -0.02], [0.09, -0.015], [0.02, 0.035]], N = [niveau(detail, 4, 6, 10), niveau(detail, 3, 4, 7)];
  if (o.sorte === 0) for (const [z, x] of pose) b.boule([X + x, y0 + 0.008 + 0.02 * r(), hz + z], 0.034, 0.033, 0.034, r() < 0.8 ? '#b5702c' : '#8f8a3a', os, ...N); // oranges amères, citrons
  else if (o.sorte === 1) for (const [z, x] of pose.slice(0, 3)) b.boule([X + x * 0.6, y0 + 0.012 + 0.012 * r(), hz + z * 1.3], 0.062, 0.022, 0.062, '#a9824e', os, ...N, (i, j, p, c) => eclat(c, 0.88 + 0.16 * Math.sin(p[0] * 120) * Math.sin(p[2] * 110))); // pains ronds
  else for (let k = 0; k < (detail > 1 ? 9 : 5); k++) { const z = (k / 8 - 0.5) * 0.19, x = (r() - 0.5) * 0.08; b.meche([[X + x, y0 - 0.01, hz + z, 0.007], [X + x * 1.3, y0 + 0.06, hz + z * 1.15, 0.016], [X + x * 1.9, y0 + 0.1 + 0.05 * r(), hz + z * 1.45, 0.004]], { n: 5, sub: 1, couleur: ['#56682f', '#6b7a3c', '#48592c'][k % 3], os, aplat: 0.45, bouts: true }); } // herbes et poireaux
}
/** Un livre serré contre les côtes, tranche de papier vers l'avant, rabat de cuir. */
function livre(b, t, o, detail) {
  const s = section(t, 1.17), x = s.rx + 0.034, y = 1.185, z = 0.06, os = ['torse', 0.55, 'ventre', 0.45], N = { n: niveau(detail, 8, 8, 12), m: 3, carre: 9 }; b.matiere = MATIERES.cuir;
  b.coussin([x, y, z], 0.036, 0.215, 0.152, ['#5a2a24', '#3a2a1c', '#2f3d38'][o.sorte], os, { ...N, nuancer: (i, j, p, c) => eclat(c, 0.86 + 0.12 * Math.sin(p[1] * 80) * Math.sin(p[2] * 90)) });
  b.matiere = MATIERES.laine; b.boite([x, y, z + 0.0745], 0.025, 0.2, 0.008, '#b3a68a', os);
  if (detail > 1) { b.matiere = MATIERES.metal; b.boule([x + 0.019, y, z], 0.0025, 0.02, 0.016, '#8a6b35', os, 8, 3); }
}
/** Baluchon de toile noué sur les reins, tenu par une corde qui passe sur les deux épaules. */
function ballot(b, t, o, detail) {
  const g = t.carrure, z = -0.13 * g - 0.115, r = hasard(o.graine + 5), P = [r() * 6, r() * 6], n = niveau(detail, 8, 12, 20), m = niveau(detail, 4, 6, 11); b.matiere = MATIERES.laine;
  b.boule([0.01, 1.2, z], 0.185, 0.165, 0.128, o.couleur, 'charge', n, m, (i, j, p, c) => { const u = Math.sin(p[0] * 34 + P[0] + 2 * Math.sin(p[1] * 17)) * Math.sin(p[1] * 29 + P[1]); eclat(c, 0.84 + 0.17 * u); if (o.sorte && Math.sin(p[0] * 95) > 0.6) virer(c, o.bande, 0.55); virer(c, '#8a7356', 0.18); });
  for (const s of [-1, 1]) b.boule([0.01 + s * 0.05, 1.365, z + 0.02], 0.06, 0.036, 0.038, nuance(o.couleur, '#1d1410', 0.14), 'charge', niveau(detail, 5, 6, 10), 4); // les cornes du nœud
  if (detail) sangles(b, t, z);
}
/** Deux cordes : des épaules à la charge. */
function sangles(b, t, z) { const g = t.carrure; for (const s of [-1, 1]) b.meche([[s * 0.1 * g, 1.17, section(t, 1.17).av + 0.012, 0.0075, 'torse'], [s * 0.1 * g, 1.36, section(t, 1.36).av + 0.01, 0.0075, 'torse'], [s * 0.098 * g, 1.452, 0.02, 0.0075, 'torse'], [s * 0.095 * g, 1.44, -0.07, 0.0075, 'torse'], [s * 0.09 * g, 1.33, z + 0.02, 0.0075, 'charge']], { n: 5, sub: 2, couleur: CORDE, bouts: true }); }
/** Fagot en travers du dos : branches d'olivier de toutes grosseurs, liées deux fois. */
function fagot(b, t, o, detail) {
  const z = -0.13 * t.carrure - 0.1, r = hasard(o.graine + 7), nb = niveau(detail, 7, 13, 24); b.matiere = MATIERES.bois;
  for (let k = 0; k < nb; k++) {
    const a = k * 2.4, q = 0.09 * Math.sqrt((k + 0.5) / nb), y = 1.2 + q * Math.sin(a) * 1.15, d = z + q * Math.cos(a), l = 0.33 + 0.11 * r(), e = 0.008 + 0.009 * r(), i = 0.05 * (r() - 0.5), c = ['#5d4a36', '#6d5a44', '#4a3a2c', '#7a6850'][k % 4];
    b.meche([[-l, y - i + 0.03 * (r() - 0.5), d + 0.02 * (r() - 0.5), e * 0.8], [0, y + 0.01 * (r() - 0.5), d, e], [l * (0.9 + 0.2 * r()), y + i + 0.03 * (r() - 0.5), d + 0.02 * (r() - 0.5), e * 0.55]], { n: niveau(detail, 3, 4, 5), sub: 1, couleur: c, os: 'charge', bouts: true });
  }
  b.matiere = MATIERES.laine; if (detail) { for (const s of [-1, 1]) b.rouleau([s * 0.15, 1.2, z], 0.105, 0.105, 0.007, CORDE, 'charge', { n: 10, m: 3, iz: Math.PI / 2 }); sangles(b, t, z); }
}
/** Tapis roulé sur l'épaule droite, d'avant en arrière. */
function tapis(b, t, o, detail) {
  const x = -0.15 * t.carrure, y = 1.545, n = niveau(detail, 7, 10, 16), l = 0.5, p = 0.1; b.matiere = MATIERES.laine;
  const A = [-l, -l * 0.93, -l * 0.5, -0.1, 0.12, l * 0.5, l * 0.86, l * 0.92];
  b.fuseau(A.map((z) => ({ c: [x - 0.01, y + p * z * 0.6 - 0.1 * z * z, z], rx: 0.068, av: 0.064 })), { n, axe: 'z', couleur: (i) => (i === 0 || i === 6 ? '#b0a488' : i === 1 || i === 5 ? o.bande : o.couleur), os: 'charge', bas: true, haut: true, nuancer: (q, a, w, c) => eclat(c, 0.82 + 0.16 * Math.sin(w[2] * 260) + 0.08 * Math.sin(a * 5)) });
  if (detail > 1) for (const z of [-0.26, 0.28]) b.rouleau([x - 0.01, y + p * z * 0.6 - 0.1 * z * z, z], 0.071, 0.067, 0.005, CORDE, 'charge', { n: 12, m: 3, ix: Math.PI / 2 });
}
/** L'enfant de l'année, endormi dans le dos de sa mère, serré dans un drap noué devant. */
function bebe(b, t, o, detail) {
  const z = -0.125 * t.carrure - 0.055, n = niveau(detail, 7, 11, 18), m = niveau(detail, 4, 6, 10), drap = nuance(o.couleur, '#cbc2ae', 0.25); b.matiere = MATIERES.laine;
  b.boule([0, 1.185, z], 0.135, 0.165, 0.105, drap, 'torse', n, m, (i, j, p, c) => { eclat(c, 0.86 + 0.15 * Math.sin(p[0] * 26 + p[1] * 40)); if (o.sorte && Math.sin(p[1] * 120 + p[0] * 30) > 0.7) virer(c, o.bande, 0.6); });
  // La tête, couchée sur le côté : bonnet de laine, joue contre le dos
  b.matiere = MATIERES.peau; b.boule([0.028, 1.392, z - 0.012], 0.056, 0.06, 0.06, t.peau, 'torse', n, m); b.boule([0.078, 1.385, z - 0.018], 0.011, 0.013, 0.012, t.peau, 'torse', 6, 4);
  b.matiere = MATIERES.laine; b.boule([0.014, 1.408, z - 0.022], 0.0625, 0.0625, 0.062, o.bande, 'torse', n, m, (i, j, p, c) => eclat(c, 0.85 + 0.13 * Math.sin(p[1] * 300)));
  // Le drap passe sous les bras et se noue sur la poitrine
  for (const s of [-1, 1]) b.ruban([[s * 0.1, 1.2, z - 0.02, 0.06, 0, 'torse'], [s * (section(t, 1.22).rx + 0.016), 1.24, -0.03, 0.05, 0, 'torse'], [s * 0.1, 1.29, section(t, 1.29).av + 0.012, 0.035, 0, 'torse'], [s * 0.012, 1.315, section(t, 1.31).av + 0.024, 0.018, 0, 'torse']], drap, 'torse', { sub: niveau(detail, 1, 1, 3), galbe: 0.006, nuancer: (i, j, p, c) => eclat(c, 0.9 + 0.12 * Math.sin(p[1] * 130)) });
  b.boule([0, 1.312, section(t, 1.31).av + 0.03], 0.024, 0.02, 0.016, drap, 'torse', 7, 5);
}
/** Hauteur du sommet de ce que l'on a sur la tête. */
const sommet = (t) => 1.765 + (t.coiffe?.type === 'voile' ? 0.012 : t.coiffe?.type === 'foulard' ? 0.008 : 0.004);
function coussinet(b, y, detail) { b.matiere = MATIERES.laine; b.rouleau([0, y, -0.012], 0.055, 0.055, 0.017, '#7b6a58', 'portee', { n: niveau(detail, 7, 9, 16), m: niveau(detail, 3, 4, 6), bosse: 0.14 }); }
/** Large panier plat sur la tête, une main au bord : linge à étendre, pains à cuire ou figues. */
function panierTete(b, t, o, detail) {
  const y = sommet(t), n = niveau(detail, 9, 14, 24), r = hasard(o.graine + 9), c = [0, y + 0.03, -0.012]; coussinet(b, y + 0.008, detail);
  b.fuseau([[0, 0.13], [0.012, 0.2], [0.05, 0.232], [0.062, 0.236]].map(([h, q]) => ({ c: [c[0], c[1] + h, c[2]], rx: q, av: q })), { n, couleur: (i) => (i === 1 ? nuance(ALFA, o.bande, 0.45) : ALFA), os: 'portee', bas: true, haut: false, nuancer: (q, a, p, k) => eclat(k, 0.84 + 0.14 * Math.sin(a * 40) * Math.sin(p[1] * 420)) });
  b.fuseau([{ c: [c[0], c[1] + 0.034, c[2]], rx: 0.212, av: 0.212 }, { c: [c[0], c[1] + 0.036, c[2]], rx: 0.1, av: 0.1 }], { n, couleur: '#5a4830', os: 'portee', bas: false, haut: true });
  if (o.sorte === 0) for (let k = 0; k < 4; k++) { const a = k * 1.7 + r(); b.boule([Math.sin(a) * 0.09, c[1] + 0.05 + 0.02 * (k % 2), c[2] + Math.cos(a) * 0.09], 0.11, 0.045, 0.09, ['#b9ae97', '#a39578', o.couleur, '#c2b89f'][k], 'portee', niveau(detail, 6, 8, 14), niveau(detail, 3, 4, 7), (i, j, p, q) => eclat(q, 0.84 + 0.16 * Math.sin(p[0] * 55 + p[2] * 70))); }
  else for (let k = 0; k < (detail > 1 ? 9 : 6); k++) { const a = k * 2.4, q = 0.155 * Math.sqrt((k + 0.4) / 9), pain = o.sorte === 1; b.boule([Math.sin(a) * q, c[1] + 0.048 + 0.012 * r(), c[2] + Math.cos(a) * q], pain ? 0.064 : 0.036, pain ? 0.02 : 0.032, pain ? 0.064 : 0.036, pain ? '#a9824e' : ['#4a3340', '#5d4a3a', '#6b6a3a'][k % 3], 'portee', niveau(detail, 5, 7, 12), niveau(detail, 3, 4, 6)); }
}
function crucheTete(b, t, o, detail) {
  const y = sommet(t), n = niveau(detail, 8, 12, 22); coussinet(b, y + 0.008, detail); b.matiere = MATIERES.bois;
  const c = nuance(TERRE, o.sorte ? '#b59a78' : '#7a4a32', 0.4);
  b.fuseau([[0.02, 0.055], [0.06, 0.1], [0.13, 0.128], [0.2, 0.112], [0.25, 0.06], [0.285, 0.042], [0.32, 0.05], [0.328, 0.056]].map(([h, q]) => ({ c: [0, y + h, -0.012], rx: q, av: q })), { n, couleur: (i) => (i === 3 && o.sorte === 2 ? '#4a2c20' : c), os: 'portee', bas: true, haut: true, sub: detail > 1 ? 2 : 1, nuancer: (q, a, p, k) => { eclat(k, 0.88 + 0.1 * Math.sin(p[1] * 210) + 0.05 * Math.sin(a * 3)); if (p[1] > y + 0.322) virer(k, '#1d1410', 0.7); } });
  if (detail) for (const s of [-1, 1]) b.meche([[s * 0.044, y + 0.292, -0.012, 0.009], [s * 0.1, y + 0.285, -0.012, 0.0095], [s * 0.108, y + 0.21, -0.012, 0.01]], { n: niveau(detail, 4, 5, 8), sub: detail > 1 ? 3 : 1, couleur: c, os: 'portee' });
}

export const AFFAIRES = { besace(b, t, o, detail) { b.matiere = MATIERES.laine; sangle(b, t, nuance(o.couleur, '#2b2826', 0.25), o.cote ?? 1, detail); pendre('besace', besace)(b, t, o, detail); }, bourse: pendre('bourse', bourse), couteau: pendre('couteau', couteau), gourde: pendre('gourde', gourde), torchon, canne, couffin, livre, ballot, fagot, tapis, bebe, panier_tete: panierTete, cruche_tete: crucheTete };
