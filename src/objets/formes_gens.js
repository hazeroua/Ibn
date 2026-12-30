/** Les objets qui appartiennent à quelqu'un : lanterne, gourde, lettre, dirhams, clé, chapelet, cavalier d'échecs, sardine. */
import { fbm } from '../coeur/hasard.js';
import { lisse, meler, ton } from '../monde/damas/mailleur.js';
import { MAT as m } from '../monde/decors/etabli.js';
import { FER, LAITON, CORDE, cercle } from './formes_sac.js';

const PI = Math.PI;
/** Hauteur de la mèche et de l'anneau de la lanterne, au-dessus de son pied. */
export const LANTERNE = { meche: 0.066, anneau: 0.232 };

/** Lampe à huile dans sa cage de laiton : pied, six montants, coiffe percée, anneau. */
export function lanterne(A) {
  const vieux = (k = 1) => (x, y, z, u = 0) => meler(ton(LAITON, k * (0.7 + 0.35 * fbm(x * 50 + 3, z * 50 + y * 40, 3) + 0.1)), 0x2f3a2c, 0.5 * lisse(0.12, 0.45, fbm(x * 34, z * 34 + y * 30, 3))), bosse = (a, v) => 1 - 0.05 * Math.exp(-(((a - 2) / 0.35) ** 2)) * Math.sin(v * PI);
  A.matiere(m.metal); A.tour(0, 0, 0, [[0.001, 0.004], [0.04, 0.003], [0.05, 0], [0.053, 0.004], [0.05, 0.01], [0.045, 0.014], [0.046, 0.02], [0.043, 0.023], [0.001, 0.021]], 36, vieux(), { sub: 2, relief: bosse });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a), t = i === 2 ? 0.004 : 0; A.tube([[c * 0.044, 0.018, s * 0.044, 0.0022], [c * (0.047 - t), 0.05, s * (0.047 - t), 0.0017], [c * (0.0475 - t), 0.09, s * (0.0475 - t), 0.0017], [c * 0.045, 0.142, s * 0.045, 0.0022]], 7, vieux(0.85), { sub: 3 }); }
  for (const y of [0.052, 0.112]) A.tube(cercle(36, (a) => [Math.cos(a) * 0.048, y + 0.001 * Math.sin(a * 2), Math.sin(a) * 0.048, 0.0014]), 6, vieux(0.8));
  // Coiffe : un cône à gradins, percé d'yeux par où sort la chaleur
  A.tour(0, 0, 0, [[0.043, 0.138], [0.053, 0.14], [0.054, 0.145], [0.046, 0.152], [0.036, 0.168], [0.026, 0.18], [0.021, 0.183], [0.0205, 0.192], [0.014, 0.2], [0.006, 0.206], [0.0045, 0.212], [0.001, 0.213]], 36, (x, y, z, u, v) => { const t = u * 12, trou = Math.hypot((t - Math.round(t)) * 1.1, (y - 0.161) / 0.006 * 0.32) < 0.24 ? 0.03 : 1; return ton(vieux()(x, y, z), trou * (1 - 0.65 * lisse(0.17, 0.2, y))); }, { sub: 3, relief: bosse });
  A.tube(cercle(26, (a) => [Math.cos(a) * 0.0165, 0.2275 + Math.sin(a) * 0.0165, 0.002 * Math.sin(a * 2), 0.0021]), 8, vieux(1.1));
  // Dedans, la vraie lampe : une coupe de terre, son bec, la mèche noircie
  A.matiere(m.terre); A.tour(0, 0.022, 0, [[0.001, 0.001], [0.018, 0], [0.026, 0.01], [0.027, 0.018], [0.0235, 0.022], [0.021, 0.018], [0.001, 0.015]], 24, (x, y, z) => ton(0x8a5638, 0.6 + 0.3 * fbm(x * 80, z * 80, 2) + (y > 0.017 ? -0.25 : 0.1)), { sub: 2 });
  A.matiere(m.ivoire).tour(0, 0.037, 0, [[0.0215, 0], [0.001, 0.0005]], 20, 0x5a430e); A.matiere(m.laine).tube([[0.004, 0.036, 0, 0.0026], [0.002, 0.052, 0, 0.0024], [0, 0.066, 0, 0.0017]], 7, (x, y) => meler(0x8a7a58, 0x0b0908, lisse(0.045, 0.058, y)), { sub: 2 });
}

