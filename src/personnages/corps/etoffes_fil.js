// Fil séparé : tisse les étoffes, fil par fil, sans retenir le chargement (voir etoffes.js).
// Chaque image se répète sans couture : pente du relief (rouge, vert), hauteur du fil (bleu), ton propre à chaque fil (alpha).
import { hasard } from './maths.js';

export const COTE = 512;
const N = COTE, mod = (a, n) => ((a % n) + n) % n;

/** Bruit doux répétable : `f` cases par côté en travers, `g` en hauteur. */
function bruit(r, f, g = f) {
  const T = Float32Array.from({ length: f * g }, () => r()), h = new Float32Array(N * N), s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) {
    const v = (y / N) * g, j = Math.floor(v), q = s(v - j), a = (j % g) * f, b = ((j + 1) % g) * f;
    for (let x = 0; x < N; x++) { const u = (x / N) * f, i = Math.floor(u), p = s(u - i), k = (i + 1) % f; h[y * N + x] = (T[a + i] * (1 - p) + T[a + k] * p) * (1 - q) + (T[b + i] * (1 - p) + T[b + k] * p) * q; }
  }
  return h;
}

/** Fibres folles : de petits traits courbes, dans tous les sens ou couchés selon `sens`. */
function fibres(h, r, nb, long, force, sens = null) {
  for (let i = 0; i < nb; i++) {
    let x = r() * N, y = r() * N, a = sens === null ? r() * 6.283 : sens + (r() - 0.5) * 0.9; const c = (r() - 0.5) * 0.09, l = long * (0.4 + 0.9 * r()), f = force * (r() < 0.62 ? 1 : -0.8) * (0.5 + 0.7 * r());
    for (let k = 0; k < l; k++) { const e = f * Math.sin((Math.PI * k) / l), o = mod(Math.round(y), N) * N + mod(Math.round(x), N); h[o] += e; h[mod(Math.round(y) + 1, N) * N + mod(Math.round(x), N)] += e * 0.45; x += Math.cos(a); y += Math.sin(a); a += c; }
  }
}

/**
 * Entrecroise chaîne et trame. n : fils par côté ; dessus(i, j) : la chaîne passe-t-elle sur la trame ? ; inegal : grosseur changeante ;
 * plein : part du pas qu'occupe le fil (moins de 1 laisse des jours).
 */
function tisser(r, { n, dessus, inegal = 0.2, plein = 0.98, torsion = 0.12, ondule = 0.12 }) {
  const h = new Float32Array(N * N), ton = new Float32Array(N * N), p = N / n;
  const gros = [0, 1].map(() => Array.from({ length: n }, () => 1 - inegal * r() + (r() < 0.06 ? inegal * 0.9 : 0))), tons = [0, 1].map(() => Array.from({ length: n }, () => r()));
  const B = bruit(r, 24, 24), C = bruit(r, 24, 24);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = y * N + x, X = x / p + (B[o] - 0.5) * ondule * 2, Y = y / p + (C[o] - 0.5) * ondule * 2, i = mod(Math.floor(X), n), j = mod(Math.floor(Y), n), u = X - Math.floor(X) - 0.5, v = Y - Math.floor(Y) - 0.5;
    const haut = dessus(i, j), lc = 0.5 * plein * gros[0][i], lt = 0.5 * plein * gros[1][j];
    // Un fil passe dessus au milieu de sa croisée et replonge aux bords, sauf si la croisée voisine le garde dessus.
    const plonge = (oui, avant, apres, t) => { const e = t < 0 ? avant : apres, m = Math.abs(t) * 2; return oui ? 0.5 + 0.5 * (e ? 1 : Math.cos(m * 1.45)) : 0.5 - 0.5 * (e ? Math.cos(m * 1.45) : 1); };
    const zc = Math.abs(u) < lc ? Math.sqrt(1 - (u / lc) ** 2) * 0.62 + plonge(haut, dessus(i, mod(j - 1, n)), dessus(i, mod(j + 1, n)), v) * 0.6 + torsion * Math.sin((v * 2 + u * 2.4) * 9) * 0.5 : -0.35;
    const zt = Math.abs(v) < lt ? Math.sqrt(1 - (v / lt) ** 2) * 0.62 + plonge(!haut, !dessus(mod(i - 1, n), j), !dessus(mod(i + 1, n), j), u) * 0.6 + torsion * Math.sin((u * 2 - v * 2.4) * 9) * 0.5 : -0.35;
    h[o] = Math.max(zc, zt); ton[o] = zc > zt ? tons[0][i] : tons[1][j];
  }
  return { h, ton };
}

