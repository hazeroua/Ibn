// Subdivision lisse (Loop) des têtes et des mains, pour les gros plans : chaque triangle en donne quatre,
// et la surface s'arrondit. Les expressions et les pesées passent par les mêmes moyennes : tout reste d'accord.
import { ARTICULATIONS, EXPRESSIONS, NOMS_EXPRESSIONS, lireTete, lireMain } from './donnees.js';

/** Voisinage d'un maillage : arêtes (a, b, sommets opposés c et d ou -1) et nouveaux triangles. */
function relier(n, index) {
  const cles = new Map(), A = [], B = [], C = [], D = [], F = new Uint32Array(index.length * 4);
  const arete = (a, b, c) => {
    const k = a < b ? a * 65536 + b : b * 65536 + a; let e = cles.get(k);
    if (e === undefined) { e = A.length; cles.set(k, e); A.push(a); B.push(b); C.push(c); D.push(-1); } else D[e] = c;
    return n + e;
  };
  for (let i = 0, o = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2], x = arete(a, b, c), y = arete(b, c, a), z = arete(c, a, b);
    for (const v of [a, x, z, x, b, y, z, y, c, x, y, z]) F[o++] = v;
  }
  const val = new Uint8Array(n), bord = new Uint8Array(n);
  for (let e = 0; e < A.length; e++) { val[A[e]]++; val[B[e]]++; if (D[e] < 0) bord[A[e]] = bord[B[e]] = 1; }
  return { n, A, B, C, D, val, bord, index: F, total: n + A.length };
}

/** Applique les masques de Loop à un champ de k nombres par sommet. */
function lisserChamp({ n, A, B, C, D, val, bord, total }, champ, k) {
  const r = new Float32Array(total * k), s = new Float32Array(n * k);
  for (let e = 0; e < A.length; e++) {
    const a = A[e] * k, b = B[e] * k, c = C[e] * k, d = D[e] * k, o = (n + e) * k, libre = D[e] < 0;
    for (let w = 0; w < k; w++) {
      r[o + w] = libre ? (champ[a + w] + champ[b + w]) / 2 : 0.375 * (champ[a + w] + champ[b + w]) + 0.125 * (champ[c + w] + champ[d + w]);
      if (libre || !bord[A[e]]) s[a + w] += champ[b + w];
      if (libre || !bord[B[e]]) s[b + w] += champ[a + w];
    }
  }
  for (let i = 0; i < n; i++) {
    const q = bord[i] ? 1 / 8 : val[i] > 3 ? 3 / (8 * val[i]) : 3 / 16, m = bord[i] ? 0.75 : 1 - val[i] * q;
    for (let w = 0; w < k; w++) r[i * k + w] = val[i] ? champ[i * k + w] * m + s[i * k + w] * q : champ[i * k + w];
  }
  return r;
}

