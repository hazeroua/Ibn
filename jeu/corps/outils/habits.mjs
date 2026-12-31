// Les habits : la maille du corps elle-même, lissée, écartée de la peau, puis laissée tomber comme une étoffe. Les épaules, les
// coudes et les aisselles suivent donc exactement la chair, et rien ne peut la traverser : la peau couverte n'est pas gardée.
import { adoucir, borner, frac, mixer } from './maths.mjs';
import { normales, quatre } from './chair.mjs';
import { CAPE, J, OS, RANG } from './squelette.mjs';

/** Zones d'un habit : chacune a sa couleur, choisie dans le jeu. */
export const ZONES = { robe: 0, ceinture: 1, manteau: 2, dessous: 3, coiffe: 4, cuir: 5 };
export const TAU = 2 * Math.PI;
const ensemble = (motif) => new Set(OS.flatMap((o, i) => (motif.test(o[0]) ? [i] : [])));
const dansBras = ensemble(/^(bras|avantBras|radius|main|pouce|index|majeur|annulaire|auriculaire)/), dansJambe = ensemble(/^(cuisse|tibia|pied|orteils)/), dansTete = new Set([RANG.tete, RANG.cou]);
export const PARTS = { bras: dansBras, jambe: dansJambe, tete: dansTete };
/** Part d'un sommet tenue par un groupe d'os. */
export const part = (w, S) => w.reduce((s, [o, k]) => s + (S.has(o) ? k : 0), 0);

/** Un morceau de maille : p positions, w poids, t triangles, et par sommet ao, bord (1 à l'ourlet), pli (force des plis peints). */
export class Piece {
  constructor(zone) { this.zone = zone; this.p = []; this.w = []; this.t = []; this.ao = []; this.bord = []; this.pli = []; }
  get n() { return this.w.length; }
  sommet(x, y, z, w, ao = 1, bord = 0, pli = 1) { this.p.push(x, y, z); this.w.push(w); this.ao.push(ao); this.bord.push(bord); this.pli.push(pli); return this.w.length - 1; }
  /** Relie deux rangées de sommets ; `ferme` : la rangée fait le tour. */
  coudre(A, B, ferme, envers = false) {
    const n = A.length;
    for (let i = 0; i < (ferme ? n : n - 1); i++) { const j = (i + 1) % n; if (envers) this.t.push([A[i], A[j], B[i]], [A[j], B[j], B[i]]); else this.t.push([A[i], B[i], A[j]], [A[j], B[i], B[j]]); }
  }
}