/** Une calebasse vernie par les mains, courroie de cuir, entailles comptées. */
export function gourde(A) {
  A.poser(0, 0.052, 0.03, 0, PI / 2 - 0.12, 0); A.matiere(m.pierre_lisse); const g = 5;
  A.tour(0, -0.09, 0, [[0.001, 0], [0.022, 0.001], [0.046, 0.016], [0.054, 0.045], [0.047, 0.076], [0.028, 0.098], [0.0215, 0.11], [0.026, 0.126], [0.029, 0.14], [0.0235, 0.158], [0.0135, 0.17], [0.0115, 0.182], [0.013, 0.185], [0.009, 0.186]], 40, (x, y, z, u, v) => { const a = u * PI * 2, entaille = y > 0.03 && y < 0.068 && Math.abs(((y - 0.03) % 0.0096) - 0.0048) < 0.0032 && Math.abs(((a * 26) / PI) % 1 - 0.5) < 0.16 && a > 1.2 && a < 4.6 ? 0.28 : 1; return ton(meler(meler(0x8a5520, 0xb07a34, 0.5 + 0.9 * fbm(x * 26 + g, z * 26 + y * 18, 3)), 0x3a2010, 0.6 * lisse(0.25, 0.6, fbm(x * 60, z * 60 + y * 50 + 4, 3))), entaille); }, { sub: 3, relief: (a, v) => 1 + 0.03 * Math.sin(a + 1) + 0.012 * Math.sin(a * 3) });
  A.matiere(m.bois).tour(0, 0.094, 0, [[0.0085, 0], [0.0092, 0.008], [0.0125, 0.011], [0.0115, 0.02], [0.001, 0.0215]], 16, 0x5a3d22, { sub: 2 });
  A.matiere(m.cuir); for (const y of [0.018, 0.0225]) A.tube(cercle(26, (a) => [Math.cos(a) * 0.0232, y + 0.001 * Math.sin(a * 3), Math.sin(a) * 0.0232, 0.0026]), 7, 0x3f2818); A.fin();
  A.tube([[0.021, 0.05, 0.05, 0.0028], [0.055, 0.035, 0.055, 0.0028], [0.085, 0.004, 0.03, 0.0028], [0.095, 0.003, -0.03, 0.0028], [0.07, 0.003, -0.085, 0.0028], [0.02, 0.003, -0.1, 0.0028], [-0.04, 0.003, -0.092, 0.0028], [-0.07, 0.004, -0.04, 0.0028], [-0.045, 0.03, 0.035, 0.0028], [-0.02, 0.05, 0.05, 0.0028]], 7, 0x4a2f1c, { sub: 5 });
}

