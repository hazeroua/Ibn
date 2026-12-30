/**
 * Les accidents des murs : plâtre tombé, reprises, coulures, lézardes, trous de boulin, mains d'enfant, salpêtre, dessins au charbon.
 *
 * Règle : on ne voit jamais deux fois le même. Chaque accident posé est inscrit dans ACCIDENTS avec sa silhouette ; un nouveau
 * qui ressemble à un voisin de moins de soixante mètres est refuse, puis retenté avec une autre forme, puis abandonné.
 * Repère : le mur est dans le plan z = 0, tourné vers +z ; x le long du mur, y depuis le sol.
 */
import { C, alea, de, melange, rvb, ton } from './outils.js';
import { niche } from './baies.js';

const F = [0, 0, 1], PI2 = Math.PI * 2, RAYON = 62, N = 36;
const BRIQUE = de(0xa06c4c, 'pierre'), MOELLON = de(0xb09670, 'pierre'), TERRE = de(0x93714e, 'pise'), GOBETIS = de(0xa98c68, 'pise'), CHAUX = de(0xf0e8d6, 'chaux'), SEL = de(0xe9e4d8, 'chaux'), CHARBON = de(0x2e2825, 'chaux_lisse'), NOIR = rvb(0x4d4034);

/** { genre, x, y, z, a: orientation, t: taille, c: contour en mètres ou null } */
export const ACCIDENTS = [];
const cases = new Map(), cle = (g, i, j) => `${g}/${i}/${j}`;
/** Silhouette : vingt-quatre rayons rapportés à leur moyenne. */
function profil(c) {
  if (!c) return null; const n = 24, r = new Array(n); let cx = 0, cy = 0, s = 0; for (const [x, y] of c) { cx += x / c.length; cy += y / c.length; }
  const A = c.map(([x, y]) => Math.atan2(y - cy, x - cx)), Q = c.map(([x, y]) => Math.hypot(x - cx, y - cy));
  for (let i = 0; i < n; i++) { const a = -Math.PI + ((i + 0.5) / n) * PI2; let m = 9, v = 0; for (let k = 0; k < A.length; k++) { let d = Math.abs(a - A[k]); if (d > Math.PI) d = PI2 - d; if (d < m) { m = d; v = Q[k]; } } r[i] = v; s += v / n; }
  return r.map((v) => v / (s || 1));
}
function ecart(p, q) { let m = 9; for (const s of [1, -1]) { let e = 0; for (let i = 0; i < 24; i++) e += Math.abs(p[i] - q[s > 0 ? i : (35 - i) % 24]) / 24; if (e < m) m = e; } return m; }
/** Inscrit l'accident s'il ne ressemble à aucun voisin ; sinon ne fait rien et répond faux. */
export function unique(B, genre, x, y, t, c = null, rayon = RAYON) {
  const q = B.monde(x, y, 0), i = Math.floor(q.x / RAYON), j = Math.floor(q.z / RAYON), prof = profil(c);
  for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (const o of cases.get(cle(genre, u, v)) ?? []) if (Math.hypot(o.x - q.x, o.z - q.z) < rayon && Math.max(o.t, t) < 1.7 * Math.min(o.t, t) && (!prof || !o.prof || ecart(prof, o.prof) < 0.175)) return false;
  const o = { genre, x: q.x, y: q.y, z: q.z, a: q.angle, t, c, prof }, k = cle(genre, i, j); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(o); ACCIDENTS.push(o); return true;
}

