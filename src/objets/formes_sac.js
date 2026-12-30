/**
 * Les petits objets du sac, à leur taille réelle, posés à plat sur y = 0. Chaque fonction reçoit l'établi.
 * Rien n'est parfaitement droit ni parfaitement rond : ce sont des choses dont on se sert.
 */
import { fbm } from '../coeur/hasard.js';
import { lisse, meler, ton } from '../monde/damas/mailleur.js';
import { MAT as m } from '../monde/decors/etabli.js';

const PI = Math.PI, CUIR = 0x5a3a24, FER = 0x4a443e, LAITON = 0x9a7336, CORDE = 0xa08254;
const cercle = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * PI * 2, i / n));

/** Une figue mûre, couchée sur le flanc ; mordue, on voit sa chair. */
export function figue(A, { mordue = false } = {}) {
  const chair = [0.33, 0.055, 0.035], P = [[0.001, 0], [0.012, 0.001], [0.021, 0.009], [0.0235, 0.019], [0.02, 0.031], [0.011, 0.042], [0.0055, 0.05], [0.0038, 0.056], [0.0045, 0.0595], [0.0005, 0.0605]], g = A.r(0, 40);
  A.poser(0, 0.0215, -0.02, 0, PI / 2 - 0.16, A.r(-0.3, 0.3)); A.matiere(m.pierre_lisse);
  // La morsure : le fruit rentre, et la chair rouge apparaît avec ses graines
  const croc = (a, v) => (mordue ? Math.exp(-((((a - 4.3) / 0.62) ** 2 + ((v - 0.36) / 0.17) ** 2) ** 2)) : 0);
  A.tour(0, 0, 0, P, mordue ? 48 : 26, (x, y, z, u, v) => { if (croc(u * PI * 2, v) > 0.3) return Math.sin(u * 190) * Math.sin(v * 150) > 0.45 ? [0.5, 0.33, 0.14] : ton(chair, 0.75 + 0.9 * Math.max(0, fbm(x * 700, z * 700 + y * 500, 2))); const c = meler(meler(0x2c1626, 0x4a2438, 0.5 + 0.5 * Math.sin(u * 44 + g)), 0x6d7a3c, lisse(0.028, 0.055, y + 0.008 * fbm(u * 6 + g, 3))); return ton(c, 0.75 + 0.45 * fbm(x * 90 + g, z * 90 + y * 60, 3) + 0.12); }, { sub: mordue ? 5 : 3, relief: (a, v) => 1 - croc(a, v) * (0.42 + 0.05 * Math.sin(a * 17)) + 0.035 * Math.sin(a * 11 + g) * Math.sin(v * PI) + 0.07 * Math.sin(a + g) });
  A.fin();
}

/** Fiole de verre trouble, aux deux tiers pleine, bouchée d'un chiffon. */
export function huile(A) {
  A.matiere(m.ivoire); const P = [[0.001, 0.002], [0.018, 0], [0.026, 0.006], [0.029, 0.022], [0.026, 0.04], [0.014, 0.053], [0.0095, 0.062], [0.0095, 0.078], [0.013, 0.0815], [0.0125, 0.085], [0.008, 0.085]];
  A.tour(0, 0, 0, P, 28, (x, y, z, u) => (y < 0.036 + 0.002 * Math.sin(u * 6.28) ? ton(0x8a6a16, 0.75 + 0.4 * lisse(0, 0.036, y)) : ton(0x5c6a4a, 0.9 + 0.3 * lisse(0.04, 0.085, y))), { sub: 3, relief: (a) => 1 + 0.02 * Math.sin(a * 2 + 1) });
  A.matiere(m.laine).masse(0, 0.08, 0, 0.0095, 0.013, 0.009, 0x9c8a68, { n: 24, bosse: 0.22 });
  A.matiere(m.laine).tube(cercle(14, (a) => [Math.cos(a) * 0.011, 0.066 + 0.0015 * Math.sin(a * 2), Math.sin(a) * 0.011, 0.0017]), 6, CORDE, { corde: 160 });
  A.tube([[0.011, 0.066, 0, 0.0014], [0.022, 0.058, 0.006, 0.0014], [0.031, 0.035, 0.012, 0.0013], [0.036, 0.004, 0.022, 0.0013], [0.052, 0.002, 0.03, 0.001]], 5, CORDE, { sub: 3, corde: 160 });
}

