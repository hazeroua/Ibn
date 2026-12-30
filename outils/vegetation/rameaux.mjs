// Du feuillage aux rameaux : les feuilles d'un scan sont réunies en bouquets, chaque bouquet devient deux cartes cintrées
// qui portent la photo d'un vrai bouquet du même arbre. Tout est déterministe.

export function hasard(g) { let a = g >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const unite = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Réunit des points pesés en `n` bouquets ronds (k-moyennes). Renvoie pour chaque point son bouquet, et les centres. */
export function grouper(c, w, n, h) {
  const m = w.length, centres = new Float32Array(n * 3), dans = new Int32Array(m);
  // Départ : des points assez loin les uns des autres
  const ordre = Array.from({ length: m }, (_, i) => i); for (let i = m - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
  n = Math.min(n, m); for (let k = 0; k < n; k++) { let b = ordre[k], d0 = -1; for (let e = 0; e < 6; e++) { const i = ordre[Math.floor(h() * m)]; let d = 1e9; for (let q = Math.max(0, k - 400); q < k; q++) d = Math.min(d, (c[3 * i] - centres[3 * q]) ** 2 + (c[3 * i + 1] - centres[3 * q + 1]) ** 2 + (c[3 * i + 2] - centres[3 * q + 2]) ** 2); if (d > d0) { d0 = d; b = i; } } centres.set([c[3 * b], c[3 * b + 1], c[3 * b + 2]], 3 * k); }
  for (let tour = 0; tour < 5; tour++) {
    const s = new Float64Array(n * 4);
    for (let i = 0; i < m; i++) { const x = c[3 * i], y = c[3 * i + 1], z = c[3 * i + 2]; let d0 = 1e9, k0 = 0; for (let k = 0; k < n; k++) { const a = x - centres[3 * k], b = y - centres[3 * k + 1], e = z - centres[3 * k + 2], d = a * a + b * b + e * e; if (d < d0) { d0 = d; k0 = k; } } dans[i] = k0; s[4 * k0] += x * w[i]; s[4 * k0 + 1] += y * w[i]; s[4 * k0 + 2] += z * w[i]; s[4 * k0 + 3] += w[i]; }
    for (let k = 0; k < n; k++) if (s[4 * k + 3] > 0) for (let e = 0; e < 3; e++) centres[3 * k + e] = s[4 * k + e] / s[4 * k + 3];
  }
  return { dans, centres, n };
}

/** Axes d'un nuage de points pesés : [grand, moyen, petit], par itérations de Jacobi. */
function axes(pts, w, c) {
  const A = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < w.length; i++) { const x = pts[3 * i] - c[0], y = pts[3 * i + 1] - c[1], z = pts[3 * i + 2] - c[2], p = w[i]; A[0] += p * x * x; A[1] += p * x * y; A[2] += p * x * z; A[3] += p * y * y; A[4] += p * y * z; A[5] += p * z * z; }
  let M = [[A[0], A[1], A[2]], [A[1], A[3], A[4]], [A[2], A[4], A[5]]], V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let t = 0; t < 12; t++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) { if (Math.abs(M[p][q]) < 1e-14) continue; const f = 0.5 * Math.atan2(2 * M[p][q], M[q][q] - M[p][p]), co = Math.cos(f), si = Math.sin(f); for (let k = 0; k < 3; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = co * a - si * b; M[k][q] = si * a + co * b; } for (let k = 0; k < 3; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = co * a - si * b; M[q][k] = si * a + co * b; } for (let k = 0; k < 3; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = co * a - si * b; V[k][q] = si * a + co * b; } }
  const o = [0, 1, 2].sort((a, b) => M[b][b] - M[a][a]); return o.map((i) => [V[0][i], V[1][i], V[2][i]]);
}

/**
 * Bouquets d'un feuillage. c, w : centres et aires des feuilles ; r : demi-taille des feuilles.
 * Chacun : { c, a (vers le bout), b, n, ha, hb, w, feuilles, sortie }.
 */
export function bouquets(c, w, r, n, h, coeur) {
  const g = grouper(c, w, n, h), listes = Array.from({ length: g.n }, () => []); g.dans.forEach((k, i) => listes[k].push(i)); const B = [];
  for (let k = 0; k < g.n; k++) {
    const l = listes[k]; if (!l.length) continue; const ce = [g.centres[3 * k], g.centres[3 * k + 1], g.centres[3 * k + 2]], pts = new Float32Array(l.length * 3), po = new Float32Array(l.length); l.forEach((i, j) => { pts.set([c[3 * i], c[3 * i + 1], c[3 * i + 2]], 3 * j); po[j] = w[i]; });
    const sortie = unite([ce[0] - coeur[0], (ce[1] - coeur[1]) * 0.8, ce[2] - coeur[2]]), ax = l.length > 3 ? axes(pts, po, ce) : [sortie, unite(croix(sortie, [0.3, 1, 0.2])), [0, 1, 0]];
    let a = ax[0]; if (dot(a, sortie) < 0) a = a.map((v) => -v); a = unite(a.map((v, e) => v + sortie[e] * 0.8)); // le bout du rameau va vers le dehors
    let nn = ax[2]; if (Math.abs(dot(nn, a)) > 0.9) nn = [0.2, 1, 0.1]; nn = unite(nn.map((v, e) => v - a[e] * dot(nn, a))); if (nn[1] + dot(nn, sortie) * 0.6 < 0) nn = nn.map((v) => -v); const b = croix(a, nn);
    let ha = 0, hb = 0, A = [], Bb = []; for (const i of l) { const d = [c[3 * i] - ce[0], c[3 * i + 1] - ce[1], c[3 * i + 2] - ce[2]]; A.push(Math.abs(dot(d, a)) + r[i] * 0.8); Bb.push(Math.abs(dot(d, b)) + r[i] * 0.8); }
    A.sort((x, y) => x - y); Bb.sort((x, y) => x - y); ha = A[Math.floor(A.length * 0.94)]; hb = Bb[Math.floor(Bb.length * 0.94)]; const q = Math.max(ha, hb); ha = Math.max(ha, q * 0.62); hb = Math.max(hb, q * 0.62);
    B.push({ c: ce, a, b, n: nn, ha, hb, w: po.reduce((x, y) => x + y, 0), feuilles: l, sortie });
  }
  return B;
}

