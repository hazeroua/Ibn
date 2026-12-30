// Éléments d'architecture et de mobilier. Repère local d'une façade : plan z = 0, extérieur vers +z, x le long du mur.
import { C, de, ton, melange, rvb } from './outils.js';
import { porteCreusee } from './baies.js';
import { sac } from './poteries.js';
import { grain } from './toiles.js';

export { fenetre, niche } from './baies.js';
export { auvent, voile } from './toiles.js';
export { jarre, sac, panier, rouleauTapis, corbeilleBols } from './poteries.js';

export const COULEURS_PORTES = [C.bleu, 0x566b73, C.vertPorte, 0x66786a, 0x3f505b, 0x74573f];
/** Laines teintes : garance, ocre, indigo passé, écru, terre, vert-de-gris, noyer, laine crue, prune. */
export const COULEURS_TISSUS = [0x6e413c, 0xa18457, 0x4a5a68, 0xd8cbb0, 0x8f6450, 0x64786c, 0x7c6048, 0xc2b08d, 0x5a4a55];

/**
 * Bandeau d'arc en relief (voussoirs) : de R à S, départ en y = hn, saillie `ep` devant z. `blocs` pierres, teintes `coul(k)`.
 * De près la courbe est continue et les joints sont de simples creux ; de loin, une bande à pans.
 */
export function bandeau(m, { x = 0, hn, R, S, z, ep = 0.08, blocs = 9, brise = 1.1, coul }) {
  const p = (t, r, zz) => { const a = Math.PI * (1 - t); return [x + Math.cos(a) * r, hn + Math.sin(a) * r * brise, zz]; }, dir = t => { const a = Math.PI * (1 - t), u = Math.cos(a) * brise, v = Math.sin(a), l = Math.hypot(u, v); return [u / l, v / l, 0]; };
  const Z = z + ep, F = [0, 0, 1], b = Math.min(0.03, ep * 0.45, (S - R) * 0.15), sub = Math.max(2, Math.ceil(R * 9 / blocs)), n = blocs * sub;
  m.seul(q => {
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, d0 = dir(t0), d1 = dir(t1), e0 = d0.map(v => -v), e1 = d1.map(v => -v), k = rvb(coul(Math.floor(i / sub))), joint = f => (f % sub ? 1 : 0.8), c0 = ton(k, joint(i)), c1 = ton(k, joint(i + 1));
      q.pan(p(t0, R + b, Z), p(t1, R + b, Z), p(t1, S, Z), p(t0, S, Z), F, F, F, F, c0, c1, c1, c0);
      q.pan(p(t0, R, Z - b), p(t1, R, Z - b), p(t1, R + b, Z), p(t0, R + b, Z), e0, e1, F, F, c0, c1, c1, c0);
      q.pan(p(t0, R, z), p(t1, R, z), p(t1, R, Z - b), p(t0, R, Z - b), e0, e1, e1, e0, ton(c0, 0.8)); q.pan(p(t0, S, z), p(t1, S, z), p(t1, S, Z), p(t0, S, Z), d0, d1, d1, d0, ton(c0, 0.9));
    }
  });
  m.lointain(q => { for (let i = 0; i < blocs; i++) { const u = i / blocs, v = (i + 1) / blocs; q.quad(p(u, R, Z), p(v, R, Z), p(v, S, Z), p(u, S, Z), coul(i)); } });
}
/** Baie aveugle : fond sombre en plein cintre, posé juste devant le mur. */
export function fondArc(m, x, y, l, hn, z, coul, bas = ton(coul, 0.8)) {
  const R = l / 2, c = rvb(coul), n = m.simple ? 5 : 14, F = [0, 0, 1], p = i => { const a = Math.PI * (1 - i / n); return [x + Math.cos(a) * R, y + hn + Math.sin(a) * R, z]; };
  const dessin = (q, N) => { q.pan([x - R, y, z], [x + R, y, z], [x + R, y + hn, z], [x - R, y + hn, z], F, F, F, F, rvb(bas), rvb(bas), c, c); for (let i = 0; i < N; i++) { const f = N / n; q.facette(p(i / f), p((i + 1) / f), [x, y + hn, z], F, F, F, c, c, c); } };
  m.seul(q => dessin(q, n)); m.lointain(q => dessin(q, 5));
}
/** Petite boule tournée : fruit, clou, perle. */
export const bille = (m, x, y, z, r, coul, n = 5) => m.tour(x, y, z, [[0, -r, ton(coul, 0.6)], [r * 0.9, -r * 0.45, ton(coul, 0.85)], [r * 0.9, r * 0.45, coul], [0, r, ton(coul, 1.1)]], n, coul);