/** Lettre pliée en trois, papier de chiffon, cachet de cire brisé. L'encre transparaît ; rien n'est lisible. */
export function lettre(A) {
  A.matiere(m.laine); const papier = (x, z, k = 1) => ton(meler(0xb9a67c, 0x7a6038, 0.55 * Math.max(0, fbm(x * 24 + 2, z * 24, 3)) + 0.5 * lisse(0.038, 0.047, Math.abs(z))), k * (0.86 + 0.2 * fbm(x * 90, z * 90, 2)));
  const encre = (x, z) => (Math.abs(((z + 0.05) % 0.0085) - 0.004) < 0.0011 && fbm(x * 190, Math.floor((z + 0.05) / 0.0085) * 7.1, 2) > -0.08 && Math.abs(x) < 0.056 ? 0.86 : 1);
  const pli = [[0.0008, 1], [0.0042, -1], [0.0078, 1]];
  pli.forEach(([y0, s], k) => A.nappe(24, 14, (u, v) => { const x = (u - 0.5) * 0.142, w = (v - 0.5) * 0.094 * (k === 2 ? 0.93 : 1), leve = k === 2 ? 0.024 * lisse(0.45, 1, v) ** 1.6 * (0.8 + 0.3 * u) : 0.003 * lisse(0.8, 1, u) * k; return [x + 0.0014 * Math.sin(k * 2 + v * 7), y0 + leve + 0.0013 * fbm(x * 26, w * 26 + k * 9, 2), w + k * 0.0012]; }, (x, y, z) => papier(x, z, encre(x, z) * (k === 1 ? 0.8 : 1)), { envers: true }));
  A.nappe(10, 6, (u, v) => { const a = (v - 0.5) * PI; return [(u - 0.5) * 0.14, 0.0045 + 0.0036 * Math.sin(a), -0.047 - 0.0026 * Math.cos(a)]; }, (x, y, z) => papier(x, 0.03, 0.85));
  A.matiere(m.ivoire); for (const [x, z, s] of [[-0.004, 0.037, 1], [0.0105, 0.041, -1]]) A.nappe(18, 6, (u, v) => { const a = -u * PI * 2, r = 0.0125 * v * (1 + 0.12 * Math.sin(a * 3 + s) + 0.07 * Math.sin(a * 7)), X = Math.cos(a) * r; return [x + (s * X > 0.004 ? s * 0.004 : X), (s > 0 ? 0.0225 : 0.0105) + 0.0036 * Math.sqrt(Math.max(0, 1 - v ** 4)) - 0.0012 * Math.exp(-((v / 0.6) ** 2)), z + Math.sin(a) * r]; }, (x, y, z) => ton(0x5a1410, 0.8 + 0.5 * fbm(x * 200, z * 200, 2)), { fermeU: true, envers: true });
}

/** Dirham carré des Almohades, que frappaient encore les Hafsides [H]. Le relief évoque la frappe sans imiter d'écriture. */
export function dirham(A, { graine = 1 } = {}) {
  const c = 0.019, g = graine * 7.7, rogne = graine % 3 === 1; A.matiere(m.metal);
  A.boite(0, 0, 0, c, 0.0011, c * (0.96 + 0.05 * Math.sin(g)), (x, y, z) => { const b = Math.max(Math.abs(x), Math.abs(z)), cadre = Math.abs(b - 0.0056) < 0.0003 ? 0.35 : 1, trame = b < 0.0049 ? 0.62 + 0.75 * lisse(-0.05, 0.12, fbm(x * 900 + g, z * 520, 2)) : 1; return ton(meler(0xb8b2a4, 0x4a463e, 0.45 * Math.max(0, fbm(x * 260 + g, z * 260, 3)) + 0.1), cadre * trame); }, { k: 0.00045, n: 22, deformer: (x, y, z) => { const r = rogne && x > 0.004 && z > 0.002 ? 0.0011 : 0, b = Math.max(Math.abs(x), Math.abs(z)), f = b < 0.0049 ? 0.00016 * fbm(x * 900 + g, z * 520, 2) : Math.abs(b - 0.0056) < 0.0003 ? 0.00012 : 0; return [x - r + 0.0002 * Math.sin(z * 700 + g), y + Math.sign(y) * f + 0.0002 * Math.sin(x * 160 + g), z + 0.0002 * Math.sin(x * 600)]; } });
}

/** Clé de fer forgé : anneau aplati, tige, deux dents inégales ; un reste de cire. */
export function cle(A) {
  A.matiere(m.metal); const rouille = (x, y, z) => meler(ton(FER, 0.8 + 0.4 * fbm(x * 70, z * 70, 2)), 0x5a2c16, 0.75 * lisse(0.02, 0.4, fbm(x * 90 + 5, z * 90 + y * 40, 3)));
  A.tube(cercle(26, (a) => [-0.055 + Math.cos(a) * 0.0175, 0.0042, Math.sin(a) * 0.0145, 0.0034 + 0.0008 * Math.cos(a)]), 9, rouille); A.tube([[-0.038, 0.0045, 0, 0.0052], [-0.032, 0.0045, 0, 0.0036], [-0.028, 0.0045, 0, 0.0048], [-0.024, 0.0045, 0, 0.0034], [0.02, 0.0046, 0.0005, 0.0032], [0.05, 0.0044, 0, 0.0034], [0.056, 0.0044, 0, 0.0022]], 10, rouille, { sub: 2 });
  for (const [x, l, h] of [[0.034, 0.021, 0.0062], [0.046, 0.016, 0.0056]]) { A.boite(x, 0.0018, l / 2 + 0.001, 0.0068, h * 0.85, l, rouille, { k: 0.001, n: 3 }); A.boite(x + 0.0035, 0.0018, l, 0.0075, h * 0.85, 0.005, rouille, { k: 0.001 }); }
  A.matiere(m.ivoire).masse(0.0405, 0.0022, 0.011, 0.0022, 0.0016, 0.0036, 0xc9a85a, { n: 10, bosse: 0.3 });
  A.matiere(m.laine).tube([[-0.07, 0.007, 0.002, 0.0011], [-0.088, 0.003, 0.012, 0.0011], [-0.098, 0.0015, -0.004, 0.0011], [-0.085, 0.0015, -0.016, 0.0011], [-0.071, 0.006, -0.003, 0.0011]], 5, 0x7a2f22, { sub: 5, corde: 220 });
}