/** La corde lovée, serrée au milieu par ses derniers tours. */
export function corde(A) {
  A.matiere(m.laine); const T = [], tours = 7, n = 26, r = 0.0052, g = A.r(0, 9);
  for (let i = 0; i <= tours * n; i++) { const a = (i / n) * PI * 2, t = i / n, k = 1 + 0.05 * Math.sin(t * 2.3 + g) + 0.04 * Math.sin(a * 2 + t); T.push([Math.cos(a) * (0.088 - 0.011 * (t % 3)) * k, r + 0.0062 * Math.floor(t / 1.6) + 0.004 * Math.max(0, Math.sin(a * 3 + t * 1.7)), Math.sin(a) * (0.066 - 0.009 * (t % 3)) * k, r]); }
  T.push([0.11, r, 0.035, r], [0.135, r, 0.07, r], [0.128, r, 0.105, r]); A.tube(T, 7, (x, y, z, u, v) => ton(CORDE, 0.72 + 0.4 * fbm(v * 160, u * 3, 2) + 0.15), { corde: 90 });
  const S = []; for (let i = 0; i <= 5 * 10; i++) { const a = (i / 10) * PI * 2; S.push([0.074 + 0.021 * Math.cos(a), 0.017 + 0.0185 * Math.sin(a), -0.016 + i * 0.00068, 0.0046]); } A.tube(S, 7, ton(CORDE, 0.85), { corde: 90 });
  for (let k = 0; k < 7; k++) A.tube([[0.128, r, 0.103, 0.0011], [0.128 + A.r(-0.012, 0.012), r + A.r(-0.002, 0.006), 0.118, 0.0009], [0.128 + A.r(-0.02, 0.02), 0.002, 0.128 + A.r(-0.004, 0.006), 0.0005]], 4, ton(CORDE, 1.1), { sub: 2 });
}

/** Encrier de terre vernissée, calame de roseau en travers, une goutte séchée. */
export function calame(A) {
  A.matiere(m.pierre_lisse); const P = [[0.001, 0.002], [0.027, 0], [0.031, 0.006], [0.032, 0.02], [0.028, 0.03], [0.017, 0.034], [0.0145, 0.038], [0.0165, 0.041], [0.0145, 0.0415], [0.0105, 0.037], [0.0095, 0.03], [0.0005, 0.028]];
  A.tour(-0.035, 0, 0.012, P, 30, (x, y, z, u, v) => (v > 0.8 ? [0.006, 0.005, 0.006] : meler(0x2f5a58, 0x7a5c3a, lisse(0.014, 0.004, y + 0.006 * fbm(u * 9, 2)))), { sub: 3 });
  A.matiere(m.cuir).masse(-0.012, 0.0365, 0.017, 0.004, 0.0042, 0.003, 0x0b0908, { n: 8 });
  // Le roseau : nœuds, fibres, bec taillé en biais et noirci
  A.poser(0.03, 0.0052, -0.004, 0.62, 0, 0.02); A.matiere(m.bois);
  A.tube([[-0.095, 0, 0, 0.0043], [-0.06, 0, 0, 0.0044], [-0.055, 0, 0, 0.0052], [-0.05, 0, 0, 0.0044], [0.02, 0.0004, 0, 0.0045], [0.024, 0.0004, 0, 0.0053], [0.029, 0.0004, 0, 0.0045], [0.078, 0, 0, 0.0043]], 10, (x, y, z, u, v) => ton(0x9c7a42, 0.8 + 0.3 * fbm(x * 40, u * 14, 2)), { sub: 2 });
  A.nappe(8, 8, (u, v) => { const x = 0.078 + v * 0.026, r = 0.0043 * (1 - 0.72 * v), a = u * PI + PI; return [x, Math.sin(a) * r * (1 - v * 0.5), Math.cos(a) * r]; }, (x) => meler(0x9c7a42, 0x0d0a09, lisse(0.086, 0.096, x)));
  A.tube([[-0.03, 0.0046, 0, 0.0004], [-0.022, 0.0047, 0.001, 0.0006]], 4, 0x2a1c10); A.fin();
}