/** Porte cloutée à deux vantaux sous un arc de pierre, au fond de son embrasure (baies.js). */
export function porte(B, x, r, { l = 1.5, h = 2.1, coul = r.parmi(COULEURS_PORTES), cadre = C.pierreClaire } = {}) { porteCreusee(B, x, l, h, coul, cadre); }

/** Moucharabieh : loge de bois ajouré en encorbellement. */
export function moucharabieh(B, x, y, { l = 1.5, h = 1.8, p = 0.62, coul = C.bois } = {}) {
  const d = B.d, som = ton(coul, 0.6);
  d.boite(x, y, p / 2, l, h, p, ton(coul, 0.5), { haut: ton(coul, 0.62), faces: 'EOSB' });
  d.boite(x, y + h, p / 2, l + 0.24, 0.1, p + 0.14, coul, { faces: 'EOSHB' });
  d.boite(x, y - 0.1, p / 2, l + 0.12, 0.12, p + 0.06, coul, { faces: 'EOSHB' });
  for (const s of [-1, 1]) { d.poutre([x + s * l * 0.36, y - 0.6, 0.02], [x + s * l * 0.36, y - 0.08, p - 0.08], 0.09, som); bille(B.f, x + s * l * 0.36, y - 0.62, 0.05, 0.08, som); }
  const n = Math.round(l / 0.19);
  for (let i = 0; i <= n; i++) B.f.poutre([x - l / 2 + (i / n) * l, y, p + 0.02], [x - l / 2 + (i / n) * l, y + h, p + 0.02], 0.045, coul);
  for (let j = 1; j < 9; j++) if (j !== 4) B.f.poutre([x - l / 2, y + (j / 9) * h, p + 0.035], [x + l / 2, y + (j / 9) * h, p + 0.035], 0.04, ton(coul, 1.1));
  d.boite(x, y + h * 0.44, p + 0.03, l + 0.06, 0.13, 0.07, coul, { faces: 'EOSHB' });
}

/** Verre bombé d'une lampe, base en y, largeur l, hauteur h. */
export const verre = (B, x, y, z, l, h, p, coul) => B.lampe(x, y + h / 2, z, 25 * l * l).l.tour(x, y, z, [[l * 0.3, 0, ton(coul, 0.8)], [l * 0.56, h * 0.35, coul], [l * 0.52, h * 0.65, coul], [l * 0.3, h, ton(coul, 0.8)]], 5, coul, 0.3);
/** Lanterne à six pans : flamme au cœur du verre, cage de laiton noirci percée en croisillons, toit à gradins. e : échelle. */
export function corpsLanterne(B, x, y, z, e = 1, feu = 0xffb45a, metal = C.laiton) {
  if (B.series) { B.series.poser(B, 'lanterne', { x, y, z, ech: [e, e, e] }, metal, null, (b, c) => cage(b, 0, 0, 0, 1, c)); B.d.seul(() => flamme(B, x, y, z, e, feu)); } else { cage(B, x, y, z, e, metal); B.d.seul(() => flamme(B, x, y, z, e, feu)); }
  B.lampe(x, y + 0.1 * e, z, 1.7 * e);
}
const pans = (x, y, z, e) => (k, r, h) => { const a = k * Math.PI / 3; return [x + Math.cos(a) * r * e, y + h * e, z - Math.sin(a) * r * e]; };
function flamme(B, x, y, z, e, feu) {
  const P = pans(x, y, z, e), verres = [[0.066, 0, ton(feu, 0.22)], [0.074, 0.07, ton(feu, 2.6)], [0.074, 0.12, ton(feu, 1.5)], [0.064, 0.24, ton(feu, 0.16)]];
  for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) { const [r, h, c] = verres[j], [s, i, d] = verres[j + 1]; B.l.quad(P(k, r, h), P(k + 1, r, h), P(k + 1, s, i), P(k, s, i), c, c, d, d); }
}
function cage(B, x, y, z, e, metal) {
  const P = (k, r, h) => { const a = k * Math.PI / 3; return [x + Math.cos(a) * r * e, y + h * e, z - Math.sin(a) * r * e]; }, noirci = ton(metal, 0.34), vif = ton(metal, 0.7);
  B.d.lointain((m) => m.tour(x, y - 0.05 * e, z, [[0.02 * e, 0, noirci], [0.09 * e, 0.045 * e, vif], [0.088 * e, 0.29 * e, noirci], [0.11 * e, 0.3 * e, noirci], [0, 0.5 * e, vif]], 4, noirci));
  B.d.seul((D) => { for (let k = 0; k < 6; k++) {
    for (const [h, l] of [[-0.012, 0.034], [0.205, 0.045]]) D.quad(P(k, 0.088, h), P(k + 1, 0.088, h), P(k + 1, 0.088, h + l), P(k, 0.088, h + l), noirci);
    D.poutre(P(k, 0.086, -0.01), P(k, 0.086, 0.25), 0.013 * e, vif);
    B.f.poutre(P(k, 0.081, 0.02), P(k + 1, 0.081, 0.205), 0.007 * e, noirci); B.f.poutre(P(k + 1, 0.081, 0.02), P(k, 0.081, 0.205), 0.007 * e, noirci);
  }
  D.tour(x, y + 0.245 * e, z, [[0.112 * e, 0, noirci], [0.1 * e, 0.018 * e, vif], [0.052 * e, 0.07 * e, noirci], [0.046 * e, 0.1 * e, vif], [0.058 * e, 0.115 * e, noirci], [0.016 * e, 0.17 * e, noirci], [0, 0.235 * e, vif]], 6, noirci);
  D.tour(x, y - 0.055 * e, z, [[0, -0.02 * e, vif], [0.03 * e, 0.01 * e, noirci], [0.09 * e, 0.045 * e, noirci]], 6, noirci); });
}
/** Lanterne de laiton accrochée au mur : ne brille que la nuit. */
export function lanterne(B, x, y, z = 0.35) {
  B.chez(x, z, () => {
  B.d.poutre([x, y + 0.5, 0], [x, y + 0.56, z * 0.6], 0.04, C.fer); B.d.poutre([x, y + 0.56, z * 0.6], [x, y + 0.48, z], 0.04, C.fer);
  corpsLanterne(B, x, y, z);
  });
}