/** Ombre propre : ce que les autres bouquets cachent du ciel et du dehors. Écrit b.jour, de 0,25 à 1. */
export function eclairer(B, taille) {
  const O = B.map((b) => { let s = 0; const d = unite([b.sortie[0] * 0.7, b.sortie[1] * 0.5 + 0.75, b.sortie[2] * 0.7]); for (const o of B) { if (o === b) continue; const v = [o.c[0] - b.c[0], o.c[1] - b.c[1], o.c[2] - b.c[2]], t = dot(v, d); if (t < 0.02 || t > taille * 0.32) continue; const p = dot(v, v) - t * t, q = taille * 0.055; if (p < q * q * 4) s += o.w * Math.exp(-p / (q * q)); } return s; });
  const tri = [...O].sort((a, b) => a - b), k = 1.1 / (tri[Math.floor(tri.length * 0.6)] || 1); B.forEach((b, i) => { b.jour = 0.25 + 0.75 / (1 + (O[i] * k) ** 1.5); });
}

/** Choisit les bouquets modèles à photographier : bien garnis, tous différents. */
export function choisirModeles(B, n, h) {
  const bons = [...B].filter((b) => b.feuilles.length > 2).sort((a, b) => b.w - a.w).slice(Math.floor(B.length * 0.04), Math.max(n + 1, Math.floor(B.length * 0.55))), r = []; for (let i = 0; i < n; i++) r.push(bons[Math.min(bons.length - 1, Math.floor(((i + h() * 0.8) / n) * bons.length))]); return r;
}

/** Sommets réunis en un seul tampon : tronc, branches et cartes. */
export class Forme {
  constructor() { this.p = []; this.n = []; this.u = []; this.x = []; this.i = []; }
  get sommets() { return this.p.length / 3; }
  get triangles() { return this.i.length / 3; }
  /** x : [couche, souplesse, genre (0 bois, 1 feuille, 2 herbe), nuance], 0 à 255 */
  sommet(p, n, jour, u, x) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2], jour); this.u.push(u[0], u[1]); this.x.push(x[0], x[1], x[2], x[3]); return this.sommets - 1; }
  /** Maillage d'origine, réduit : garde ses normales et ses images. `placer(u)` range l'image dans sa couche. */
  maillage({ P, N, U }, T, couche, { jour = () => 1, souple = () => 0, genre = 0, uv = (u, v) => [u, v], place = (p) => p, nuance = 128 } = {}) {
    const vus = new Map(); for (const v of T) { let k = vus.get(v); if (k === undefined) { const p = place([P[3 * v], P[3 * v + 1], P[3 * v + 2]]); k = this.sommet(p, [N[3 * v], N[3 * v + 1], N[3 * v + 2]], jour(p), uv(U[2 * v], U[2 * v + 1]), [couche, souple(p) * 255, genre, nuance]); vus.set(v, k); } this.i.push(k); }
  }
  /** Carte cintrée : deux pans de part et d'autre de la nervure, bout retombant. */
  carte(b, axeB, axeN, cellule, couche, coeur, taille, souple, nuance, cintre = 0.22) {
    const { c, a, ha, hb } = b, [u0, v0, u1, v1] = cellule, base = this.sommets;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
      const s = i - 1, t = j * 2 - 1, creux = (1 - Math.abs(s) * 1.6) * cintre * hb - (j ? 0.16 * ha : 0), p = c.map((v, e) => v + a[e] * ha * t + axeB[e] * hb * s + axeN[e] * creux);
      const dehors = unite([p[0] - coeur[0], (p[1] - coeur[1]) * 0.9, p[2] - coeur[2]]), n = unite(dehors.map((v, e) => v * 0.8 + axeN[e] * 0.35 + (p[e] - c[e]) / Math.max(ha, hb) * 0.3 + (e === 1 ? 0.25 : 0)));
      this.sommet(p, n, b.jour * (0.82 + 0.18 * j), [u0 + (u1 - u0) * (i / 2), v1 + (v0 - v1) * j], [couche, Math.min(255, souple(p) * (0.75 + 0.5 * j) * 255), 1, nuance]);
    }
    for (const [x, y, z] of [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]]) this.i.push(base + x, base + y, base + z);
  }
  /** Habille des bouquets de cartes prises au hasard parmi les cellules. */
  feuillage(B, cellules, couche, coeur, taille, h, { souple, croisees = 2, ampleur = 1.12, cintre = 0.22 }) {
    for (const b of B) {
      const g = { ...b, ha: b.ha * ampleur, hb: b.hb * ampleur }, t0 = (h() - 0.5) * 0.6, nu = 128 + (h() - 0.5) * 150;
      for (let k = 0; k < croisees; k++) {
        const t = t0 + (k * Math.PI) / croisees, co = Math.cos(t), si = Math.sin(t), axB = b.b.map((v, e) => v * co + b.n[e] * si), axN = b.n.map((v, e) => v * co - b.b[e] * si); let ce = cellules[Math.floor(h() * cellules.length)]; if (h() < 0.5) ce = [ce[2], ce[1], ce[0], ce[3]];
        this.carte(g, axB, axN, ce, couche, coeur, taille, souple, nu, cintre);
      }
    }
  }
}