/** Seize façons de tomber, en douze rayons : goutte, carte, bande, marches, haricot, langue, écharpe, croissant, éclair, trèfle… */
const FORMES = [
  [0.5, 0.55, 0.7, 1.1, 0.8, 0.6, 0.55, 0.6, 0.75, 1.0, 0.8, 0.55], [1, 0.62, 0.95, 0.55, 0.9, 0.7, 1.05, 0.5, 0.82, 0.6, 1, 0.66], [1.15, 0.8, 0.42, 0.34, 0.45, 0.85, 1.1, 0.7, 0.36, 0.4, 0.38, 0.78], [0.9, 1.1, 0.6, 0.62, 0.95, 0.5, 0.52, 0.8, 1.15, 0.62, 0.5, 0.7],
  [1, 0.95, 0.75, 0.36, 0.7, 0.95, 1.05, 0.9, 0.8, 0.82, 0.85, 0.95], [0.4, 0.48, 0.72, 1.2, 0.76, 0.46, 0.42, 0.7, 0.92, 0.95, 0.9, 0.68], [0.6, 1.2, 0.95, 0.5, 0.36, 0.42, 0.62, 1.15, 0.9, 0.48, 0.38, 0.42], [1.1, 1.05, 0.9, 0.78, 0.6, 0.34, 0.24, 0.3, 0.58, 0.8, 0.95, 1.05],
  [0.36, 0.62, 0.42, 1.15, 0.5, 0.32, 0.38, 0.66, 0.44, 1.1, 0.55, 0.3], [0.62, 1.05, 0.6, 0.5, 1.0, 0.95, 0.52, 0.48, 0.6, 1.1, 1.0, 0.56], [1.2, 0.6, 0.5, 0.55, 0.5, 0.52, 0.58, 0.5, 0.55, 0.6, 0.62, 0.9], [0.8, 0.82, 0.45, 0.95, 0.9, 0.4, 0.85, 0.88, 0.42, 0.9, 0.86, 0.44],
  [0.45, 0.5, 1.15, 0.9, 0.4, 0.38, 0.45, 0.5, 1.0, 0.5, 0.42, 0.4], [1.1, 0.5, 0.42, 1.05, 0.44, 0.5, 1.12, 0.52, 0.4, 0.62, 0.42, 0.55], [0.95, 0.9, 1.0, 0.98, 0.5, 0.46, 0.6, 0.48, 0.44, 0.5, 0.92, 1.0], [0.7, 0.4, 0.8, 1.05, 1.0, 0.95, 0.72, 0.36, 0.3, 0.34, 0.5, 0.85],
];
/** Un contour : la forme, retournée, penchée, puis grignotée. dents : à quel point le bord s'effrite. */
function contour(r, dents) {
  const f = r.parmi(FORMES), s = r.chance(0.5) ? -1 : 1, p = r.entre(-0.5, 0.5), g = r() * 9, h = r() * 9, L = [];
  for (let i = 0; i < N; i++) { const t = (((s * i) / N) * 12 + p + 24) % 12, a = Math.floor(t), u = t - a, w = u * u * (3 - 2 * u), k = f[a] * (1 - w) + f[(a + 1) % 12] * w; L.push(k); }
  // Une forme en pointes devient une étoile : on l'adoucit deux fois, puis on effrite à peine le bord
  for (let p = 0; p < 2; p++) { const M = L.slice(); for (let i = 0; i < N; i++) L[i] = 0.4 * M[i] + 0.3 * (M[(i + 1) % N] + M[(i + N - 1) % N]); }
  return L.map((k, i) => k * (1 + dents * (0.3 * Math.sin(i * 1.9 + g) + 0.2 * Math.sin(i * 3.7 + h) + (r() - 0.5) * 0.7)));
}
/** Contour mou d'une auréole ou d'un coup de brosse : quatre ondes tirées au hasard, jamais de pointes. */
function aureole(r, dents) {
  const O = [0.2, 0.2, 0.13, 0.07].map((a) => [a * r.entre(0.5, 1.3), r() * PI2]), g = r() * 9, L = [];
  for (let i = 0; i < N; i++) { let k = 0.8; for (let n = 0; n < 4; n++) k += O[n][0] * Math.cos((n + 1) * (i / N) * PI2 + O[n][1]); L.push(Math.max(0.3, k * (1 + dents * 0.5 * (r() - 0.5) + dents * 0.25 * Math.sin(i * 1.3 + g)))); }
  return L;
}
const point = (L, i, k, x, y, z, rx, ry) => { const a = (i / N) * PI2; return [x + Math.cos(a) * rx * L[i % N] * k, Math.max(0.01, y + Math.sin(a) * ry * L[i % N] * k), z]; };
const metres = (L, rx, ry) => L.map((k, i) => [Math.cos((i / N) * PI2) * rx * k, Math.sin((i / N) * PI2) * ry * k]);
/** Cherche un contour que personne ne porte alentour ; nul si le quartier en a déjà trop. */
function chercher(B, r, genre, x, y, rx, ry, dents, essais = 9) { for (let e = 0; e < essais; e++) { const L = (genre === 'plaque' ? contour : aureole)(r, dents); if (unique(B, genre, x, y, Math.max(rx, ry), metres(L, rx, ry))) return L; } return null; }
function couronne(m, L, k0, k1, x, y, z, rx, ry, c0, c1) { // c0, c1 : couleur selon l'angle, de l'intérieur vers le bord
  const pas = m.simple ? 3 : 1; for (let i = 0; i < N; i += pas) { const j = i + pas, a = point(L, i, k1, x, y, z, rx, ry), b = point(L, j, k1, x, y, z, rx, ry), ca = c1(i), cb = c1(j % N); if (!k0) m.facette([x, y, z], a, b, F, F, F, c0(i), ca, cb); else m.pan(point(L, i, k0, x, y, z, rx, ry), a, b, point(L, j, k0, x, y, z, rx, ry), F, F, F, F, c0(i), ca, cb, c0(j % N)); }
}
/** Des deux côtés du détail : de près, et de loin pour les grandes. */
const peindre = (B, grande, f) => { B.g.seul(f); if (grande) B.g.lointain(f); };

