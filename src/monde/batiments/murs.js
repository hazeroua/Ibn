// Murs modelés à la main : coques de maisons aux coins usés, tuiles, coupole côtelée, pisé et éboulis.
import { BOUE, C, ton, melange, rvb } from './outils.js';
import { panPerce } from './baies.js';

const RIEN = [], cote = (trous, nx, nz) => (trous.length ? trous.filter((t) => t.nx === nx && t.nz === nz) : RIEN), coupes = (T) => T.flatMap((t) => [t.s0, t.s1]);

/** Contour d'un rectangle l × p à coins ronds, tous les `pas` mètres : [x, z, nx, nz]. */
function contourRond(l, p, r, pas) {
  const pts = [], a = l / 2, b = p / 2, cotes = [[a, -b, 0, 1, 2 * b, 1, 0], [a, b, -1, 0, 2 * a, 0, 1], [-a, b, 0, -1, 2 * b, -1, 0], [-a, -b, 1, 0, 2 * a, 0, -1]];
  cotes.forEach(([x, z, dx, dz, L, nx, nz], q) => {
    const n = Math.max(1, Math.round((L - 2 * r) / pas));
    for (let i = 0; i <= n; i++) { const t = r + (L - 2 * r) * i / n; pts.push([x + dx * t, z + dz * t, nx, nz]); }
    const s = cotes[(q + 1) % 4], u = nx + s[5], v = nz + s[6], cx = x + dx * (L - r) - nx * r, cz = z + dz * (L - r) - nz * r, k = Math.SQRT1_2; pts.push([cx + u * k * r, cz + v * k * r, u * k, v * k]);
  });
  return pts;
}
/** Tend une peau lisse entre des rangs. Rang : { y(i, pt), o : saillie, v : part verticale de la normale, s : sens (-1 = vers l'intérieur), c }. */
function peau(g, pts, rangs, l, p, trous) {
  const n = pts.length, P = rangs.map(e => pts.map((q, i) => {
    if (!e.dedans) return [q[0] + q[2] * e.o, e.y(q), q[1] + q[3] * e.o];
    const a = l / 2 - e.dedans, b = p / 2 - e.dedans; return [Math.min(a, Math.max(-a, q[0])), e.y(q), Math.min(b, Math.max(-b, q[1]))];
  })), N = rangs.map(e => pts.map(q => [q[2] * (e.s ?? 1), e.v ?? 0, q[3] * (e.s ?? 1)])), K = rangs.map(e => rvb(e.c));
  for (let j = 0; j < rangs.length - 1; j++) { if (rangs[j].coupe) continue; for (let i = 0; i < n; i++) { const k = (i + 1) % n, q = pts[i], T = q[2] === pts[k][2] && q[3] === pts[k][3] ? cote(trous, q[2], q[3]) : RIEN; if (T.length && !rangs[j + 1].dedans) panPerce(g, P[j][i], P[j][k], P[j + 1][k], P[j + 1][i], N[j][i], N[j][k], N[j + 1][k], N[j + 1][i], K[j], K[j + 1], q[2] ? q[1] : q[0], q[2] ? pts[k][1] : pts[k][0], T, coupes(T)); else g.pan(P[j][i], P[j][k], P[j + 1][k], P[j + 1][i], N[j][i], N[j][k], N[j + 1][k], N[j + 1][i], K[j], K[j], K[j + 1], K[j + 1]); } }
}

