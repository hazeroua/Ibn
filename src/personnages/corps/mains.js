// Le bras et la main d'un seul tenant : la main relevée sur un vrai corps (tete.js) est coupée au poignet, puis l'avant-bras,
// le coude et le bras sont tissés à partir de cette coupe même. Mêmes sommets, même peau, mêmes normales : il n'y a pas de raccord.
import { poserMains, salissure } from './tete.js';
import { lireMain } from './donnees.js';
import { mainFine } from './subdiviser.js';
import { MATIERES, teinte, virer, eclat } from './batisseur.js';
import { adoucir, bosse, mixer } from './maths.js';
import { D } from './squelette.js';

const TAU = Math.PI * 2, X0 = D.epaule[0], Z0 = D.epaule[2], COUPE = 0.912;
/**
 * Sections du bras gauche au repos, paume contre la cuisse : hauteur, centre (x, z), puis douze rayons en millimètres, un tous les 30 degrés,
 * en partant de l'avant (le pouce, le pli du coude, le biceps) par le dehors (dos de la main), l'arrière (petit doigt, pointe du coude, triceps) et le dedans.
 */
const BRAS = [
  [0.9, 0.176, -0.0042, 24.4, 22.6, 19.2, 18.4, 21, 24, 24.4, 23, 20.8, 18.4, 18.4, 21.4], // le poignet, plat
  [0.93, 0.1764, -0.0041, 24.4, 22.4, 19.4, 19, 21.6, 24.4, 24.6, 23, 20.8, 19, 19.6, 22.8],
  [0.965, 0.176, -0.0042, 25.6, 25.4, 23.2, 22.4, 23.4, 25.2, 25, 23.8, 23, 22.6, 23.8, 25.2],
  [1.0, 0.1754, -0.0034, 29.4, 31.6, 30.6, 28.4, 28, 29.4, 28.4, 27, 27.4, 29, 31.4, 30.6],
  [1.045, 0.1744, -0.0015, 35, 41.4, 42, 37, 33.8, 34.8, 33.6, 31.8, 32.8, 36.6, 39.6, 36], // le renflé, haut et vers le pouce
  [1.085, 0.1742, 0.0008, 35.4, 45, 46.4, 39.2, 34.6, 36, 37, 34.6, 35.4, 39.4, 39.6, 34.6],
  [1.115, 0.1744, -0.0005, 31.6, 39.4, 41.8, 38, 34.6, 36.6, 39.4, 35.6, 35.2, 38.4, 36, 31],
  [1.137, 0.1752, -0.0045, 29.6, 35.2, 38.4, 38, 35, 38, 43, 38, 35.6, 39.2, 35.4, 30], // la pointe derrière, le creux devant
  [1.165, 0.176, -0.005, 35, 36.6, 36, 34.6, 33.6, 35.4, 38, 35, 33.4, 34.6, 34.6, 34.8],
  [1.2, 0.176, -0.003, 42.6, 40.4, 35.4, 33, 34, 38.4, 40, 37.4, 33.4, 32.6, 36, 41],
  [1.24, 0.176, -0.003, 45, 42.6, 36.6, 34.4, 37.6, 43.6, 44.6, 41.4, 35.6, 33.4, 37, 43],
  [1.29, 0.176, -0.004, 42.6, 42.4, 41, 40.4, 42, 44, 43.6, 41, 36.6, 34.6, 37, 41.4],
];
/** Rayon (m) et centre du bras à la hauteur y, dans la direction a, pour la corpulence de t. */
const point = [0, 0, 0];
function membre(t, y, a, fin) {
  let i = 0; while (i < BRAS.length - 2 && BRAS[i + 1][0] < y) i++;
  const A = BRAS[i], B = BRAS[i + 1], h = adoucir(0, 1, (y - A[0]) / (B[0] - A[0])) * 0.4 + 0.6 * Math.min(1, Math.max(0, (y - A[0]) / (B[0] - A[0]))), u = ((((a / TAU) % 1) + 1) % 1) * 12, k = Math.floor(u) % 12, f = u - Math.floor(u);
  const lire = (L) => { const p = L[3 + ((k + 11) % 12)], q = L[3 + k], r = L[3 + ((k + 1) % 12)], s = L[3 + ((k + 2) % 12)]; return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))); }; // courbe douce entre les douze rayons
  let m = 0; for (let j = 3; j < 15; j++) m += mixer(A[j], B[j], h) / 12;
  const gras = t.gras || 0, fem = t.feminin ? 1 : 0, haut = adoucir(0.92, 1.03, y), sec = Math.max(0, -gras), rond = Math.max(0, gras);
  // Rond : les creux se comblent. Sec : os et muscles se dessinent, la chair manque entre eux.
  let r = m + (mixer(lire(A), lire(B), h) - m) * (1 + haut * (0.45 * sec - 0.45 * rond - 0.3 * fem));
  r *= mixer(1, t.corps ? mixer(t.avant, t.haut, adoucir(1.1, 1.2, y)) : (0.86 + 0.14 * (t.carrure ?? 1)) * (1 + 0.085 * gras) * (fem ? 0.93 : 1) * (t.main === 'vieux' ? 0.95 : 1), haut); // mesuré sur un vrai corps (carrures.js)
  const s = Math.sin(a), c = Math.cos(a);
  r += (3 - rond) * bosse((y - 0.909) ** 2, 0.013) * Math.max(0, 0.72 * s - 0.69 * c) ** 7; // l'os du poignet, côté petit doigt
  if (fin) r += (0.7 + 0.8 * sec) * adoucir(0.985, 0.95, y) * (bosse((a - 4.45) ** 2, 0.1) + 0.8 * bosse((a - 4.85) ** 2, 0.09)) + (0.5 + 0.7 * sec) * (1 - fem) * bosse((a - 1.25 - 5 * (y - 1.0) - 0.15 * Math.sin(y * 70)) ** 2, 0.07) * adoucir(0.92, 0.95, y) * adoucir(1.1, 1.06, y); // tendons sous le poignet, une veine au dos
  point[0] = mixer(A[1], B[1], h) + (r / 1000) * s; point[1] = y; point[2] = mixer(A[2], B[2], h) + (r / 1000) * c; return point;
}
/** Hauteurs des tours, du poignet vers l'épaule. */
const TOURS = { 4: [0.922, 0.932, 0.945, 0.96, 0.978, 1.0, 1.022, 1.045, 1.066, 1.085, 1.101, 1.115, 1.127, 1.139, 1.152, 1.168, 1.185, 1.205, 1.228, 1.255], 3: [0.93, 0.955, 0.985, 1.02, 1.055, 1.087, 1.112, 1.134, 1.158, 1.19, 1.235], 2: [0.95, 1.04, 1.1, 1.136, 1.18, 1.235], 1: [0.96, 1.1, 1.235], 0: [0.96, 1.1, 1.235] };
const tache = (x, y, z, f) => Math.sin(x * f + 1.7 * Math.sin(y * f * 0.7)) * Math.sin(y * f * 1.3 + 2 * Math.sin(z * f)) * Math.sin(z * f * 0.9 + x * f * 0.4);