/** Auréole ou retouche plate : bord fondu dans le mur, sans contour net. `libre` : mur nu de chaque côté de x ; au-delà, une porte en retrait la laisserait flotter. */
export function tache(B, r, genre, x, y, rx, ry, z, coul, { bord = coul, dents = 0.16, libre = Infinity } = {}) {
  const L = chercher(B, r, genre, x, y, rx, ry, dents); if (!L) return false; rx = Math.min(rx, libre / Math.max(1, ...L)); const c = rvb(coul), b = rvb(bord), m1 = melange(coul, bord, 0.45), f = (v) => () => v;
  peindre(B, rx * ry > 0.3, (m) => { couronne(m, L, 0, 0.6, x, y, z, rx, ry, f(c), f(c)); couronne(m, L, 0.6, 0.86, x, y, z, rx, ry, f(c), f(m1)); couronne(m, L, 0.86, 1, x, y, z, rx, ry, f(m1), f(b)); }); return true;
}

const DESSOUS = { brique: [BRIQUE, 0.085, [0.2, 0.26]], moellon: [MOELLON, 0.17, [0.14, 0.36]], terre: [TERRE, 0.2, [0.05, 0.12]], mixte: [MOELLON, 0.13, [0.16, 0.3]] };
/** Plâtre tombé : l'enduit de surface, le gobetis rugueux, puis la maçonnerie ; les miettes au bord, les gravats au pied. */
export function plaque(B, r, x, y, rx, ry, mur, libre = Infinity) {
  const L = chercher(B, r, 'plaque', x, y, rx, ry, 0.24); if (!L) return false; const quoi = r.parmi(['brique', 'moellon', 'moellon', 'terre', 'mixte']), [M, pas, [l0, l1]] = DESSOUS[quoi], prof = r.entre(0.55, 0.82), grand = Math.max(rx, ry) > 0.42;
  // L'épaisseur de l'enduit : ombre sous le bord du haut, lèvre claire en bas
  const ombre = (k) => (i) => { const v = Math.sin((i / N) * PI2); return ton(M, k * (0.72 - 0.34 * v)); }, gob = (i) => { const v = Math.sin((i / N) * PI2); return ton(melange(GOBETIS, mur, 0.35), 0.86 - 0.34 * Math.max(0, v) + 0.1 * Math.max(0, -v)); };
  peindre(B, rx * ry > 0.22, (m) => { couronne(m, L, 0, prof * 0.7, x, y, 0.009, rx, ry, () => ton(M, 0.8), ombre(1)); couronne(m, L, prof * 0.7, prof, x, y, 0.009, rx, ry, ombre(1), ombre(0.62)); couronne(m, L, prof, 1, x, y, 0.009, rx, ry, gob, gob); });
  const dedans = (X, Y, k) => { const u = X / rx, v = Y / ry, i = Math.round(((Math.atan2(v, u) + PI2) % PI2) / PI2 * N) % N; return Math.hypot(u, v) < L[i] * k; };
  if (grand) for (let j = 0, Y = -ry; Y < ry; Y += pas, j++) for (let X = -rx + (j % 2) * l1 * 0.5 + r() * 0.06; X < rx; ) {
    const brique = quoi === 'brique' || (quoi === 'mixte' && j % 3 === 1), l = brique ? r.entre(0.19, 0.25) : r.entre(l0, l1), h = brique ? 0.062 : quoi === 'terre' ? r.entre(0.03, 0.07) : pas * r.entre(0.62, 0.9), K = brique ? BRIQUE : quoi === 'terre' ? MOELLON : M;
    if (y + Y > 0.05 && (quoi !== 'terre' || r.chance(0.3)) && [[-l / 2, 0], [l / 2, 0], [0, h], [0, 0]].every(([a, b]) => dedans(X + a, Y + b, prof * 0.98))) B.d.boite(x + X, y + Y, 0.012, l, h, r.entre(0.02, 0.045), ton(K, r.entre(0.68, 1.12)), { faces: 'EOSHB', arr: brique ? 0 : 0.02 }); X += l + 0.02;
  }
  B.g.seul((m) => { for (let i = 0; i < 5 + rx * 9; i++) { const a = r() * PI2, k = L[Math.floor(a / PI2 * N) % N] * r.entre(1.05, 1.5), X = x + Math.cos(a) * rx * k, Y = y + Math.sin(a) * ry * k, e = r.entre(0.008, 0.035), t = r() * 6, c = ton(melange(GOBETIS, mur, 0.5), r.entre(0.7, 0.95)); if (Y > 0.06 && Math.abs(X - x) < libre) m.facette([X + Math.cos(t) * e, Y + Math.sin(t) * e, 0.008], [X + Math.cos(t + 2) * e * 1.5, Y + Math.sin(t + 2) * e, 0.008], [X + Math.cos(t + 4.2) * e, Y + Math.sin(t + 4.2) * e * 1.4, 0.008], F, F, F, c, c, c); } });
  if (y < 2.6) for (let i = 0; i < 2 + rx * 6; i++) B.f.boite(x + r.entre(-rx, rx), 0, r.entre(0.04, 0.24), r.entre(0.03, 0.1), r.entre(0.02, 0.06), r.entre(0.03, 0.09), ton(r.chance(0.5) ? M : melange(GOBETIS, mur, 0.6), r.entre(0.7, 1)), { arr: 0.012 });
  return true;
}