/** Enveloppe tendue du corps, tranche par tranche : rayon dans chaque direction (0 devant, sens vers la gauche). */
export function envelopper(P, tris, garde, { y0 = 0, y1 = 1.56, pas = 0.02, n = 72 } = {}) {
  const ny = Math.round((y1 - y0) / pas) + 1, nuages = Array.from({ length: ny }, () => []), R = new Float64Array(ny * n);
  for (const t of tris) {
    if (!t.every(garde)) continue;
    for (let u = 0; u <= 3; u++) for (let v = 0; u + v <= 3; v++) {
      const a = u / 3, b = v / 3, c = 1 - a - b, q = [0, 1, 2].map((k) => P[3 * t[0] + k] * a + P[3 * t[1] + k] * b + P[3 * t[2] + k] * c), i = Math.round((q[1] - y0) / pas);
      if (i >= 0 && i < ny) nuages[i].push([q[0], q[2]], [-q[0], q[2]]);
    }
  }
  const tourne = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  nuages.forEach((N, i) => {
    if (N.length < 3) { if (i) for (let k = 0; k < n; k++) R[i * n + k] = R[(i - 1) * n + k]; return; }
    N.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const H = [];
    for (const L of [N, [...N].reverse()]) { const d = H.length; for (const q of L) { while (H.length >= d + 2 && tourne(H.at(-2), H.at(-1), q) <= 0) H.pop(); H.push(q); } H.pop(); }
    for (let k = 0; k < n; k++) {
      const s = Math.sin((k * TAU) / n), c = Math.cos((k * TAU) / n); let r = 0;
      for (let h = 0; h < H.length; h++) { const a = H[h], b = H[(h + 1) % H.length], x = a[0] * c - a[1] * s, y = b[0] * c - b[1] * s; if (x < 0 === y < 0) continue; const f = x / (x - y); r = Math.max(r, (a[0] + (b[0] - a[0]) * f) * s + (a[1] + (b[1] - a[1]) * f) * c); }
      R[i * n + k] = r;
    }
  });
  return { R, n, ny, y0, pas };
}
/** Rayon de l'enveloppe E à la hauteur y, dans la direction a. */
export function rayon(E, y, a) {
  const u = borner((y - E.y0) / E.pas, 0, E.ny - 1.001), i = Math.floor(u), f = u - i, v = frac(a / TAU) * E.n, k = Math.floor(v) % E.n, g = v - Math.floor(v), k2 = (k + 1) % E.n, r = (j) => mixer(E.R[j * E.n + k], E.R[j * E.n + k2], g);
  return mixer(r(i), r(i + 1), f);
}
/** Laisse tomber l'étoffe : elle s'appuie où le corps la porte, puis descend presque droit. serre(y) : 1 où une ceinture la tient. */
export function tomber(E, { aisance, serre = () => 0, evase = 0.05, rentre = 0.1 }) {
  const D = { ...E, R: new Float64Array(E.R.length) }, n = E.n;
  for (let k = 0; k < n; k++) {
    let tombe = 0;
    for (let i = E.ny - 1; i >= 0; i--) {
      const y = E.y0 + i * E.pas, r = E.R[i * n + k], s = serre(y); tombe = Math.max(r + aisance(y), y < 0.95 ? tombe + evase * E.pas : tombe - rentre * E.pas);
      D.R[i * n + k] = Math.max(r + 0.006, mixer(tombe, r + 0.009, s)); if (s > 0.95) tombe = r + 0.02;
    }
  }
  for (let q = 0; q < 2; q++) for (let k = 0; k < n; k++) for (let i = 1; i < E.ny - 1; i++) { const m = (D.R[(i - 1) * n + k] + D.R[(i + 1) * n + k]) / 2; D.R[i * n + k] = Math.max(E.R[i * n + k] + 0.006, mixer(D.R[i * n + k], m, 0.5)); }
  return D;
}
/** Plis d'une étoffe qui pend : plus profonds vers le bas, jamais réguliers. */
export function plisser(a, y, haut, g, force = 1) {
  const d = borner((haut - y) / 0.8, 0, 1);
  return force * (0.003 + 0.013 * d) * (0.55 * Math.sin(9 * a + g + 1.2 * Math.sin(2 * a + g) + 1.4 * y) + 0.35 * Math.sin(16 * a + 2.1 * g - 2 * y) + 0.25 * Math.sin(5 * a - g));
}