/** Chapelet de bois d'olivier, posé en boucle, un grain plus clair que les autres. */
export function chapelet(A) {
  const n = 33, P = (t) => { const a = t * PI * 2; return [Math.cos(a) * 0.058 * (1 + 0.16 * Math.sin(a * 2 + 0.6)) + 0.008 * Math.sin(a * 3), Math.sin(a) * 0.041 * (1 + 0.14 * Math.cos(a * 3))]; };
  A.matiere(m.laine).tube(cercle(66, (a, t) => { const [x, z] = P(t); return [x, 0.0042, z, 0.0008]; }), 4, 0x4a3320);
  A.matiere(m.bois); for (let k = 0; k < n; k++) { const [x, z] = P((k + 0.5) / n); A.masse(x, 0, z, 0.0044, 0.0043, 0.0044, k === 21 ? 0xa8814a : ton(0x5a321a, 0.75 + 0.5 * A.r()), { n: 12, bosse: 0.03 }); }
  const [x, z] = P(0); A.tour(x + 0.012, 0, z, [[0.0045, 0], [0.005, 0.0045], [0.0045, 0.009], [0.001, 0.0092]], 12, 0x4a2814, { sub: 2 }); A.tube([[x, 0.0045, z, 0.0008], [x + 0.012, 0.0045, z, 0.0008], [x + 0.03, 0.002, z + 0.004, 0.0009]], 4, 0x3c4a3a);
  A.matiere(m.laine); for (let k = 0; k < 16; k++) A.tube([[x + 0.029, 0.0026, z + 0.004, 0.0007], [x + 0.042, 0.0022 + A.r(0, 0.002), z + 0.004 + A.r(-0.006, 0.006), 0.0007], [x + 0.056 + A.r(-0.004, 0.003), 0.0008, z + 0.006 + A.r(-0.011, 0.011), 0.0005]], 3, ton(0x3c4a3a, 0.8 + 0.4 * A.r()), { sub: 2 });
}

/** Cavalier du chatrandj, sans figure : un fût tourné et son bec oblique, comme les pièces de l'époque [H]. */
export function echec(A) {
  const ivoire = (x, y, z) => ton(meler(0xd8c49c, 0x6a4a28, 0.55 * lisse(0.1, 0.5, fbm(x * 130, y * 60 + z * 130, 3)) + 0.3 * lisse(0.006, 0, y)), 0.92 + 0.12 * fbm(x * 400, z * 400 + y * 200, 2)); A.matiere(m.ivoire);
  A.tour(0, 0, 0, [[0.001, 0.0006], [0.0125, 0], [0.0145, 0.0022], [0.0142, 0.0055], [0.0118, 0.0075], [0.0122, 0.0095], [0.0108, 0.0125], [0.0098, 0.022], [0.0106, 0.0285], [0.0098, 0.034], [0.006, 0.0385], [0.0005, 0.04]], 36, ivoire, { sub: 3 });
  A.nappe(18, 12, (u, v) => { const a = -u * PI * 2, k = Math.sqrt(Math.max(0, 1 - v ** 3)); return [Math.cos(a) * 0.0048 * k, 0.0285 + v * 0.0105 + Math.sin(a) * 0.0055 * k, 0.004 + v * 0.0125]; }, ivoire, { fermeU: true });
  A.matiere(m.cuir); for (const y of [0.0165, 0.0195]) A.tube(cercle(30, (a) => [Math.cos(a) * 0.0102, y, Math.sin(a) * 0.0102, 0.00035]), 4, 0x3a2414);
}

