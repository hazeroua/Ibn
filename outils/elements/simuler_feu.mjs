/**
 * Un vrai feu, calculé hors du jeu : un fluide en trois dimensions porte combustible, chaleur et suie. On le regarde de face
 * en additionnant la lumière le long du regard, puis on range les images dans une planche que le jeu rejoue.
 *
 *   node outils/elements/simuler_feu.mjs feu|torche|fumee [dossier]     →  ressources/elements/<nom>_a.png et <nom>_b.png
 *
 * Planche a : R lumière, V chaleur moyenne, B épaisseur de suie. Planche b : R, V déplacement jusqu'à l'image suivante.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrirePng } from './png.mjs';

const nom = process.argv[2] ?? 'feu', ICI = path.dirname(fileURLToPath(import.meta.url)), DOSSIER = process.argv[3] ?? path.join(ICI, '../../ressources/elements');
/** NX, NY, NZ : mailles ; foyers de flamme : [x, z, rayon] en part de la largeur. */
const CAS = {
  feu: { NX: 96, NY: 176, NZ: 64, poussee: +(process.argv[4] ?? 700), brule: +(process.argv[5] ?? 1.7), froid: 2.3, tourbillon: 6, souffle: 70, tirage: 55, graine: 5, foyers: [[0.5, 0.5, 0.1], [0.36, 0.42, 0.07], [0.66, 0.58, 0.075], [0.44, 0.68, 0.06], [0.57, 0.3, 0.065], [0.27, 0.55, 0.05], [0.74, 0.42, 0.05]] },
  torche: { NX: 72, NY: 168, NZ: 56, poussee: 560, brule: 3.0, froid: 2.4, tourbillon: 7, souffle: 85, graine: 23, foyers: [[0.5, 0.5, 0.12], [0.44, 0.55, 0.07]] },
  fumee: { NX: 96, NY: 168, NZ: 64, poussee: 150, brule: 5, froid: 0.55, tourbillon: 7, souffle: 34, graine: 41, foyers: [[0.5, 0.5, 0.1]], suie: true },
}[nom];
const { NX, NY, NZ } = CAS, N = NX * NY * NZ, IMAGES = 64, FONDU = 16, COLS = 8, dt = 1 / 48, PAS_IMAGE = 2, CHAUFFE = 130;
const champ = () => new Float32Array(N), SY = NX, SZ = NX * NY;
let U = champ(), V = champ(), W = champ(), T = champ(), F = champ(), S = champ(), U2 = champ(), V2 = champ(), W2 = champ(), T2 = champ(), F2 = champ(), S2 = champ();
const P = champ(), D = champ(), CX = champ(), CY = champ(), CZ = champ(), CN = champ();
const h1 = (n) => { const s = Math.sin(n * 127.1 + CAS.graine) * 43758.5453; return s - Math.floor(s); };
const bruit = (t, k) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return h1(i + k * 57) * (1 - u) + h1(i + 1 + k * 57) * u; };

