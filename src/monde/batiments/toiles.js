/**
 * Toiles tendues : auvents de porte et d'échoppe, voiles au-dessus des rues.
 * De près, une toile a un ourlet épais, un creux entre ses attaches, des plis qui tirent vers les cordes, des laizes cousues, une
 * pièce, des nœuds. De loin, quelques facettes gardent la même silhouette. Le vent ne bouge jamais un coin attaché.
 *
 * Rien ici ne tire au hasard commun : tout vient de la position, la ville ne change donc pas.
 */
import { C, melange, rvb, ton } from './outils.js';
import { noterToile } from '../abri_toiles.js';

const PI = Math.PI, CORDE = 0x8d7448;
/** Nombre de 0 à 1 propre à un lieu : le même à chaque construction. */
export const grain = (B, x, y, z, k = 0) => { const p = B.monde(x, y, z), v = Math.sin(p.x * 12.9898 + p.y * 4.1 + p.z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

/** Peau d'une toile. f(u, v) → [x, y, z] ; vent(u, v) ; coul(u, v) → triplet, uni sur la largeur d'une case. us, vs : découpes de 0 à 1. */
export function peau(m, us, vs, f, vent, coul) {
  const nu = us.length, P = [], N = [], e = 0.004;
  for (const v of vs) for (const u of us) {
    const p = f(u, v), a = f(Math.max(0, u - e), v), b = f(Math.min(1, u + e), v), c = f(u, Math.max(0, v - e)), d = f(u, Math.min(1, v + e)), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    p[3] = vent(u, v); P.push(p); N.push([y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]]);
  }
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = b + nu, d = a + nu, u = (us[i] + us[i + 1]) / 2, k = coul(u, vs[j] * 0.99 + vs[j + 1] * 0.01), q = coul(u, vs[j] * 0.01 + vs[j + 1] * 0.99); m.pan(P[a], P[b], P[c], P[d], N[a], N[b], N[c], N[d], k, k, q, q); }
}
/** Bourrelet cousu : un tube aplati à quatre pans le long d'une ligne de points [x, y, z, vent]. */
export function ourlet(m, L, r, coul) {
  const c0 = ton(coul, 1.12), c1 = ton(coul, 0.6);
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, h = [-d[2] / l, 0, d[0] / l], U = [0, 1, 0], q = Math.hypot(h[0], h[2]) || 1; h[0] /= q; h[2] /= q;
    const D = [U, h, [0, -1, 0], [-h[0], 0, -h[2]]], pt = (p, n) => [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, p[3]];
    for (let k = 0; k < 4; k++) { const n = D[k], o = D[(k + 1) % 4], c = k === 1 || k === 2 ? c1 : c0; m.pan(pt(a, n), pt(b, n), pt(b, o), pt(a, o), n, n, o, o, c); }
  }
}
/** Pièce cousue, posée sur les deux faces : elle suit la toile. */
export function piece(m, f, vent, u0, u1, v0, v1, coul) {
  const n = 3, c = rvb(coul), bord = ton(coul, 0.55);
  for (const s of [0.006, -0.006]) { const g = (u, v) => { const p = f(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v); p[1] += s; return p; }, w = (u, v) => vent(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v); peau(m, [0, 0.07, ...Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), 0.93, 1], [0, 0.09, 0.5, 0.91, 1], g, w, (u, v) => (u < 0.05 || u > 0.95 || v < 0.05 || v > 0.95 ? bord : c)); }
}
/** Nœud de corde : deux tours serrés et un bout qui pend. */
export function noeud(B, x, y, z, e = 1, pend = 0.14) {
  B.f.seul((m) => { m.tour(x, y, z, [[0.012 * e, -0.03 * e, CORDE], [0.03 * e, -0.014 * e, ton(CORDE, 1.1)], [0.022 * e, 0, ton(CORDE, 0.6)], [0.03 * e, 0.014 * e, ton(CORDE, 1.1)], [0.01 * e, 0.032 * e, CORDE]], 6, CORDE); if (pend) m.poutre([x + 0.012, y - 0.01, z], [x + 0.035, y - pend, z + 0.02], 0.014, CORDE, ton(CORDE, 0.8)); });
}
const pas = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** Toile tendue au-dessus d'une porte ou d'un étal : x au milieu, y à l'attache du mur, l de large, p d'avancée. `r` n'est plus tiré. */
export function auvent(B, x, y, l, p, c1, c2) {
  const g = grain(B, x, y, 0), h = grain(B, x, y, 0, 1), k = grain(B, x, y, 0, 2), chute = p * (0.26 + 0.12 * h), pend = 0.15 + 0.1 * k, a = l / 2, creux = 0.05 + 0.022 * l + 0.03 * g, penche = (g - 0.5) * 0.07;
  const bord = (u) => Math.sin(PI * u), uni = rvb(c1), passe = melange(c1, c2, 0.5);
  // Toile : le bord de devant pend entre ses deux bras ; les plis partent des coins et meurent au milieu
  const f = (u, v) => {
    const b = bord(u), d0 = Math.hypot(u * l, (1 - v) * p), d1 = Math.hypot((1 - u) * l, (1 - v) * p), pli = 0.016 * (Math.sin(Math.atan2(u * l, (1 - v) * p + 0.01) * 11 + g * 6) * Math.exp(-d0 * 1.6) + Math.sin(Math.atan2((1 - u) * l, (1 - v) * p + 0.01) * 11 + h * 6) * Math.exp(-d1 * 1.6)) * (d0 > 0.02 && d1 > 0.02 ? 1 : 0);
    return [x + (u - 0.5) * l * (1 - 0.03 * Math.sin(PI * v)), y - chute * v + penche * v * (u - 0.5) * 2 - creux * b * (0.25 * v + 1.5 * v * (1 - v) * 0.9 + 0.35 * v * v) + pli, 0.03 + (p - 0.05 * b) * v];
  }, vent = (u, v) => 0.3 * v * bord(u);
  /** Lambrequin : il retombe devant, ondule, et n'a pas deux fois la même longueur. */
  const long = (u) => pend * (0.86 + 0.13 * Math.sin(u * l * 7 + g * 9) + 0.09 * Math.sin(u * l * 17 + h * 9) - 0.35 * Math.max(0, 1 - Math.abs(u - 0.2 - 0.6 * k) / 0.09)), q = (u, v) => { const t = f(u, 1), o = 0.03 * v * Math.sin(u * l * 8.5 + g * 5) + 0.012 * v * Math.sin(u * l * 19); return [t[0], t[1] - long(u) * v, t[2] + 0.012 + o]; }, ventq = (u, v) => 0.3 * bord(u) * (1 - v) + v * (0.12 + 0.3 * bord(u));
  const liteau = (u) => { const t = Math.min(u, 1 - u) * 26; return (t > 1.9 && t < 3) || (t > 3.9 && t < 5); }, laize = Math.max(1, Math.round(l / 1.1));
  const coul = (u, v) => { const c = liteau(u) ? passe : uni, w = (u * laize) % 1, cousu = laize > 1 && u > 0.02 && u < 0.98 && Math.min(w, 1 - w) < 0.012; return ton(c, (cousu ? 0.62 : 1.05 - 0.14 * v + 0.05 * Math.sin(u * 23 + v * 9 + g * 6)) * (v > 0.94 ? 0.8 : 1)); };
  const bandes = [0, 1.9, 3, 3.9, 5].map((t) => t / 26), milieu = pas(7).map((t) => bandes[4] + (1 - 2 * bandes[4]) * t), us = [...new Set([...bandes, ...milieu, ...bandes.map((t) => 1 - t).reverse()])].sort((s, t) => s - t);
  B.t.seul((m) => {
    peau(m, us, [0, 0.2, 0.45, 0.7, 0.92, 1], f, vent, coul); peau(m, us, [0, 0.5, 1], q, ventq, (u, v) => ton(coul(u, 0), 0.95 - 0.16 * v));
    const L = (F, w, u0, u1, v0, v1, n) => pas(n).map((t) => { const u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t, o = F(u, v); o[3] = w(u, v); return o; });
    ourlet(m, L(f, vent, 0, 1, 1, 1, 10), 0.014, c1); ourlet(m, L(f, vent, 0, 0, 0, 1, 3), 0.011, c1); ourlet(m, L(f, vent, 1, 1, 0, 1, 3), 0.011, c1);
    if (k > 0.35) piece(m, f, vent, 0.24 + 0.4 * h, 0.24 + 0.4 * h + 0.32 / l, 0.38, 0.38 + 0.26 / p, melange(c1, k > 0.7 ? c2 : 0x6a5a44, 0.45));
  });
  B.t.lointain((m) => { const s = [0, 0.075, 0.115, 0.5, 0.885, 0.925, 1]; peau(m, s, [0, 0.55, 1], f, vent, (u, v) => ton(u === 0.075 || u === 0.925 ? passe : uni, 1.05 - 0.14 * v)); peau(m, [0, 0.5, 1], [0, 1], (u, v) => { const t = f(u, 1); return [t[0], t[1] - pend * 0.86 * v, t[2] + 0.012]; }, ventq, (u, v) => ton(uni, 0.95 - 0.16 * v)); });
  noterToile([f(0, 0), f(1, 0), f(1, 1), f(0, 1)].map((o) => B.monde(o[0], o[1], o[2])), [0.06 + 0.1 * g, 0.36 + 0.1 * h, 0.62 + 0.1 * k, 0.94].map((u, i) => { const o = q(u, 1); return { ...B.monde(o[0], o[1], o[2]), debit: 0.14 + 0.3 * ((g * 7 + i * 0.37) % 1) }; })); // la pluie s'arrête là et goutte au bord
  // La perche du mur, les deux bras et leurs jambes de force, chacun coupé où il fallait
  B.d.poutre([x - a - 0.09, y + 0.015, 0.035], [x + a + 0.07, y + 0.005, 0.035], 0.05, C.bois);
  for (const s of [-1, 1]) {
    const t = f(s < 0 ? 0 : 1, 1), X = x + s * (a - 0.03), long = 0.06 + 0.07 * (s < 0 ? g : h); B.d.poutre([X, t[1] - p * (0.4 + 0.1 * k), 0], [X, t[1] - 0.025 + long * 0.35, p + long], 0.048 + 0.012 * h, C.boisSombre, C.bois);
    noeud(B, X, t[1] - 0.012, t[2] + 0.004, 1.1, 0.1 + 0.12 * (s < 0 ? h : g)); noeud(B, X, y, 0.045, 0.9, 0);
    B.f.seul((m) => { m.poutre([X, t[1] + 0.01, t[2]], [X + s * 0.1, y + 0.34 + 0.1 * k, 0.01], 0.011, CORDE); }); // la corde qui retient le coin
  }
}

