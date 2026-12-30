/** Le camp et la campagne : neige en paquets, corbeaux, boucherie, peaux tendues, râteliers, abris qui ont cédé. */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';

const PI2 = Math.PI * 2, BOIS = 0x4b3826, CUIR = 0x4a3222, CORDE = 0x7a6644, NEIGE = 0xb4c1d2, FER = 0x3a3734;

/** Neige tassée, tombée d'un toit ou poussée au balai. boueux : 0 blanche, 1 boueuse. */
export function paquet_neige(A, { k = 0.35, h = 0.12, n = 4, boueux = 0.5 } = {}) {
  A.matiere(m.neige); for (let i = 0; i < n; i++) { const a = A.r(0, PI2), q = i ? k * A.r(0.3, 1) : 0, t = i ? A.r(0.2, 0.55) : 1, c = meler(NEIGE, 0x3a3029, boueux * A.r(0.5, 1)); A.masse(Math.cos(a) * q, -0.02, Math.sin(a) * q, k * t, h * t, k * t * A.r(0.6, 1), (x, y) => meler(c, 0x3a3029, 0.5 * boueux * (1 - lisse(0, h, y))), { n: 20, bosse: 0.13, plat: 0.8 }); }
}
/** Corneille : au sol, elle marche ou pique. bec : inclinaison du corps ; ailes ouvertes si vol. */
export function corbeau(A, { bec = A.parmi([-0.1, 0.15, 0.75]), vol = false, c = 0x17171b } = {}) {
  const P = 0x121214; A.matiere(m.satin).poser(0, 0.115, 0, 0, bec); A.tube([[0, 0.01, -0.13, 0.012], [0, 0.012, -0.08, 0.04], [0, 0.012, 0, 0.056], [0, 0.03, 0.07, 0.047], [0, 0.062, 0.11, 0.033], [0, 0.078, 0.135, 0.031], [0, 0.079, 0.16, 0.02], [0, 0.078, 0.166, 0.004]], 10, c, { sub: 2 });
  A.matiere(m.ivoire).tube([[0, 0.077, 0.155, 0.013], [0, 0.076, 0.185, 0.009], [0, 0.068, 0.212, 0.002]], 6, P); A.matiere(m.satin); for (let i = -1; i <= 1; i++) A.nappe(1, 3, (u, v) => [i * 0.012 * (1 + v) + (u - 0.5) * 0.022, 0.01 - v * 0.012, -0.1 - v * 0.11], P);
  for (const s of [-1, 1]) { if (vol) A.nappe(8, 4, (u, v) => [s * (0.03 + u * 0.38), 0.04 + 0.09 * Math.sin(u * 2.4), 0.05 - v * 0.17 * (1 - u * u * 0.55) - u * 0.05 - (v > 0.9 && u > 0.5 ? 0.03 * Math.abs(Math.sin(u * 28)) : 0)], c); else A.nappe(4, 6, (u, v) => [s * (0.055 - 0.028 * v * v), 0.045 - u * 0.07 * (1 - v * 0.7) + 0.01 * Math.sin(v * 3), 0.055 - v * 0.24], ton(c, 1.25)); }
  A.fin(); A.matiere(m.ivoire); if (!vol) for (const s of [-1, 1]) { A.tube([[s * 0.024, 0.09, -0.005, 0.008], [s * 0.026, 0.045, -0.012, 0.004], [s * 0.026, 0.004, 0.004, 0.004]], 4, P); A.tube([[s * 0.026, 0.004, -0.025, 0.003], [s * 0.026, 0.004, 0.04, 0.003]], 3, P); }
}
/** Peau de mouton ou de bœuf lacée sur un cadre de perches. */
export function peau_tendue(A, { l = 1.2, h = 1.5, couleur = 0x8a6e50 } = {}) {
  A.poser(0, 0, 0, 0, -0.16); A.matiere(m.bois); for (const s of [-1, 1]) { A.tube([[s * l * 0.56, -0.05, 0, 0.03], [s * l * 0.54, h + 0.25, 0, 0.024]], 6, BOIS); A.tube([[s * l * 0.5, h * 0.95, 0, 0.022], [s * l * 0.56, 0, -0.75, 0.024]], 5, BOIS); A.tube([[-l * 0.66, s > 0 ? h + 0.14 : 0.22, 0.03, 0.026], [l * 0.66, s > 0 ? h + 0.16 : 0.2, 0.03, 0.024]], 6, BOIS); }
  const bord = (a) => { const c = Math.cos(a), s = Math.sin(a), q = 0.36 + 0.09 * Math.cos(a * 4 + 0.78 * 4) + 0.03 * Math.sin(a * 7 + 1); return [c * q * l * 1.05, 0.2 + h / 2 - 0.05 + s * q * h * 1.02]; }; A.matiere(m.cuir).nappe(28, 5, (u, v) => { const [x, y] = bord(u * PI2); return [x * v, 0.15 + h / 2 + (y - 0.15 - h / 2) * v, 0.03 + 0.05 * (1 - v * v)]; }, (x, y) => ton(couleur, 0.7 + 0.45 * (0.5 + 0.5 * fbm(x * 4, y * 4, 3))));
  A.matiere(m.cuir); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI2 + 0.1, [x, y] = bord(a), c = Math.cos(a), s = Math.sin(a), t = Math.min((l * 0.55) / Math.max(0.01, Math.abs(c)), (h * 0.5) / Math.max(0.01, Math.abs(s))); A.tube([[x * 0.97, y, 0.03, 0.004], [c * t, 0.18 + h / 2 + s * t, 0.02, 0.004]], 3, CORDE); } A.fin();
}
/** Billot, quartier de viande et os : la cuisine d'une armée. */
export function billot(A, { hache = true } = {}) {
  A.matiere(m.ecorce).tour(0, 0, 0, [[0.27, 0], [0.24, 0.1], [0.235, 0.46]], 16, 0x4a3a2c, { relief: (a) => 1 + 0.05 * Math.sin(a * 5) }); A.matiere(m.bois).nappe(16, 3, (u, v) => [Math.cos(u * PI2) * 0.235 * v, 0.462 - 0.02 * (1 - v), Math.sin(u * PI2) * 0.235 * v], (x, y, z, u, v) => meler(0x7a5e42, 0x3a1a12, 0.8 * (1 - lisse(0.3, 0.9, v))), { envers: true });
  if (hache) { A.poser(0.05, 0.43, 0.02, 0.6, 0, 0.75); A.matiere(m.bois).tube([[0, 0, 0, 0.016], [0.06, 0.3, 0, 0.015], [0.03, 0.62, 0, 0.018]], 7, 0x6a4e34); A.matiere(m.metal).boite(0.045, 0.0, 0, 0.14, 0.09, 0.022, 0x5e5a55, { k: 0.008 }); A.fin(); }
}
/** Carcasse de mouton pendue à une perche, ou cage thoracique vide au sol. */
export function carcasse(A, { pendue = false } = {}) {
  if (pendue) { A.poser(0, 1.75, 0, 0, Math.PI / 2 + 0.05); A.matiere(m.satin).tube([[0, 0, 0, 0.03], [0, 0.02, 0.15, 0.11], [0, 0.03, 0.4, 0.105], [0, 0.02, 0.7, 0.15], [0, 0.03, 0.95, 0.1], [0, 0.04, 1.1, 0.05]], 12, (x, y, z, u, v) => meler(0x5e2a22, 0xa08a76, 0.35 + 0.45 * Math.abs(Math.sin(u * 19 + v * 23))), { sub: 2 }); A.fin(); A.matiere(m.cuir).tube([[0, 1.75, 0, 0.008], [0, 2.1, 0, 0.008]], 4, CORDE); return; }
  const c = 0x9a8e78; A.matiere(m.ivoire); A.tube([[0, 0.2, -0.75, 0.03], [0, 0.3, -0.3, 0.035], [0, 0.31, 0.3, 0.035], [0.05, 0.22, 0.75, 0.03], [0.12, 0.08, 1.0, 0.026]], 7, c, { sub: 3 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (A.r() < 0.12) continue; const z = -0.42 + i * 0.1, q = 0.22 + 0.06 * Math.sin((i / 8) * Math.PI); A.tube([[0, 0.3, z, 0.013], [s * q * 0.85, 0.27, z - 0.02, 0.013], [s * q, 0.12, z - 0.05, 0.011], [s * q * 0.6, 0.0, z - 0.07, 0.007]], 5, c, { sub: 2 }); }
  A.masse(0.18, 0.02, 1.14, 0.08, 0.075, 0.16, c, { bosse: 0.2 }); A.matiere(m.cuir).drap(-0.25, -0.4, 0.8, 0.6, ton(0x3a241a, 0.9), { plis: 0.05 });
}
/** Lances en faisceau, boucliers appuyés. */
export function faisceau(A, { n = 6, h = 2.3 } = {}) { for (let i = 0; i < n; i++) { const a = (i / n) * PI2 + A.r(-0.15, 0.15), l = h * A.r(0.9, 1.08); A.poser(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42, -a - Math.PI / 2, 0.19); A.matiere(m.bois).tube([[0, 0, 0, 0.017], [0, l, 0, 0.014]], 6, ton(0x5a4530, A.r(0.7, 1.1))); A.matiere(m.metal).tour(0, l - 0.02, 0, [[0.017, 0], [0.032, 0.1], [0.02, 0.2], [0, 0.32]], 6, 0x77736e); A.fin(); } A.matiere(m.cuir).tube(Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.5236) * 0.07, h * 0.86, Math.sin(i * 0.5236) * 0.07, 0.012]), 5, CORDE); }
/** Abri qui a plié sous la neige : une perche cassée, la toile à terre. */
export function abri_effondre(A, { l = 3.2, p = 2.4, couleur = 0x4d443b, neige = 0.85 } = {}) {
  const g = A.r(0, 40), sur = (x, z) => 0.75 * Math.exp(-((x + 0.7) ** 2) * 1.6 - z * z * 1.3) + 0.32 * Math.exp(-((x - 0.9) ** 2) * 2 - (z - 0.3) ** 2 * 2) + 0.05 * fbm(x * 2 + g, z * 2, 2); A.matiere(m.laine).drap(0, 0, l, p, (x, y, z) => meler(couleur, NEIGE, lisse(0.02, 0.35, y + 0.35 * fbm(x * 1.3 + g, z * 1.3, 2) - 0.1) * neige), { sur, plis: 0.12, nu: 34, nv: 28 });
  A.matiere(m.bois).tube([[-0.75, 0, 0.05, 0.045], [-0.7, 0.95, 0, 0.04]], 7, BOIS); A.tube([[-0.66, 0.92, 0, 0.04], [0.5, 0.35, 0.55, 0.036], [1.4, 0.04, 1.0, 0.03]], 7, BOIS); A.matiere(m.cuir).tube([[-1.4, 0.05, -0.8, 0.012], [-2.1, 0.02, -1.4, 0.012]], 4, CORDE);
}
/** Boulets de pierre taillée pour les engins, en tas qui s'éboule. */
export function boulets(A, { n = 9, k = 0.19 } = {}) { A.matiere(m.pierre_lisse); for (let i = 0; i < n; i++) { const e = i < n * 0.65 ? 0 : 1, a = A.r(0, PI2), q = e ? A.r(0, 0.25) : 0.2 + 0.28 * Math.sqrt(i); A.masse(Math.cos(a + i * 2.4) * q, e * k * 1.5 - 0.02, Math.sin(a + i * 2.4) * q, k, k, k, ton(0x7a6e60, A.r(0.7, 1.1)), { bosse: 0.05, n: 12 }); } }
/** Mangeoire creusée dans un tronc, foin qui déborde. */
export function mangeoire(A, { l = 1.8, plein = true } = {}) { A.matiere(m.bois); A.nappe(4, 8, (u, v) => { const a = Math.PI * v; return [(u - 0.5) * l, 0.42 - Math.sin(a) * 0.3, Math.cos(a) * 0.24]; }, BOIS); for (const s of [-1, 1]) { A.nappe(8, 1, (u, v) => [s * l * 0.5, 0.42 - Math.sin(u * Math.PI) * 0.3 * v, Math.cos(u * Math.PI) * 0.24], BOIS); A.tube([[s * l * 0.36, 0, -0.26, 0.03], [s * l * 0.36, 0.42, 0.24, 0.028]], 6, BOIS); A.tube([[s * l * 0.36, 0, 0.26, 0.03], [s * l * 0.36, 0.42, -0.24, 0.028]], 6, BOIS); } if (plein) { A.matiere(m.poil); for (let i = 0; i < (A.finesse ? 24 : 80); i++) { const x = A.r(-l * 0.45, l * 0.45), z = A.r(-0.16, 0.16), a = A.r(0, 6.28), L = A.r(0.1, 0.28); A.tube([[x, 0.36, z, 0.003], [x + Math.cos(a) * L * 0.6, 0.45 + A.r(0, 0.05), z + Math.sin(a) * L * 0.5, 0.003], [x + Math.cos(a) * L, 0.4, z + Math.sin(a) * L * 0.9, 0.002]], 3, ton(0x867443, A.r(0.6, 1.1))); } } }
/** Fourche ou pelle de bois. */
export function pelle(A, { fourche = false } = {}) { A.matiere(m.bois).tube([[0, 0.35, 0, 0.016], [0.01, 0.9, 0, 0.016], [0, 1.45, 0, 0.018]], 6, 0x6a5238); if (fourche) for (const s of [-1, 0, 1]) A.tube([[0, 0.42, 0, 0.013], [s * 0.09, 0.28, 0.01, 0.012], [s * 0.1, 0.0, 0.04, 0.006]], 5, 0x6a5238); else A.nappe(5, 5, (u, v) => [(u - 0.5) * 0.2 * (1 - 0.3 * v ** 4), 0.38 - v * 0.38, 0.03 * Math.cos((u - 0.5) * 3) - 0.02], 0x5a4630); }
/** Corde d'attache tendue entre deux piquets, longes qui pendent. */
export function ligne_attache(A, { l = 6, n = 3 } = {}) { A.matiere(m.bois); for (const s of [-1, 1]) A.tube([[s * l * 0.5, -0.1, 0, 0.045], [s * (l * 0.5 + 0.06), 1.15, 0, 0.04]], 7, BOIS); A.matiere(m.cuir).tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [(t - 0.5) * l, 1.05 - 0.16 * Math.sin(t * Math.PI), 0, 0.013]; }), 5, CORDE, { corde: 9 }); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * l; A.tube([[x, 0.93, 0, 0.008], [x + 0.05, 0.6, 0.18, 0.008], [x + 0.1, 0.95, 0.5, 0.008]], 4, CUIR, { sub: 3 }); } A.matiere(m.metal).boite(l * 0.5 + 0.05, 0.85, 0, 0.1, 0.03, 0.1, FER); }