/** Ruban peint : fissure, trait de charbon, coulure. P : [x, y, demi-largeur]. */
function ruban(m, P, z, c, c2 = c) { for (let i = 1; i < P.length; i++) { const [a, b, e] = P[i - 1], [u, v, g] = P[i], dx = u - a, dy = v - b, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, k = (i - 1) / (P.length - 1), q = i / (P.length - 1), A = melange(c, c2, k), D = melange(c, c2, q); m.pan([a + nx * e, b + ny * e, z], [a - nx * e, b - ny * e, z], [u - nx * g, v - ny * g, z], [u + nx * g, v + ny * g, z], F, F, F, F, A, A, D, D); } }

/** Lézardes : le chemin, en fractions de longueur, et ses branches. */
const FISSURES = [
  [[[0, 1], [0.05, 0.7], [-0.04, 0.45], [0.06, 0.2], [0.02, 0]]], [[[-0.3, 1], [-0.1, 0.72], [-0.02, 0.5], [0.22, 0.24], [0.34, 0]], [[-0.02, 0.5], [-0.2, 0.3], [-0.24, 0.12]]], [[[0, 1], [0, 0.8], [0.18, 0.8], [0.18, 0.58], [0.36, 0.58], [0.36, 0.34], [0.54, 0.34], [0.54, 0.1]]],
  [[[0, 1], [0.04, 0.66], [-0.05, 0.4]], [[-0.05, 0.4], [-0.3, 0.18], [-0.42, 0]], [[-0.05, 0.4], [0.18, 0.2], [0.4, 0.06]]], [[[-0.6, 0.5], [-0.3, 0.56], [0, 0.46], [0.3, 0.55], [0.62, 0.48]], [[0, 0.46], [0.08, 0.26]]], [[[0.4, 1], [0.1, 0.8], [0.14, 0.62], [-0.2, 0.44], [-0.16, 0.24], [-0.46, 0]]],
  [[[0, 0.5], [0.24, 0.7], [0.3, 1]], [[0, 0.5], [-0.3, 0.62], [-0.44, 0.86]], [[0, 0.5], [0.06, 0.2], [-0.04, 0]], [[0, 0.5], [0.34, 0.4]]], [[[-0.1, 1], [-0.2, 0.7], [0.02, 0.5], [-0.14, 0.24], [0, 0]], [[0.16, 0.9], [0.1, 0.66], [0.26, 0.4], [0.18, 0.16]]], [[[-0.5, 0], [-0.44, 0.36], [-0.2, 0.62], [0.12, 0.72], [0.4, 0.62], [0.5, 0.3]]],
];
export function lezarde(B, r, x, h) {
  const v = r.entier(0, FISSURES.length - 1), H = r.entre(0.7, Math.min(2.4, h - 0.6)), y = r.entre(0.3, Math.max(0.35, h - H - 0.2)); if (!unique(B, 'lezarde-' + v, x, y + H / 2, H / 2)) return false; const s = r.chance(0.5) ? 1 : -1, e = r.entre(0.0025, 0.0055);
  B.g.seul((m) => { for (const [b, L] of FISSURES[v].entries()) { const P = [], n = 5; for (let i = 0; i < L.length - 1; i++) for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, q = (i + t) / (L.length - 1); P.push([x + s * (L[i][0] + (L[i + 1][0] - L[i][0]) * t) * H + (j % n ? r.entre(-0.022, 0.022) : 0), Math.max(0.02, y + (L[i][1] + (L[i + 1][1] - L[i][1]) * t) * H), (b ? 0.6 : 1) * e * (0.35 + 1.1 * Math.sin(Math.PI * Math.min(0.96, 0.12 + q)) * r.entre(0.6, 1.3))]); } ruban(m, P, 0.007, NOIR, NOIR); } }); return true;
}

/** Coulures sous le toit : [décalage, longueur, largeur] de chaque filet. */
const FILETS = [[[0, 1, 1]], [[-0.12, 0.6, 0.7], [0.1, 1, 1.1]], [[-0.3, 0.45, 1], [-0.12, 0.85, 0.8], [0.12, 1, 1.2], [0.3, 0.35, 0.7]], [[0, 0.5, 3]], [[-0.45, 1, 0.8], [0.4, 0.7, 1]], [[-0.2, 0.3, 1.6], [0, 1, 0.6], [0.22, 0.5, 1.2]], [[-0.5, 0.8, 0.6], [-0.25, 0.55, 0.9], [0, 0.4, 1.2], [0.25, 0.3, 1], [0.5, 0.2, 0.8]], [[0, 0.9, 2], [0.35, 0.3, 0.7]]];
export function coulure(B, r, x, h, mur) {
  const v = r.entier(0, FILETS.length - 1), H = r.entre(1.1, Math.min(3.4, h - 0.5)); if (!unique(B, 'coulure-' + v, x, h - H / 2, H / 2)) return false; const s = r.chance(0.5) ? 1 : -1, vert = r.chance(0.25);
  peindre(B, true, (m) => { for (const [d, l, w] of FILETS[v]) { const P = [], n = m.simple ? 3 : 9, g = r() * 9; for (let i = 0; i <= n; i++) { const t = i / n; P.push([x + s * d + 0.03 * Math.sin(t * 5 + g), h - 0.06 - t * H * l, 0.07 * w * (1 - 0.75 * t) * (1 + 0.25 * Math.sin(t * 11 + g))]); } ruban(m, P, 0.006 + d * 0.001, vert ? melange(ton(mur, 0.6), 0x5c6444, 0.45) : ton(mur, 0.62), ton(mur, 0.95)); } }); return true;
}