/** Parasol de marchand : huit laizes creusées entre leurs baleines, bord festonné, une pièce, la couronne liée au mât. Mât planté en (x, z). */
export function parasol(B, x, z, coul, R = 1.75, bas = 2.46, haut = 3.1) {
  const g = grain(B, x, 0, z), h = grain(B, x, 0, z, 1), n = 8, c = rvb(coul), autre = melange(coul, 0x9c8a6a, 0.35), penche = 0.09 * (g - 0.3), S = Math.sin;
  const f = (u, v) => { const a = -u * PI * 2 + g * 2, w = (u * n) % 1, creux = S(PI * w), r = R * v * (1 - 0.075 * creux * v); return [x + Math.cos(a) * r, haut - (haut - bas) * v ** 1.25 - 0.1 * creux * v * (0.4 + v * 0.6) + penche * Math.cos(a) * v + 0.012 * S(u * 90 + g * 7) * v * creux, z + S(a) * r]; };
  const vent = (u, v) => 0.18 * v * S(PI * ((u * n) % 1)), long = (u) => { const w = (u * n) % 1; return 0.1 + 0.015 * S(u * PI * 6 + g * 9) + 0.075 * S(PI * w) ** 0.6; }, q = (u, v) => { const p = f(u, 1), a = -u * PI * 2 + g * 2, w = (u * n) % 1, o = v * S(PI * w) ** 0.5 * (0.014 * S(w * PI * 7 + Math.floor(u * n) * 1.7 + h * 5) + 0.01 * S(w * PI * 3 + g * 7)) - 0.012 * v * v; return [p[0] + Math.cos(a) * (0.004 + 0.008 * v + o), p[1] + 0.014 * (1 - v) - long(u) * v, p[2] + S(a) * (0.004 + 0.008 * v + o)]; };
  const laize = (u) => (Math.floor(u * n) === Math.floor(h * n) ? autre : c), teinte = (u, v) => { const w = (u * n) % 1; return ton(laize(u), (w < 0.05 || w > 0.95 ? 0.7 : 1) * (1.12 - 0.2 * v + 0.05 * S(u * 40 + v * 7))); };
  B.t.seul((m) => {
    const us = []; for (let i = 0; i < n; i++) for (const t of [0, 0.045, 0.28, 0.5, 0.72, 0.955]) us.push((i + t) / n); us.push(1);
    peau(m, us, [0.05, 0.35, 0.65, 0.88, 1], f, vent, teinte); // la retombée : assez de points pour que trois ou quatre plis tournent sans casser, un galon fané, des fils au bord
    const vb = (u, v) => vent(u, 1) + 0.16 * v * S(PI * ((u * n) % 1)), uq = pas(n * 14), c2 = ton(c, 0.72);
    peau(m, uq, [0, 0.35, 0.7, 0.88, 1], q, vb, (u, v) => ton(v > 0.88 ? c2 : v > 0.7 ? autre : laize(u), 0.98 - 0.12 * v + 0.07 * S(((u * n) % 1) * PI * 7 + Math.floor(u * n) * 1.7 + h * 5)));
    for (let i = 0; i < uq.length - 1; i++) { const u = (i + 0.5) / (n * 14), e = Math.abs(S(i * 12.9 + g * 40)); if (e < 0.25) continue; const p = q(u - 0.0007, 1), r = q(u + 0.0007, 1), s = q(u, 1), a = -u * PI * 2 + g * 2, N = [Math.cos(a), 0, S(a)], w = vb(u, 1); p[3] = r[3] = w; s[3] = w * 1.15; s[1] -= 0.006 + 0.014 * e; s[0] += 0.008 * S(i * 3.1); m.pan(p, r, s, s, N, N, N, N, c2); }
    ourlet(m, us.map((u) => [...f(u % 1, 1), vent(u % 1, 1)]), 0.008, coul); if (g > 0.35) piece(m, f, vent, (Math.floor(g * n) + 0.25) / n, (Math.floor(g * n) + 0.6) / n, 0.5, 0.68, melange(coul, 0x5a4636, 0.5));
  });
  B.t.lointain((m) => { peau(m, pas(n), [0.05, 1], f, () => 0, (u, v) => ton(c, 1.1 - 0.2 * v)); peau(m, pas(n), [0, 1], q, () => 0, () => ton(c, 0.85)); });
  // Les baleines sous la toile, leurs jambes sur le mât, la ligature et le bout du mât
  B.f.seul((m) => {
    for (let i = 0; i < n; i++) { const p = f(i / n, 1), b = f(i / n, 0.55), o = f(i / n, 0.05); m.poutre([o[0], o[1] - 0.03, o[2]], [b[0], b[1] - 0.025, b[2]], 0.022, C.bois); m.poutre([b[0], b[1] - 0.025, b[2]], [p[0] + (p[0] - x) * 0.035, p[1] - 0.02, p[2] + (p[2] - z) * 0.035], 0.02, C.boisSombre); m.poutre([x, bas - 0.12, z], [b[0], b[1] - 0.04, b[2]], 0.018, C.boisSombre); const l = 0.05 + 0.05 * Math.abs(S(i * 7 + g * 9)), T = [p[0] + (p[0] - x) * 0.012, p[1] - 0.02, p[2] + (p[2] - z) * 0.012]; m.tour(T[0], T[1] - 0.012, T[2], [[0.008, 0, CORDE], [0.016, 0.01, ton(CORDE, 1.1)], [0.008, 0.02, CORDE]], 8, CORDE); m.poutre(T, [T[0] + 0.012, T[1] - l, T[2] + 0.008], 0.005, CORDE, ton(CORDE, 0.8)); }
    m.tour(x, bas - 0.2, z, [[0.05, 0, CORDE], [0.075, 0.03, ton(CORDE, 1.1)], [0.06, 0.05, ton(CORDE, 0.6)], [0.075, 0.08, CORDE], [0.05, 0.11, ton(CORDE, 0.8)]], 8, CORDE); m.tour(x, haut - 0.1, z, [[0.1, 0, ton(coul, 0.7)], [0.085, 0.07, coul], [0.05, 0.1, C.bois], [0.045, 0.19, C.boisSombre], [0, 0.21, C.bois]], 8, C.bois);
  });
}