/** Un licol de cuir : deux brins, l'anneau de fer, une boucle, et la coupure franche. */
export function licol(A) {
  A.matiere(m.cuir); const l = 0.017, sangle = (pts, vrille = 0, bout = false) => { // lanière plate le long de points [x, y, z]
    const L = pts.length - 1, lire = (v, k) => { const s = Math.min(L - 1e-4, v * L), i = Math.floor(s), t = s - i, q = (j) => pts[Math.max(0, Math.min(L, j))][k], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d))); };
    for (const e of [1, -1]) A.nappe(6, 40, (u, v) => { const x = lire(v, 0), y = lire(v, 1), z = lire(v, 2), dx = lire(Math.min(1, v + 0.01), 0) - lire(Math.max(0, v - 0.01), 0), dz = lire(Math.min(1, v + 0.01), 2) - lire(Math.max(0, v - 0.01), 2), n = Math.hypot(dx, dz) || 1, w = (u - 0.5) * l * (1 + 0.05 * Math.sin(v * 31)), t = vrille * Math.sin(v * PI); const biais = bout ? Math.max(0, v - 0.97) * 0.5 * (u - 0.2) : 0; return [x - (dz / n) * w + (dx / n) * biais, y + e * 0.0016 * (1 - Math.abs(2 * u - 1) ** 6) + t * w, z + (dx / n) * w + (dz / n) * biais]; }, (x, y, z, u, v) => { const couture = Math.abs(Math.abs(u - 0.5) - 0.36) < 0.05 && Math.sin(v * 300) > 0 ? 1.9 : 1, coupe = bout && v > 0.985 ? 2.6 : 1; return ton(CUIR, (0.7 + 0.35 * fbm(v * 30, u * 4, 3) + 0.15) * couture * coupe * (Math.abs(u - 0.5) > 0.44 ? 0.6 : 1)); }, { envers: e < 0 });
  };
  sangle([[-0.012, 0.006, 0], [-0.045, 0.005, 0.012], [-0.085, 0.004, 0.004], [-0.115, 0.014, -0.022], [-0.095, 0.021, -0.05], [-0.055, 0.007, -0.052], [-0.03, 0.004, -0.044]], 0.5);
  sangle([[0.012, 0.006, 0], [0.05, 0.004, -0.008], [0.09, 0.009, 0.004], [0.128, 0.004, 0.028]], 0.35, true); sangle([[0.0, 0.006, 0.013], [0.008, 0.012, 0.045], [-0.002, 0.004, 0.075]], 0.4, true);
  A.matiere(m.metal).tube(cercle(26, (a) => [Math.cos(a) * 0.017, 0.0085 + 0.002 * Math.sin(a), Math.sin(a) * 0.017, 0.0028]), 9, (x, y, z, u, v) => ton(FER, 0.8 + 0.5 * fbm(v * 20, u * 3, 2)));
  A.tube([[-0.076, 0.0065, -0.013, 0.0017], [-0.076, 0.0085, 0.019, 0.0017], [-0.058, 0.0085, 0.022, 0.0017], [-0.055, 0.0085, -0.007, 0.0017], [-0.076, 0.0065, -0.013, 0.0017]], 7, ton(LAITON, 0.8), { sub: 3 }); A.tube([[-0.076, 0.0095, 0.004, 0.0014], [-0.052, 0.0105, 0.007, 0.001]], 6, ton(LAITON, 0.9));
  A.matiere(m.poil); for (let k = 0; k < 3; k++) A.tube([[-0.06 + k * 0.004, 0.01, 0.01, 0.0003], [-0.05, 0.02 + k * 0.003, 0.03, 0.0002], [-0.026 + k * 0.009, 0.004, 0.052, 0.0001]], 3, 0xe4dccb, { sub: 4 });
}

/** Un dé d'os, jauni, arêtes polies par les doigts. */
export function de(A) {
  const c = 0.0155, os = (x, y, z) => ton(0xcbb68c, 0.82 + 0.3 * fbm(x * 260, z * 260 + y * 300, 3)); A.matiere(m.ivoire); A.poser(0, 0, 0, 0, 0, 0).boite(0, 0, 0, c, c, c, os, { k: 0.0026, n: 3 });
  const points = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
  const face = (n, place) => { for (const [a, b] of points[n]) { const [x, y, z] = place(a * 0.0041, b * 0.0041); A.matiere(m.cuir).masse(x, y, z, 0.00125, 0.00125, 0.00125, 0x14100d, { n: 8, bosse: 0 }); } }, h = c / 2, e = h - 0.00085;
  face(6, (a, b) => [a, h + e - 0.00125, b]); face(1, (a, b) => [a, -0.0007, b]); face(2, (a, b) => [a, h + b - 0.00125, e]); face(5, (a, b) => [a, h + b - 0.00125, -e]); face(3, (a, b) => [e, h + a - 0.00125, b]); face(4, (a, b) => [-e, h + a - 0.00125, b]); A.fin();
}