/** Bords ouverts d'une liste de triangles, en boucles ordonnées, la plus longue d'abord. */
export function bords(t) {
  const suite = new Map(), vus = new Set(), aretes = ([a, b, c]) => [[a, b], [b, c], [c, a]];
  for (const f of t) for (const [x, y] of aretes(f)) vus.add(x * 1e6 + y);
  for (const f of t) for (const [x, y] of aretes(f)) if (!vus.has(y * 1e6 + x)) suite.set(x, y);
  const L = [];
  while (suite.size) { const [d] = suite.keys(), l = []; let x = d; while (suite.has(x)) { l.push(x); const y = suite.get(x); suite.delete(x); x = y; } L.push(l); }
  return L.sort((a, b) => b.length - a.length);
}
export function voisinage(n, t) { const V = Array.from({ length: n }, () => new Set()); for (const [a, b, c] of t) { V[a].add(b).add(c); V[b].add(a).add(c); V[c].add(a).add(b); } return V.map((s) => [...s]); }
export function lisser(p, V, tours, fixe, k = 0.5) {
  for (let q = 0; q < tours; q++) { const o = Float64Array.from(p); V.forEach((l, i) => { if (!l.length || fixe?.has(i)) return; for (let c = 0; c < 3; c++) { let s = 0; for (const j of l) s += o[3 * j + c]; p[3 * i + c] = mixer(o[3 * i + c], s / l.length, k); } }); }
}
/** Lisse une boucle le long d'elle-même : un ourlet n'a pas de dents. */
function filer(p, l, tours) {
  for (let q = 0; q < tours; q++) { const o = l.map((i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]); l.forEach((i, k) => { const a = o[(k + l.length - 1) % l.length], b = o[(k + 1) % l.length]; for (let c = 0; c < 3; c++) p[3 * i + c] = 0.5 * o[k][c] + 0.25 * (a[c] + b[c]); }); }
}

/** Pesée d'un pan qui pend sous la taille, entre les deux jambes. */
export function peserJupe(x, y) {
  const t = adoucir(1.0, 0.76, y), g = adoucir(-0.1, 0.1, x), b = 0.8 * adoucir(0.62, 0.24, y);
  return quatre({ bassin: 1 - t, cuisseG: t * g * (1 - b), cuisseD: t * (1 - g) * (1 - b), tibiaG: t * g * b, tibiaD: t * (1 - g) * b });
}

const TAILLE = 0.97;
/**
 * Une robe (qamis, tunique) : buste et manches d'un seul tenant, jupe cousue à la taille.
 * o : { ourlet (hauteur), poignet (hauteur du bas de manche, bras pendant), manche (rayon au poignet), aisance, ceinture, graine, rangs, fente }
 */
