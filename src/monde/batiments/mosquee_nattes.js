// Nattes de jonc et tapis des mosquées [P] : posées à la main, de longueurs inégales, qui se chevauchent, gondolent et rebiquent.
import { alea } from './outils.js';
import { MQ } from './mosquee_matieres.js';
import { aplanir } from '../sol_micro_ville.js';
import { CHAIRE, MIHRAB, NEFS, PAS_RANG, PREMIER_RANG, SALLE } from './mosquee_plan.js';

const JONCS = [[1.0, 0.96, 0.86], [0.86, 0.82, 0.74], [1.06, 0.98, 0.8], [0.74, 0.72, 0.68], [0.92, 0.9, 0.74], [0.8, 0.7, 0.58]], TEINTS = [[0.62, 0.26, 0.17], [0.3, 0.34, 0.32], [0.42, 0.2, 0.13], [0.36, 0.3, 0.16]];
/** Le sol de la ville (sol_micro_ville.js) garde ses bosses jusque sous les bâtiments : il percerait les nattes. Ici, il reste plat. */
export function solPlat(B, x0, x1, z0, z1) { const R = 1.8, pas = 2.4, n = Math.ceil((x1 - x0) / pas), m = Math.ceil((z1 - z0) / pas); for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const p = B.monde(x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * k / m); aplanir(p.x, p.z, R); } }
/** Dallage sous les nattes, dans la même matière qu'elles : affiché par-dessus le pavé de la ville, qui passe trois centimètres au-dessus du zéro. */
export function dallage(A, x0, x1, z0, z1, teinte, k) { const c = K(teinte, k, 'dalles'), y = 0.0335; A.tisser([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0], c); }
const K = (c, k, m) => { const v = [c[0] * k, c[1] * k, c[2] * k]; v.m = MQ[m]; return v; };

/** Une natte : centre, longueur (x) et largeur (z), angle, hauteur. Liserés teints aux deux bords, ondulation légère, coin relevé parfois. */
export function natte(A, r, { x, z, l, w, a = 0, y = 0.038, motif = r() }) {
  const base = r.parmi(JONCS), k = 1.12 + r() * 0.36, lis = r.parmi(TEINTS), n = Math.max(3, Math.round(l / 0.55)), ou = r() * 9, ov = r() * 9, c = Math.cos(a), s = Math.sin(a), coin = r() < 0.28 ? Math.floor(r() * 4) : -1, leve = 0.02 + r() * 0.035, onde = r() * 6;
  const raies = motif < 0.45 ? [0, 0.05, 0.1, 0.14, 0.5, 0.86, 0.9, 0.95, 1] : motif < 0.8 ? [0, 0.06, 0.5, 0.94, 1] : [0, 0.04, 0.3, 0.36, 0.5, 0.64, 0.7, 0.96, 1], teinte = (j) => { const m = (raies[j] + raies[j + 1]) / 2, d = Math.min(m, 1 - m); return motif < 0.45 ? d > 0.05 && d < 0.1 : motif < 0.8 ? d < 0.05 : d > 0.29 && d < 0.37; };
  const P = (u, v) => { const X = (u - 0.5) * l, Z = (v - 0.5) * w, bout = Math.max(0, Math.abs(u - 0.5) * 2 - (1 - 0.3 / l)) * l / 0.6, cu = coin % 2 ? u : 1 - u, cv = coin > 1 ? v : 1 - v, h = coin < 0 ? 0 : leve * Math.max(0, 1 - Math.hypot((1 - cu) * l, (1 - cv) * w) / 0.4) ** 1.5; return [x + X * c + Z * s, y + 0.004 + 0.0035 * Math.sin(X * 2.3 + onde) * Math.sin(Z * 4 + onde) + 0.003 * bout + h, z - X * s + Z * c]; }, U = (u, v) => [ou + u * l, ov + v * w];
  for (let j = 0; j < raies.length - 1; j++) { const v0 = raies[j], v1 = raies[j + 1], col = teinte(j) ? K(lis, 1.1, 'jonc') : K(base, k, 'jonc'); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; A.tisser(P(u0, v1), P(u1, v1), P(u1, v0), P(u0, v0), U(u0, v1), U(u1, v1), U(u1, v0), U(u0, v0), col); } }
}
/** Tapis de laine : motif entier dans la longueur, franges aux deux bouts. */
export function tapisLaine(A, r, { x, z, l = 1.9, w = 1.2, a = 0, y = 0.06 }) {
  const c = Math.cos(a), s = Math.sin(a), k = 0.8 + r() * 0.3, col = K([1, 0.95 + r() * 0.08, 0.9 + r() * 0.1], k, 'tapis'), n = 7, m = 4, ou = Math.floor(r() * 5) * 0.38, P = (u, v) => { const X = (u - 0.5) * w, Z = (v - 0.5) * l; return [x + X * c + Z * s, y + 0.004 + 0.004 * Math.sin(Z * 5 + x) + 0.003 * Math.sin(X * 6 + z), z - X * s + Z * c]; }, U = (u, v) => [ou + u * w, v * 1.9];
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const u0 = i / m, u1 = (i + 1) / m, v0 = j / n, v1 = (j + 1) / n; A.tisser(P(u0, v1), P(u1, v1), P(u1, v0), P(u0, v0), U(u0, v1), U(u1, v1), U(u1, v0), U(u0, v0), col); }
  for (const e of [0, 1]) for (let i = 0; i < 30; i++) { const u = (i + 0.5) / 30, q = P(u, e), d = (e ? 1 : -1) * (0.05 + r() * 0.025), g = (r() - 0.5) * 0.02, f = [q[0] + d * s + g * c, q[1] - 0.006, q[2] + d * c - g * s], h = 0.004; A.tisser([q[0] - h * c, q[1], q[2] + h * s], [f[0] - h * c, f[1], f[2] + h * s], [f[0] + h * c, f[1], f[2] - h * s], [q[0] + h * c, q[1], q[2] - h * s], [0, 0.06], [0, 0.065], [0.005, 0.065], [0.005, 0.06], K([1.2, 1.12, 0.95], 1, 'tapis')); }
}