/** Trous d'échafaudage : [x, y, ce qu'on y voit] ; v vide, b bout de bois, p bouché de pierre, n nid de paille. */
const BOULINS = [[[0, 0, 'v'], [1.1, 0.04, 'b']], [[0, 0, 'n']], [[-0.95, 0, 'v'], [0, 0.05, 'p'], [0.98, -0.03, 'v']], [[0, 0, 'b']], [[0, 0, 'v'], [0.05, 1.35, 'v']], [[-0.6, 0, 'p'], [0.55, 1.3, 'v']], [[0, 0, 'p'], [1.05, 0, 'n'], [1.02, 1.3, 'v']]];
export function boulins(B, r, x, h, mur) {
  const v = r.entier(0, BOULINS.length - 1), y = r.entre(2.3, Math.max(2.35, Math.min(h - 1.7, 3.6))); if (h < 3.4 || !unique(B, 'boulin-' + v, x, y, 0.4)) return false; const s = r.chance(0.5) ? 1 : -1;
  for (const [dx, dy, q] of BOULINS[v]) { const X = x + s * dx, Y = y + dy, w = r.entre(0.05, 0.075), e = r.entre(0.055, 0.085);
    const pente = r.entre(-0.01, 0.01); if (q === 'p' || !niche(B, X, Y, 2 * w, 2 * e, mur, { cintre: false, prof: 0.17, fond: C.ombre })) B.d.quad([X - w, Y, 0.007], [X + w, Y + pente, 0.007], [X + w * 0.9, Y + e * 2, 0.007], [X - w, Y + e * 1.9, 0.007], q === 'p' ? ton(MOELLON, 0.85) : C.ombre);
    if (q === 'b') B.d.poutre([X, Y + e, -0.05], [X + r.entre(-0.04, 0.04), Y + e - 0.02, r.entre(0.08, 0.3)], w * 1.3, C.bois); if (q === 'n') for (let i = 0; i < 9; i++) B.f.poutre([X + r.entre(-w, w), Y + r.entre(0, e), 0], [X + r.entre(-0.12, 0.12), Y - r.entre(0.02, 0.16), r.entre(0.03, 0.09)], 0.008, C.paille);
    if (r.chance(0.6)) B.g.seul((m) => ruban(m, [[X, Y, w * 0.8], [X + 0.01, Y - 0.2, w * 0.5], [X, Y - r.entre(0.35, 0.8), 0.01]], 0.0055, ton(mur, 0.7), ton(mur, 0.95))); }
  return true;
}

/** Mains d'enfant trempées dans la chaux : [x, y, taille, penché, traînée]. Un jeu de jour de chaulage. [P] */
const MAINS = [[[0, 0, 1, 0.1, 0]], [[-0.12, 0, 0.9, 0.25, 0], [0.12, 0.03, 0.95, -0.2, 0]], [[0, 0, 0.75, -0.3, 0.35]], [[-0.3, -0.12, 0.7, 0.1, 0], [0, 0.02, 0.85, 0, 0], [0.32, 0.2, 1.05, -0.15, 0]], [[0, 0, 1.35, 0, 0], [0.2, -0.16, 0.65, 0.4, 0]], [[-0.1, 0.1, 0.8, 0.9, 0.2], [0.18, -0.1, 0.8, -0.6, 0]]];
export function mains(B, r, x, mur) {
  const v = r.entier(0, MAINS.length - 1), y = r.entre(0.85, 1.2), c = r.chance(0.72) ? CHAUX : de(0x7d93a4, 'chaux'); if (!unique(B, 'main-' + v, x, y, 0.2)) return false;
  B.g.seul((m) => { for (const [dx, dy, t, p, coule] of MAINS[v]) { const X = x + dx, Y = y + dy, k = t * 0.085, co = Math.cos(p), si = Math.sin(p), W = (a, b) => [X + (a * co - b * si) * k, Y + (a * si + b * co) * k], g = r.chance(0.5) ? 1 : -1, cc = melange(c, mur, r.entre(0.05, 0.3));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI2, b = ((i + 1) / 9) * PI2, A = W(Math.cos(a) * 0.5, Math.sin(a) * 0.52), D = W(Math.cos(b) * 0.5, Math.sin(b) * 0.52), O = W(0, 0); m.facette([...O, 0.008], [...A, 0.008], [...D, 0.008], F, F, F, melange(cc, mur, 0.35), cc, cc); }
    for (const [fx, fy, a, l] of [[-0.42, 0.42, 0.28, 0.62], [-0.15, 0.54, 0.08, 0.76], [0.13, 0.55, -0.06, 0.72], [0.38, 0.44, -0.24, 0.54], [0.5, -0.05, -0.95, 0.5]]) { const q = W(g * fx, fy), z = W(g * fx + Math.sin(-a * g) * l, fy + Math.cos(a) * l); ruban(m, [[...q, k * 0.13], [(q[0] + z[0]) / 2, (q[1] + z[1]) / 2, k * 0.14], [...z, k * 0.09]], 0.0085, cc); }
    if (coule) ruban(m, [[X, Y - 0.03, k * 0.4], [X + 0.02, Y - coule * 0.5, k * 0.25], [X + 0.01, Y - coule, 0.003]], 0.0075, cc, mur); } }); return true;
}

