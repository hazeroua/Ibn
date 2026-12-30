/**
 * Formes des petites choses tombées par terre : paille, crottin, tessons, noyaux, pelures, chiffons, plumes…
 * Chacune est une petite poignée posée sur y = 0, en mètres, avec ses nuances dans la couleur de sommet.
 */
import * as THREE from 'three';
import { creerHasard } from '../coeur/hasard.js';

/** Accumule des triangles : positions, normales, couleurs. */
class Tas {
  constructor(graine) { this.p = []; this.n = []; this.c = []; this.h = creerHasard(graine); }
  tri(a, b, c, na, nb, nc, t = 1) { this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); for (let i = 0; i < 3; i++) this.c.push(t, t, t); }
  /** Caillou, motte, crotte : boule cabossée, à demi enfoncée. */
  boule(x, y, z, rx, ry, rz, detail = 0, bosse = 0.25, teinte = 1) {
    const g = new THREE.IcosahedronGeometry(1, detail), q = g.attributes.position, a = this.h() * 6.28, c = Math.cos(a), s = Math.sin(a), g1 = this.h() * 9, g2 = this.h() * 9, P = [], N = [];
    for (let i = 0; i < q.count; i++) {
      const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), k = 1 + bosse * (Math.sin(X * 3.1 + g1) * Math.cos(Z * 2.7 + g2) + 0.5 * Math.sin(Y * 4.3 + g1 * 2 + X * 2)), px = X * rx * k, pz = Z * rz * k;
      P.push([x + px * c + pz * s, Math.max(-0.004, y + Y * ry * k), z - px * s + pz * c]); const nx = X / rx, ny = Y / ry, nz = Z / rz, l = Math.hypot(nx, ny, nz) || 1; N.push([(nx * c + nz * s) / l, ny / l, (nz * c - nx * s) / l]);
    }
    for (let i = 0; i < P.length; i += 3) { // arête adoucie : moitié facette, moitié rondeur
      const [A, B, C] = [P[i], P[i + 1], P[i + 2]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f) || 1;
      const m = (n) => n.map((e, k) => e * 0.85 + (f[k] / l) * 0.15); this.tri(A, B, C, m(N[i]), m(N[i + 1]), m(N[i + 2]), teinte); for (let k = 0; k < 3; k++) { const y0 = P[i + k][1], o = teinte * (0.62 + 0.38 * Math.min(1, Math.max(0, y0 / (ry * 0.9)))), e = this.c.length - 9 + k * 3; this.c[e] = this.c[e + 1] = this.c[e + 2] = o; }
    }
  }
  /** Ruban : suite de points [x, y, z, demi-largeur], posé à plat ou vrillé (tour en radians par point). */
  ruban(points, vrille = 0, teinte = 1, bout = 1) {
    const L = [], R = []; let t = this.h() * 0.6;
    points.forEach((p, i) => { const q = points[Math.min(i + 1, points.length - 1)], o = points[Math.max(i - 1, 0)], dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz) || 1, c = Math.cos(t) * p[3], s = Math.sin(t) * p[3]; L.push([p[0] - (dz / l) * c, p[1] + s, p[2] + (dx / l) * c]); R.push([p[0] + (dz / l) * c, p[1] - s, p[2] - (dx / l) * c]); t += vrille; });
    for (let i = 0; i < L.length - 1; i++) { const n = [0, 1, 0], k = teinte * (1 + (bout - 1) * (i / (L.length - 1))); this.tri(L[i], L[i + 1], R[i], n, n, n, k); this.tri(R[i], L[i + 1], R[i + 1], n, n, n, k); }
  }
  /** Boudin à quatre pans : corde, brindille. */
  boudin(points, r, teinte = 1, raye = 0) {
    const A = points.map((p, i) => { const q = points[Math.min(i + 1, points.length - 1)], o = points[Math.max(i - 1, 0)], dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz) || 1, e = r * (p[3] ?? 1); return [[p[0], p[1] + e, p[2], 0, 1, 0], [p[0] + (dz / l) * e, p[1], p[2] - (dx / l) * e, dz / l, 0, -dx / l], [p[0], p[1] - e, p[2], 0, -1, 0], [p[0] - (dz / l) * e, p[1], p[2] + (dx / l) * e, -dz / l, 0, dx / l]]; });
    for (let i = 0; i < A.length - 1; i++) for (let k = 0; k < 4; k++) { if (k === 1 || k === 2) { /* dessous visible de côté */ } const a = A[i][k], b = A[i][(k + 1) % 4], c = A[i + 1][k], d = A[i + 1][(k + 1) % 4], t = teinte * (raye && i & 1 ? 1 - raye : 1), P = (v) => v.slice(0, 3), N = (v) => v.slice(3); this.tri(P(a), P(c), P(b), N(a), N(c), N(b), t); this.tri(P(b), P(c), P(d), N(b), N(c), N(d), t); }
  }
  fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