export function robe(c, corps, o) {
  const { P, axe } = corps, N = normales(P, c.tris), W = c.poids, bras = (i) => part(W[i], dansBras), g = o.graine ?? 1, X = new Piece(ZONES.robe);
  const garde = (i) => {
    if (!W[i]) return false; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; if (bras(i) > 0.5) return y >= o.poignet;
    if (y < TAILLE - 0.005 || y > 1.485 || part(W[i], dansTete) > 0.42) return false;
    return Math.hypot(x, z + 0.005) > (y > 1.38 ? 0.078 : 0) && !(z > 0 && y > (o.fente ?? 1.37) && Math.abs(x) < 0.02 + 0.12 * (y - 1.37));
  };
  const nue = envelopper(P, c.tris, (i) => W[i] && bras(i) < 0.35 && part(W[i], dansTete) < 0.4);
  const E = tomber(nue, { aisance: (y) => o.aisance * mixer(0.35, 1, adoucir(1.4, 1.2, y)), serre: o.ceinture ? (y) => Math.exp(-(((y - 1.075) / 0.05) ** 2)) : undefined, evase: o.evase ?? 0.09 });
  const rang = new Map(), src = [], de = (i) => { let r = rang.get(i); if (r === undefined) { r = src.length; rang.set(i, r); src.push(i); } return r; };
  for (const t of c.tris) if (t.every(garde)) X.t.push(t.map(de));
  const V = voisinage(src.length, X.t), B0 = new Float64Array(3 * src.length); src.forEach((i, r) => { for (let k = 0; k < 3; k++) B0[3 * r + k] = P[3 * i + k]; });
  const doux = Float64Array.from(B0), wb = Float64Array.from(src, bras), p = new Float64Array(3 * src.length); lisser(doux, V, 6);
  for (let q = 0; q < 4; q++) { const a = Float64Array.from(wb); V.forEach((l, i) => { let s = 0; for (const j of l) s += a[j]; if (l.length) wb[i] = mixer(a[i], s / l.length, 0.5); }); }
  src.forEach((i, r) => {
    const x = doux[3 * r], y = doux[3 * r + 1], z = doux[3 * r + 2], s = Math.sign(P[3 * i]) || 1, b = adoucir(0.25, 0.85, wb[r]);
    // Le long du buste : l'étoffe qui tombe. Sur l'épaule : posée. Le long du bras : une manche qui s'élargit
    const a = Math.atan2(x, z), R = rayon(E, y, a) + plisser(a, y, 1.3, g, 0.5), k = (1 - b) * adoucir(1.37, 1.27, y), pose = 0.007 + 0.004 * adoucir(1.42, 1.34, y);
    const ab = axe(y), vx = x - s * ab, vz = z + 0.005, rb = Math.hypot(vx, vz) || 1e-4, t = borner((1.36 - y) / (1.36 - o.poignet), 0, 1), ph = Math.atan2(vx * s, vz), coude = Math.exp(-(((y - J.coude[1]) / 0.07) ** 2));
    const large = mixer(0.06, o.manche, t ** 1.3) * (vx * s < 0 ? 0.86 : 1) + 0.0035 * coude * Math.sin(y * 210 + 2 * Math.sin(ph + g)) + 0.004 * t * Math.sin(5 * ph + 9 * y + g), rm = Math.max(rb + 0.009, large), kb = b * adoucir(1.4, 1.3, y);
    const q = [x + N[3 * i] * pose, y + N[3 * i + 1] * pose, z + N[3 * i + 2] * pose], m = [s * ab + (vx / rb) * rm, y, -0.005 + (vz / rb) * rm], tr = [Math.sin(a) * R, y, Math.cos(a) * R], f = Math.max(0, 1 - k - kb);
    for (let w = 0; w < 3; w++) p[3 * r + w] = (tr[w] * k + m[w] * kb + q[w] * f) / (k + kb + f);
  });
  const L = bords(X.t).filter((l) => l.length > 8); lisser(p, V, 2, new Set(L.flat()), 0.4);
  // Jamais dans la peau : au moins 6 mm au-dessus d'elle
  src.forEach((i, r) => { let d = 0; for (let k = 0; k < 3; k++) d += (p[3 * r + k] - B0[3 * r + k]) * N[3 * i + k]; if (d < 0.006) for (let k = 0; k < 3; k++) p[3 * r + k] += (0.006 - d) * N[3 * i + k]; });
  src.forEach((i, r) => X.sommet(p[3 * r], p[3 * r + 1], p[3 * r + 2], W[i], mixer(0.7, 1, borner(1 - 2.8 * wb[r] * (1 - wb[r]), 0, 1))));
  let taille = null;
  for (const l of L) {
    const y = l.reduce((s, i) => s + X.p[3 * i + 1], 0) / l.length, x = l.reduce((s, i) => s + X.p[3 * i], 0) / l.length;
    if (Math.abs(x) < 0.05 && y < 1.1) taille = l; else if (Math.abs(x) > 0.1) manchette(X, l, o, x > 0 ? 1 : -1, axe); else col(X, l);
  }
  if (!taille) throw new Error('robe sans taille');
  // La jupe : chaque sommet de la taille descend en rangs, dans la même direction
  const angles = taille.map((i) => Math.atan2(X.p[3 * i], X.p[3 * i + 2])), nr = o.rangs ?? 14; let avant = taille;
  taille.forEach((i, k) => { const R = rayon(E, TAILLE, angles[k]) + plisser(angles[k], TAILLE, 1.3, g, 0.5); X.p[3 * i] = Math.sin(angles[k]) * R; X.p[3 * i + 1] = TAILLE; X.p[3 * i + 2] = Math.cos(angles[k]) * R; });
  for (let r = 1; r <= nr + 2; r++) {
    const dehors = r <= nr, y = dehors ? mixer(TAILLE, o.ourlet, (r / nr) ** 0.92) : o.ourlet + (r - nr === 1 ? 0.002 : 0.07), retour = dehors ? 0 : r - nr === 1 ? 0.006 : 0.012;
    const ligne = angles.map((a) => {
      const R = Math.max(rayon(nue, y, a) + 0.012, rayon(E, y, a) + plisser(a, y, 1.05, g, o.plis ?? 1)) - retour, x = Math.sin(a) * R;
      return X.sommet(x, y, Math.cos(a) * R, peserJupe(x, y), dehors ? 1 : 0.35, dehors ? adoucir(o.ourlet + 0.055, o.ourlet + 0.045, y) : 0);
    });
    X.coudre(avant, ligne, true); avant = ligne;
  }
  // Un fond sombre ferme la jupe au-dessus de l'ourlet : robe relevée, on voit de l'ombre, jamais un vide
  const yf = o.ourlet + 0.075, fond = X.sommet(0, yf, 0, peserJupe(0, yf), 0.05, 0, 0); avant.forEach((i, k) => X.t.push([i, avant[(k + 1) % avant.length], fond]));
  return { piece: X, E, nue };
}
/** Peau gardée : la jambe jusqu'à la cheville, l'avant-bras un peu dans la manche. Plus haut, c'est de l'étoffe. */
export const MARGE = { cheville: 0.16, bras: 0.045 };
/** Pantalon de dessous, de l'étoffe de la robe, de la cheville jusque sous la jupe : s'il affleure quand on se plie, c'est un pli, pas de la peau. */
export function dessous(c, corps, haut) {
  const X = new Piece(ZONES.robe), P = corps.P, N = normales(P, c.tris), rang = new Map(), garde = (i) => c.poids[i] && part(c.poids[i], dansJambe) > 0.6 && P[3 * i + 1] > MARGE.cheville - 0.035 && P[3 * i + 1] < haut;
  const de = (i) => { let r = rang.get(i); if (r === undefined) { const y = P[3 * i + 1], e = 0.007 + 0.006 * adoucir(0.14, 0.24, y); r = X.sommet(P[3 * i] + N[3 * i] * e, y, P[3 * i + 2] + N[3 * i + 2] * e, c.poids[i], mixer(0.95, 0.6, adoucir(haut - 0.18, haut - 0.1, y)), 0, 0.7); rang.set(i, r); } return r; };
  for (const t of c.tris) if (t.every(garde)) X.t.push(t.map(de)); return X;
}
/**
 * Retire de la robe ce qu'un manteau ou un voile couvre franchement, loin de ses bords : ce qui n'est pas dessiné ne peut pas percer.
 * seulement(i) : limite les points concernés. Les bords ouverts du dessus gardent une marge de `marge` mètres.
 */