/** Pesée d'un point du bras : la torsion de la main remonte le long de l'avant-bras (os « radius »), le coude se plie en deux temps (os « coude »). */
function peser(y, simple, w) {
  const m = 0.3 * adoucir(0.925, 0.885, y), h = adoucir(1.082, 1.188, y), r = simple ? 0 : adoucir(1.075, 0.95, y); w.fill(0);
  w[0] = m; if (simple) { w[1] = (1 - m) * (1 - h); w[4] = h; return; }
  w[1] = (1 - m) * (1 - r) * Math.max(0, 1 - 2 * h); w[2] = (1 - m) * r; w[3] = (1 - m) * (1 - r) * (h < 0.5 ? 2 * h : 2 - 2 * h); w[4] = Math.max(0, 2 * h - 1);
}

/** Pose les deux bras. finesse : 1 (foule) à 4 (gros plan) ; nu : manches courtes, bras découverts. */
export function poserMembres(b, t, finesse, nu) {
  const lots = []; poserMains({ _os: (n) => b._os(n), brut: (q) => lots.push(q) }, t, finesse, nu);
  const q = finesse > 3 ? mainFine(t.main || 'adulte') : lireMain(t.main || 'adulte', finesse);
  for (const [k, s] of [[0, 1], [1, -1]]) b.brut(tisser(b, t, q, lots[k], s, finesse, nu));
}