/** Dessins au charbon, faits par des enfants : barque, chèvre, soleil, bonhomme, poisson, bâtons du jeu. Jamais d'écriture. [F] */
const DESSINS = [
  [[[-0.5, 0.2], [-0.36, 0], [0.34, 0.02], [0.52, 0.22], [-0.5, 0.2]], [[0, 0.2], [0.02, 0.85]], [[0.02, 0.85], [0.4, 0.34], [0.03, 0.32]]], [[[-0.4, 0.4], [0.3, 0.42], [0.46, 0.66], [0.62, 0.6], [0.48, 0.5]], [[-0.36, 0.4], [-0.4, 0]], [[-0.2, 0.4], [-0.18, 0.02]], [[0.16, 0.42], [0.14, 0]], [[0.28, 0.4], [0.32, 0.02]], [[0.46, 0.66], [0.36, 0.86]], [[-0.4, 0.4], [-0.5, 0.52]]],
  [[...Array.from({ length: 11 }, (_, i) => [Math.cos(i * 0.628) * 0.22, 0.5 + Math.sin(i * 0.628) * 0.2])], ...Array.from({ length: 8 }, (_, i) => [[Math.cos(i * 0.785) * 0.3, 0.5 + Math.sin(i * 0.785) * 0.28], [Math.cos(i * 0.785) * 0.48, 0.5 + Math.sin(i * 0.785) * 0.44]])], [[...Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.785) * 0.13, 0.85 + Math.sin(i * 0.785) * 0.12])], [[0, 0.72], [0.02, 0.32]], [[-0.34, 0.66], [0, 0.58], [0.36, 0.72]], [[-0.2, 0], [0.02, 0.32], [0.24, 0.02]]],
  [[[-0.5, 0.4], [-0.1, 0.62], [0.3, 0.5], [0.55, 0.3], [0.3, 0.2], [-0.1, 0.16], [-0.5, 0.4]], [[-0.5, 0.4], [-0.72, 0.6], [-0.7, 0.2], [-0.5, 0.4]]], [[[-0.5, 0], [-0.48, 0.5]], [[-0.36, 0.02], [-0.35, 0.52]], [[-0.21, 0], [-0.22, 0.5]], [[-0.07, 0.02], [-0.05, 0.48]], [[-0.6, 0.2], [0.02, 0.34]], [[0.2, 0], [0.22, 0.5]], [[0.34, 0.03], [0.34, 0.5]]],
];
export function dessin(B, r, x, mur) {
  const v = r.entier(0, DESSINS.length - 1), y = r.entre(0.6, 1), t = r.entre(0.3, 0.5); if (!unique(B, 'dessin-' + v, x, y + t / 2, t / 2)) return false; const c = r.chance(0.7) ? melange(CHARBON, mur, 0.25) : melange(CHAUX, mur, 0.2);
  B.g.seul((m) => { for (const L of DESSINS[v]) ruban(m, L.map(([a, b]) => [x + (a + r.entre(-0.02, 0.02)) * t, y + (b + r.entre(-0.02, 0.02)) * t, r.entre(0.003, 0.006)]), 0.0085, c); }); return true;
}