export function cacher(X, dessus, marge = 0.11, seulement = () => true) {
  const mort = new Uint8Array(X.n);
  for (const Y of dessus) {
    const N = normales(Float64Array.from(Y.p), Y.t), vus = new Map(); for (const t of Y.t) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = a < b ? a * 1e6 + b : b * 1e6 + a; vus.set(k, (vus.get(k) || 0) + 1); }
    const lisiere = new Set(); for (const [k, n] of vus) if (n === 1) { lisiere.add(Math.floor(k / 1e6)); lisiere.add(k % 1e6); }
    // Bords cousus sur place (devant du voile) : deux points au même endroit ne font pas un bord
    const B = [...lisiere].filter((i) => ![...lisiere].some((j) => j !== i && Math.hypot(Y.p[3 * i] - Y.p[3 * j], Y.p[3 * i + 1] - Y.p[3 * j + 1], Y.p[3 * i + 2] - Y.p[3 * j + 2]) < 1e-5)), d2 = (i, x, y, z) => (Y.p[3 * i] - x) ** 2 + (Y.p[3 * i + 1] - y) ** 2 + (Y.p[3 * i + 2] - z) ** 2;
    for (let i = 0; i < X.n; i++) {
      if (mort[i] || !seulement(i)) continue; const x = X.p[3 * i], y = X.p[3 * i + 1], z = X.p[3 * i + 2]; if (B.some((b) => d2(b, x, y, z) < marge * marge)) continue;
      let d = 1e9, k = 0; for (let j = 0; j < Y.n; j++) { const e = d2(j, x, y, z); if (e < d) { d = e; k = j; } }
      if (d < 0.0225 && (x - Y.p[3 * k]) * N[3 * k] + (y - Y.p[3 * k + 1]) * N[3 * k + 1] + (z - Y.p[3 * k + 2]) * N[3 * k + 2] < -0.003) mort[i] = 1;
    }
  }
  X.t = X.t.filter((t) => !t.every((i) => mort[i])); return X;
}
/** Bas de manche : coupe nette, bord retourné vers l'intérieur. */
function manchette(X, l, o, s, axe) {
  filer(X.p, l, 3); for (const i of l) { X.p[3 * i + 1] = o.poignet; X.bord[i] = 1; } let avant = l;
  for (const [d, h, ao] of [[-0.005, 0.001, 0.6], [-0.009, 0.035, 0.25], [-0.02, 0.09, 0.1]]) {
    const r = l.map((i) => { const x = X.p[3 * i] - s * axe(o.poignet), z = X.p[3 * i + 2] + 0.005, q = Math.hypot(x, z) || 1, k = Math.max(0.034, q + d) / q; return X.sommet(s * axe(o.poignet + h) + x * k, o.poignet + h, -0.005 + z * k, X.w[i], ao, 0, 0); });
    X.coudre(avant, r, true); avant = r;
  }
}
/** Col : un petit bord droit, puis un retour vers l'intérieur. */
function col(X, l) {
  filer(X.p, l, 4); for (const i of l) X.bord[i] = 1; let avant = l;
  for (const [k, h, ao] of [[0.97, 0.008, 1], [0.93, 0.006, 0.7], [0.9, -0.03, 0.3]]) { const r = l.map((i) => X.sommet(X.p[3 * i] * k, X.p[3 * i + 1] + h, (X.p[3 * i + 2] + 0.005) * k - 0.005, X.w[i], ao, h > 0 ? 1 : 0, 0)); X.coudre(avant, r, true); avant = r; }
}