/** Tout ce que le courant porte est repris à son point de départ. */
function porter() {
  for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let x = 1, i = z * SZ + y * SY + 1; x < NX - 1; x++, i++) {
    let a = x - dt * U[i], b = y - dt * V[i], c = z - dt * W[i];
    a = a < 0.5 ? 0.5 : a > NX - 1.5 ? NX - 1.5 : a; b = b < 0.5 ? 0.5 : b > NY - 1.5 ? NY - 1.5 : b; c = c < 0.5 ? 0.5 : c > NZ - 1.5 ? NZ - 1.5 : c;
    const p = a | 0, q = b | 0, r = c | 0, s = a - p, t = b - q, u = c - r, j = r * SZ + q * SY + p, k = j + SZ, s1 = 1 - s, t1 = 1 - t, u1 = 1 - u;
    const A = s1 * t1 * u1, B = s * t1 * u1, C = s1 * t * u1, E = s * t * u1, G = s1 * t1 * u, H = s * t1 * u, I = s1 * t * u, J = s * t * u;
    U2[i] = A * U[j] + B * U[j + 1] + C * U[j + SY] + E * U[j + SY + 1] + G * U[k] + H * U[k + 1] + I * U[k + SY] + J * U[k + SY + 1];
    V2[i] = A * V[j] + B * V[j + 1] + C * V[j + SY] + E * V[j + SY + 1] + G * V[k] + H * V[k + 1] + I * V[k + SY] + J * V[k + SY + 1];
    W2[i] = A * W[j] + B * W[j + 1] + C * W[j + SY] + E * W[j + SY + 1] + G * W[k] + H * W[k + 1] + I * W[k + SY] + J * W[k + SY + 1];
    T2[i] = A * T[j] + B * T[j + 1] + C * T[j + SY] + E * T[j + SY + 1] + G * T[k] + H * T[k + 1] + I * T[k + SY] + J * T[k + SY + 1];
    F2[i] = A * F[j] + B * F[j + 1] + C * F[j + SY] + E * F[j + SY + 1] + G * F[k] + H * F[k + 1] + I * F[k + SY] + J * F[k + SY + 1];
    S2[i] = A * S[j] + B * S[j + 1] + C * S[j + SY] + E * S[j + SY + 1] + G * S[k] + H * S[k + 1] + I * S[k + SY] + J * S[k + SY + 1];
  }
  [U, U2] = [U2, U]; [V, V2] = [V2, V]; [W, W2] = [W2, W]; [T, T2] = [T2, T]; [F, F2] = [F2, F]; [S, S2] = [S2, S];
}