/** Salpêtre : une frange blanche et poudreuse au-dessus du pied humide. */
export function salpetre(B, r, x, mur, libre = Infinity) {
  const rx = r.entre(0.5, 1.4), y = r.entre(0.45, 0.85), ry = r.entre(0.16, 0.34); if (!tache(B, r, 'salpetre', x, y, rx, ry, 0.0055, melange(mur, SEL, 0.55), { bord: ton(mur, 0.9), dents: 0.34, libre })) return false;
  B.g.seul((m) => { for (let i = 0; i < 26; i++) { const X = x + r.entre(-1.2, 1.2) * rx, Y = Math.max(0.05, y + r.entre(-1.5, 1.7) * ry), e = r.entre(0.006, 0.022), c = melange(mur, SEL, r.entre(0.3, 0.75)); if (Math.abs(X - x) < libre) m.facette([X - e, Y, 0.0065], [X + e * 1.2, Y - e * 0.4, 0.0065], [X + e * 0.2, Y + e, 0.0065], F, F, F, c, c, c); } }); return true;
}
/** Reprise à la chaux, à la main : la teinte n'est jamais tout à fait la bonne, on voit les coups de brosse. */
export function reprise(B, r, x, y, k, mur, h = 9, libre = Infinity) {
  const c = melange(mur, r.parmi([CHAUX, 0xd9c8a6, 0xcdb48c, 0xe0d3b8, 0xc4a277]), r.entre(0.35, 0.7)), rx = k * r.entre(0.7, 1.3), ry = Math.min(h - y - 0.1, y, k * r.entre(0.5, 1.1)); if (!tache(B, r, 'reprise', x, y, rx, ry, 0.0065, c, { bord: melange(c, mur, 0.6), dents: 0.12, libre })) return false;
  const p = r.entre(-0.6, 0.6); B.g.seul((m) => { for (let i = 0; i < 5; i++) { const X = x + r.entre(-0.45, 0.45) * rx, Y = y + r.entre(-0.45, 0.45) * ry, l = r.entre(0.12, 0.3) * k; ruban(m, [[X - Math.cos(p) * l, Y - Math.sin(p) * l, 0.02], [X, Y + 0.01, 0.04], [X + Math.cos(p) * l, Y + Math.sin(p) * l, 0.012]], 0.0075, ton(c, r.entre(0.93, 1.07)), c); } }); return true;
}
/** Mur repeint jusqu'où montait le bras, d'une autre couleur ; le bord suit la brosse. */
export function repeint(B, r, x, h, mur) {
  const l = r.entre(1.3, 2.6), H = r.entre(1.5, 2.2), v = r.entier(0, 6), c = melange(mur, [0x9db0b4, 0xc98f66, 0xa9b598, 0xd8b06c, 0xb9877a, CHAUX, 0x8fa3b5][v], r.entre(0.4, 0.62)); if (h < 2.6 || !unique(B, 'repeint-' + v, x, H / 2, l / 2)) return false; const g = r() * 9, n = 12, haut = (i) => H + 0.09 * Math.sin(i * 1.7 + g) + 0.07 * Math.sin(i * 3.1) + r.entre(-0.05, 0.05);
  peindre(B, true, (m) => { let a = haut(0); for (let i = 0; i < n; i++) { const b = haut(i + 1), X = x - l / 2 + (i / n) * l, Y = X + l / n, u = i ? 0 : r.entre(0.04, 0.1), w = i < n - 1 ? 0 : r.entre(0.04, 0.1), bas = ton(c, 0.72), clair = ton(c, 1.02); m.pan([X + u, 0.02, 0.005], [Y - w, 0.02, 0.005], [Y, b, 0.005], [X, a, 0.005], F, F, F, F, bas, bas, clair, clair); a = b; } });
  B.g.seul((m) => { for (let i = 0; i < 7; i++) { const X = x + r.entre(-0.5, 0.5) * l, Y = H + r.entre(-0.05, 0.05); ruban(m, [[X, Y - 0.05, 0.035], [X + 0.02, Y + r.entre(0.05, 0.2), 0.012]], 0.0055, c); } }); return true;
}

