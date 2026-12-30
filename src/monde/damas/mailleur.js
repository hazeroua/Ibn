/**
 * Mailleur du décor de Damas : volumes lisses, arêtes adoucies, UV en mètres, matière par sommet (`aMat`).
 * Une couleur est un entier sRGB, un [r, g, b] linéaire, ou une fonction (x, y, z, u, v) → [r, g, b] linéaire.
 * Repère courant : poser(x, y, z, ry, rx, rz) … fin().
 */
import * as THREE from 'three';

const memo = new Map(), K = new THREE.Color();
/** Entier sRGB → [r, g, b] linéaire. */
export function teinte(h) { if (typeof h !== 'number') return h; let t = memo.get(h); if (!t) { K.set(h); memo.set(h, (t = [K.r, K.g, K.b])); } return t; }
export const ton = (c, k) => { const t = teinte(c); return [t[0] * k, t[1] * k, t[2] * k]; };
export const meler = (a, b, u) => { const p = teinte(a), q = teinte(b); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u]; };
export const lisse = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const V = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), UN = new THREE.Vector3(1, 1, 1);

export class Mailleur {
  /** detail : { n, sub } réduit les tours et les tubes (objets répétés, lointains). */
  constructor(detail = null) { this.detail = detail; this.p = []; this.c = []; this.u = []; this.m = []; this.i = []; this.n = []; this.pile = []; this.M = new THREE.Matrix4(); this.mat = 0; }
  poser(x, y, z, ry = 0, rx = 0, rz = 0) { this.pile.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), UN)); return this; }
  fin() { this.M = this.pile.pop(); return this; }
  matiere(m) { this.mat = m; return this; }

  /**
   * Nappe (nu x nv) lisse. point(u, v) → [x, y, z] ; u, v de 0 à 1. Normales moyennées.
   * uv : [mètres selon u, mètres selon v] ou (u, v) → [s, t]. fermeU : raccord. envers : retourne les faces.
   */
  nappe(nu, nv, point, couleur, { uv = null, fermeU = false, envers = false } = {}) {
    const base = this.p.length / 3, L = nu + 1, P = [], cote = envers ? -1 : 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(point(i / nu, j / nv));
    let lu = 0, lv = 0; // sans indication : longueurs moyennes des lignes et des colonnes
    if (!uv) { const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j = nv >> 1, k = nu >> 1; for (let i = 0; i < nu; i++) lu += d(P[j * L + i], P[j * L + i + 1]); for (let q = 0; q < nv; q++) lv += d(P[q * L + k], P[(q + 1) * L + k]); }
    const N = new Float32Array(P.length * 3);
    const face = (a, b, c) => { const A = P[a], B = P[b], C = P[c], x1 = B[0] - A[0], y1 = B[1] - A[1], z1 = B[2] - A[2], x2 = C[0] - A[0], y2 = C[1] - A[1], z2 = C[2] - A[2], nx = (y1 * z2 - z1 * y2) * cote, ny = (z1 * x2 - x1 * z2) * cote, nz = (x1 * y2 - y1 * x2) * cote; for (const q of [a, b, c]) { N[q * 3] += nx; N[q * 3 + 1] += ny; N[q * 3 + 2] += nz; } };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * L + i, b = a + 1, c = a + L, d = c + 1; face(a, b, d); face(a, d, c); if (envers) this.i.push(base + a, base + d, base + b, base + a, base + c, base + d); else this.i.push(base + a, base + b, base + d, base + a, base + d, base + c); }
    if (fermeU) for (let j = 0; j <= nv; j++) { const a = j * L * 3, b = a + nu * 3; for (let k = 0; k < 3; k++) N[a + k] = N[b + k] = N[a + k] + N[b + k]; }
    const f = typeof couleur === 'function' ? couleur : null, fixe = f ? null : teinte(couleur);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = j * L + i, q = P[k], u = i / nu, v = j / nv; V.set(q[0], q[1], q[2]).applyMatrix4(this.M); this.p.push(V.x, V.y, V.z);
      V.set(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]); if (V.lengthSq() < 1e-20) V.set(0, 1, 0); V.transformDirection(this.M); this.n.push(V.x, V.y, V.z);
      const c = f ? f(q[0], q[1], q[2], u, v) : fixe; this.c.push(c[0], c[1], c[2]); this.m.push(this.mat);
      if (!uv) this.u.push(u * lu, v * lv); else if (typeof uv === 'function') { const t = uv(u, v); this.u.push(t[0], t[1]); } else this.u.push(u * uv[0], v * uv[1]);
    }
    return this;
  }

  /** Solide de révolution. profil : [[rayon, hauteur], ...] de bas en haut ; relief(angle, v) multiplie le rayon. fil : sens du bois. */
  tour(x, y, z, profil, n, couleur, { relief = null, sub = 1, fil = false } = {}) {
    if (this.detail) { n = Math.max(5, Math.round(n * this.detail.n)); sub = Math.min(sub, this.detail.sub); }
    const L = profil.length - 1, lire = (v, k) => { const s = v * L, i = Math.min(L - 1, Math.floor(s)), t = s - i; if (sub === 1) return profil[i][k] + (profil[i + 1][k] - profil[i][k]) * t; const g = (q) => profil[Math.max(0, Math.min(L, q))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d))); };
    let long = 0, R = 0; for (let i = 0; i <= L; i++) { R = Math.max(R, profil[i][0]); if (i) long += Math.hypot(profil[i][0] - profil[i - 1][0], profil[i][1] - profil[i - 1][1]); }
    const tr = 6.2832 * R;
    this.poser(x, y, z); this.nappe(n, L * sub, (u, v) => { const a = -u * 6.283185, r = Math.max(0, lire(v, 0)) * (relief ? relief(u * 6.283185, v) : 1); return [Math.cos(a) * r, lire(v, 1), Math.sin(a) * r]; }, couleur, { fermeU: true, uv: fil ? (u, v) => [v * long, u * tr] : [tr, long] }); return this.fin();
  }

  /** Boîte à arêtes adoucies, posée sur y. k : rayon de l'adouci ; gauche(p) déforme (usure, bombé). Le fil suit x. */
  boite(x, y, z, lx, ly, lz, couleur, { k = 0.012, deformer = null, n = 1, fil = 'x' } = {}) {
    k = Math.min(k, lx * 0.45, ly * 0.45, lz * 0.45); this.poser(x, y + ly / 2, z);
    const H = [lx / 2, ly / 2, lz / 2], c = typeof couleur === 'function' ? couleur : teinte(couleur);
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { // six faces, chacune avec son bord arrondi ; normales de sphère aux arêtes
      const b = (a + 1) % 3, d = (a + 2) % 3, pas = (h, m) => { const t = [-h, -h + k * 0.3, -h + k]; for (let q = 1; q < m; q++) t.push(-h + k + (2 * (h - k) * q) / m); t.push(h - k, h - k * 0.3, h); return t; };
      const U = pas(H[b], n), W = pas(H[d], n), base = this.p.length / 3;
      for (const w of W) for (const u of U) {
        const q = [0, 0, 0]; q[a] = s * H[a]; q[b] = u; q[d] = w; const nn = [0, 0, 0], r = [0, 0, 0];
        for (let e = 0; e < 3; e++) { const m = Math.max(-H[e] + k, Math.min(H[e] - k, q[e])); nn[e] = q[e] - m; r[e] = m; } const l = Math.hypot(...nn) || 1; for (let e = 0; e < 3; e++) { nn[e] /= l; q[e] = r[e] + nn[e] * k; }
        const f = typeof c === 'function' ? c(q[0], q[1], q[2], u, w) : c, g = deformer ? deformer(q[0], q[1], q[2]) : q;
        V.set(g[0], g[1], g[2]).applyMatrix4(this.M); this.p.push(V.x, V.y, V.z); V.set(...nn).transformDirection(this.M); this.n.push(V.x, V.y, V.z); this.c.push(f[0], f[1], f[2]); this.m.push(this.mat);
        const t = fil === 'x' ? (a === 0 ? [q[2], q[1]] : a === 1 ? [q[2], q[0]] : [q[1], q[0]]) : fil === 'y' ? (a === 1 ? [q[0], q[2]] : a === 0 ? [q[2], q[1]] : [q[0], q[1]]) : (a === 2 ? [q[0], q[1]] : a === 1 ? [q[0], q[2]] : [q[1], q[2]]); this.u.push(t[0] + x * 0.7 + s * 0.31, t[1] + z * 0.9);
      }
      const L = U.length; for (let j = 0; j < W.length - 1; j++) for (let i = 0; i < L - 1; i++) { const A = base + j * L + i, B = A + 1, C = A + L, D = C + 1; if (s > 0) this.i.push(A, B, D, A, D, C); else this.i.push(A, D, B, A, C, D); }
    }
    return this.fin();
  }

  /** Tube le long de points [x, y, z, rayon] ; torsion : tours par mètre et creux d'une corde. */
  tube(pts, n, couleur, { sub = 1, corde = 0, fil = true } = {}) {
    if (this.detail) { n = Math.max(3, Math.round(n * this.detail.n)); sub = Math.min(sub, this.detail.sub); }
    const L = pts.length - 1, lire = (v, k) => { const s = v * L, i = Math.min(L - 1, Math.floor(s)), t = s - i; if (sub === 1) return pts[i][k] + (pts[i + 1][k] - pts[i][k]) * t; const g = (q) => pts[Math.max(0, Math.min(L, q))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d))); };
    let long = 0; for (let i = 1; i <= L; i++) long += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    const nv = L * sub, rep = [], T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 0, 1), e = 0.5 / nv;
    for (let j = 0; j <= nv; j++) { const a = Math.max(0, j / nv - e), b = Math.min(1, j / nv + e); T.set(lire(b, 0) - lire(a, 0), lire(b, 1) - lire(a, 1), lire(b, 2) - lire(a, 2)).normalize(); if (!j && Math.abs(T.z) > 0.85) Y.set(1, 0, 0); X.crossVectors(Y, T).normalize(); Y.crossVectors(T, X).normalize(); rep.push([X.x, X.y, X.z, Y.x, Y.y, Y.z]); }
    const R = pts[0][3];
    return this.nappe(n, nv, (u, v) => { const j = Math.round(v * nv), q = rep[j], a = u * 6.283185, r = lire(v, 3) * (corde ? 1 + 0.16 * Math.abs(Math.sin(a * 1.5 + v * long * corde * 6.28)) - 0.08 : 1), c = Math.cos(a) * r, s = Math.sin(a) * r; return [lire(v, 0) + q[0] * c + q[3] * s, lire(v, 1) + q[1] * c + q[4] * s, lire(v, 2) + q[2] * c + q[5] * s]; }, couleur, { fermeU: true, uv: fil ? (u, v) => [u * 6.28 * R, v * long] : null });
  }

  get triangles() { return this.i.length / 3; }
  geometrie() {
    const g = new THREE.BufferGeometry(), a = (nom, t, n) => g.setAttribute(nom, new THREE.BufferAttribute(new Float32Array(t), n));
    a('position', this.p, 3); a('normal', this.n, 3); a('color', this.c, 3); a('uv', this.u, 2); a('aMat', this.m, 1); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