/** Ceinture d'étoffe nouée : un bourrelet plissé sur la robe, et deux bouts qui pendent. */
export function ceinture(E, o = {}) {
  const X = new Piece(ZONES.ceinture), n = o.n ?? 40, y0 = o.y ?? 1.075, w = quatre({ bassin: 0.35, ventre: 0.65 }); let avant = null;
  for (const [h, d] of [[-0.034, -0.004], [-0.03, 0.008], [-0.012, 0.013], [0.008, 0.012], [0.027, 0.008], [0.032, -0.004]]) {
    const l = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU, y = y0 + h + 0.006 * Math.cos(a + 0.4), R = rayon(E, y, a) + d + 0.0022 * Math.sin(h * 420 + 3 * a); l.push(X.sommet(Math.sin(a) * R, y, Math.cos(a) * R, w, 1, 0, 0.6)); }
    if (avant) X.coudre(avant, l, true, true); avant = l;
  }
  for (const [a0, long] of [[0.5, 0.3], [0.62, 0.22]]) {
    let av = null;
    for (let r = 0; r <= 6; r++) {
      const y = y0 - 0.01 - (long * r) / 6, l = [];
      for (let k = 0; k <= 3; k++) { const a = a0 + (k / 3 - 0.5) * (0.13 + 0.05 * (r / 6)), R = rayon(E, y, a) + 0.016 + 0.004 * Math.sin(k * 2.1 + r * 0.5), x = Math.sin(a) * R; l.push(X.sommet(x, y, Math.cos(a) * R, r < 2 ? w : peserJupe(x, y), 1, r === 6 ? 1 : 0, 0.5)); }
      if (av) X.coudre(av, l, false); av = l;
    }
  }
  return X;
}