/** Caisse de planches mal jointes, tenue par deux ceintures ; le couvercle n'est jamais tout à fait en place. */
export function caisse(B, x, y, z, l, h, p, coul = C.boisClair, ry = 0) {
  if (!B.series) return clouer(B, x, y, z, l, h, p, coul, ry);
  const n = h < 0.52 ? 3 : 4, k = p < 0.6 ? 3 : p < 1.1 ? 4 : 9, H = n * 0.15, L = n < 4 ? 0.5 : 0.75, Q = k * 0.17, g = grain(B, x, y, z), t = grain(B, x, y, z, 1);
  B.series.poser(B, `caisse ${n} ${k}`, { x, y, z, ry: ry + (t > 0.5 ? Math.PI : 0), ech: [l / L, h / H, p / Q], variantes: 2, hasard: g }, ton(coul, 0.93 + 0.14 * t), null, (b, c) => clouer(b, 0, 0, 0, L, H, Q, c, 0));
}
function clouer(B, x, y, z, l, h, p, coul, ry) {
  const g = grain(B, x, y, z), t = grain(B, x, y, z, 1), v = (i) => 0.84 + 0.3 * Math.abs(Math.sin(i * 4.7 + g * 30)); B.pose(x, y, z, ry);
  B.d.lointain((m) => { m.boite(0, 0, 0, l, h, p, ton(coul, 0.72), { haut: coul, dessus: ton(coul, 1.1) }); m.boite(0, h * 0.45, 0, l + 0.03, 0.06, p + 0.03, C.boisSombre, { faces: 'EOSN' }); });
  B.d.seul((m) => {
    m.boite(0, 0.01, 0, l - 0.05, h - 0.03, p - 0.05, C.ombre, { arr: 0 }); const n = Math.max(2, Math.round(h / 0.15)), e = 0.022, H = h - 0.024;
    for (let i = 0; i < n; i++) { const Y = (i / n) * H + 0.004, q = H / n - 0.01, d = 0.004 * Math.sin(i * 5 + g * 9); for (const s of [-1, 1]) { m.boite(d, Y, s * (p / 2 - e / 2), l - 0.004, q, e, ton(coul, 0.7 * v(i + s)), { haut: ton(coul, 0.95 * v(i + s)), faces: s > 0 ? 'EOSHB' : 'EONHB', arr: 0 }); m.boite(s * (l / 2 - e / 2), Y, d, e, q, p - 0.05, ton(coul, 0.7 * v(i + s + 9)), { haut: ton(coul, 0.95 * v(i + s + 9)), faces: s > 0 ? 'EHB' : 'OHB', arr: 0 }); } }
    m.pose(0.012 * (g - 0.5), H, 0.02 * (t - 0.5), 0.05 * (t - 0.5), 0, 0.012 * (g - 0.5)); const k = Math.max(3, Math.round(p / 0.17)); for (let i = 0; i < k; i++) m.boite(0.02 * Math.sin(i * 7 + t * 9), 0, (-0.5 + (i + 0.5) / k) * (p + 0.02), l + 0.02, 0.024, (p + 0.02) / k - 0.009, ton(coul, 0.8 * v(i + 3)), { haut: ton(coul, v(i + 3)), dessus: ton(coul, 1.12 * v(i + 3)), faces: 'EOSNH', arr: 0 }); m.fin();
    for (const T of [0.14, 0.7]) for (const s of [-1, 1]) { m.boite(0, h * T, s * (p / 2 + 0.008), l + 0.034, 0.052, 0.018, C.boisSombre, { faces: s > 0 ? 'EOSHB' : 'EONHB', arr: 0 }); m.boite(s * (l / 2 + 0.008), h * T, 0, 0.018, 0.052, p, C.boisSombre, { faces: s > 0 ? 'EHB' : 'OHB', arr: 0 }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const T of [0.18, 0.74]) m.boite(a * (l / 2 - 0.05), h * T, b * (p / 2 + 0.018), 0.014, 0.014, 0.012, C.fer, { faces: 'EOSNHB', arr: 0 });
  });
  B.fin();
}
/** Coffre à couvercle bombé, cerclé de métal. Repère : pied du coffre, face vers +z. */
export function coffre(B, l, h, p, coul, metal = C.laiton) {
  const d = B.d, b = h * 0.62, n = d.simple ? 4 : 9, c = rvb(coul), clair = ton(coul, 1.25);
  d.boite(0, 0, 0, l, b, p, ton(coul, 0.6), { haut: coul, arr: 0.04 });
  d.lointain(q => q.boite(0, b, 0, l + 0.04, h - b, p + 0.04, coul, { haut: clair }));
  const voute = (q, L, R, H, y, k0, k1) => { for (let i = 0; i < n; i++) { const f = t => { const a = Math.PI * t / n; return [Math.cos(a) * R, Math.sin(a) * H]; }, [z0, y0] = f(i), [z1, y1] = f(i + 1), N = (u, v) => [0, v / (H * H), u / (R * R)], c0 = melange(k0, k1, y0 / H), c1 = melange(k0, k1, y1 / H); q.pan([-L / 2, y + y0, z0], [L / 2, y + y0, z0], [L / 2, y + y1, z1], [-L / 2, y + y1, z1], N(z0, y0), N(z0, y0), N(z1, y1), N(z1, y1), c0, c0, c1, c1); for (const s of [-1, 1]) q.facette([s * L / 2, y, 0], [s * L / 2, y + y0, z0], [s * L / 2, y + y1, z1], [s, 0, 0], [s, 0, 0], [s, 0, 0], c, c, c); } };
  d.seul(q => { voute(q, l + 0.05, p / 2 + 0.03, h - b, b, c, clair); for (const s of [-0.36, 0.36]) { q.pose(s * l, 0, 0); voute(q, 0.08, p / 2 + 0.045, h - b + 0.018, b, rvb(metal), ton(metal, 1.2)); q.fin(); } });
  for (const s of [-0.36, 0.36]) d.boite(s * l, 0.02, 0, 0.08, b - 0.02, p + 0.03, metal, { faces: 'SN' });
  B.f.boite(0, b - 0.12, p / 2 + 0.02, 0.16, 0.2, 0.04, metal, { faces: 'EOSHB', arr: 0.014 }); bille(B.f, 0, b - 0.05, p / 2 + 0.05, 0.03, C.ombre);
}
export function banc(B, x, z, l, coul = C.chaux) {
  B.g.lointain(m => m.boite(x, 0, z, l, 0.48, 0.5, ton(coul, 0.72), { haut: coul, dessus: ton(coul, 1.05) }));
  B.g.seul(m => { // maçonné à la main : pied élargi, assise bombée, creusée là où l'on s'assoit
    const n = Math.max(3, Math.round(l / 0.4)), g = Math.abs(x * 3.7 + z * 1.3), P = (i) => { const t = i / n, u = x - l / 2 + t * l, o = 0.012 * Math.sin(t * 9 + g), h = 0.47 - 0.028 * Math.sin(t * 6.283 + g) ** 2 + o; return [[u, 0, z + 0.30 + o], [u, 0.1, z + 0.265 + o], [u, h - 0.07, z + 0.25 + o], [u, h - 0.02, z + 0.225], [u, h, z + 0.16], [u, h - 0.012, z], [u, h, z - 0.2], [u, h - 0.05, z - 0.25], [u, 0, z - 0.26]]; }, K = [0.62, 0.72, 0.95, 1.05, 1.1, 1.0, 1.0, 0.9, 0.7].map((k) => ton(coul, k));
    for (let i = 0; i < n; i++) { const A = P(i), D = P(i + 1); for (let j = 0; j < 8; j++) m.quad(A[j], D[j], D[j + 1], A[j + 1], K[j], K[j], K[j + 1], K[j + 1]); }
    for (const [i, s] of [[0, -1], [n, 1]]) { const A = P(i); for (let j = 1; j < 8; j++) s > 0 ? m.tri(A[0], A[j + 1], A[j], K[0], K[j + 1], K[j]) : m.tri(A[0], A[j], A[j + 1], K[0], K[j], K[j + 1]); }
  });
  B.solide(x, 0, z, l, 0.48, 0.5);
}

/** Linge qui sèche entre deux points. */
export function linge(B, a, b, r, n = 4) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], pt = t => [a[0] + dx * t, a[1] + dy * t - 0.28 * 4 * t * (1 - t), a[2] + dz * t];
  B.d.lointain(d => { for (let i = 0; i < 4; i++) d.poutre(pt(i / 4), pt((i + 1) / 4), 0.025, C.paille); });
  B.f.seul(d => { for (let i = 0; i < 8; i++) d.poutre(pt(i / 8), pt((i + 1) / 8), 0.022, C.paille); });
  for (let i = 0; i < n; i++) {
    const t0 = (i + 0.14) / n, t1 = (i + 0.84) / n, p = pt(t0), q = pt(t1), h = r.entre(0.6, 1.15);
    B.t.tissu(p, q, [q[0], q[1] - h, q[2]], [p[0], p[1] - h, p[2]], 2, 2, r.parmi(COULEURS_TISSUS), 0, (u, v) => v, 0.045);
  }
}
/** Treille : poteaux, lattes et feuillage. */
export function treille(B, x, y, z, l, p, h, r, vert = true) {
  for (const s of [-1, 1]) for (const t of [-1, 1]) B.d.poutre([x + s * l / 2, y, z + t * p / 2], [x + s * l / 2, y + h, z + t * p / 2], 0.12, C.bois);
  const n = Math.round(l / 0.5);
  for (let i = 0; i <= n; i++) B.d.poutre([x - l / 2 + (i / n) * l, y + h + 0.04, z - p / 2 - 0.25], [x - l / 2 + (i / n) * l, y + h + 0.04, z + p / 2 + 0.25], 0.08, C.boisClair);
  if (vert) for (let i = 0; i < l * p * 0.7; i++) feuillage(B, x + r.entre(-l / 2, l / 2), y + h + 0.05, z + r.entre(-p / 2, p / 2), r.entre(0.3, 0.6), r, 0.5);
}
const VERT = rvb(C.feuille);
/** Teinte d'instance qui amène le vert des modèles vers la couleur voulue. */
const teinter = c => rvb(c).map((v, i) => Math.min(2.4, Math.max(0.3, v / VERT[i])));
/** Touffe de feuillage. */
export function feuillage(B, x, y, z, e, r, plat = 0.8, coul = r.parmi([C.feuille, C.feuilleSombre, C.olive])) {
  B.planter('touffe', x, y - e * 0.32 * Math.min(1, plat), z, e * 0.92, r() * 6, teinter(coul), Math.max(0.6, Math.min(1.15, plat)));
}
/** Carrelage de terre cuite usée, un peu irrégulier. */
export function carrelage(B, x0, x1, z0, z1, y, coul, pas, r) {
  const nx = Math.round((x1 - x0) / pas), nz = Math.round((z1 - z0) / pas), u = (x1 - x0) / nx, v = (z1 - z0) / nz, F = [0, 1, 0];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const X = x0 + i * u, Z = z0 + j * v, k = ton(coul, 0.9 + r() * 0.15), j2 = 0.02;
    B.g.seul(g => g.pan([X + j2, y + 0.006, Z + v - j2], [X + u - j2, y + 0.006, Z + v - j2], [X + u - j2, y + 0.006, Z + j2], [X + j2, y + 0.006, Z + j2], F, F, F, F, k, ton(k, 0.95), ton(k, 1.05), k));
  }
  B.g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], ton(coul, 0.86));
}