/** Un chiffon noué, entrouvert sur une poignée de cendre et de charbon. */
export function cendre(A) {
  A.matiere(m.laine); const g = 7.3, R = 0.062;
  A.nappe(44, 16, (u, v) => { const a = -u * PI * 2, carre = 1 + 0.2 * Math.abs(Math.sin(a * 2)), pli = Math.sin(a * 9 + g) * 0.5 + Math.sin(a * 5 + 1) * 0.5, r = R * carre * (0.12 + v * 0.95 - 0.2 * v * v * v) * (1 + 0.07 * pli * v), y = 0.002 + 0.04 * lisse(0.35, 0.8, v) - 0.027 * lisse(0.8, 1, v) * (1 + 0.5 * pli); return [Math.cos(a) * r, y + 0.005 * pli * v, Math.sin(a) * r]; }, (x, y, z, u, v) => meler(ton(0x7d6f5c, 0.75 + 0.35 * fbm(x * 70, z * 70, 3) + 0.1), 0x2c2826, 0.65 * lisse(0.62, 0.2, v) + 0.25 * Math.max(0, fbm(x * 45, z * 45, 2))), { fermeU: true });
  A.matiere(m.sable); A.nappe(26, 8, (u, v) => { const a = -u * PI * 2, r = 0.043 * v; return [Math.cos(a) * r, 0.03 - 0.014 * v * v + 0.005 * fbm(Math.cos(a) * r * 90, Math.sin(a) * r * 90, 3), Math.sin(a) * r]; }, (x, y, z) => ton(0x77716b, 0.55 + 0.7 * Math.max(0, 0.5 + fbm(x * 120, z * 120, 3))), { fermeU: true, envers: true });
  A.matiere(m.roche); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.006 + 0.0034 * k; A.masse(Math.cos(a) * r, 0.024 - r * 0.12, Math.sin(a) * r, A.r(0.003, 0.0065), A.r(0.003, 0.005), A.r(0.003, 0.006), k === 4 ? 0x3a2214 : 0x15120f, { n: 8, bosse: 0.35 }); }
}

/** Le pain rond et plat, piqué, brun par plaques, un morceau arraché. */
export function pain(A) {
  A.matiere(m.sable_humide); const g = 3.1, R = 0.088, bord = (a) => R * (1 + 0.035 * Math.sin(a * 2 + 1) + 0.02 * Math.sin(a * 5)) * (1 - 0.36 * Math.exp(-(((a - 0.7) / 0.27) ** 2)) * (1 + 0.14 * Math.sin(a * 60)));
  const haut = (r, a) => 0.021 * Math.sqrt(Math.max(0, 1 - r ** 5)) * (1 + 0.16 * fbm(Math.cos(a) * r * 3 + g, Math.sin(a) * r * 3, 3)) + 0.004 * lisse(0.86, 0.72, r) * -1 + 0.004;
  const croute = (x, y, z, u, v) => { const a = u * PI * 2, q = fbm(x * 38 + g, z * 38, 4), mie = Math.exp(-(((a - 0.7) / 0.25) ** 2)) * lisse(0.8, 0.95, v); return meler(meler(meler(0xb98a4e, 0x8a5426, lisse(-0.1, 0.35, q)), 0x3a2010, lisse(0.28, 0.6, q)), 0xd8c49a, Math.max(mie, 0.35 * lisse(0.2, 0.5, fbm(x * 14, z * 14 + 9, 2)))); };
  for (const e of [1, -1]) A.nappe(64, 20, (u, v) => { const a0 = u * PI * 2, a = -a0, r = v * bord(a0); let y = 0.014 + e * haut(v, a0) * 0.62; if (e > 0) for (let k = 0; k < 14; k++) { const b = k * 2.4, q = 0.017 * Math.sqrt(k + 0.4), d = Math.hypot(Math.cos(a) * r - Math.cos(b) * q, Math.sin(a) * r - Math.sin(b) * q); y -= 0.0045 * Math.exp(-((d / 0.0042) ** 2)); } return [Math.cos(a) * r, Math.max(0.0005, y), Math.sin(a) * r]; }, croute, { fermeU: true, envers: e > 0 });
  A.matiere(m.sable); for (let k = 0; k < 8; k++) A.masse(0.075 + A.r(-0.01, 0.045), 0.0005, 0.05 + A.r(-0.025, 0.04), A.r(0.0012, 0.003), A.r(0.001, 0.002), A.r(0.0012, 0.003), k % 2 ? 0xc9b084 : 0x8a5a2c, { n: 6, bosse: 0.4 });
}
export { CUIR, FER, LAITON, CORDE, cercle };
