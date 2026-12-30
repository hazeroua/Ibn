// Rameaux modelés, pour les espèces qui n'ont pas de scan : aiguilles de pin, écailles de cyprès, feuilles de figuier,
// plumets de tamaris, palme de dattier. Ils passent ensuite par la même cuisson que les vrais.
import { hasard, unite, croix } from './rameaux.mjs';

/** Tampon de triangles pour la cuisson : position (-1 à 1), normale, image, teinte. */
export class Tas {
  constructor() { this.d = []; }
  get n() { return this.d.length / 11; }
  s(p, n, c, u = [0, 0]) { this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1], c[0], c[1], c[2]); }
  /** Lame effilée le long d'une ligne de points ; demi-largeur l(t), côté w. */
  lame(pts, w, l, coul) {
    for (let i = 0; i < pts.length - 1; i++) {
      const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1), P = pts[i], Q = pts[i + 1], d = unite([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]), n = unite(croix(w, d)), N = n[2] < 0 ? n.map((v) => -v) : n, a = l(t0), b = l(t1), c0 = coul(t0), c1 = coul(t1), e = (p, k, s) => p.map((v, j) => v + w[j] * k * s);
      const A = e(P, a, -1), B = e(P, a, 1), C = e(Q, b, 1), D = e(Q, b, -1), g = N.map((v, j) => v - w[j] * 0.45), h = N.map((v, j) => v + w[j] * 0.45);
      this.s(A, g, c0); this.s(B, h, c0); this.s(C, h, c1); this.s(A, g, c0); this.s(C, h, c1); this.s(D, g, c1);
    }
  }
  /** Tige ronde vue de face : une lame aux normales de cylindre. */
  tige(P, Q, r0, r1, c) { const d = unite([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]), w = unite([d[1], -d[0], 0.001]); this.lame([P, Q], w, (t) => r0 + (r1 - r0) * t, () => c); }
}
const mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function pin(T, h) {
  const V = [[0.20, 0.30, 0.10], [0.36, 0.46, 0.17], [0.52, 0.56, 0.22]], bois = [0.34, 0.25, 0.18];
  const touffe = (P, dir, L, n) => { for (let i = 0; i < n; i++) { const t = h(), a = h() * 6.283, o = 0.35 + h() * 0.75, u = unite(croix(dir, [0.3, 0.2, 1])), v = croix(dir, u), d = unite(dir.map((x, k) => x * Math.cos(o) + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * Math.sin(o))), l = L * (0.65 + h() * 0.45), p = P.map((x, k) => x - dir[k] * t * L * 0.55), c = mel(mel(V[0], V[1], h()), V[2], h() * h() * (1 - t)); const pts = [0, 0.5, 1].map((s) => [p[0] + d[0] * l * s, p[1] + d[1] * l * s - s * s * l * 0.10, p[2] + d[2] * l * s]); T.lame(pts, unite([d[1], -d[0], 0.15]), (s) => 0.0085 * (1 - s * 0.65), () => c); } };
  const bouts = []; let P = [0, -1, 0]; for (let i = 0; i < 5; i++) { const Q = [P[0] + (h() - 0.5) * 0.16, P[1] + 0.3, P[2] + (h() - 0.5) * 0.1]; T.tige(P, Q, 0.028 - i * 0.004, 0.024 - i * 0.004, bois); if (i > 0) for (const c of [-1, 1]) if (h() < 0.85) { const R = [Q[0] + c * (0.28 + h() * 0.3) * (1.1 - i * 0.14), Q[1] + 0.12 + h() * 0.2, (h() - 0.5) * 0.7]; T.tige(Q, R, 0.017, 0.012, bois); bouts.push([R, unite([R[0] - Q[0], R[1] - Q[1] + 0.12, R[2] - Q[2]])]); } P = Q; } bouts.push([P, [0, 1, 0]]);
  for (const [B, d] of bouts) touffe(B, d, 0.40, 115);
}
function cypres(T, h) {
  const V = [[0.13, 0.19, 0.09], [0.22, 0.31, 0.13], [0.36, 0.42, 0.17]];
  const brin = (P, d, L, r, n) => { const pts = [P]; let D = d; for (let i = 0; i < 4; i++) { D = unite([D[0] + (h() - 0.5) * 0.25, D[1] + 0.12, D[2] + (h() - 0.5) * 0.2]); const q = pts[pts.length - 1]; pts.push([q[0] + D[0] * L / 4, q[1] + D[1] * L / 4, q[2] + D[2] * L / 4]); }
    const c = mel(V[0], V[2], h() * 0.9 * (0.4 + 0.6 * (P[2] + 0.6))); T.lame(pts, unite([d[1], -d[0], 0.1]), (s) => r * (1 - s * 0.55), (s) => mel(c, V[1], s * 0.4)); if (n > 0) for (let i = 0; i < 9; i++) { const s = (i + 0.6) / 9.4, k = Math.min(3, Math.floor(s * 4)), f = s * 4 - k, Q = pts[k].map((v, e) => v + (pts[k + 1][e] - v) * f), a = (i % 2 ? 1 : -1) * (0.45 + h() * 0.3), co = Math.cos(a), si = Math.sin(a); brin(Q, unite([d[0] * co + d[1] * si, d[1] * co - d[0] * si, d[2] + (h() - 0.5) * 0.6]), L * (0.46 - 0.2 * s), r * 0.82, n - 1); } };
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.16 + (h() - 0.5) * 0.12; brin([x * 0.6, -0.95 + Math.abs(x) * 0.5, -0.5 + (i % 3) * 0.45], unite([x * 0.42, 1, 0]), 1.15 + h() * 0.45, 0.021, 2); }
}
function figuier(T, h) {
  const V = [[0.17, 0.27, 0.09], [0.30, 0.42, 0.14], [0.47, 0.52, 0.20]], bois = [0.50, 0.47, 0.42]; T.tige([0, -1, -0.3], [0.06, 0.1, -0.2], 0.05, 0.035, bois); T.tige([0.06, 0.1, -0.2], [0, 0.55, -0.1], 0.035, 0.022, bois);
  for (let i = 0; i < 13; i++) {
    const b = i * 2.4 + h() * 0.7, y0 = -0.6 + i * 0.1, P = [0.03, y0, -0.2], ec = 0.34 + h() * 0.18, C = [Math.cos(b) * ec, y0 + 0.24 + h() * 0.1, -0.5 + i * 0.07 + Math.sin(b) * 0.25]; T.tige(P, C, 0.012, 0.010, [0.42, 0.46, 0.2]);
    const g = Math.atan2(C[0] - P[0], C[1] - P[1]) + (h() - 0.5) * 0.7, R = 0.27 + h() * 0.12, pl = (h() - 0.5) * 0.9, pe = 0.25 + h() * 0.5, coul = mel(V[0], V[1], 0.3 + h() * 0.9), N = 46, pt = (t) => { const a = (t - 0.5) * 5.3, lobe = (0.40 + 0.60 * Math.pow(Math.abs(Math.cos(a * 1.5)), 0.8)) * (1 - 0.15 * Math.abs(a)), dent = 1 + 0.03 * Math.sin(t * 90), r = R * lobe * dent, x = Math.sin(a) * r, y = Math.cos(a) * r + R * 0.12, z = -0.35 * (x * x + y * y) / R * pe + x * pl * 0.5 - y * pe * 0.5; return [C[0] + x * Math.cos(g) + y * Math.sin(g), C[1] - x * Math.sin(g) + y * Math.cos(g), C[2] + z]; };
    for (let k = 0; k < N; k++) { const A = pt(k / N), B = pt((k + 1) / N), n = croix([A[0] - C[0], A[1] - C[1], A[2] - C[2]], [B[0] - C[0], B[1] - C[1], B[2] - C[2]]), u = unite(n[2] < 0 ? n.map((v) => -v) : n), nerv = Math.pow(Math.abs(Math.cos((k / N - 0.5) * 5.3 * 1.5)), 26); T.s(C, u, mel(coul, V[2], 0.8)); T.s(A, u, mel(coul, V[2], nerv * 0.7)); T.s(B, u, mel(coul, V[2], nerv * 0.7)); }
  }
}
function tamaris(T, h) {
  const V = [[0.30, 0.38, 0.27], [0.45, 0.53, 0.38], [0.62, 0.62, 0.47]], bois = [0.40, 0.25, 0.19];
  const plume = (P, d, L, n) => { let D = d; const pts = [P]; for (let i = 0; i < 5; i++) { D = unite([D[0] + (h() - 0.5) * 0.2, D[1] - 0.05, D[2] + (h() - 0.5) * 0.2]); const q = pts[i]; pts.push([q[0] + D[0] * L / 5, q[1] + D[1] * L / 5, q[2] + D[2] * L / 5]); } const c = mel(V[0], V[2], h()); T.lame(pts, unite([d[1], -d[0], 0]), (s) => (n ? 0.009 : 0.0125) * (1 - 0.6 * s), () => (n > 1 ? bois : c)); if (n) for (let i = 0; i < 15; i++) { const s = (i + 0.4) / 15, k = Math.min(4, Math.floor(s * 5)), Q = pts[k].map((v, e) => v + (pts[k + 1][e] - v) * (s * 5 - k)), a = (i % 2 ? 1 : -1) * (0.35 + h() * 0.45), co = Math.cos(a), si = Math.sin(a); plume(Q, unite([d[0] * co + d[1] * si, d[1] * co - d[0] * si, d[2] + (h() - 0.5) * 0.7]), L * (n > 1 ? 0.55 : 0.34) * (1.1 - 0.6 * s), n - 1); } };
  for (let i = 0; i < 4; i++) plume([(i - 1.5) * 0.12, -0.98, (h() - 0.5) * 0.5], unite([(i - 1.5) * 0.28, 1, 0]), 1.55 + h() * 0.25, 2);
}
/** Palme couchée de gauche à droite : folioles fines, vrillées, plus courtes aux deux bouts. */
function palme(T, h) {
  const V = [[0.22, 0.30, 0.13], [0.38, 0.46, 0.20], [0.58, 0.60, 0.33]]; T.tige([-1, 0, 0], [0.96, 0, 0], 0.055, 0.008, [0.55, 0.53, 0.30]);
  for (let i = 0; i < 150; i++) { const t = (i + h() * 0.8) / 150, x = -0.86 + t * 1.84, c = i % 2 ? 1 : -1, l = 0.96 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.80)), 0.6) * (0.82 + h() * 0.2), av = 0.10 + t * 0.10, z = (h() - 0.3) * 0.5, coul = h() < 0.05 ? [0.62, 0.52, 0.32] : mel(mel(V[0], V[1], h()), V[2], h() * h()), pts = [0, 0.35, 0.7, 1].map((s) => [x + av * s * 1.0 + s * s * 0.03, c * l * s, z * s - 0.2 * s * s]); T.lame(pts, unite([1, -c * 0.1, 0.35 * (h() - 0.5)]), (s) => 0.0062 * (1.15 - s) * (s < 0.1 ? 0.7 : 1), () => coul); }
}
/** Silhouettes de plantes sèches de septembre, peintes comme les autres : chardon, fenouil, folle avoine, férule. */
function chardon(T, h) { const S = [0.66, 0.58, 0.42], O = [0.50, 0.44, 0.31]; const pousser = (P, d, L, r, n) => { const Q = P.map((v, k) => v + d[k] * L); T.tige(P, Q, r, r * 0.7, mel(O, S, h())); for (let i = 0; i < 5; i++) { const s = 0.1 + h() * 0.85, A = P.map((v, k) => v + (Q[k] - v) * s), c = h() < 0.5 ? -1 : 1, l = 0.13 + h() * 0.13; T.lame([A, [A[0] + c * l * 0.5, A[1] + l * 0.2, A[2] + 0.05], [A[0] + c * l, A[1] - l * 0.1 + h() * 0.1, A[2]]], [0.2, 1, 0], (t) => 0.02 * (1 - t) + 0.003, () => mel(O, S, h())); }
    if (n === 0) { for (let i = 0; i < 46; i++) { const a = h() * 6.283, o = h() * 1.25, D = unite([Math.sin(o) * Math.cos(a) + d[0] * 0.3, Math.cos(o) + 0.1, Math.sin(o) * Math.sin(a)]), l = 0.075 + h() * 0.035; T.lame([Q, Q.map((v, k) => v + D[k] * l)], unite([D[1], -D[0], 0.1]), (t) => 0.012 * (1 - t) + 0.002, () => (o < 0.5 ? [0.62, 0.48, 0.42] : mel(S, [0.8, 0.72, 0.55], h()))); } return; }
    for (let i = 0; i < 2 + (h() * 1.6 | 0); i++) pousser(Q, unite([d[0] + (h() - 0.5) * 1.1, 1, (h() - 0.5) * 0.8]), L * (0.55 + h() * 0.3), r * 0.75, n - 1); }; pousser([0, -1, 0], unite([(h() - 0.5) * 0.15, 1, 0]), 0.62, 0.018, 2); }