const semer = (t, n, R, f) => { for (let i = 0; i < n; i++) { const a = t.h() * 6.28, r = R * Math.sqrt(t.h()); f(Math.cos(a) * r, Math.sin(a) * r, i); } };
const arc = (t, x, z, l, n, y, w, courbe = 0.6) => { let a = t.h() * 6.28; const c = (t.h() - 0.5) * courbe, p = []; for (let i = 0; i <= n; i++) { p.push([x, typeof y === 'function' ? y(i / n) : y, z, typeof w === 'function' ? w(i / n) : w]); x += (Math.cos(a) * l) / n; z += (Math.sin(a) * l) / n; a += c; } return p; };

export const FORMES = {
  paille: () => { const t = new Tas(11); semer(t, 17, 0.17, (x, z, i) => t.ruban(arc(t, x, z, 0.07 + 0.15 * t.h(), 2, 0.004 + 0.012 * t.h() + i * 0.0008, 0.0024 + 0.0018 * t.h()), 0.1, 0.65 + 0.6 * t.h())); return t.fin(); },
  crottin: () => { const t = new Tas(12); semer(t, 9, 0.062, (x, z, i) => t.boule(x, 0.019 + (i > 5 ? 0.024 : 0), z, 0.03, 0.024, 0.027, 0, 0.12, 0.9 + 0.35 * t.h())); semer(t, 5, 0.16, (x, z) => t.ruban(arc(t, x, z, 0.04, 1, 0.004, 0.0016), 0, 1.5)); return t.fin(); },
  caillou: () => { const t = new Tas(13); t.boule(0, 0.016, 0, 0.055, 0.034, 0.042, 1, 0.36); return t.fin(); },
  gravier: () => { const t = new Tas(14); semer(t, 7, 0.17, (x, z) => { const r = 0.007 + 0.014 * t.h() * t.h(); t.boule(x, r * 0.4, z, r * 1.2, r * 0.75, r, 0, 0.25, 0.75 + 0.5 * t.h()); }); return t.fin(); },
  tesson: () => { // morceaux de jarre : coque bombée, tranche claire
    const t = new Tas(15);
    for (const [ox, oz, k, w] of [[0, 0, 1, 0.4], [0.075, 0.035, 0.6, 1.9], [-0.04, 0.07, 0.42, 3.1]]) {
      const n = 5 + ((t.h() * 2) | 0), B = [], ou = (a, r) => { const x = Math.cos(a) * r * k, z = Math.sin(a) * r * k; return [ox + x, 0.006 + 0.02 * k - (x * x * 9 + z * z * 2) * 0.55 / k + x * 0.12 * Math.sin(w), oz + z]; };
      for (let i = 0; i < n; i++) B.push(ou((i / n) * 6.28 + 0.5 * t.h(), 0.032 + 0.025 * t.h())); const C = ou(0, 0), up = [0, 1, 0];
      for (let i = 0; i < n; i++) { const a = B[i], b = B[(i + 1) % n], n0 = [(a[0] - ox) * 6, 1, (a[2] - oz) * 3], n1 = [(b[0] - ox) * 6, 1, (b[2] - oz) * 3]; t.tri(C, b, a, up, n1, n0, 0.95 + 0.1 * t.h()); const a2 = [a[0] * 1.01, a[1] - 0.006, a[2] * 1.01], b2 = [b[0] * 1.01, b[1] - 0.006, b[2] * 1.01]; t.tri(a, b, a2, n0, n1, n0, 1.35); t.tri(b, b2, a2, n1, n1, n0, 1.2); }
    }
    return t.fin();
  },
  noyaux: () => { const t = new Tas(16); semer(t, 8, 0.12, (x, z) => t.boule(x, 0.004, z, 0.0105, 0.0042, 0.0042, 0, 0.05, 0.8 + 0.4 * t.h())); return t.fin(); },
  pelure: () => { const t = new Tas(17); for (const [x, z] of [[0, 0], [0.05, 0.055], [-0.06, 0.03]]) t.ruban(arc(t, x, z, 0.09, 6, (u) => 0.004 + 0.012 * Math.sin(u * 3.1), (u) => 0.004 + 0.009 * Math.sin(u * 3.1), 1.9), 0.35, 0.95 + 0.2 * t.h(), 1.2); return t.fin(); },
  feuilles: () => { const t = new Tas(18); semer(t, 5, 0.14, (x, z) => { const l = 0.03 + 0.03 * t.h(); t.ruban(arc(t, x, z, l, 4, (u) => 0.003 + 0.008 * u * u, (u) => l * 0.2 * Math.sin(0.12 + u * 2.95), 0.5), 0.12, 0.75 + 0.5 * t.h()); }); return t.fin(); },
  corde: () => { const t = new Tas(19); t.boudin(arc(t, 0, 0, 0.42, 14, (u) => 0.005 + 0.003 * Math.sin(u * 20), 1, 0.9), 0.0065, 1, 0.3); return t.fin(); },
  chiffon: () => { // un pan d'étoffe froissé
    const t = new Tas(20), N = 7, P = [], N0 = []; const H = (u, v) => Math.max(0.002, 0.017 * (0.55 + Math.sin(u * 7 + v * 3) * Math.cos(v * 6 - u * 2)) * (1 - Math.max(Math.abs(u), Math.abs(v)) ** 3)), q = (u, v) => [u * 0.13 * (1 + 0.18 * Math.sin(v * 5)), H(u, v), v * 0.095 * (1 + 0.2 * Math.cos(u * 4 + 1))];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, e = 0.05; P.push(q(u, v)); const nx = (H(u - e, v) - H(u + e, v)) / (2 * e * 0.13), nz = (H(u, v - e) - H(u, v + e)) / (2 * e * 0.095), l = Math.hypot(nx, 1, nz); N0.push([nx / l, 1 / l, nz / l]); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1, k = 0.65 + 30 * P[a][1]; t.tri(P[a], P[c], P[b], N0[a], N0[c], N0[b], k); t.tri(P[b], P[c], P[d], N0[b], N0[c], N0[d], k); } return t.fin();
  },
  plume: () => { const t = new Tas(21); semer(t, 3, 0.1, (x, z, i) => { const l = i ? 0.04 : 0.095; t.ruban(arc(t, x, z, l, 5, (u) => 0.004 + 0.012 * u * u, (u) => l * 0.13 * Math.sin(0.25 + u * 2.8), 0.25), 0.05, 1.05, 0.55); }); return t.fin(); },
  brindille: () => { const t = new Tas(22); semer(t, 4, 0.13, (x, z) => t.boudin(arc(t, x, z, 0.08 + 0.16 * t.h(), 3, 0.004 + 0.006 * t.h(), (u) => 1 - 0.7 * u, 0.6), 0.0035 + 0.002 * t.h(), 0.7 + 0.5 * t.h())); return t.fin(); },
  platras: () => { const t = new Tas(23); semer(t, 6, 0.15, (x, z) => { const r = 0.01 + 0.03 * t.h() * t.h(); t.boule(x, r * 0.2, z, r * 1.4, r * 0.42, r, 0, 0.3, 0.8 + 0.3 * t.h()); }); return t.fin(); },
  charbon: () => { const t = new Tas(24); semer(t, 8, 0.15, (x, z) => { const r = 0.006 + 0.016 * t.h(); t.boule(x, r * 0.5, z, r * 1.5, r * 0.8, r * 0.9, 0, 0.35, 0.6 + 0.8 * t.h()); }); return t.fin(); },
  copeaux: () => { const t = new Tas(25); semer(t, 7, 0.13, (x, z) => { const r = 0.008 + 0.008 * t.h(), p = []; for (let i = 0; i <= 7; i++) { const a = i * 0.85, q = r * (0.5 + i / 9); p.push([x + Math.cos(a) * q, 0.008 + 0.5 * r, z + Math.sin(a) * q, 0.006]); } t.ruban(p, 0, 0.85 + 0.3 * t.h()); for (let e = t.p.length - 7 * 18; e < t.p.length; e += 3) if (t.h() < 0.5) t.p[e + 1] = 0.003; }); return t.fin(); },
  grains: () => { const t = new Tas(26); semer(t, 34, 0.1, (x, z) => { const r = 0.0024, a = t.h() * 6.28, c = Math.cos(a) * r * 1.8, s = Math.sin(a) * r * 1.8, k = 0.75 + 0.5 * t.h(); t.tri([x - c, 0.001, z - s], [x + s * 0.5, r * 1.6, z - c * 0.5], [x + c, 0.001, z + s], [0, 1, 0], [0, 1, 0], [0, 1, 0], k); t.tri([x + c, 0.001, z + s], [x - s * 0.5, r * 1.2, z + c * 0.5], [x - c, 0.001, z - s], [0, 1, 0], [0, 1, 0], [0, 1, 0], k); }); return t.fin(); },
  touffe: () => { // herbe sèche déchaussée : sa motte et ses racines à l'air
    const t = new Tas(27); t.boule(0, 0.004, 0, 0.04, 0.02, 0.036, 1, 0.3, 0.72);
    for (let i = 0; i < 13; i++) { const a = t.h() * 6.28, l = 0.09 + 0.12 * t.h(), e = 0.35 + 0.6 * t.h(), p = []; for (let k = 0; k <= 3; k++) { const u = k / 3, r = l * e * u * (0.5 + 0.5 * u); p.push([Math.cos(a) * (0.02 + r), 0.02 + l * u * (1 - 0.35 * u * e), Math.sin(a) * (0.02 + r), 0.0022 * (1 - 0.8 * u)]); } t.ruban(p, 0.1, 0.8 + 0.5 * t.h(), 1.3); }
    for (let i = 0; i < 5; i++) t.boudin(arc(t, 0.03 * (t.h() - 0.5), 0.03 * (t.h() - 0.5), 0.11, 2, (u) => 0.012 - 0.01 * u, (u) => 1 - 0.8 * u, 0.7), 0.003, 0.5); return t.fin();
  },
};

