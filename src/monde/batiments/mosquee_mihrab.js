// Mihrab et chaire. [H] l'un et l'autre existent en 1347, la chaire est déjà vieille de cinq siècles et n'a gardé que certains panneaux d'origine ;
// [P] leur dessin. Aucun texte : entrelacs, étoiles et feuillages seulement.
import { ton } from './outils.js';
import { mq } from './mosquee_atelier.js';
import { TOURNE_MUR, TOURNE_SOL } from './mosquee_matieres.js';
import { arcFer } from './mosquee_salle.js';

/** Niche posée dans le repère courant, face à +z. `riche` : marbres, colonnettes, stuc ; sinon chaux et stuc seuls (mosquée de quartier). */
export function niche(A, { R = 0.74, y1 = 2.25, large = 3.4, haut = 3.95, riche = true }) {
  const g = A.g, n = 28, prof = 0.92, stuc = mq('stuc', 1.02), blanc = mq(riche ? 'marbre' : 'chaux', 1), P = (i, y, k = 1) => { const a = Math.PI + (i / n) * Math.PI; return [Math.cos(a) * R * k, y, Math.sin(a) * R * k * prof + 0.02]; }, N = (i) => { const a = Math.PI + (i / n) * Math.PI; return [-Math.cos(a), 0, -Math.sin(a)]; };
  const bande = (y, h, c, k = 1) => { for (let i = 0; i < n; i++) g.pan(P(i, y, k), P(i + 1, y, k), P(i + 1, y + h, k), P(i, y + h, k), N(i), N(i + 1), N(i + 1), N(i), typeof c === 'function' ? c(i) : c); };
  const levre = (y, h, k) => { bande(y, h, blanc, k); for (let i = 0; i < n; i++) for (const [Y, v] of [[y + h, 1], [y, -1]]) g.pan(P(i, Y, k), P(i + 1, Y, k), P(i + 1, Y), P(i, Y), [0, v, 0], [0, v, 0], [0, v, 0], [0, v, 0], blanc); };
  if (riche) {
    const M = ['cipolin', 'marbre', 'breche', 'marbre', 'sombre', 'marbre', 'cipolin'], c = (i) => mq(M[Math.floor(i / 4)], 0.95); bande(0.02, 0.16, mq('marbre', 0.72), 0.97); bande(0.18, 1.12, c); for (let k = 0; k <= 7; k++) { const i = k * 4, a = P(i, 0.18, 0.985), b = P(i, 1.3, 0.985); g.poutre(a, b, 0.024, mq('marbre', 0.9)); }
    levre(1.3, 0.07, 0.95); bande(1.37, y1 - 1.45, stuc); levre(y1 - 0.08, 0.08, 0.95);
  } else { bande(0.02, 0.2, mq('marbre', 0.72), 0.97); bande(0.22, y1 - 0.82, mq('chaux', 1.02)); levre(y1 - 0.62, 0.05, 0.96); bande(y1 - 0.57, 0.49, stuc); levre(y1 - 0.08, 0.08, 0.95); }
  // Coquille : treize côtes qui partent du fond et s'ouvrent vers l'arc
  const m = 104, q = 14, S = (i, j) => { const p = (i / m) * Math.PI, t = (j / q) * Math.PI / 2, o = Math.abs(Math.sin(p * 6.5 + Math.PI / 2 * 0)), k = 1 - 0.1 * (1 - o) * Math.sin(t) ** 0.8; return [Math.cos(p) * Math.sin(t) * R * k, y1 + Math.sin(p) * Math.sin(t) * R * 1.05 * k, -Math.cos(t) * R * prof * k + 0.02]; };
  const T = (i, j) => { const a = S(i - 0.5, j), b = S(i + 0.5, j), c = S(i, Math.max(0.05, j - 0.5)), d = S(i, j + 0.5), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], p = S(i, j), s = w[0] * p[0] + w[1] * (p[1] - y1) + w[2] * (p[2] - 0.6) > 0 ? -1 : 1; return [w[0] * s, w[1] * s, w[2] * s]; };
  const pts = [], nor = []; for (let j = 0; j <= q; j++) for (let i = 0; i <= m; i++) { pts.push(S(i, j)); nor.push(j ? T(i, j) : [0, 0, 1]); } const co = (i) => mq('chaux', 0.86 + 0.2 * Math.abs(Math.sin((i / m) * Math.PI * 6.5)));
  for (let j = 0; j < q; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; g.pan(pts[a], pts[b], pts[d], pts[c], nor[a], nor[b], nor[d], nor[c], co(i), co(i + 1), co(i + 1), co(i)); }
  // Arc, claveaux alternés, encadrement de stuc fouillé
  const RA = R + 0.04, yA = y1 - 0.3; A.repere.pose(0, yA, 0.12); arcFer(g, { l: large - 0.3, h: haut - 0.1 - yA, e: 0.24, R: RA, coul: stuc, haut: stuc, dedans: blanc, n: 30 }); A.repere.fin();
  const yc = yA + RA * Math.sin(0.38), nb = 19, a0 = Math.PI + 0.38, da = (Math.PI + 0.76) / nb; for (let i = 0; i < nb; i++) { const c = mq(riche ? (i % 2 ? 'marbre' : i % 4 ? 'sombre' : 'breche') : i % 2 ? 'chaux' : 'travertin', 1), r0 = RA + 0.005, r1 = RA + 0.27, s = 3; for (let k = 0; k < s; k++) { const u = a0 - (i + (k + 0.03) / s) * da, v = a0 - (i + (k + 0.97) / s) * da, p = (t, r, z) => [Math.cos(t) * r, yc + Math.sin(t) * r, z], F = [0, 0, 1], V = [Math.cos(u), Math.sin(u), 0], W = [-V[0], -V[1], 0]; g.pan(p(u, r0, 0.275), p(v, r0, 0.275), p(v, r1, 0.275), p(u, r1, 0.275), F, F, F, F, c); g.pan(p(u, r1, 0.275), p(v, r1, 0.275), p(v, r1, 0.24), p(u, r1, 0.24), V, V, V, V, c); g.pan(p(u, r0, 0.24), p(v, r0, 0.24), p(v, r0, 0.275), p(u, r0, 0.275), W, W, W, W, c); } }
  for (const s of [-1, 1]) {
    const x = s * (RA + (large / 2 - 0.15 - RA) / 2), l = large / 2 - 0.15 - RA; g.boite(x, 0, 0.12, l, yA, 0.24, blanc, { faces: 'EOS', arr: 0.02 }); g.boite(x, yA - 0.12, 0.15, l, 0.12, 0.31, mq(riche ? 'marbre' : 'travertin', 0.92), { faces: 'EOSHB', arr: 0.02 });
    if (riche) for (const [y, h, c] of [[0.16, 0.7, 'breche'], [0.98, 0.78, 'cipolin']]) { g.boite(x + s * 0.05, y, 0.245, l - 0.2, h, 0.03, mq('marbre', 0.9), { faces: 'EOSHB', arr: 0.008 }); g.boite(x + s * 0.05, y + 0.06, 0.262, l - 0.32, h - 0.12, 0.01, mq(c, 1), { faces: 'S', arr: 0 }); }
    g.boite(s * (large / 2 - 0.08), 0, 0.15, 0.16, haut - 0.1, 0.3, riche ? mq('marbre', 0.96, null) : mq('chaux', 0.98), { faces: 'EOS', arr: 0.022 });
  }
  for (const [y, h, z, c] of [[haut - 0.2, 0.08, 0.3, blanc], [haut - 0.12, 0.07, 0.35, blanc], [haut - 0.05, 0.08, 0.42, blanc]]) g.boite(0, y, z / 2, large + (z - 0.3), h, z, c, { faces: 'EOSHB', arr: 0.02 });
  if (riche) { g.boite(0, haut - 0.52, 0.255, large - 0.42, 0.05, 0.05, blanc, { faces: 'EOSHB', arr: 0.014 }); } { const e = A.repere.e; for (const s of [-1, 1]) { const px = s * (R + 0.1), pz = 0.31; A.colonnes.push({ x: e[0] * px + e[8] * pz + e[12], z: e[2] * px + e[10] * pz + e[14], y0: e[13] + 0.02, y1: e[13] + yA - (riche ? 0.11 : 0.11), r: riche ? 0.078 : 0.068, pierre: riche ? (s < 0 ? 'cipolin' : 'sombre') : s < 0 ? 'marbre' : 'breche', fut: 'fut', chap: s < 0 ? 'corinthien' : 'composite', base: 'attique', pChap: 'marbre', pBase: 'marbre', graine: 0.3 + s * 0.2, clair: 1.1, poli: 1, hBase: 1, hChap: 1, quart: 0 }); } }
}