/** Voile tendu en travers d'une rue, entre deux façades (coordonnées locales) : quatre cordes, des bords qui rentrent, un ventre. */
export function voile(B, a, b, larg, coul) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dz), ex = dx / L, ez = dz / L, g = grain(B, ...a), h = grain(B, ...a, 1), k = grain(B, ...a, 2), marge = Math.min(0.32, L * 0.09), l = L - 2 * marge, ventre = 0.3 + 0.07 * L * (0.7 + 0.6 * g), c = rvb(coul), autre = melange(coul, h > 0.5 ? 0xb8a583 : 0x54483a, 0.3);
  const f = (u, v) => { // u : d'une façade à l'autre ; v : en travers
    const rentre = 0.13 * Math.sin(PI * u) ** 0.8, w = (v - 0.5) * larg * (1 - 2 * rentre), s = marge + u * l, pli = 0.028 * Math.sin((v - 0.5) * 22 + g * 6) * Math.exp(-Math.min(u, 1 - u) * 5) + 0.012 * Math.sin(v * 31 + u * 3), t = 1 - (1 - 2 * Math.abs(v - 0.5)) ** 2;
    return [a[0] + ex * s - ez * w, a[1] + dy * (s / L) + 0.15 * (1 - v) - ventre * Math.sin(PI * u) ** 0.9 * (1 - 0.32 * t) + pli, a[2] + ez * s + ex * w];
  }, vent = (u) => Math.sin(PI * u) * 0.8, laizes = Math.max(2, Math.round(larg / 0.75));
  B.t.seul((m) => {
    const vs = []; for (let i = 0; i < laizes; i++) for (const t of [0.0, 0.035, 0.36, 0.68]) vs.push((i + t) / laizes); vs.push(1);
    peau(m, pas(12), vs, f, vent, (u, v) => { const i = Math.floor(v * laizes - 1e-6), t = v * laizes - Math.floor(v * laizes); return ton((i + Math.floor(g * 3)) % 3 ? c : autre, (t < 0.035 && v > 0.04 ? 0.62 : 1) * (0.96 + 0.08 * Math.sin(u * 17 + v * 5 + h * 6))); });
    for (const v of [0, 1]) ourlet(m, pas(9).map((u) => [...f(u, v), vent(u)]), 0.013, coul); for (const u of [0, 1]) ourlet(m, pas(4).map((v) => [...f(u, v), 0]), 0.013, coul);
    if (k > 0.3) { const u = 0.25 + 0.35 * h, v = 0.2 + 0.4 * g; piece(m, f, vent, u, u + 0.4 / l, v, v + 0.3 / larg, melange(coul, k > 0.65 ? 0xb8a583 : 0x6a3f34, 0.5)); }
  });
  B.t.lointain((m) => peau(m, pas(5), [0, 0.5, 1], f, vent, (u, v) => ton(c, 1.04 - 0.08 * v)));
  noterToile([f(0, 0), f(1, 0), f(1, 1), f(0, 1)].map((o) => B.monde(o[0], o[1], o[2])), [0, 1].flatMap((v) => [0.2 + 0.1 * g, 0.4, 0.47 + 0.05 * h, 0.55 + 0.04 * k, 0.78].map((u, i) => { const o = f(u, v); return { ...B.monde(o[0], o[1], o[2]), debit: (i > 0 && i < 4 ? 0.42 : 0.16) + 0.25 * ((h * 5 + i * 0.41 + v * 0.3) % 1) }; }))); // l'eau roule vers le ventre de la toile et tombe surtout là
  for (const u of [0, 1]) for (const v of [0, 1]) { const p = f(u, v), s = u ? L + 0.12 : -0.12, w = (v - 0.5) * larg * 0.92; B.d.poutre(p, [a[0] + ex * s - ez * w, a[1] + dy * u + 0.27, a[2] + ez * s + ex * w], 0.018, CORDE); noeud(B, ...p, 1.2, 0.18 * (0.6 + 0.8 * g)); }
}
