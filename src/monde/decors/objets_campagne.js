/**
 * Ce qui se dresse dans la campagne et au bivouac, et se lit de loin : ossatures de tentes, cordes tendues, épouvantail,
 * fours, roue à eau. Chaque objet : (A, options), base en y = 0. Statut [P].
 */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';

const PI2 = Math.PI * 2, BOIS = 0x5e4a36, CLAIR = 0x7d6648, CORDE = 0x7d6a48, PIERRES = [0x9a8768, 0x8a7a60, 0xa89474, 0x7c6e5a], TERRE = 0x9a7a58;
const perche = (A, a, b, e, c = BOIS) => A.matiere(m.bois).tube([[...a, e], [(a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.02, e * 0.94], [...b, e * 0.78]], A.finesse > 1 ? 4 : 7, ton(c, A.r(0.8, 1.2)));
/** Corde d'un point à l'autre, avec son creux. */
export function fil(A, a, b, creux = 0.15, e = 0.011) { const n = A.finesse > 1 ? 4 : 9; A.matiere(m.cuir).tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - creux * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, A.finesse > 1 ? e * 1.7 : e]; }), A.finesse > 1 ? 3 : 5, CORDE, A.finesse > 1 ? {} : { corde: 12 }); }

/** Tente dépouillée de sa toile : deux fourches, la perche faîtière, les haubans et leurs piquets. penche : la moitié est tombée. */
export function ossature(A, { l = 3.4, h = 2.2, p = 1.5, penche = false } = {}) {
  const L = l / 2, hd = penche ? 0.25 : h;
  for (const [s, H] of [[-1, h], [1, hd]]) if (H > 1) for (const e of [-1, 1]) perche(A, [s * L + A.r(-0.08, 0.08), -0.05, e * 0.55], [s * L, H + 0.16, -e * 0.07], 0.042);
  perche(A, [-L - 0.35, h + 0.05, 0], [L + (penche ? 0.5 : 0.35), penche ? 0.06 : hd + 0.02, penche ? 0.4 : 0], 0.046, CLAIR);
  for (const s of [-1, 1]) for (const e of [-1, 1]) { if (A.r() < 0.22) continue; const x = s * (L + 1.1), z = e * p; perche(A, [x, -0.08, z], [x + s * 0.12, 0.42, z + e * 0.06], 0.026); if (s < 0 || !penche) fil(A, [s * L, (s < 0 ? h : hd) + 0.02, 0], [x, 0.3, z], 0.08); }
}
/** Rang de piquets reliés par une corde à hauteur de poitrail ; un brin a cédé. */
export function corde_tendue(A, { l = 12, n = 4, h = 1.05 } = {}) {
  const trou = Math.floor(A.r(0, n)); let avant = null;
  for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * l, z = A.r(-0.12, 0.12), H = h * A.r(0.86, 1.1), d = A.r(-0.1, 0.1); perche(A, [x, -0.1, z], [x + d, H, z], 0.034); const b = [x + d * 0.8, H * 0.9, z]; if (avant) { if (i - 1 === trou) { fil(A, avant, [avant[0] + 0.7, 0.02, avant[2] + 0.4], -0.1); } else fil(A, avant, b, 0.16); } avant = b; }
}
/** Corde à linge entre deux piquets distants de l. */
export function fil_tendu(A, { l = 6, h = 1.95 } = {}) { fil(A, [-l / 2, h, 0], [l / 2, h, 0], 0.12); }
/** Hampe plantée de travers, calée de pierres, une corde qui pend. L'étoffe est posée à part (vent.js). */
export function hampe(A, { h = 7, cale = true } = {}) {
  A.matiere(m.bois).tube([[0, -0.2, 0, 0.062], [0.06, h * 0.5, 0.02, 0.052], [0, h, 0, 0.034]], A.finesse > 1 ? 5 : 9, ton(CLAIR, 0.85), { sub: 2 }); A.matiere(m.metal).tour(0, h - 0.02, 0, [[0.03, 0], [0.065, 0.09], [0.02, 0.2], [0.05, 0.28], [0, 0.5]], 9, 0x8a6a34);
  if (cale) for (let i = 0; i < 7; i++) { const a = i * 0.9 + A.r(-0.2, 0.2); A.matiere(m.pierre).masse(Math.cos(a) * 0.22, 0.06, Math.sin(a) * 0.22, A.r(0.09, 0.17), A.r(0.07, 0.13), A.r(0.08, 0.14), ton(A.parmi(PIERRES), A.r(0.8, 1.1)), { n: A.finesse > 1 ? 5 : 8, bosse: 0.3 }); }
  fil(A, [0.02, h * 0.86, 0], [0.5, 0.05, 0.35], 0.25);
}
/** Épouvantail : deux perches en croix, une tunique bourrée de paille, une calebasse. Ses manches sont posées à part, au vent. */
export function epouvantail(A) {
  perche(A, [0, -0.15, 0], [0.05, 2.0, 0], 0.04); perche(A, [-0.82, 1.46, 0], [0.84, 1.54, 0.03], 0.028);
  A.matiere(m.laine).tour(0.03, 0.72, 0, [[0.05, 0], [0.24, 0.05], [0.2, 0.4], [0.23, 0.68], [0.13, 0.84], [0.05, 0.88]], 12, (x, y) => ton(0x7d6a4a, 0.75 + 0.35 * y), { sub: 2, relief: (a, v) => 1 + 0.12 * Math.sin(a * 5 + 1) * (1 - v) });
  A.matiere(m.terre).tour(0.05, 1.62, 0, [[0.02, 0], [0.11, 0.06], [0.13, 0.16], [0.08, 0.27], [0.03, 0.32]], 10, 0xa88a50, { sub: 2 }); A.matiere(m.tapis).tour(0.05, 1.82, 0, [[0.3, 0], [0.13, 0.05], [0.1, 0.17], [0, 0.2]], 12, 0xa08850);
}
/** Four à chaux : une tour basse de pierre à demi enterrée dans son talus, la gueule noire, le tas de pierres à cuire. */
export function four_chaux(A, { k = 1.7, h = 2.5 } = {}) {
  const g = A.r(0, 60), loin = A.finesse > 1;
  A.matiere(m.pierre).tour(0, 0, 0, [[k * 1.12, -0.2], [k * 1.08, h * 0.35], [k, h * 0.75], [k * 0.94, h], [k * 0.72, h], [k * 0.66, h * 0.8]], loin ? 12 : 22, (x, y, z, u, v) => meler(ton(0x94836a, 0.72 + 0.4 * fbm(u * 26 + g, y * 4, 2)), 0x1c1714, v > 0.85 ? 0.85 : 0.35 * lisse(h * 0.7, h, y)), { sub: loin ? 1 : 3, relief: (a, v) => 1 + 0.05 * Math.sin(a * 9 + v * 14) + 0.04 * fbm(a * 3 + g, v * 9, 2) });
  A.matiere(m.sable).nappe(12, 1, (u, v) => { const a = u * PI2; return [Math.cos(a) * k * 0.68 * v, h * 0.83, Math.sin(a) * k * 0.68 * v]; }, 0x0c0a09, { envers: true });
  A.matiere(m.terre).nappe(loin ? 10 : 18, 5, (u, v) => { const a = Math.PI * (0.95 + u * 1.1), q = k * (0.9 + 1.5 * v), H = h * 0.8 * (1 - v) ** 1.3 * (0.4 + 0.6 * Math.sin(u * Math.PI)); return [Math.cos(a) * q, H - 0.1, Math.sin(a) * q]; }, (x, y, z) => ton(TERRE, 0.72 + 0.3 * fbm(x + g, z, 3)), { envers: true });
  // La gueule, au ras du sol, et son linteau roussi
  A.matiere(m.laine).nappe(8, 5, (u, v) => { const a = Math.PI / 2 + (0.5 - u) * 0.62; return [Math.cos(a) * k * 1.13, v * 0.85 * Math.sqrt(Math.max(0.05, 1 - (2 * u - 1) ** 2 * 0.7)), Math.sin(a) * k * 1.13]; }, 0x090706, { envers: true }); A.matiere(m.pierre).boite(0, 0.84, k * 1.1, 1.3, 0.22, 0.3, 0x5a4636, { k: 0.05 });
  A.matiere(m.sable).nappe(10, 3, (u, v) => { const a = u * PI2, q = v * 0.8 * (1 + 0.3 * Math.sin(a * 3 + g)); return [Math.cos(a) * q, 0.05 * (1 - v * v), k * 1.1 + 0.75 + Math.sin(a) * q]; }, 0x8d867c, { envers: true });
  for (let i = 0; i < (loin ? 9 : 26); i++) { const a = A.r(0, PI2), q = Math.sqrt(A.r()) * 0.95, t = A.r(0.12, 0.24); A.matiere(m.pierre).masse(k * 1.9 + Math.cos(a) * q, 0.55 * (1 - q) + t * 0.3, 0.6 + Math.sin(a) * q, t * 1.2, t * 0.8, t, ton(0xc0b59c, A.r(0.75, 1.05)), { n: loin ? 5 : 7, bosse: 0.35 }); }
}
/** Meule de gerbes sur son lit de branches, un peu affaissée, sa perche au milieu. */
export function meulon(A, { k = 1.5, h = 2.3 } = {}) {
  // Un corps presque droit, tassé en lits, et un chapeau de paille peignée qui déborde pour chasser la pluie
  const g = A.r(0, 40), loin = A.finesse > 1; A.matiere(m.poil).tour(0, 0, 0, [[k * 0.9, -0.05], [k * 0.97, h * 0.12], [k * 0.93, h * 0.5], [k * 1.08, h * 0.52], [k * 1.02, h * 0.6], [k * 0.52, h * 0.86], [k * 0.13, h], [0, h * 1.03]], loin ? 11 : 24, (x, y, z, u) => ton(0xb89a5c, (y > h * 0.52 ? 0.86 : 0.62) + 0.55 * fbm(u * 70 + g, y * 2, 2) + 0.1 * Math.sin(y * 17 + g)), { sub: loin ? 1 : 2, relief: (a, v) => 1 + 0.03 * Math.sin(a * 2 + g) + 0.07 * fbm(a * 9 + g, v * 14, 2) });
  // Les brins qui dépassent cassent la silhouette
  for (let i = 0, n = loin ? 9 : 46; i < n; i++) { const a = (i / n) * PI2 + A.r(-0.1, 0.1), c = Math.cos(a), s = Math.sin(a), bord = i % 3 !== 0, y = bord ? h * 0.54 : h * A.r(0.1, 0.45), q = k * (bord ? 1.02 : 0.9), l = A.r(0.12, 0.3); A.tube([[c * q, y, s * q, 0.02], [c * (q + l * 0.5), y - l * (bord ? 0.7 : 0.2), s * (q + l * 0.5), 0.004]], 3, ton(0xc4a868, A.r(0.6, 1.15))); }
  perche(A, [0, h * 0.8, 0], [0.12, h + 0.45, 0.05], 0.032);
}