/** Coque d'une maison : pied empâté et taché, soubassement peint à la main, arêtes rondes, acrotère ondulé. De loin : de simples pans. */
export function coque(B, o) { const trous = B.perce?.trous ?? RIEN; B.tard(() => peindre(B, o, trous)); } // dessinée quand toutes ses baies sont connues
function peindre(B, { l, p, h, hp, e, mur, pied, soub, facade, couvre, i = 0 }, trous) {
  const g = B.g, a = l / 2, b = p / 2, haut = h + hp, clair = ton(mur, 1.05), moyen = ton(mur, 0.86), sombre = ton(mur, 0.6);
  g.lointain(m => {
    const O = [[-a, b], [a, b], [a, -b], [-a, -b]], I = O.map(([x, z]) => [x - Math.sign(x) * e, z - Math.sign(z) * e]);
    for (let k = 0; k < 4; k++) {
      const q = (k + 1) % 4, [x0, z0] = O[k], [x1, z1] = O[q];
      const F = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]][k], T = cote(trous, F[0], F[2]), mur_ = (y0, y1, c0, c1) => panPerce(m, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], F, F, F, F, rvb(c0), rvb(c1), F[0] ? z0 : x0, F[0] ? z1 : x1, T, coupes(T));
      if (facade && k !== 2) { mur_(0, soub, ton(pied, 0.72), pied); mur_(soub, haut, moyen, clair); } else mur_(0, haut, sombre, clair);
      m.quad([x0, haut, z0], [x1, haut, z1], [I[q][0], haut, I[q][1]], [I[k][0], haut, I[k][1]], couvre);
      m.quad([I[q][0], h, I[q][1]], [I[k][0], h, I[k][1]], [I[k][0], haut, I[k][1]], [I[q][0], haut, I[q][1]], ton(mur, 0.74), ton(mur, 0.74), mur, mur);
    }
  });
  g.seul(m => {
    const r = Math.min(0.24, l * 0.06, p * 0.06), pts = contourRond(l, p, r, facade ? 3.4 : 9), w = i * 1.7, vague = q => 0.05 * Math.sin(q[0] * 1.1 + w) * Math.cos(q[1] * 0.9 + w * 0.7), Y = v => () => v, crete = d => q => haut + d + vague(q);
    const rangs = facade ? [
      { y: Y(0), o: 0.34, v: 3, c: BOUE }, { y: q => 0.07 + 0.045 * Math.sin(q[0] * 1.7 + q[1] * 1.3 + w), o: 0.12, v: 1.6, c: BOUE }, { y: q => 0.13 + 0.06 * Math.sin(q[0] * 1.7 + q[1] * 1.3 + w), o: 0.04, v: 0.4, c: ton(pied, 0.55) }, { y: q => 0.22 + 0.06 * Math.sin(q[0] * 2.3 + q[1] + w), o: 0.03, v: 0.12, c: ton(pied, 0.8) }, { y: q => soub + vague(q) * 0.9, o: 0.004, c: pied, coupe: true }, { y: q => soub + vague(q) * 0.9, o: 0.004, c: ton(mur, 0.8) },
      { y: Y(soub + (h - soub) * 0.35), o: 0, c: moyen }, { y: crete(-0.24), o: -0.012, c: ton(mur, 1.0) },
    ] : [{ y: Y(0), o: 0, c: sombre }, { y: crete(-0.24), o: 0, c: mur }];
    rangs.push({ y: crete(-0.05), o: -0.035, v: 0.6, c: ton(clair, 1.02) }, { y: crete(0), dedans: e - 0.03, v: 2, s: -1, c: couvre }, { y: Y(h - 0.02), dedans: e + 0.02, v: 0.2, s: -1, c: ton(mur, 0.68) });
    peau(m, pts, rangs, l, p, trous);
  });
}

/** Auvent de tuiles rondes le long d'une façade, de -a à a, égout à la hauteur y. */
export function tuiles(B, a, y, p = 0.48, coul = C.tuile) {
  const n = Math.round(2 * a / 0.31);
  B.d.lointain(d => d.quad([-a, y, p], [a, y, p], [a, y + 0.3, 0], [-a, y + 0.3, 0], ton(coul, 0.85), ton(coul, 0.85), ton(coul, 1.25), ton(coul, 1.25)));
  B.d.seul(d => {
    const Z = [0, 0, 1], C2 = ton(coul, 0.5); // bout ouvert, dans l'ombre
    d.quad([-a, y - 0.05, p + 0.02], [a, y - 0.05, p + 0.02], [a, y + 0.26, 0], [-a, y + 0.26, 0], ton(coul, 0.45)); d.quad([a, y - 0.07, p + 0.02], [-a, y - 0.07, p + 0.02], [-a, y + 0.2, 0], [a, y + 0.2, 0], C.boisSombre);
    for (let i = 0; i < n; i++) { const x = -a + (i + 0.5) * 2 * a / n, k = 0.86 + 0.12 * Math.sin(i * 2.3) + 0.08 * Math.sin(i * 5.1); const c0 = ton(coul, k * 1.2), c1 = ton(coul, k * 0.9), z = p + 0.02 * Math.sin(i * 3.7), A = q => [Math.cos(q * Math.PI / 4), Math.sin(q * Math.PI / 4), 0.35]; for (let q = 0; q < 4; q++) { const u = A(q), v = A(q + 1), P = (w, t) => [x + w[0] * 0.13, y - 0.01 + 0.31 * t + w[1] * 0.12, z * (1 - t)]; d.pan(P(u, 0), P(v, 0), P(v, 1), P(u, 1), u, v, v, u, c1, c1, c0, c0); d.facette([x, y - 0.02, z], P(u, 0), P(v, 0), Z, Z, Z, C2, C2, C2); } }
  });
}
/** Coupole à côtes rondes, rayon R, hauteur H, posée à la hauteur y. */
export function coupoleCotelee(g, y, R, H) {
  const dessin = (m, n, rangs) => {
    const p = (i, j) => { const a = i / n * Math.PI * 2, t = j / rangs * Math.PI / 2, q = R * (0.985 + 0.045 * Math.cos(a * 12)) * Math.cos(t); return [Math.cos(a) * q, y + Math.sin(t) * H, Math.sin(a) * q]; };
    const N = (i, j) => { const a = i / n * Math.PI * 2, t = Math.min(0.999, j / rangs) * Math.PI / 2, k = 0.42 * Math.sin(a * 12), c = Math.cos(t); return [(Math.cos(a) - Math.sin(a) * k) * c, Math.sin(t), (Math.sin(a) + Math.cos(a) * k) * c]; }, c = j => melange(ton(C.chaux, 0.8), C.blanc, j / rangs);
    for (let j = 0; j < rangs; j++) for (let i = 0; i < n; i++) m.pan(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1), c(j), c(j), c(j + 1), c(j + 1));
  };
  g.seul(m => dessin(m, 72, 8)); g.lointain(m => dessin(m, 24, 4));
}