function fenouil(T, h) { const S = [0.60, 0.55, 0.32], G = [0.42, 0.46, 0.22]; for (let b = 0; b < 4; b++) { let P = [(b - 1.5) * 0.07, -1, (h() - 0.5) * 0.4], d = unite([(b - 1.5) * 0.14, 1, 0]); const H = 1.35 + h() * 0.5; for (let i = 0; i < 5; i++) { const Q = P.map((v, k) => v + d[k] * H / 5); T.tige(P, Q, 0.013 - i * 0.0015, 0.0115 - i * 0.0015, mel(G, S, h())); for (let q = 0; q < 26; q++) { const a = h() * 6.283, l = 0.10 + h() * 0.16; T.lame([Q, [Q[0] + Math.cos(a) * l * 0.6, Q[1] + 0.05 + h() * 0.08, Q[2]], [Q[0] + Math.cos(a) * l, Q[1] + 0.02 + Math.sin(a) * l * 0.6, Q[2] + (h() - 0.5) * 0.2]], [0.3, 1, 0], () => 0.0028, () => mel(G, S, h())); } P = Q; d = unite([d[0] + (h() - 0.5) * 0.25, 1, 0]); } for (let q = 0; q < 15; q++) { const a = (q / 15 - 0.5) * 2.3, l = 0.20, E = [P[0] + Math.sin(a) * l, P[1] + Math.cos(a) * l * 0.55, P[2] + (h() - 0.5) * 0.15]; T.tige(P, E, 0.003, 0.0025, S); for (let e = 0; e < 9; e++) { const D = [E[0] + (h() - 0.5) * 0.08, E[1] + h() * 0.04, E[2]]; T.tige(E, D, 0.002, 0.002, S); T.tige([D[0] - 0.007, D[1], D[2]], [D[0] + 0.007, D[1] + 0.004, D[2]], 0.006, 0.006, mel(S, [0.72, 0.62, 0.30], h())); } } } }
function folle(T, h) { const S = [0.72, 0.62, 0.40], O = [0.55, 0.45, 0.27]; for (let i = 0; i < 34; i++) { const a = (h() - 0.5) * 1.0, H = 1.0 + h() * 0.92, c = mel(O, S, h()), x = (h() - 0.5) * 0.28, z = (h() - 0.5) * 0.6, pts = [0, 0.3, 0.6, 0.85, 1].map((s) => [x + a * s * s * 0.75, -1 + H * (s - s * s * Math.abs(a) * 0.28), z]); T.lame(pts, [1, 0, 0.2], (s) => 0.0062 * (1 - 0.7 * s), () => c); if (i % 2) for (let e = 0; e < 13; e++) { const s = 0.62 + e * 0.03, k = s > 0.85 ? 3 : 2, f = (s - [0, 0.3, 0.6, 0.85][k]) / [0.3, 0.3, 0.25, 0.15][k], Q = pts[k].map((v, j) => v + (pts[k + 1][j] - v) * f), g = e % 2 ? 1 : -1, E = [Q[0] + g * (0.045 + h() * 0.03), Q[1] - 0.012, z]; T.tige(Q, E, 0.0018, 0.0014, c); T.lame([E, [E[0] + g * 0.006, E[1] - 0.045, z]], [1, 0, 0], (t) => 0.011 * (1 - t) + 0.002, () => mel(c, [0.85, 0.77, 0.55], h())); } } }
function ferule(T, h) { const S = [0.55, 0.45, 0.30]; T.tige([0, -1, 0], [0.05, 0.35, 0], 0.028, 0.017, S); for (let b = 0; b < 9; b++) { const a = (b / 8 - 0.5) * 2.6, P = [0.03, -0.1 + (b % 3) * 0.2, 0], Q = [P[0] + Math.sin(a) * 0.42, P[1] + 0.28 + Math.cos(a) * 0.35, (h() - 0.5) * 0.3]; T.tige(P, Q, 0.011, 0.007, S); for (let q = 0; q < 18; q++) { const t = h() * 6.283, l = 0.13 * Math.sqrt(h()), E = [Q[0] + Math.cos(t) * l, Q[1] + 0.05 + Math.sin(t) * l * 0.6, Q[2]]; T.tige(Q, E, 0.003, 0.002, S); T.tige([E[0] - 0.014, E[1], E[2]], [E[0] + 0.014, E[1] + 0.006, E[2]], 0.01, 0.01, mel(S, [0.7, 0.6, 0.42], h())); } } }

const GENRES = { pin, cypres, figuier, tamaris, palme, chardon, fenouil, folle, ferule };
/** Triangles d'un rameau modelé, prêts pour la cuisson. */
export function modeler(genre, graine) { const T = new Tas(); GENRES[genre](T, hasard(graine)); for (let i = 0; i < T.d.length; i += 11) { T.d[i] = Math.max(-1, Math.min(1, T.d[i])); T.d[i + 1] = Math.max(-1, Math.min(1, T.d[i + 1])); } return T.d; }