/** Bâti fixe de la roue à eau : puits maçonné, deux piles, l'arbre du manège, l'auge qui reçoit l'eau. Rayon de roue 1,9 m. */
export function noria_bati(A) {
  const loin = A.finesse > 1; A.matiere(m.pierre).tour(0, 0, 0, [[1.95, -0.2], [1.9, 0.35], [1.62, 0.38], [1.55, -0.5]], loin ? 14 : 28, (x, y, z, u) => ton(0x9a8a6c, 0.66 + 0.45 * fbm(u * 30, y * 6, 2)), { sub: 2, relief: (a) => 1 + 0.025 * Math.sin(a * 13) });
  A.matiere(m.oeil).nappe(18, 1, (u, v) => [Math.cos(-u * PI2) * 1.58 * v, 0.02, Math.sin(-u * PI2) * 1.58 * v], 0x0a0d0c, { envers: true });
  for (const s of [-1, 1]) A.matiere(m.pierre).boite(s * 0.95, 0, 0, 0.55, 2.0, 0.8, (x, y, z) => ton(0x988669, 0.7 + 0.4 * fbm(x * 3 + s, y * 3 + z, 2)), { k: 0.07, n: loin ? 1 : 4 });
  // L'auge, haute, puis la goulotte qui verse dans la séguia (vers -x)
  A.matiere(m.bois); A.boite(-1.6, 2.32, 0.95, 2.3, 0.05, 0.42, BOIS); for (const e of [-1, 1]) A.boite(-1.6, 2.32, 0.95 + e * 0.2, 2.3, 0.2, 0.04, ton(BOIS, 1.15)); perche(A, [-2.6, 0, 0.95], [-2.6, 2.32, 0.95], 0.05); perche(A, [-1.3, 0, 1.3], [-1.3, 2.32, 1.1], 0.045);
  // Le manège, côté +x : arbre debout, traverse
  perche(A, [5.2, -0.1, 0], [5.2, 2.7, 0], 0.13); perche(A, [1.2, 2.78, 0], [8.6, 2.74, 0.1], 0.08, CLAIR); perche(A, [8.5, -0.1, 0.1], [8.5, 2.8, 0.1], 0.08); A.matiere(m.terre).nappe(loin ? 14 : 26, 3, (u, v) => { const a = u * PI2, q = 1.7 + v * 2; return [5.2 + Math.cos(a) * q, 0.03 + 0.05 * Math.sin(v * Math.PI) * fbm(a * 3, v * 4, 2), Math.sin(a) * q]; }, (x, y, z) => ton(0x7a6244, 0.75 + 0.35 * fbm(x * 2, z * 2, 3)), {});
}
/** La roue seule, centrée, dans le plan (y, z) : jantes, rayons, chapelet de pots. */
export function noria_roue(A, { R = 1.9, n = 14 } = {}) {
  const e = A.finesse > 1 ? 4 : 6; A.matiere(m.bois);
  for (const x of [-0.24, 0.24]) { A.tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI2; return [x, Math.sin(a) * R, Math.cos(a) * R, 0.05]; }), e, CLAIR); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; A.tube([[x, Math.sin(a) * R, Math.cos(a) * R, 0.036], [x, -Math.sin(a) * R, -Math.cos(a) * R, 0.036]], e, BOIS); } }
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * PI2, y = Math.sin(a) * R, z = Math.cos(a) * R; A.matiere(m.bois).tube([[-0.28, y, z, 0.024], [0.28, y, z, 0.024]], 4, BOIS); A.poser(0, y, z, 0, -a); A.matiere(m.terre).tour(0, -0.18, 0.1, [[0, 0], [0.09, 0.02], [0.13, 0.13], [0.09, 0.26], [0.11, 0.33]], 8, ton(0xa0603a, A.r(0.8, 1.2))); A.fin(); }
  A.matiere(m.bois).tube([[-1.05, 0, 0, 0.09], [2.2, 0, 0, 0.09]], 7, BOIS);
}
/** L'arbre du manège : la grande roue dentée couchée et le bras où l'âne est attelé (vers +x, à 2,7 m). */
export function noria_manege(A) {
  A.matiere(m.bois); A.tube(Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * PI2; return [Math.cos(a) * 1.05, 2.05, Math.sin(a) * 1.05, 0.055]; }), 5, CLAIR); for (let i = 0; i < 18; i++) { const a = (i / 18) * PI2; A.tube([[Math.cos(a) * 1.05, 1.86, Math.sin(a) * 1.05, 0.026], [Math.cos(a) * 1.05, 2.26, Math.sin(a) * 1.05, 0.022]], 4, BOIS); }
  for (const a of [0, Math.PI / 2]) A.tube([[Math.cos(a) * 1.05, 2.05, Math.sin(a) * 1.05, 0.04], [-Math.cos(a) * 1.05, 2.05, -Math.sin(a) * 1.05, 0.04]], 5, BOIS); A.tube([[0, 1.35, 0, 0.06], [1.6, 1.12, 0, 0.05], [2.75, 0.98, 0, 0.04]], 6, CLAIR);
}
