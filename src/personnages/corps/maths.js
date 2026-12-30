// Petites fonctions partagées par tous les personnages (sans allocation dans les boucles).

export const TAU = Math.PI * 2;
export const borner = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mixer = (a, b, t) => a + (b - a) * t;
/** Transition douce de 0 (x <= a) à 1 (x >= b). */
export function adoucir(a, b, x) {
  const t = borner((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
/** Amortissement exponentiel indépendant de la cadence d'images. */
export const suivre = (a, b, raideur, dt) => a + (b - a) * (1 - Math.exp(-raideur * dt));
export const frac = (x) => x - Math.floor(x);
/** Cloche : 0 aux bords, 1 au milieu de [0, 1]. */
export const cloche = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 2);

/** Générateur pseudo-aléatoire reproductible. */
export function hasard(graine = 1) {
  let a = (Math.floor(graine * 7919) + 0x6d2b79f5) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lecture d'une courbe [[x, y], ...] triée, interpolée linéairement. */
export function courbe(points, x) {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const b = points[i];
    if (x <= b[0]) {
      const a = points[i - 1];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
  }
  return points[points.length - 1][1];
}

/** Bruit doux à une dimension, dans [-1, 1]. */
export const onduler = (t, k = 0) => 0.6 * Math.sin(t * 1.7 + k * 2.1) + 0.4 * Math.sin(t * 2.9 + k * 5.3 + 1.3);

/**
 * Lecture douce d'une table triée [[x, a, b...], ...] : colonne k, interpolée en Catmull-Rom
 * (tangentes adaptées à l'écart des points), pour des profils ronds sans cassure.
 */
export function courbeDouce(T, x, k = 1) {
  const n = T.length;
  if (x <= T[0][0]) return T[0][k];
  if (x >= T[n - 1][0]) return T[n - 1][k];
  let i = 1;
  while (T[i][0] < x) i++;
  const a = T[i - 1], b = T[i], h = b[0] - a[0], t = (x - a[0]) / h, d = (b[k] - a[k]) / h;
  const pente = (p, q, r) => { const u = q[0] - p[0], v = r[0] - q[0]; return (((q[k] - p[k]) / u) * v + ((r[k] - q[k]) / v) * u) / (u + v); };
  const m0 = i > 1 ? pente(T[i - 2], a, b) : d, m1 = i < n - 1 ? pente(a, b, T[i + 1]) : d;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * m1;
}

/** Bosse lisse centrée en 0, de largeur r. */
export const bosse = (d2, r) => Math.exp(-d2 / (r * r));