export function normales(p, index) {
  const n = new Float32Array(p.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const o of [a, b, c]) { n[o] += x; n[o + 1] += y; n[o + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

const cache = new Map(); let toposTete = null;
/** Tête subdivisée, mêmes champs que `lireTete`, avec en plus `ecarts` : une liste dense de déplacements par expression. */
export function teteFine(nom) {
  let r = cache.get(nom); if (r) return r;
  const q = lireTete(nom, 4);
  if (!toposTete) {
    const T = relier(q.nb, q.index), dense = NOMS_EXPRESSIONS.map((x) => { const e = EXPRESSIONS[x], d = new Float32Array(3 * q.nb); e.rangs.forEach((i, k) => { for (let w = 0; w < 3; w++) d[3 * i + w] = e.d[3 * k + w]; }); return lisserChamp(T, d, 3); });
    toposTete = { T, dense, canon: lisserChamp(T, q.canon, 3), poids: lisserChamp(T, q.poids, 3), ao: lisserChamp(T, q.ao, 1) };
  }
  const { T, dense, canon, poids, ao } = toposTete, p = lisserChamp(T, q.p, 3);
  r = { p, n: normales(p, T.index), canon, poids, ao, yeux: q.yeux, echelle: q.echelle, index: T.index, nb: T.total, ecarts: dense };
  cache.set(nom, r);
  return r;
}

/** Pesées d'une main, adoucies de proche en proche : sans cela, chaque pli du doigt se hérisse. Garde les quatre os les plus forts. */
function peserMain(q, T) {
  const K = 17, os = new Uint8Array(4 * q.nb), poids = new Float32Array(4 * q.nb); let d = new Float32Array(K * q.nb);
  for (let i = 0; i < q.nb; i++) for (let w = 0; w < 4; w++) d[K * i + q.os[4 * i + w]] += q.poids[4 * i + w];
  for (let k = 0; k < 2; k++) d = lisserChamp(T, d, K).slice(0, K * q.nb);
  for (let i = 0; i < q.nb; i++) {
    const l = Array.from({ length: K }, (_, k) => [d[K * i + k], k]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = l.reduce((x, e) => x + e[0], 0) || 1;
    l.forEach(([p, k], w) => { os[4 * i + w] = k; poids[4 * i + w] = (255 * p) / t; });
  }
  return { os, poids };
}

/** Main de gros plan : mêmes sommets que le maillage entier, mais adoucis (les plis de l'âge du modèle d'origine se hérissent). `ongle` : 0 à 1. */
export function mainFine(nom) {
  const cle = 'main ' + nom; let r = cache.get(cle); if (r) return r;
  const q = lireMain(nom, 4), T = relier(q.nb, q.index); let p = q.p.slice(0, 3 * q.nb); const passes = nom === 'vieux' ? 3 : 1;
  if (nom === 'vieux') { const a = lireMain('adulte', 4).p; for (let i = 0; i < p.length; i++) p[i] = 0.45 * p[i] + 0.55 * a[i]; }
  for (let i = 0; i < passes; i++) p = lisserChamp(T, p, 3).slice(0, 3 * q.nb);
  // Tendons : quatre cordes du poignet aux jointures, plus saillantes chez les vieux. Ongles : dos du dernier os de chaque doigt.
  const n0 = normales(p, q.index), ongle = new Float32Array(q.nb), f = nom === 'vieux' ? 0.0016 : nom === 'adulte' ? 0.0007 : 0.0003, A = ARTICULATIONS;
  for (let i = 0; i < q.nb; i++) {
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2];
    if (y < 0.88 && y > 0.775 && n0[3 * i] > 0.2) for (let d = 2; d <= 5; d++) { const j = A[d + '-1'], t = (0.88 - y) / (0.88 - j[1]), zc = -0.005 + (j[2] + 0.005) * t, e = f * Math.exp(-(((z - zc) / 0.0032) ** 2)) * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.92 + 0.04))) ** 0.6; for (let w = 0; w < 3; w++) p[3 * i + w] += n0[3 * i + w] * e; }
    let gros = 0, k = 0; for (let w = 0; w < 4; w++) if (q.poids[4 * i + w] > gros) { gros = q.poids[4 * i + w]; k = q.os[4 * i + w]; }
    if (k > 1 && (k - 2) % 3 === 2) {
      const d = (k - 2 - 2) / 3 + 1, a = A[d + '-2'], b = A[d + '-3'], u = [0, 1, 2].map((w) => b[w] - a[w]), l = Math.hypot(...u), t = ((x - b[0]) * u[0] + (y - b[1]) * u[1] + (z - b[2]) * u[2]) / l;
      const v = d === 1 ? [0, -0.3, -0.95] : [-1, 0, 0], m = (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / l, dos = v.map((c, w) => -(c - (m * u[w]) / l)), ld = Math.hypot(...dos), h = (n0[3 * i] * dos[0] + n0[3 * i + 1] * dos[1] + n0[3 * i + 2] * dos[2]) / ld;
      ongle[i] = t > (d === 1 ? 0.012 : 0.0085) && h > 0.55 ? 1 : 0;
    }
  }
  r = { ...q, ...peserMain(q, T), p, n: normales(p, q.index), ongle };
  cache.set(cle, r);
  return r;
}