/** Regard d'égout : dalle percée d'une rosace, posée au fil de la rigole. Côté 74 cm, dessus à y = 0. */
export function regard() {
  const s = new THREE.Shape(), c = 0.37, tour = []; // carré usé : coins ronds, bords mangés par les roues, jamais droits
  for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283, u = Math.cos(a), v = Math.sin(a), k = c / Math.pow(Math.abs(u) ** 7 + Math.abs(v) ** 7, 1 / 7) * (1 - 0.018 * (1 + Math.sin(a * 5 + 1.3)) - 0.012 * (1 + Math.sin(a * 11 + 0.4)) - (i === 13 || i === 14 ? 0.05 : 0)); tour.push(new THREE.Vector2(u * k, v * k)); }
  s.setFromPoints(tour);
  const trou = (x, y, r, l = 0, a = 0) => { const h = new THREE.Path(), P = []; for (let i = 0; i < 10; i++) { const q = (i / 10) * 6.283, u = Math.cos(q) * (r + l), v = Math.sin(q) * r; P.push(new THREE.Vector2(x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a))); } h.setFromPoints(P); s.holes.push(h); };
  trou(0, 0, 0.045); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; trou(Math.cos(a) * 0.16, Math.sin(a) * 0.19, 0.036, 0.042, a); }
  let g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 1, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, -0.077, 0), h = creerHasard(31); g.deleteAttribute('uv');
  { // le noir du conduit, sous les trous ; dessus usé en cuvette
    const p = [...g.attributes.position.array], q = [...g.attributes.normal.array], y = -0.0145, e = 0.33; for (const [x, z] of [[-e, -e], [-e, e], [e, e], [-e, -e], [e, e], [e, -e]]) { p.push(x, y, z); q.push(0, 1, 0); }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3));
  }
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i), X = g.attributes.position.getX(i), Z = g.attributes.position.getZ(i), k = i >= n - 6 ? 0.03 : y > -0.004 ? (Math.max(Math.abs(X), Math.abs(Z)) > 0.29 && Math.hypot(X, Z) > 0.29 ? 0.42 : 0.85) + 0.3 * h() : y > -0.013 ? 0.6 : 0.12; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
