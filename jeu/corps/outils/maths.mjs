// Petits calculs communs aux outils du corps. Repère de fabrication : +Z devant, +X à gauche ; `versJeu` retourne vers -Z devant.
export const borner = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mixer = (a, b, t) => a + (b - a) * t;
export const adoucir = (a, b, x) => { const t = borner((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const courbe = (L, x) => { if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x <= L[i][0]) return mixer(L[i - 1][1], L[i][1], (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L.at(-1)[1]; };
export const frac = (x) => x - Math.floor(x);
export const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = (a) => Math.hypot(a[0], a[1], a[2]);
export const unite = (a) => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Quaternions [x, y, z, w]
export const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qInv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qAxe = (v, a) => { const u = unite(v), s = Math.sin(a / 2); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(a / 2)]; };
export const qVec = (q, v) => { const u = [q[0], q[1], q[2]], t = fois(croix(u, v), 2); return plus(plus(v, fois(t, q[3])), croix(u, t)); };
/** Lacet, puis tangage, puis roulis (ordre YXZ). */
export const qYXZ = (x, y, z) => qMul(qMul(qAxe([0, 1, 0], y), qAxe([1, 0, 0], x)), qAxe([0, 0, 1], z));
/** Rotation dont les colonnes sont X, Y, Z. */
export function qBase(X, Y, Z) {
  const t = X[0] + Y[1] + Z[2]; let q, s;
  if (t > 0) { s = 2 * Math.sqrt(t + 1); q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; }
  else if (X[0] > Y[1] && X[0] > Z[2]) { s = 2 * Math.sqrt(1 + X[0] - Y[1] - Z[2]); q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; }
  else if (Y[1] > Z[2]) { s = 2 * Math.sqrt(1 + Y[1] - X[0] - Z[2]); q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; }
  else { s = 2 * Math.sqrt(1 + Z[2] - X[0] - Y[1]); q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; }
  const l = Math.hypot(...q); return q.map((x) => x / l);
}
/** Plus courte rotation qui mène a sur b. */
export function qVers(a, b) { const u = unite(a), v = unite(b), c = croix(u, v), w = 1 + point(u, v); if (w < 1e-6) return qAxe([0, 0, 1], Math.PI); const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; }
/** Angle de q autour de l'axe v. */
export function torsion(q, v) { const a = 2 * Math.atan2(q[0] * v[0] + q[1] * v[1] + q[2] * v[2], q[3]); return Math.atan2(Math.sin(a), Math.cos(a)); }
export const versJeu = (v) => [-v[0], v[1], -v[2]];
export const qJeu = (q) => [-q[0], q[1], -q[2], q[3]];

/** Hasard qui se répète : une même graine donne toujours la même suite. */
export function hasard(g) { let a = g >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