const melanger = (h, b, k) => { for (let i = 0; i < h.length; i++) h[i] += (b[i] - 0.5) * k; };
const toile = (i, j) => (i + j) % 2 === 0, serge = (i, j) => mod(i + j, 4) < 2;

/** Les étoffes, dans l'ordre d'ETOFFES (etoffes.js). `pente` : raideur du relief. */
const RECETTES = [
  // Laine fine : une serge souple, un léger duvet
  (r) => { const t = tisser(r, { n: 52, dessus: serge, inegal: 0.22 }); fibres(t.h, r, 1500, 34, 0.28); return { ...t, pente: 1.5 }; },
  // Laine bouillie : foulée, les fils ont presque disparu sous le feutrage
  (r) => { const t = tisser(r, { n: 32, dessus: toile, inegal: 0.3 }), b = bruit(r, 46); for (let i = 0; i < t.h.length; i++) t.h[i] *= 0.34; melanger(t.h, b, 0.7); fibres(t.h, r, 6500, 46, 0.3); return { ...t, pente: 1.5 }; },
  // Lin : toile à fils inégaux, avec ses boutons
  (r) => { const t = tisser(r, { n: 44, dessus: toile, inegal: 0.5, plein: 0.95, ondule: 0.2 }); fibres(t.h, r, 260, 20, 0.2); return { ...t, pente: 1.35 }; },
  // Coton : toile fine et régulière
  (r) => { const t = tisser(r, { n: 64, dessus: toile, inegal: 0.22, plein: 0.98 }); fibres(t.h, r, 500, 18, 0.16); return { ...t, pente: 1.05 }; },
  // Soie : satin, longs fils flottants
  (r) => { const t = tisser(r, { n: 80, dessus: (i, j) => mod(i * 2 + j, 5) !== 0, inegal: 0.12, torsion: 0.03, ondule: 0.05 }); return { ...t, pente: 0.42 }; },
  // Toile à sac : gros fils, des jours, des échardes
  (r) => { const t = tisser(r, { n: 20, dessus: toile, inegal: 0.45, plein: 0.84, torsion: 0.2, ondule: 0.26 }); fibres(t.h, r, 700, 40, 0.35); return { ...t, pente: 2.2 }; },
  // Feutre : rien que des fibres couchées en tous sens
  (r) => { const h = new Float32Array(N * N), ton = bruit(r, 30); melanger(h, bruit(r, 60), 0.6); fibres(h, r, 11000, 40, 0.3); return { h, ton, pente: 1.2 }; },
  // Drap de burnous : chevrons serrés, poil couché vers le bas
  (r) => { const t = tisser(r, { n: 48, dessus: (i, j) => mod((i % 24 < 12 ? i : 23 - (i % 24)) + j, 4) < 2, inegal: 0.25 }); fibres(t.h, r, 3400, 42, 0.3, Math.PI / 2); return { ...t, pente: 1.4 }; },
];

export function tisserTout() {
  const image = new Uint8Array(N * N * 4 * RECETTES.length);
  RECETTES.forEach((f, c) => {
    const { h, ton, pente } = f(hasard(31 + c * 7)); let bas = 1e9, haut = -1e9; for (const v of h) { if (v < bas) bas = v; if (v > haut) haut = v; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * pente, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * pente, l = Math.hypot(dx, dy, 1), o = 4 * (c * N * N + i);
      image[o] = 128 - (127 * dx) / l; image[o + 1] = 128 - (127 * dy) / l; image[o + 2] = (255 * (h[i] - bas)) / (haut - bas || 1); image[o + 3] = 255 * ton[i];
    }
  });
  return image;
}
export const NB_TISSAGES = RECETTES.length;

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const image = tisserTout(); postMessage(image, [image.buffer]); }