/** Une étoffe qui pend dans le dos : le buste en haut, puis les trois brins que le moteur balance. */
export function peserCape(x, y) {
  const s = {}, t = adoucir(1.42, 1.26, y), u = borner((x - CAPE[0]) / (CAPE[2] - CAPE[0]), 0, 1) * 2, k = Math.min(1, Math.floor(u)), f = u - k, v = borner((1.34 - y) / 0.3 - 0.5, 0, 2), i = Math.min(1, Math.floor(v)), g = v - i;
  s.torse = 1 - t; for (const [q, wq] of [[k, 1 - f], [k + 1, f]]) for (const [j, wj] of [[i, 1 - g], [i + 1, g]]) s[`cape${q}${j}`] = t * wq * wj;
  return quatre(s);
}
/** Les poids du point de peau le plus proche : l'étoffe posée suit la chair qu'elle couvre. */
export function peserComme(c, H, garde = () => true) {
  const l = c.corps.filter((i) => H.P[3 * i + 1] > 0.8 && garde(c.poids[i]));
  return (x, y, z) => { let d = 1e9, k = 0; for (const i of l) { const e = (H.P[3 * i] - x) ** 2 + (H.P[3 * i + 1] - y) ** 2 + (H.P[3 * i + 2] - z) ** 2; if (e < d) { d = e; k = i; } } return c.poids[k]; };
}
/** Mêle deux pesées, k = part de la seconde ; quatre os au plus. */
export function meler(a, b, k) {
  const s = new Map(); for (const [l, f] of [[a, 1 - k], [b, k]]) for (const [o, w] of l) s.set(o, (s.get(o) || 0) + w * f);
  const l = [...s].filter((e) => e[1] > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 4), t = l.reduce((x, e) => x + e[1], 0); return l.map(([o, w]) => [o, w / t]);
}

/** Une étoffe posée sur le bras part avec lui ; plus loin, elle garde sa propre pesée. En bas, elle accompagne la jupe. */
export function suivreBras(c, H, pres = 0.085, loin = 0.17) {
  const l = c.corps.filter((i) => part(c.poids[i], dansBras) > 0.85 && H.P[3 * i + 1] > 0.8);
  return (x, y, z, w) => {
    let d = 1e9, k = 0; for (const i of l) { const e = (H.P[3 * i] - x) ** 2 + (H.P[3 * i + 1] - y) ** 2 + (H.P[3 * i + 2] - z) ** 2; if (e < d) { d = e; k = i; } }
    const v = meler(w, peserJupe(x, y), 0.6 * adoucir(0.98, 0.62, y)); return meler(v, c.poids[k], adoucir(loin, pres, Math.sqrt(d)));
  };
}
/** Burnous : posé sur les épaules, ouvert, il tombe dans le dos ; les bras restent libres. Capuche baissée sur la nuque. */
export function burnous(E, corps, c, o = {}) {
  const X = new Piece(ZONES.manteau), nu = o.nu ?? 40, nr = o.nr ?? 26, bas = o.bas ?? 0.4, g = o.graine ?? 3, lie = suivreBras(c, corps), P = corps.P, W = c.poids;
  const H = envelopper(P, c.tris, (i) => W[i] && part(W[i], dansTete) < 0.55 && (part(W[i], dansBras) < 0.35 || P[3 * i + 1] > 1.2)), R0 = tomber(H, { aisance: (y) => 0.02 + 0.012 * adoucir(1.4, 1.2, y), rentre: 0.06, evase: 0.1 });
  const ouvert = (y) => (y > 1.42 ? mixer(0.62, 0.3, adoucir(1.42, 1.5, y)) : mixer(2.12, 0.62, adoucir(1.2, 1.42, y))); let avant = null;
  for (let r = 0; r <= nr; r++) {
    const f = r / nr, y = f < 0.4 ? mixer(1.5, 1.32, f / 0.4) : mixer(1.32, bas, (f - 0.4) / 0.6), l = [], a0 = ouvert(y);
    for (let k = 0; k <= nu; k++) { const a = mixer(a0, TAU - a0, k / nu), R = Math.max(rayon(R0, y, a), rayon(E, y, a) + mixer(0.014, 0.075, adoucir(1.1, 0.8, y))) + 1.5 * Math.max(-0.006, plisser(a, y, 1.45, g)), x = Math.sin(a) * R; l.push(X.sommet(x, y, Math.cos(a) * R, y < 1.38 ? lie(x, y, Math.cos(a) * R, peserCape(x, y)) : peserCape(x, y), 1, k === 0 || k === nu || r === nr ? 1 : 0)); }
    if (avant) X.coudre(avant, l, false); avant = l;
  }
  // La capuche : un bourrelet creux, épais dans le dos, qui s'amincit vers les clavicules
  const n = o.nc ?? 18, m = 10, w = quatre({ torse: 1 }); avant = null;
  for (let i = 0; i <= n; i++) {
    const a = mixer(0.75, TAU - 0.75, i / n), dos = Math.max(0, -Math.cos(a)), e = 0.017 + 0.036 * dos ** 1.4, C = 0.098 + 0.03 * dos, y = 1.497 - 0.035 * dos ** 2 - 0.02 * Math.max(0, Math.cos(a)), l = [];
    for (let k = 0; k < m; k++) { const b = (k / m) * TAU, pli = 1 + 0.09 * Math.sin(3 * b + 5 * a), rr = C + e * Math.cos(b) * pli, h = y + e * (Math.sin(b) > 0 ? 0.8 : 1.35) * Math.sin(b) * pli; l.push(X.sommet(Math.sin(a) * rr, h, Math.cos(a) * rr - 0.008, w, Math.cos(b) < -0.3 ? 0.45 : 1, 0, 0.8)); }
    if (avant) X.coudre(avant, l, true); avant = l;
  }
  return X;
}

