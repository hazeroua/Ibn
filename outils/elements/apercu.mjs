/** node outils/elements/apercu.mjs <planche_a.png> <sortie.png> [fumee] : six images de la planche, en couleurs, sans lancer le jeu. */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { ecrirePng } from './png.mjs';

const [, , entree, sortie, sorte] = process.argv, f = fs.readFileSync(entree), L = f.readUInt32BE(16), H = f.readUInt32BE(20), blocs = [];
for (let o = 8; o < f.length;) { const n = f.readUInt32BE(o); if (f.toString('latin1', o + 4, o + 8) === 'IDAT') blocs.push(f.subarray(o + 8, o + 8 + n)); o += n + 12; }
const d = zlib.inflateSync(Buffer.concat(blocs)), w = L * 3 + 1; // nos planches n'emploient que le filtre « sub »
for (let y = 0; y < H; y++) for (let x = 3; x < L * 3; x++) d[y * w + 1 + x] = (d[y * w + 1 + x] + d[y * w + 1 + x - 3]) & 255;
const NX = L / 8, NY = H / 8, Z = 3, N = 6, o = Buffer.alloc(NX * Z * N * NY * Z * 3), lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
for (let n = 0; n < N; n++) for (let y = 0; y < NY * Z; y++) for (let x = 0; x < NX * Z; x++) {
  const k = n * 11, c = [0, 0, 0], X = Math.min(NX - 1.001, x / Z), Y = Math.min(NY - 1.001, y / Z), i = X | 0, j = Y | 0, s = X - i, t = Y - j;
  for (let q = 0; q < 3; q++) { const lire = (a, b) => d[(((k / 8) | 0) * NY + Math.min(NY - 1, j + b)) * w + 1 + ((k % 8) * NX + Math.min(NX - 1, i + a)) * 3 + q] / 255; c[q] = (lire(0, 0) * (1 - s) + lire(1, 0) * s) * (1 - t) + (lire(0, 1) * (1 - s) + lire(1, 1) * s) * t; }
  const e = c[0] * c[0], g = c[1], m = c[2] * c[2], v = sorte ? [m * 0.5, m * 0.45, m * 0.42] : [0, 1, 2].map((q) => { const h = Math.min(1, e * 0.75 + (g - 0.35) * 0.6), a = [0.75, 0.075, 0.004][q], b = [1, 0.3, 0.03][q], z = [1, 0.62, 0.2][q], r = lisse(0.05, 0.5, h), u = lisse(0.45, 1, h); return ((a + (b - a) * r) * (1 - u) + z * u) * e * 1.7; });
  for (let q = 0; q < 3; q++) o[(y * NX * Z * N + n * NX * Z + x) * 3 + q] = Math.round(255 * Math.min(1, 1 - Math.exp(-v[q] * 1.6)) ** (1 / 2.2));
}
ecrirePng(sortie, NX * Z * N, NY * Z, o);