/** Une sardine salée : ventre d'argent, dos bleu nuit, un œil qui juge. */
export function sardine(A) {
  const L = 0.135, P = [[0, 0.0035, 0.003], [0.06, 0.0085, 0.0058], [0.16, 0.0122, 0.0078], [0.32, 0.0145, 0.0088], [0.5, 0.0142, 0.0084], [0.7, 0.0102, 0.006], [0.86, 0.0052, 0.0032], [0.93, 0.0038, 0.0018], [1, 0.004, 0.0012]], lire = (v, k) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < v) i++; const t = (v - P[i][0]) / (P[i + 1][0] - P[i][0]), s = t * t * (3 - 2 * t); return P[i][k] + (P[i + 1][k] - P[i][k]) * s; }, arc = (v) => 0.007 * Math.sin(v * PI);
  A.matiere(m.ivoire); A.nappe(26, 44, (u, v) => { const a = -u * PI * 2, h = lire(v, 1), e = lire(v, 2); return [(v - 0.5) * L, 0.0082 + Math.sin(a) * e, Math.cos(a) * h + arc(v)]; }, (x, y, z, u, v) => { const t = (arc(v) - z) / lire(v, 1), ec = v > 0.2 && v < 0.9 ? 0.82 + 0.3 * Math.abs(Math.sin(v * 118 + (Math.round(t * 7) % 2) * 1.57) * Math.cos(t * 22)) : 1, points = v > 0.24 && v < 0.62 && Math.abs(t + 0.32) < 0.09 && Math.sin(v * 74) > 0.55 ? 0.3 : 1, ouie = Math.abs(v - 0.2 - 0.025 * (1 - t * t)) < 0.007 ? 0.35 : 1; return ton(meler(meler(0xc9c4b4, 0x8a8f90, lisse(0.3, -0.1, t)), 0x1c2c3a, lisse(-0.2, -0.55, t)), ec * points * ouie); }, { fermeU: true });
  const nageoire = (pts, c = 0x5a5a50) => A.nappe(8, 6, (u, v) => { const q = (i, k) => pts[i][k], x = (q(0, 0) + (q(1, 0) - q(0, 0)) * u) * (1 - v) + (q(2, 0) + (q(3, 0) - q(2, 0)) * u) * v, z = (q(0, 1) + (q(1, 1) - q(0, 1)) * u) * (1 - v) + (q(2, 1) + (q(3, 1) - q(2, 1)) * u) * v; return [x, 0.0075 - 0.005 * v + 0.0009 * Math.sin(u * 25), z]; }, (x, y, z, u) => ton(c, 0.75 + 0.45 * Math.abs(Math.sin(u * 25))), { envers: true });
  nageoire([[0.063, -0.003], [0.067, 0.001], [0.094, -0.019], [0.077, 0.0]]); nageoire([[0.063, 0.003], [0.067, 0], [0.092, 0.018], [0.077, 0.001]]); nageoire([[-0.008, -0.0075], [0.012, -0.0065], [0.003, -0.0165], [0.014, -0.0125]]); nageoire([[-0.02, 0.021], [-0.006, 0.0205], [-0.008, 0.027], [0, 0.0255]]);
  for (const s of [1, -1]) { A.masse(-0.0545, 0.0082 + s * 0.0062 - 0.0016, 0.0005, 0.0029, 0.0016, 0.0029, 0xc9b468, { n: 14, bosse: 0 }); A.masse(-0.0545, 0.0082 + s * 0.0076 - 0.0011, 0.0005, 0.0015, 0.0011, 0.0015, 0x060505, { n: 12, bosse: 0 }); }
  A.matiere(m.sable); for (let k = 0; k < 14; k++) A.masse(A.r(-0.05, 0.05), A.r(0.011, 0.0155), A.r(-0.004, 0.008), 0.0009, 0.0008, 0.0009, 0xe8e2d4, { n: 5, bosse: 0.3 });
}
export { CORDE };