/** Chaire de bois : sept marches, joues à caissons sculptés, poteaux et mains courantes tournés. Personne ne monte sur la dernière marche [P]. */
export function chaire(A, B, { x, z0, z1, l }) {
  const g = A.en(x).g, n = 7, dz = (z1 - 0.75 - z0) / n, dy = 0.3, b = mq('bois', 1.02, [1, 0.92, 0.84]), s = mq('bois', 0.62, [1, 0.9, 0.8]), clair = mq('bois', 1.4), pan = mq('panneau', 1.35), cu = mq('laiton', 0.5);
  for (let i = 0; i < n; i++) { const h = (i + 1) * dy, z = z0 + (i + 0.5) * dz; g.boite(x, h - dy, z, l - 0.1, dy - 0.035, dz, s, { faces: 'N', arr: 0 }); g.boite(x, h - 0.04, z - 0.015, l - 0.08, 0.04, dz + 0.03, clair, { faces: 'NHB', arr: 0.013 }); B.solide(x, 0, z, l, h, dz); }
  g.boite(x, 0, z1 - 0.38, l - 0.1, n * dy, 0.76, clair, { faces: 'NH', arr: 0 }); B.solide(x, 0, z1 - 0.38, l, n * dy, 0.76);
  for (const q of [-1, 1]) {
    const X = x + q * l / 2, N = [q, 0, 0], T = (z, y, e = 0) => [X + q * e, y, z], zp = z1 - 0.76; g.pan(T(z0, 0), T(zp, 0), T(zp, n * dy), T(z0, 0.12), N, N, N, N, pan); g.pan(T(zp, 0), T(z1, 0), T(z1, n * dy), T(zp, n * dy), N, N, N, N, pan);
    // Cadre rapporté : plinthe, limon, montants
    const bord = (a, c, e) => { const d = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(...d) || 1, w = [-d[1] / L * e / 2, d[0] / L * e / 2], f = 0.03, Q = (p, k, o) => T(p[0] + w[0] * k, p[1] + w[1] * k, o); g.pan(Q(a, -1, f), Q(c, -1, f), Q(c, 1, f), Q(a, 1, f), N, N, N, N, b); for (const k of [-1, 1]) { const V = [0, w[1] * k, w[0] * k]; g.pan(Q(a, k, 0), Q(c, k, 0), Q(c, k, f), Q(a, k, f), V, V, V, V, b); } };
    bord([z0, 0.05], [z1, 0.05], 0.1); bord([z0, 0.12], [zp, n * dy + 0.04], 0.12); bord([zp, n * dy + 0.04], [z1, n * dy + 0.04], 0.1); bord([zp, 0], [zp, n * dy], 0.09); bord([z0 + 0.04, 0], [z0 + 0.04, 0.4], 0.09); for (const [z, y] of [[z0 + 1.1, 0.88], [z0 + 2.1, 1.78]]) bord([z, 0], [z, y], 0.055); bord([z0 + 1.1, 0.72], [z1, 0.72], 0.055); bord([z0 + 2.1, 1.44], [z1, 1.44], 0.055);
    const poteau = (z, y0, y1, r = 0.05) => { g.tour(X, y0, z, [[r, 0], [r, (y1 - y0) * 0.3], [r * 0.62, (y1 - y0) * 0.36], [r * 0.95, (y1 - y0) * 0.5], [r * 0.62, (y1 - y0) * 0.64], [r, (y1 - y0) * 0.7], [r, y1 - y0]], 10, mq('bois', 1.05, null, TOURNE_MUR), 0, 2); g.tour(X, y1, z, [[r * 0.6, 0], [r * 1.35, 0.05], [r * 1.2, 0.11], [r * 0.3, 0.15], [0, 0.17]], 10, cu, 0, 2); };
    poteau(z0, 0, 1.5, 0.06); poteau(zp, n * dy, n * dy + 1.1); poteau(z1 - 0.06, n * dy, n * dy + 1.1); const main = (a, c) => g.poutre(a, c, 0.075, mq('bois', 1.5, null, TOURNE_SOL)); main(T(z0, 1.05), T(zp, n * dy + 0.88)); main(T(zp, n * dy + 0.88), T(z1, n * dy + 0.88));
    for (let i = 1; i < 16; i++) { const t = i / 16, z = z0 + t * (zp - z0), y = t * n * dy + 0.1, h = 0.9 - 0.02 * i / 16; A.d.tour(X, y, z, [[0.02, 0], [0.013, h * 0.25], [0.026, h * 0.4], [0.013, h * 0.5], [0.026, h * 0.6], [0.013, h * 0.75], [0.02, h]], 6, mq('bois', 1.1, null, TOURNE_MUR)); }
  }
  g.boite(x, n * dy, z1 - 0.03, l, 1.15, 0.06, pan, { faces: 'NEO', arr: 0 }); g.boite(x, n * dy + 1.12, z1 - 0.05, l + 0.06, 0.07, 0.1, ton(b, 1.1), { arr: 0.02, faces: 'EONHB' });
  // Portique d'entrée : deux montants, un linteau sculpté
  g.boite(x, 2.0, z0, l + 0.1, 0.3, 0.09, pan, { faces: 'EOSNHB', arr: 0.015 }); g.boite(x, 2.3, z0, l + 0.2, 0.06, 0.14, b, { faces: 'EOSNHB', arr: 0.018 }); for (const q of [-1, 1]) g.boite(x + q * l / 2, 1.5, z0, 0.085, 0.52, 0.085, b, { faces: 'EOSN', arr: 0.012 });
}