/** Pot de terre tourné, ventre rond et lèvre épaisse, avec sa terre : k rayon, h hauteur. */
export function pot(B, x, y, z, k, h, coul = C.terre) {
  if (B.series) { const g = grain(B, x, y, z); B.series.poser(B, 'pot', { x, y, z, ry: g * 6.28, ech: [k / 0.2, h / 0.3, k / 0.2] }, ton(coul, 0.92 + 0.16 * g), null, (b, c) => pot(b, 0, 0, 0, 0.2, 0.3, c)); return; }
  const c = (t) => ton(coul, t); B.d.lointain((m) => m.tour(x, y, z, [[k * 0.62, 0, c(0.7)], [k, h * 0.9, c(1.05)], [0, h * 0.88, 0x3a2a1e]], 7, coul)); B.d.seul((m) => m.tour(x, y, z, [[k * 0.62, 0, c(0.7)], [k * 0.68, h * 0.06, c(0.75)], [k * 0.86, h * 0.35, c(0.95)], [k * 0.95, h * 0.65, c(1)], [k * 0.9, h * 0.84, c(0.92)], [k, h * 0.88, c(1.05)], [k * 1.02, h * 0.97, c(1.08)], [k * 0.96, h, c(1.05)], [k * 0.84, h * 0.97, c(0.7)], [k * 0.8, h * 0.88, 0x3a2a1e], [0, h * 0.9, 0x3a2a1e]], 18, coul));
}

