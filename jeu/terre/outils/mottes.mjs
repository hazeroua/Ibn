// Motif « terre » de src/monde/sol_pierres.js, préparé hors jeu.
// node jeu/terre/outils/mottes.mjs puis node outils/godot.mjs script res://terre/outils/mottes.gd
import { writeFileSync } from 'node:fs';

const N = 2048, sortie = new Uint8ClampedArray(N * N * 4);
const fraction = x => x - Math.floor(x);
const modulo = (x, n) => x - n * Math.floor(x / n);
const meler = (a, b, t) => a + (b - a) * t;
const lisser = t => t * t * (3 - 2 * t);
const borne = x => Math.min(1, Math.max(0, x));
function hasard(i, j) {
  const x = fraction(i * 0.1031 + 0.137), y = fraction(j * 0.1030 + 0.137);
  const d = x * (y + 33.33) + y * (x + 33.33), s = x + y + d * 2;
  return [fraction(s * (x + d) * 7.13), fraction(s * (y + d) * 7.13)];
}
const tirage = (x, y) => hasard(x + 17.7, y + 17.7)[0];

function bruit(n) {
  const table = new Float32Array(n * n);
  for (let k = 0; k < table.length; k++) table[k] = tirage(k % n, Math.floor(k / n));
  return (u, v) => {
    const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y);
    const a = i % n, b = (i + 1) % n, c = (j % n) * n, d = ((j + 1) % n) * n;
    const t = lisser(x - i);
    return meler(meler(table[c + a], table[c + b], t), meler(table[d + a], table[d + b], t), lisser(y - j));
  };
}
function octaves(n) {
  const [a, b, c, d] = [n, n * 2, n * 4, n * 8].map(bruit);
  return (u, v) => 0.5 * a(u, v) + 0.27 * b(u + 0.37, v + 0.37) + 0.15 * c(u + 0.71, v + 0.71) + 0.08 * d(u + 0.13, v + 0.13);
}

// Fentes de retrait, distance à la médiatrice séparant deux mottes.
const centres = Array.from({ length: 34 * 34 }, (_, k) => hasard(k % 34, Math.floor(k / 34)));
function fente(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  let min = 9, a = 0, b = 0;
  for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
    const p = centres[modulo(v, 34) * 34 + modulo(u, 34)];
    const dx = u + 0.05 + 0.9 * p[0] - x, dy = v + 0.05 + 0.9 * p[1] - y, d = dx * dx + dy * dy;
    if (d < min) { min = d; a = dx; b = dy; }
  }
  let bord = 1;
  for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
    const p = centres[modulo(v, 34) * 34 + modulo(u, 34)];
    const dx = u + 0.05 + 0.9 * p[0] - x, dy = v + 0.05 + 0.9 * p[1] - y;
    const d = (dx - a) ** 2 + (dy - b) ** 2;
    if (d > 1e-5) bord = Math.min(bord, (dx * dx + dy * dy - min) * 0.5 / Math.sqrt(d));
  }
  return bord;
}

const hauteurs = new Float32Array(N * N), ombres = new Float32Array(N * N);
// Parcourir seulement les texels qui entourent chaque pierre. Reporter
// les débords sur le côté opposé avant de fabriquer les niveaux réduits.
function semer(n, decalage, petit, grand, part) {
  const pas = N / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [seuil, sens] = hasard(i + n + 9, j + n + 9);
    if (seuil > part) continue;
    const [u, v] = hasard(i + n, j + n), a = sens * 6.28, c = Math.cos(a), s = Math.sin(a);
    const x = (i + 0.2 + 0.6 * u) * pas - decalage * N, y = (j + 0.2 + 0.6 * v) * pas - decalage * N;
    const r = meler(petit, grand, u * u) * pas, portee = r * 1.65;
    const id = 0.1 + 0.9 * tirage(i + n + 21, j + n + 21);
    for (let z = Math.floor(y - portee); z < y + portee; z++) for (let w = Math.floor(x - portee); w < x + portee; w++) {
      const k = (z & (N - 1)) * N + (w & (N - 1));
      const dx = x - w - 0.5, dy = y - z - 0.5;
      const l = dx * c + dy * s, m = (dy * c - dx * s) * (1.1 + 0.7 * v), angle = Math.atan2(m, l);
      const q = Math.sqrt(l * l + m * m) / (r * (1 + 0.13 * Math.sin(3 * angle + a) + 0.09 * Math.sin(5 * angle + 3 * a)));
      if (n < 110) ombres[k] = Math.max(ombres[k], lisser(borne((1.35 - q) / 0.35)));
      if (q >= 1) continue;
      const h = Math.pow(1 - q * q, 0.42) * r * 5 / (N * 0.07);
      if (h > hauteurs[k]) { hauteurs[k] = h; sortie[4 * k + 1] = h > 0.05 ? 255 * id : 0; }
    }
  }
}
semer(17, 0, 0.10, 0.30, 0.42);
semer(43, 0.31, 0.12, 0.34, 0.55);
semer(110, 0.67, 0.14, 0.40, 0.75);
const gros = octaves(16), fin = octaves(60), detail = octaves(150), plis = bruit(30), bord = bruit(60);
for (let k = 0; k < N * N; k++) {
  const u = (k % N + 0.5) / N, v = (Math.floor(k / N) + 0.5) / N;
  const sol = 0.30 + 0.34 * (gros(u, v) - 0.5) + 0.26 * (fin(u + 0.4, v + 0.4) - 0.5);
  const grain = detail(u + 0.2, v + 0.2), h = hauteurs[k], z = sol + (grain - 0.5) * 0.1;
  const creux = fente((u + (plis(u, v) - 0.5) * 0.02) * 34, (v + (plis(u + 0.5, v + 0.5) - 0.5) * 0.02) * 34);
  sortie[4 * k] = 255 * (h > 0.02 ? Math.max(z, sol * 0.8 + h * 0.75 + (grain - 0.5) * 0.05) : z - 0.05 * ombres[k]);
  sortie[4 * k + 2] = 255 * grain;
  sortie[4 * k + 3] = 255 * lisser(borne((0.075 - creux - (bord(u, v) - 0.5) * 0.05) / 0.055));
}
writeFileSync(new URL('../donnees/mottes.bin', import.meta.url), sortie);