/** Le sol de la Zitouna : une à trois nattes par rang et par nef, des manques, des reprises, et quelques tapis près du mihrab. */
export function nattes(A) {
  const r = alea(909);
  for (const n of NEFS) for (let k = 0; k < 17; k++) {
    const zc = PREMIER_RANG + 0.27 - k * PAS_RANG; if (zc < SALLE.z0 + 0.6) break; const morceaux = n.axiale ? (r() < 0.6 ? 2 : 3) : r() < 0.55 ? 1 : 2, L = n.l + 0.05; if (r() < 0.018 && k > 9) continue; let x = n.x0 - 0.02 + r() * 0.1;
    for (let q = 0; q < morceaux; q++) { const l = L / morceaux + 0.08 + r() * 0.22; natte(A, r, { x: x + l / 2, z: zc + (r() - 0.5) * 0.07, l: Math.min(l, n.x1 - x + 0.12), w: PAS_RANG * (0.95 + r() * 0.15), a: (r() - 0.5) * 0.035, y: 0.036 + (k % 3) * 0.0035 + (q % 2) * 0.0025 }); x += l - 0.06 - r() * 0.05; }
    if (r() < 0.05) natte(A, r, { x: n.cx + (r() - 0.5), z: zc + (r() - 0.5) * 0.4, l: 0.8 + r() * 0.7, w: 0.6 + r() * 0.3, a: (r() - 0.5) * 0.5, y: 0.0505 }); // pièce rapportée sur un trou
  }
  // Travée du mihrab : nattes neuves et tapis donnés par les familles
  for (const n of NEFS) if (Math.abs(n.cx - MIHRAB.x) > 1) natte(A, r, { x: n.cx, z: 20.35, l: n.l - 0.1, w: 1.35, a: (r() - 0.5) * 0.02, y: 0.036 }); else for (const s of [-1, 1]) natte(A, r, { x: n.cx + s * 1.15, z: 20.3, l: 2.25, w: 1.45, y: 0.036 });
  tapisLaine(A, r, { x: MIHRAB.x, z: 19.95, w: 1.35, a: 0.02, y: 0.05 });
  for (const [x, z, a] of [[-15.2, 18.5, 1.52], [-20.1, 18.45, 1.6], [-11.7, 17.1, 1.55], [-26.4, 18.6, 1.6], [-16.5, 13.1, 1.5], [-31.2, 14.5, 1.63], [-8.3, 11.8, 1.56], [3.1, 8.9, 1.2], [6.6, 14.6, 0.1]]) if (Math.abs(x - CHAIRE.x) > 1.6) tapisLaine(A, r, { x, z, a: a + (r() - 0.5) * 0.06, w: 1.05 + r() * 0.25, l: 1.7 + r() * 0.3, y: 0.051 });
}

/** Nattes clouées au bas des murs, à hauteur de dos [P] : elles gardent les vêtements de la chaux. Elles bâillent, il en manque. */
export function nattesDeMur(A, r, x, z, l, angle) {
  A.repere.pose(x, 0, z, angle); let u = -l / 2; while (u < l / 2 - 0.5) { const w = Math.min(l / 2 - u, 1.5 + r() * 1.3), h = 1.12 + r() * 0.12, c = r.parmi(JONCS), k = 0.78 + r() * 0.2, lis = r.parmi(TEINTS), y0 = 0.05 + r() * 0.03, baille = 0.015 + (r() < 0.25 ? 0.05 : 0.01), ou = r() * 9; if (r() > 0.13) for (const [a, b, t] of [[0, 0.06, 1], [0.06, 0.45, 0], [0.45, 0.86, 0], [0.86, 0.92, 1], [0.92, 1, 0]]) { const n = 3; for (let i = 0; i < n; i++) { const p = u + 0.03 + (w - 0.05) * i / n, q = u + 0.03 + (w - 0.05) * (i + 1) / n, Z = (v, X) => 0.012 + baille * (1 - v) * (0.6 + 0.4 * Math.sin(X * 3 + ou)); A.tisser([p, y0 + a * h, Z(a, p)], [q, y0 + a * h, Z(a, q)], [q, y0 + b * h, Z(b, q)], [p, y0 + b * h, Z(b, p)], [ou + p, a * h], [ou + q, a * h], [ou + q, b * h], [ou + p, b * h], t ? K(lis, 1, 'jonc') : K(c, k, 'jonc')); } } u += w; }
  A.repere.fin();
}