/** Babouche de cuir, un peu pointue, au pied gauche (s = 1) ou droit (s = -1). [avancée, demi-largeur, hauteur] */
const SEMELLE = [[-0.078, 0.012, 0.03], [-0.072, 0.026, 0.055], [-0.05, 0.036, 0.064], [-0.01, 0.038, 0.066], [0.035, 0.041, 0.07], [0.07, 0.047, 0.066], [0.105, 0.052, 0.054], [0.14, 0.052, 0.043], [0.17, 0.045, 0.036], [0.195, 0.031, 0.031], [0.215, 0.013, 0.027], [0.224, 0.003, 0.024]];
export function babouche(s, m = 12) {
  const X = new Piece(ZONES.cuir), c = s > 0 ? 'G' : 'D'; let avant = null;
  for (const [z, w, h] of SEMELLE) {
    const l = [], cx = 0.098 + 0.05 * Math.max(0, z) * (z > 0.15 ? 1 - (z - 0.15) * 6 : 1), av = adoucir(0.08, 0.11, z), ps = quatre({ ['pied' + c]: 1 - av, ['orteils' + c]: av }), bas = 0.01 * adoucir(0.18, 0.224, z);
    for (let k = 0; k < m; k++) { const b = (k / m) * TAU, sb = Math.sin(b), cb = Math.cos(b); l.push(X.sommet(s * (cx + w * Math.sign(cb) * Math.abs(cb) ** 0.7), sb > 0 ? mixer(0.012, h, sb ** 0.8) + bas : 0.012 * (1 + sb) + bas, z, ps, sb < -0.5 ? 0.5 : 1, 0, 0)); }
    if (avant) X.coudre(avant, l, true, s < 0); else { const q = X.sommet(s * cx, 0.03, z, ps, 1, 0, 0); for (let k = 0; k < m; k++) { const j = (k + 1) % m; X.t.push(s < 0 ? [q, l[j], l[k]] : [q, l[k], l[j]]); } }
    avant = l;
  }
  return X;
}