function forces(t) {
  // Le bois respire : chaque foyer souffle plus ou moins, sans rythme
  CAS.foyers.forEach(([fx, fz, fr], k) => {
    const cx = (fx + 0.03 * (bruit(t * 1.3, k + 9) - 0.5)) * NX, cz = (fz + 0.05 * (bruit(t * 1.1, k + 19) - 0.5)) * NZ, r = fr * NX * (0.7 + 0.5 * bruit(t * 2.3, k)), force = 0.45 + 0.75 * bruit(t * 3.1, k + 29);
    for (let z = Math.max(1, (cz - r) | 0); z < Math.min(NZ - 1, cz + r + 1); z++) for (let x = Math.max(1, (cx - r) | 0); x < Math.min(NX - 1, cx + r + 1); x++) {
      const d = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r); if (d >= 1) continue;
      const haut = 4 + ((k * 5) % 6), q = (1 - d) * force; // des boules, pas des disques : aucune ligne droite en bas
      for (let y = haut; y < haut + 7; y++) { const i = z * SZ + y * SY + x, m = q * Math.max(0, 1 - ((y - haut - 3) / 3.6) ** 2); F[i] = Math.max(F[i], Math.min(1, m * 1.6)); T[i] = Math.max(T[i], 0.42 * m); V[i] += (CAS.souffle * m - V[i]) * 0.25; if (CAS.suie) S[i] = Math.max(S[i], m); }
    }
  });
  for (let i = 0; i < N; i++) {
    if (F[i] > 0) { const b = Math.min(F[i], CAS.brule * dt); F[i] -= b; T[i] += b * 1.35; if (!CAS.suie) S[i] += b * 0.16; }
    if (T[i] > 0) { const x = T[i]; T[i] = Math.max(0, x - dt * CAS.froid * (0.16 + x * x)); V[i] += dt * CAS.poussee * Math.min(1.2, T[i]); }
    S[i] *= 1 - dt * (CAS.suie ? 0.28 : 0.8);
  }
  // L'air appelé par le feu monte autour de lui et étire les langues
  if (CAS.tirage) for (let z = 1; z < NZ - 1; z++) for (let x = 1; x < NX - 1; x++) {
    const q = Math.exp(-(((x / NX - 0.5) / 0.26) ** 2) - ((z / NZ - 0.5) / 0.3) ** 2);
    for (let y = 2; y < NY - 2; y++) { const i = z * SZ + y * SY + x, vise = CAS.tirage * q * (0.5 + y / NY); if (V[i] < vise) V[i] += (vise - V[i]) * 0.12; }
  }
  // Air qui tourne : quelques souffles qui montent avec la flamme et se croisent
  const e = 34 * dt;
  for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) {
    const k = z * SZ + y * SY, a = Math.sin(y * 0.09 - t * 5.1 + z * 0.11) + 0.7 * Math.sin(y * 0.21 - t * 9.7), b = Math.cos(y * 0.08 - t * 4.3) + 0.7 * Math.cos(y * 0.19 - t * 8.9 + 2);
    for (let x = 1; x < NX - 1; x++) { const q = Math.min(1, T[k + x] * 2 + S[k + x]); U[k + x] += e * a * q * 1.6; W[k + x] += e * (b + Math.sin(x * 0.13 + t * 3)) * q * 1.4; }
  }
  // Les petits tourbillons que la maille efface sont rendus au courant
  for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let x = 1, i = z * SZ + y * SY + 1; x < NX - 1; x++, i++) {
    const a = (W[i + SY] - W[i - SY] - V[i + SZ] + V[i - SZ]) * 0.5, b = (U[i + SZ] - U[i - SZ] - W[i + 1] + W[i - 1]) * 0.5, c = (V[i + 1] - V[i - 1] - U[i + SY] + U[i - SY]) * 0.5;
    CX[i] = a; CY[i] = b; CZ[i] = c; CN[i] = Math.sqrt(a * a + b * b + c * c);
  }
  const v = CAS.tourbillon * dt;
  for (let z = 2; z < NZ - 2; z++) for (let y = 2; y < NY - 2; y++) for (let x = 2, i = z * SZ + y * SY + 2; x < NX - 2; x++, i++) {
    if (CN[i] < 0.5) continue; let a = CN[i + 1] - CN[i - 1], b = CN[i + SY] - CN[i - SY], c = CN[i + SZ] - CN[i - SZ]; const l = v / (Math.sqrt(a * a + b * b + c * c) + 1e-3); a *= l; b *= l; c *= l;
    U[i] += b * CZ[i] - c * CY[i]; V[i] += c * CX[i] - a * CZ[i]; W[i] += a * CY[i] - b * CX[i];
  }
}

/** L'air ne se comprime pas : on retire ce qui gonfle. Côtés et haut ouverts, sol fermé. */
function projeter() {
  for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let x = 1, i = z * SZ + y * SY + 1; x < NX - 1; x++, i++) {
    if (y === 1 && V[i] < 0) V[i] = 0; D[i] = -0.5 * (U[i + 1] - U[i - 1] + V[i + SY] - (y === 1 ? 0 : V[i - SY]) + W[i + SZ] - W[i - SZ]);
  }
  for (let n = 0; n < 18; n++) for (let c = 0; c < 2; c++) for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let x = 1 + ((y + z + c) & 1), i = z * SZ + y * SY + x; x < NX - 1; x += 2, i += 2) {
    const q = (D[i] + P[i - 1] + P[i + 1] + (y === 1 ? P[i] : P[i - SY]) + P[i + SY] + P[i - SZ] + P[i + SZ]) / 6; P[i] += 1.72 * (q - P[i]);
  }
  const f = 1 - 0.12 * dt;
  for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let x = 1, i = z * SZ + y * SY + 1; x < NX - 1; x++, i++) {
    U[i] = f * (U[i] - 0.5 * (P[i + 1] - P[i - 1])); V[i] = f * (V[i] - 0.5 * (P[i + SY] - (y === 1 ? P[i] : P[i - SY]))); W[i] = f * (W[i] - 0.5 * (P[i + SZ] - P[i - SZ]));
  }
}