/** Petit arbre de patio : oranger, figuier ou cyprès (modèles du socle). Consomme autant de tirages qu'avant, pour ne pas changer la ville. */
export function arbre(B, x, y, z, h, r, genre = r.parmi(['oranger', 'figuier', 'cypres'])) {
  if (genre === 'cypres') { B.planter('cypres', x, y, z, h / 9, x * 1.7 + z, [0.95, 1, 0.9]); return; }
  const p = r.entre(-0.07, 0.07) * h; r.passer(28);
  B.planter('oranger', x, y, z, h / 4.1, p * 20 + x, genre === 'oranger' ? [1, 1, 1] : [1.15, 1.12, 0.8]);
  if (genre === 'oranger') r.passer(15);
}
/** Palmier du socle. Consomme autant de tirages qu'avant. */
export function palmier(B, x, y, z, h, r) {
  const px = r.entre(-0.7, 0.7); r.passer(27); B.planter('palmier', x, y, z, h / 7.7, px * 4 + x);
}

/** Merlons le long de x, de a à b, sur l'arête y : flancs droits, coins et sommets ronds. */
export function merlons(B, a, b, y, z, e, coul, { l = 0.9, h = 1, vide = 0.75, pointe = true } = {}) {
  const n = Math.max(1, Math.round((b - a + vide) / (l + vide))), pas = (b - a + vide) / n, w = pas - vide, c0 = ton(coul, 0.92), c1 = rvb(coul), c2 = ton(coul, 1.12), H = pointe ? h + 0.36 : h;
  for (let i = 0; i < n; i++) {
    const x = a + i * pas + (pas - vide) / 2, t = H * (1 + 0.035 * Math.sin(i * 2.7 + a)), r = Math.min(w, e) * 0.3, R = pointe ? 0.42 : 0.16;
    B.chez(x, z, () => {
    B.g.lointain(g => { g.boite(x, y, z, w, h, e, c0, { haut: coul, faces: pointe ? 'EOSN' : 'EOSNH' }); if (pointe) g.tronc(x, y + h, z, w, 0.36, e, 0, coul, c2); });
    B.g.seul(g => g.empiler([[0, 1, c0], [1 - R / t, 1, c1], [1 - R * 0.25 / t, 0.6, c2], [1, 0, c2]].map(([k, s, c]) => ({ y: y + k * t, lx: w * s, lz: e * s, r: r * s, c })), x, z, 1));
    });
  }
}
/** Frise de zellige : le motif, l'usure et les carreaux tombés sont dans la matière (coeur/matieres_bati.js). `tons[0]` donne la couleur des étoiles. */
export function zellige(B, x0, x1, y, z, h, { tons = [C.turquoise] } = {}) {
  B.d.quad([x0, y, z], [x1, y, z], [x1, y + h, z], [x0, y + h, z], de(tons[0], 'zellige'));
}
/** Tapis de laine usée : il suit le sol avec de légers plis ; bordure étroite, semis de petits motifs passés, franges. */
export function tapis(B, x, y, z, l, p, c1 = C.grenat, c2 = C.safran, ry = 0) {
  if (!B.series || Math.max(l, p) > 2.5) return B.chez(x, z, () => tisser(B, x, y, z, l, p, c1, c2, ry));
  const g = grain(B, x, y, z), [n, L, Q] = p > l * 1.15 ? ['long', 1.6, 2.2] : l > p * 1.25 ? ['large', 1.6, 1] : ['carré', 1.6, 1.6]; B.series.poser(B, `tapis ${n}`, { x, y, z, ry: ry + (g * 7 % 1 > 0.5 ? Math.PI : 0), ech: [l / L, 1, p / Q], variantes: 3, hasard: g }, c1, c2, (b, u, v) => tisser(b, 0, 0, 0, L, Q, u, v, 0));
}
function tisser(B, x, y, z, l, p, c1 = C.grenat, c2 = C.safran, ry = 0) {
  B.pose(x, y, z, ry);
  const a = l / 2, b = p / 2, f1 = B.rang === undefined ? x * 2.3 + z : B.rang * 4.1 + l, fane = melange(c2, c1, 0.45);
  const onde = (u, v) => 0.011 * (1 + 0.6 * Math.sin(v * 2.6 + f1 + u * 0.7) + 0.4 * Math.sin(u * 3.7 - v * 1.3 + f1 * 2)), nor = (u, v) => { const q = 0.05; return [onde(u - q, v) - onde(u + q, v), 2 * q, onde(u, v - q) - onde(u, v + q)]; };
  B.d.lointain(m => { const pose = (u, v, h, c) => m.quad([-u, h, v], [u, h, v], [u, h, -v], [-u, h, -v], c); pose(a, b, 0.02, c1); pose(a - 0.09, b - 0.09, 0.026, fane); pose(a - 0.14, b - 0.14, 0.032, ton(c1, 0.85)); });
  B.d.seul(m => {
    const plaque = (u0, u1, v0, v1, h, c) => { const nu = Math.max(1, Math.ceil((u1 - u0) / 0.45)), nv = Math.max(1, Math.ceil((v1 - v0) / 0.36)), P = (i, j) => { const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv; return [u, h + onde(u, v), v]; }, k = rvb(c); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const A = P(i, j), D = P(i + 1, j), E = P(i + 1, j + 1), F = P(i, j + 1); m.pan(F, E, D, A, nor(F[0], F[2]), nor(E[0], E[2]), nor(D[0], D[2]), nor(A[0], A[2]), k); } };
    plaque(-a, a, -b, b, 0.004, ton(c1, 0.7));
    // Le dessin, rang par rang : bordure, filet, médaillons en escalier, semis ; chaque bain de teinture change un peu la couleur
    const NU = Math.max(9, Math.round(l / 0.045) | 1), NV = Math.max(9, Math.round(p / 0.052) | 1), pas = 23 + (Math.abs(Math.round(f1 * 3)) % 3) * 4, centre = (NV - 1) / 2, sombre = melange(c1, C.indigo, 0.55), ecru = melange(C.sable, c1, 0.25), des = (i, j) => Math.abs(Math.sin(i * 17.3 + j * 41.7 + f1) * 951.3) % 1;
    const nuance = (i, j) => { const u = Math.min(i, NU - 1 - i), v = Math.min(j, NV - 1 - j), q = Math.min(u, v); if (q < 2) return 0; if (q < 4) return ((i >> 1) + (j >> 1)) % 4 ? 1 : 2; if (q < 5) return 3; const x0 = Math.abs(((i - (NU - 1) / 2 + pas * 20.5) % pas) - pas / 2) | 0, d = x0 + Math.abs(j - centre); return d < 2 ? 3 : d < 4 ? 2 : d < 6 ? 0 : d < 9 ? 1 : d < 11 ? 0 : u > 6 && v > 6 && (x0 >> 1) % 4 === 0 && ((j >> 1) + (x0 >> 1)) % 6 === 0 ? 2 : 4; };
    const T = [sombre, fane, ecru, ton(c1, 0.6), c1];
    for (let j = 0; j < NV; j++) { const v0 = -b + p * j / NV, v1 = -b + p * (j + 1) / NV, bain = 0.9 + 0.16 * Math.sin(j * 0.55 + f1 * 3) ** 2; for (let i = 0; i < NU;) { const n = nuance(i, j); let e = i + 1; while (e < NU && e - i < 12 && nuance(e, j) === n) e++; const u0 = -a + l * i / NU, u1 = -a + l * e / NU, k = ton(T[n], bain * (0.95 + 0.1 * des(i, j))), P = (u, v) => [u, 0.012 + onde(u, v), v]; m.pan(P(u0, v1), P(u1, v1), P(u1, v0), P(u0, v0), nor(u0, v1), nor(u1, v1), nor(u1, v0), nor(u0, v0), k); i = e; } }
    // Franges : des brins fins, inégaux, couchés comme on a marché dessus
    const H = [0, 1, 0], k0 = ton(C.sable, 0.72), k1 = ton(C.sable, 0.95); for (const t of [-1, 1]) for (let i = 0, n = Math.round(l / 0.042); i < n; i++) { const h = des(i, t * 7); if (h < 0.1) continue; const u = -a + (i + 0.5) * l / n, v = t * b, y0 = onde(u, v) + 0.008, d = 0.035 * Math.sin(i * 0.7 + f1) + 0.02 * (h - 0.5), g = 0.05 + 0.06 * h; m.facette([u - 0.009, y0, v], [u + 0.009, y0, v], [u + d, 0.004, v + t * g], H, H, H, k0, k0, k1); }
  });
  B.fin();
}
/** Fontaine murale : niche de zellige, vasque, filet d'eau. */
export function fontaineMurale(B, x) {
  B.pose(x, 0, 0);
  B.pose(0, 0, 0.2); B.g.murArc({ l: 2.4, h: 2.9, e: 0.4, ouv: 1.5, hn: 1.45, coul: ton(C.pierreClaire, 0.85), haut: C.pierreClaire, dos: false, cotes: true }); B.fin();
  bandeau(B.d, { hn: 1.45, R: 0.78, S: 0.98, z: 0.39, ep: 0.06, blocs: 9, coul: i => (i % 2 ? C.blanc : ton(C.turquoise, 0.9)) });
  for (let j = 0; j < 5; j++) zellige(B, -0.75, 0.75, 0.75 + j * 0.3, 0.03, 0.3, { tons: j % 2 ? [C.bleu, C.turquoise] : [C.turquoise, C.safran] });
  B.g.boite(0, 0, 0.55, 1.7, 0.7, 0.7, ton(C.pierre, 0.8), { haut: C.pierreClaire, faces: 'EOS' });
  B.g.boite(0, 0.66, 0.88, 1.76, 0.14, 0.16, C.pierreClaire, { arr: 0.055 }); B.d.quad([-0.8, 0.66, 0.85], [0.8, 0.66, 0.85], [0.8, 0.66, 0.1], [-0.8, 0.66, 0.1], C.eau);
  B.d.poutre([0, 1.36, 0.02], [0, 1.34, 0.24], 0.09, C.laiton); B.d.poutre([0, 1.32, 0.23], [0, 0.66, 0.32], 0.035, 0xbfe6e2);
  B.solide(0, 0, 0.45, 2.4, 0.8, 0.9);
  B.fin();
}
/** Charrette à bras. */
export const charrette = (B, x, z, ...a) => B.chez(x, z, () => atteler(B, x, z, ...a));
function atteler(B, x, z, ry, r) {
  B.pose(x, 0, z, ry);
  B.d.lointain((m) => m.boite(0, 0.72, 0, 1.2, 0.08, 1.9, C.bois, { dessus: C.boisClair, faces: 'EOSNHB' }));
  B.d.seul((m) => { // plancher d'ais disjoints sur deux longerons et trois traverses
    for (let i = 0; i < 7; i++) { const q = Math.sin(i * 4.3 + x), c = ton(C.boisClair, 0.85 + 0.2 * q); m.boite(-0.51 + i * 0.17, 0.765 + 0.004 * q, 0.03 * q, 0.158, 0.035, 1.88 + 0.05 * q, ton(c, 0.7), { haut: c, faces: 'EOSNHB', arr: 0 }); }
    for (const s of [-1, 1]) m.boite(s * 0.42, 0.68, 0, 0.09, 0.085, 1.94, C.boisSombre, { faces: 'EOSNB', arr: 0.014 }); for (const q of [-0.75, 0, 0.75]) m.boite(0, 0.7, q, 1.26, 0.06, 0.08, C.bois, { faces: 'EOSNB', arr: 0 }); m.poutre([-0.8, 0.56, 0], [0.8, 0.56, 0], 0.09, C.boisSombre);
  });
  const roue = (m, s, n) => { for (let i = 0; i < n; i++) { const p = q => { const a = q * 2 * Math.PI / n; return [s * 0.72, 0.56 + Math.sin(a) * 0.54, Math.cos(a) * 0.54]; }; m.poutre(p(i), p(i + 1), 0.085, C.boisSombre); if (i % (n / 4) === 0) for (const t of [0, n / 8]) m.poutre([s * 0.72, 0.56, 0], p(i + t), 0.05, C.bois); } m.poutre([s * 0.66, 0.56, 0], [s * 0.82, 0.56, 0], 0.17, C.bois); };
  for (const s of [-1, 1]) {
    B.d.lointain((m) => m.boite(s * 0.58, 0.8, 0, 0.06, 0.3, 1.9, C.boisClair)); B.d.seul((m) => { for (const [y, k] of [[0.86, 0.95], [1.02, 1.05]]) m.boite(s * 0.6, y, 0.02 * s, 0.03, 0.1, 1.9, ton(C.boisClair, k), { faces: 'EOSNHB', arr: 0.008 }); for (const q of [-0.82, -0.28, 0.3, 0.84]) m.poutre([s * 0.57, 0.74, q], [s * 0.6, 1.2 + 0.03 * Math.sin(q * 9), q], 0.05, C.bois); }); B.d.poutre([s * 0.45, 0.74, 0.9], [s * 0.4, 0.5, 2.3], 0.08, C.boisSombre);
    B.d.seul(m => roue(m, s, 16)); B.d.lointain(m => roue(m, s, 8));
  }
  for (let i = 0; i < 4; i++) sac(B, r.entre(-0.25, 0.25), 0.8, -0.65 + i * 0.42, 0.95, r.parmi([C.paille, C.safran, C.olive]));
  B.solide(0, 0, 0, 1.4, 1.2, 1.9); B.fin();
}