/** Mur de pisé d'un seul tenant : fruit, crête érodée, flancs doucement bosselés. `hauteur(t)` pour t de 0 à 1. Pas de collision. */
export function pise(B, L, ep, hauteur, bas, haut, { graine = 0, pas = 1.1, fruit = 0.16 } = {}) {
  const n = Math.max(2, Math.round(L / pas)), c0 = rvb(bas), c1 = rvb(haut);
  const dessin = (m, N, rangs) => {
    const onde = (t, v, s) => 0.09 * Math.sin(t * L * 0.7 + graine + s) * Math.sin(v * 5 + graine) + 0.05 * Math.sin(t * L * 1.9 + v * 7 + s * 2), P = (i, v, s) => { const t = i / N, H = hauteur(t), e = ep / 2 + fruit * (1 - v) * (H / 7) - (v > 0.93 ? (v - 0.93) * ep * 4 : 0); return [-L / 2 + t * L, H * v + (v > 0.9 ? 0.07 * Math.sin(t * L * 2.7 + graine) : 0), s * (e + (m.simple ? 0 : onde(t, v, s)))]; };
    for (const s of [1, -1]) {
      const G = rangs.map(v => Array.from({ length: N + 1 }, (_, i) => P(i, v, s))), nor = (i, j) => { const a = G[j][Math.max(0, i - 1)], b = G[j][Math.min(N, i + 1)], c = G[Math.max(0, j - 1)][i], d = G[Math.min(rangs.length - 1, j + 1)][i], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; return [s * (x[1] * y[2] - x[2] * y[1]), s * (x[2] * y[0] - x[0] * y[2]), s * (x[0] * y[1] - x[1] * y[0])]; };
      const K = (i, v) => { const t = v ** 0.8, k = 0.93 + 0.07 * Math.sin(i * 1.7 + v * 9 + graine); return melange(ton(c0, k), ton(c1, k), t); };
      for (let j = 0; j < rangs.length - 1; j++) for (let i = 0; i < N; i++) m.pan(G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i], nor(i, j), nor(i + 1, j), nor(i + 1, j + 1), nor(i, j + 1), K(i, rangs[j]), K(i + 1, rangs[j]), K(i + 1, rangs[j + 1]), K(i, rangs[j + 1]));
    }
    const U = [0, 1, 0], c = ton(c1, 1.08); for (let i = 0; i < N; i++) m.pan(P(i, 1, 1), P(i + 1, 1, 1), P(i + 1, 1, -1), P(i, 1, -1), U, U, U, U, c); // crête
    for (const [i, q] of [[0, -1], [N, 1]]) for (let j = 0; j < rangs.length - 1; j++) { const W = [q, 0, 0]; m.pan(P(i, rangs[j], 1), P(i, rangs[j], -1), P(i, rangs[j + 1], -1), P(i, rangs[j + 1], 1), W, W, W, W, c0, c0, c1, c1); }
  };
  B.g.seul(m => dessin(m, n, [0, 0.12, 0.34, 0.6, 0.82, 0.94, 1])); B.g.lointain(m => dessin(m, Math.max(2, Math.round(n / 3)), [0, 1]));
}
/** Bloc éboulé, usé et posé de travers. */
export function eboulis(B, e, bas, haut) {
  const d = 0.8 + 0.4 * Math.abs(Math.sin(e * 37)); B.g.seul(m => m.empiler([[0, 0.9], [0.25, 1], [0.6, 0.95], [0.86, 0.72], [1, 0.36], [1, 0]].map(([t, s]) => ({ y: t * e * 0.75, lx: e * 1.25 * s, lz: e * d * s, r: e * 0.36 * s, c: melange(bas, haut, t) })), 0, 0, 1));
  B.g.lointain(m => m.tronc(0, 0, 0, e * 1.25, e * 0.75, e * d, 0.6, bas, haut));
}