/** Un seul membre : la main de `l`, dont le poignet se prolonge en avant-bras. */
function tisser(b, t, q, l, s, finesse, nu) {
  const c = s > 0 ? 'G' : 'D', simple = finesse < 2, fin = finesse > 3, g = t.mains || 1, N = q.nb, rangs = ['main', 'avantBras', 'radius', 'coude', 'bras'].map((n) => b._os(simple && (n === 'radius' || n === 'coude') ? 'avantBras' + c : n + c));
  const n = [4, 5, 8, nu ? 14 : 11, nu ? 26 : 22][finesse], ys = TOURS[finesse].filter((y) => y < (nu ? 9 : fin && t.burnous && !t.burnous.rejete ? 1.03 : [0.97, 0.97, 1, 1.06, 1.09][finesse])), lisse = (y) => 1 + (g - 1) * adoucir(0.955, 0.878, y);
  // Dans une manche longue, l'avant-bras caché s'amincit : l'étoffe garde sa place quand le coude plie
  const serre = t.coiffe?.type === 'voile' || !!(t.burnous && !t.burnous.rejete);
  // La main garde sa taille ; l'écart avec le bras se fond le long du poignet au lieu de faire une marche.
  for (let i = 0; i < N; i++) {
    const x = q.p[3 * i], y = q.p[3 * i + 1], z = q.p[3 * i + 2], e = lisse(y), dx = x - X0, dz = z - Z0, d = Math.hypot(dx, dz) || 1, o = simple ? 0 : 0.003 * bosse((y - 0.909) ** 2, 0.013) * Math.max(0, (0.72 * dx - 0.69 * dz) / d) ** 7;
    l.p[3 * i] = s * (X0 + dx * (e + o / d)); l.p[3 * i + 2] = Z0 + dz * (e + o / d);
  }
  if (!simple) for (let i = 0; i < 4 * N; i++) if (l.si[i] === rangs[1]) l.si[i] = rangs[2]; // au poignet, tout ce qui suivait l'avant-bras suit sa torsion
  // Coupe au poignet, puis son bord : les arêtes qui n'ont plus qu'une facette
  const index = [], bords = new Map(), vus = new Set();
  for (let i = 0; i < l.index.length; i += 3) { const T = [l.index[i], l.index[i + 1], l.index[i + 2]]; if (Math.max(...T.map((v) => q.p[3 * v + 1])) > COUPE) continue; index.push(...T); for (let k = 0; k < 3; k++) vus.add(T[k] * 65536 + T[(k + 1) % 3]); }
  for (const a of vus) { const u = Math.floor(a / 65536), v = a % 65536; if (!vus.has(v * 65536 + u) && q.p[3 * u + 1] > 0.86) bords.set(v, u); }
  let bord = []; const faits = new Set(); for (const d of bords.keys()) { if (faits.has(d)) continue; const L = []; let v = d; while (v !== undefined && !faits.has(v)) { faits.add(v); L.push(v); v = bords.get(v); } if (L.length > bord.length) bord = L; }
  if (bord.length < 3) return l;
  const nb = N + n * ys.length, p = new Float32Array(3 * nb), no = new Float32Array(3 * nb), col = new Float32Array(3 * nb), si = new Uint8Array(4 * nb), sw = new Float32Array(4 * nb), k3 = [0, 0, 0], w = new Float32Array(5), peau = teinte(t.peau);
  p.set(l.p); no.set(l.no); col.set(l.c); si.set(l.si); sw.set(l.sw);
  const base = index.length;
  ys.forEach((y, i) => { for (let j = 0; j < n; j++) {
    const o = N + i * n + j, r = membre(t, y, (j / n) * TAU, fin), e = lisse(y) * (nu ? 1 : fin && serre ? 1 - 0.5 * adoucir(0.925, 0.985, y) : 1 - (serre ? 0.42 : 0.3) * adoucir(serre ? 0.925 : 0.95, 1.03, y)); p[3 * o] = s * (X0 + (r[0] - X0) * e); p[3 * o + 1] = y; p[3 * o + 2] = Z0 + (r[2] - Z0) * e;
    peser(y, simple, w); const R = [0, 1, 2, 3, 4].sort((a, d) => w[d] - w[a]).slice(0, 4); let T = 0; for (const a of R) T += w[a]; R.forEach((a, x) => { si[4 * o + x] = rangs[a]; sw[4 * o + x] = w[a] / T; });
  } });
  const face = (a, d, e) => { if (s > 0) index.push(a, d, e); else index.push(a, e, d); };
  // La couture : on avance sur le bord et sur le premier tour, toujours du côté le plus en retard
  const angle = (v) => Math.atan2(s * p[3 * v] - X0, p[3 * v + 2] - Z0), m = bord.length; let sens = 0; for (let i = 0; i < m; i++) sens += Math.atan2(Math.sin(angle(bord[(i + 1) % m]) - angle(bord[i])), Math.cos(angle(bord[(i + 1) % m]) - angle(bord[i]))); if (sens < 0) bord.reverse();
  const A = [angle(bord[0])]; for (let i = 1; i <= m; i++) { const d = angle(bord[i % m]) - A[i - 1]; A.push(A[i - 1] + Math.atan2(Math.sin(d), Math.cos(d))); }
  const j0 = Math.round((A[0] / TAU) * n); let i = 0, j = 0;
  while (i < m || j < n) { const a = bord[i % m], d = N + ((((j0 + j) % n) + n) % n); if (j >= n || (i < m && A[i + 1] < ((j0 + j + 1) / n) * TAU)) { face(a, bord[(i + 1) % m], d); i++; } else { face(a, N + ((((j0 + j + 1) % n) + n) % n), d); j++; } }
  for (let y = 0; y < ys.length - 1; y++) for (let x = 0; x < n; x++) { const a = N + y * n + x, d = N + y * n + ((x + 1) % n); face(a, d, a + n); face(d, d + n, a + n); }
  // Normales : celles de la surface entière, main comprise, refondues au poignet
  const no2 = new Float32Array(3 * nb), W = s > 0 ? 1 : 1;
  for (let f = 0; f < index.length; f += 3) { const a = 3 * index[f], d = 3 * index[f + 1], e = 3 * index[f + 2], ux = p[d] - p[a], uy = p[d + 1] - p[a + 1], uz = p[d + 2] - p[a + 2], vx = p[e] - p[a], vy = p[e + 1] - p[a + 1], vz = p[e + 2] - p[a + 2], x = W * (uy * vz - uz * vy), y = W * (uz * vx - ux * vz), z = W * (ux * vy - uy * vx); for (const v of [a, d, e]) { no2[v] += x; no2[v + 1] += y; no2[v + 2] += z; } }
  for (let v = 0; v < nb; v++) { const f = v < N ? adoucir(0.87, 0.895, q.p[3 * v + 1]) : 1, L = Math.hypot(no2[3 * v], no2[3 * v + 1], no2[3 * v + 2]) || 1; if (!f) continue; let L2 = 0; for (let x = 0; x < 3; x++) { no[3 * v + x] = no[3 * v + x] * (1 - f) + (no2[3 * v + x] / L) * f; L2 += no[3 * v + x] ** 2; } L2 = Math.sqrt(L2) || 1; for (let x = 0; x < 3; x++) no[3 * v + x] /= L2; }
  // Teint : celui de la main, prolongé ; l'ombre peinte au poignet s'efface en montant
  const manche = nu ? (t.manches.roulee ? 1.16 : 1.185) : 0.915, homme = !t.feminin && !t.visage?.jeune, teindre = (x, y, z, dos, ombre) => {
    k3[0] = peau[0]; k3[1] = peau[1]; k3[2] = peau[2]; eclat(k3, 0.97 + 0.04 * tache(x, y, z, 120)); virer(k3, '#8f3f30', 0.2 * (1 - dos) * adoucir(1.05, 0.9, y));
    if (t.tache) virer(k3, t.tache.couleur, salissure(t.tache, x, y, z, dos));
    if (t.main === 'vieux') virer(k3, '#4e2f22', 0.3 * dos * adoucir(0.35, 0.6, tache(x + 0.5, y, z, 330)) * adoucir(1.12, 0.95, y));
    eclat(k3, ombre); return k3;
  };
  // Rapport entre le teint de la main et le teint nu, relevé tout autour de la coupe : le premier tour repart exactement de là
  const R3 = []; for (const v of bord) { const r = teindre(q.p[3 * v], q.p[3 * v + 1], q.p[3 * v + 2], adoucir(-0.1, 0.6, q.n[3 * v]), 1); const f = fin && !nu ? 1 - 0.72 * adoucir(0.885, 0.965, q.p[3 * v + 1]) : 1; R3.push([angle(v), l.c[3 * v] / r[0] / f, l.c[3 * v + 1] / r[1] / f, l.c[3 * v + 2] / r[2] / f]); }
  const rapport = [1, 1, 1], relever = (a, u) => { let S = 0; rapport.fill(0); for (const r of R3) { const g = Math.exp(5 * (Math.cos(r[0] - a) - 1)); S += g; for (let h = 0; h < 3; h++) rapport[h] += g * r[h + 1]; } for (let h = 0; h < 3; h++) rapport[h] = mixer(rapport[h] / S, 0.97, u); };
  for (let v = 0; v < nb; v++) {
    const x = s * p[3 * v], y = p[3 * v + 1], z = p[3 * v + 2]; if (v < N) { if (fin && !nu) { const f = 1 / (1 - 0.72 * adoucir(0.885, 0.965, q.p[3 * v + 1])); for (let h = 0; h < 3; h++) col[3 * v + h] *= f * (1 - 0.7 * adoucir(manche - 0.005, manche + 0.05, y)); } continue; }
    const nx = s * no[3 * v], nz = no[3 * v + 2], dos = adoucir(-0.1, 0.6, nx); teindre(x, y, z, dos, 1); relever(angle(v), adoucir(0.92, 1.02, y)); for (let h = 0; h < 3; h++) k3[h] *= rapport[h];
    if (homme && nu) virer(k3, '#2e1b12', (0.13 + 0.07 * Math.sin(y * 260 + 9 * Math.sin(z * 90))) * dos * adoucir(0.91, 0.96, y) * adoucir(1.13, 1.07, y)); // le poil, au dos de l'avant-bras
    if (nu) { virer(k3, '#5b2f20', 0.22 * dos * adoucir(1.2, 1.1, y) * adoucir(0.92, 1.03, y)); virer(k3, '#6d3426', 0.34 * bosse((y - 1.137) ** 2, 0.017) * Math.max(0, -nz) ** 3); eclat(k3, 1 - (fin ? 0.24 : 0.09) * bosse((y - 1.13) ** 2, fin ? 0.008 : 0.022) * Math.max(0, nz) ** 2); } // hâle, coude rougi, pli du coude
    eclat(k3, 1 - (nu ? 0.55 : 0.7) * adoucir(manche - (nu ? 0.012 : 0), manche + (nu ? 0.03 : 0.085), y)); col.set(k3, 3 * v); // il s'enfonce dans l'ombre de la manche
  }
  let ongle = l.ongle; if (ongle) { ongle = new Float32Array(nb); ongle.set(l.ongle); }
  // aRide.x : poils, aRide.y : veines, sans relief (z nul) ; la matière (matiere.js) les dessine de près
  let r = null; if (finesse > 1 && !fin) { // en gros plan, peau.js a ses propres cartes
    r = new Float32Array(3 * nb); for (let v = 0; v < nb; v++) { const y = p[3 * v + 1], dos = adoucir(-0.1, 0.6, s * no[3 * v]); r[3 * v] = 0.002 + (homme ? dos * adoucir(0.885, 0.95, y) * adoucir(1.2, 1.1, y) : 0); r[3 * v + 1] = t.visage?.jeune ? 0 : (t.feminin ? 0.35 : t.main === 'vieux' ? 1 : 0.7) * dos; } }
  return epurer({ n: nb, p, no, c: col, si, sw, m: new Float32Array(nb).fill(MATIERES.peau), index, ongle, r });
}

/** Retire les sommets que la coupe a laissés sans facette. */
function epurer(l) {
  const R = new Int32Array(l.n).fill(-1); let n = 0; for (const i of l.index) if (R[i] < 0) R[i] = n++;
  const tasser = (a, k) => { if (!a) return a; const o = new a.constructor(n * k); for (let i = 0; i < l.n; i++) if (R[i] >= 0) for (let j = 0; j < k; j++) o[k * R[i] + j] = a[k * i + j]; return o; };
  return { n, p: tasser(l.p, 3), no: tasser(l.no, 3), c: tasser(l.c, 3), si: tasser(l.si, 4), sw: tasser(l.sw, 4), m: tasser(l.m, 1), ongle: tasser(l.ongle, 1), r: tasser(l.r, 3), index: l.index.map((i) => R[i]) };
}