const eclat = (t) => (t <= 0.2 ? 0 : Math.min(1, (t - 0.2) / 0.5) ** 1.6 * (0.3 + t));
/** Regard de face : lumière, chaleur, suie, mouvement, additionnés de l'arrière vers l'avant. */
function regarder() {
  const o = new Float32Array(NX * NY * 5);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    let l = 0, c = 0, q = 1e-6, s = 0, u = 0, v = 0, p = 1e-6;
    for (let z = 0; z < NZ; z++) { const i = z * SZ + y * SY + x, t = T[i], e = eclat(t) * (1 - 0.8 * Math.min(1, F[i] * 1.5)), a = CAS.suie ? S[i] : e + 0.02 * S[i]; l = l * (1 - 0.05 * e) + e; c += e * t; q += e; s += S[i]; p += a; u += a * U[i]; v += a * V[i]; }
    const k = (y * NX + x) * 5; o[k] = l; o[k + 1] = c / q; o[k + 2] = s; o[k + 3] = (u / p) * dt * PAS_IMAGE; o[k + 4] = (v / p) * dt * PAS_IMAGE;
  }
  return o;
}

let t = 0; const debut = Date.now(), pas = () => { forces(t); projeter(); porter(); t += dt; };
for (let n = 0; n < CHAUFFE; n++) { pas(); if (n === 10) console.log(nom, ((Date.now() - debut) / 11).toFixed(0), 'ms par pas'); }
const suite = []; for (let n = 0; n < IMAGES + FONDU; n++) { for (let k = 0; k < PAS_IMAGE; k++) pas(); suite.push(regarder()); }
// Boucle : la suite du film se fond dans son début
for (let n = 0; n < FONDU; n++) { const a = suite[IMAGES + n], b = suite[n], q = (n + 0.5) / FONDU, r = q * q * (3 - 2 * q); for (let i = 0; i < a.length; i++) b[i] = a[i] * (1 - r) + b[i] * r; }

const L = NX * COLS, HT = NY * (IMAGES / COLS), a = Buffer.alloc(L * HT * 3), b = Buffer.alloc(L * HT * 3), DEP = 16; // déplacement codé sur ±16 mailles
const tri = []; let maxS = 0; for (let n = 0; n < IMAGES; n += 4) for (let i = 0; i < NX * NY; i += 7) { if (suite[n][i * 5] > 0.01) tri.push(suite[n][i * 5]); maxS = Math.max(maxS, suite[n][i * 5 + 2]); }
tri.sort((x, y) => x - y); const maxL = tri[(tri.length * 0.98) | 0] || 1, oct = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
let vMax = 0;
for (let n = 0; n < IMAGES; n++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
  const s = suite[n], k = (y * NX + x) * 5, X = (n % COLS) * NX + x, Y = ((n / COLS) | 0) * NY + (NY - 1 - y), o = (Y * L + X) * 3, bord = Math.max(0, Math.min(1, x / 5, (NX - 1 - x) / 5, (NY - 1 - y) / 14, y / 2)); // rien ne touche le bord de sa case
  a[o] = oct(Math.sqrt(s[k] / maxL) * bord); a[o + 1] = oct(s[k + 1]); a[o + 2] = oct(Math.sqrt(s[k + 2] / maxS) * bord);
  b[o] = oct(0.5 + s[k + 3] / (2 * DEP)); b[o + 1] = oct(0.5 + s[k + 4] / (2 * DEP)); vMax = Math.max(vMax, s[k + 4]);
}
ecrirePng(path.join(DOSSIER, nom + '_a.png'), L, HT, a); ecrirePng(path.join(DOSSIER, nom + '_b.png'), L, HT, b);
console.log(nom, 'fini en', ((Date.now() - debut) / 1000).toFixed(0), 's ; lumière', maxL.toFixed(2), 'suie', maxS.toFixed(2), 'vitesse', vMax.toFixed(1), 'planche', L, HT);