/** Tapis et tentures sortis à l'air : largeur, tombée, teintes (fond, bande, filet), dessin, franges, plis. Dix, jamais deux pareils en vue. */
const TENTURES = [
  [1.25, 1.75, 0x6e2a24, 0x2c3a56, 0xb09a6c, 'cadre', 1, 0.012], [0.8, 1.3, 0xa8946c, 0x5a3a26, 0x7a2f28, 'raies', 1, 0.03], [1.5, 1.1, 0x31465e, 0xa89470, 0x7a3a2c, 'losanges', 0, 0.02], [0.95, 1.9, 0x8a6a34, 0x4a2a22, 0xc0ae88, 'raies', 0, 0.05], [1.1, 1.45, 0x4c5a3e, 0xa08a5c, 0x6e2a24, 'cadre', 1, 0.015],
  [0.7, 0.95, 0x7a4632, 0xb8a47c, 0x2c3a56, 'losanges', 1, 0.01], [1.35, 1.55, 0xb0a07e, 0x3f4a50, 0x8a5a34, 'raies', 1, 0.035], [1.0, 1.2, 0x55303a, 0x9a7a40, 0xb8a888, 'damier', 0, 0.02], [0.85, 1.65, 0x6a5a44, 0x8a3426, 0xb09a6c, 'losanges', 1, 0.015], [1.2, 1.0, 0x9a5a3a, 0x3a2a24, 0xc0ae88, 'damier', 1, 0.03],
];
const MOTIFS = {
  cadre: (i, j, n, m) => (i === 0 || j === 0 || i === n - 1 || j === m - 1 ? 1 : i === 1 || j === 1 || i === n - 2 || j === m - 2 ? 2 : j % 5 === 0 ? 2 : j % 5 === 2 && i % 2 ? 1 : 0), raies: (i, j) => [0, 0, 1, 0, 2, 1, 2, 0, 0, 1, 1, 0, 2][j % 13],
  losanges: (i, j, n) => { const u = Math.abs(((i + 0.5) % 4) - 2) + Math.abs(((j + 0.5) % 6) - 3) * 0.7; return i === 0 || i === n - 1 ? 1 : u < 0.9 ? 2 : u < 1.7 ? 1 : 0; }, damier: (i, j, n, m) => (j < 2 || j > m - 3 ? 1 : (i + j) % 4 === 0 ? 2 : (i + (j >> 1)) % 3 === 0 ? 1 : 0),
};
export function tapisPendu(B, x, large) {
  const q = B.monde(x, 0, 0), r = alea(Math.round(q.x * 71 + q.z * 193) + 90001); let v = -1; for (let e = 0; e < 8 && v < 0; e++) { const k = r.entier(0, TENTURES.length - 1); if (TENTURES[k][0] < large && unique(B, 'tapis-' + k, x, 1.8, 0.7)) v = k; } if (v < 0) return accident(B, r, x, 4, C.sable, large);
  const [l0, h0, fond, bande, filet, dessin, frange, pli] = TENTURES[v], l = l0 * r.entre(0.94, 1.08), h = h0 * r.entre(0.92, 1.08), y = r.entre(2.25, 2.75), n = Math.max(6, Math.round(l / 0.13)), m = Math.max(8, Math.round(h / 0.11)), pente = r.entre(-0.05, 0.05), T = [fond, bande, filet], use = (i, j) => ton(T[MOTIFS[dessin](i, j, n, m)], 0.86 + 0.22 * Math.abs(Math.sin(i * 12.9 + j * 78.2)));
  B.d.poutre([x - l / 2 - 0.14, y - pente + 0.02, 0.1], [x + l / 2 + 0.14, y + pente + 0.02, 0.1], 0.04, C.boisClair); for (const s of [-1, 1]) B.d.poutre([x + s * (l / 2 + 0.07), y + s * pente + 0.02, 0], [x + s * (l / 2 + 0.07), y + s * pente + 0.05, 0.12], 0.03, C.fer);
  B.t.tissu([x - l / 2, y - pente, 0.13], [x + l / 2, y + pente, 0.13], [x + l / 2 - 0.02, y - h + pente, 0.09], [x - l / 2 + 0.03, y - h - pente * 0.4, 0.09], n, m, use, 0, (a, b) => b * 0.1, pli);
  if (frange) B.f.seul?.((F2) => { for (let i = 0; i < n * 2; i++) { const X = x - l / 2 + 0.04 + ((i + 0.5) / (n * 2)) * (l - 0.08); F2.poutre([X, y - h + 0.02, 0.1], [X + r.entre(-0.02, 0.02), y - h - r.entre(0.05, 0.1), 0.1], 0.01, filet); } }); return true;
}

/** Tire un accident pour un mur nu, au point x. Répond faux si tout ce qui conviendrait se voit déjà d'ici. */
export function accident(B, r, x, h, mur, large = 2) {
  const libre = Math.max(0.15, large / 2 - 0.2); // les murs comptent 0,2 m de trop de chaque côté
  for (let e = 0; e < 5; e++) {
    let t = r() * 11.2, ok; const y = r.entre(0.9, Math.min(h - 0.6, r.chance(0.7) ? 2.5 : 5));
    if ((t -= 1) < 0) { const k = r.entre(0.16, Math.min(0.75, large * 0.4)); ok = plaque(B, r, x, y, k * r.entre(0.8, 1.35), k * r.entre(0.6, 1.2), mur, libre); } else if ((t -= 1.7) < 0) ok = reprise(B, r, x, y, r.entre(0.35, Math.min(1, large * 0.5)), mur, h, libre); else if ((t -= 1.6) < 0) ok = coulure(B, r, x, h, mur); else if ((t -= 1.7) < 0) ok = lezarde(B, r, x, h);
    else if ((t -= 1.1) < 0) ok = boulins(B, r, x, h, mur); else if ((t -= 0.8) < 0) ok = mains(B, r, x, mur); else if ((t -= 1.4) < 0) ok = salpetre(B, r, x, mur, libre); else if ((t -= 0.7) < 0) ok = dessin(B, r, x, mur); else if ((t -= 0.6) < 0) ok = large > 1.6 && repeint(B, r, x, h, mur); else ok = tache(B, r, 'usure', x, 0.3, r.entre(0.4, 1), r.entre(0.3, 0.6), 0.005, ton(mur, 0.6), { bord: ton(mur, 0.85), libre });
    if (ok) return true;
  }
  return false;
}
