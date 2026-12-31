// Pavés et grandes dalles : src/monde/sol_pierres.js calculé ici par le processeur, dans plusieurs fils.
import { parentPort, Worker, isMainThread, workerData } from 'node:worker_threads'; import { fileURLToPath } from 'node:url'; import { availableParallelism } from 'node:os';
const T = 2048, fr = (x) => x - Math.floor(x), mod = (a, n) => a - n * Math.floor(a / n), mix = (a, b, t) => a + (b - a) * t, pas = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, borne = (x) => Math.min(1, Math.max(0, x));
// Même précision que le nuanceur de sol_pierres.js. Prendre la partie fractionnaire
// une seule fois après le facteur 7,13, sinon les rangées et le tirage changent.
const f = Math.fround;
let hx = 0, hy = 0;
function h2(x, y) {
  x = fr(f(f(x * f(0.1031)) + f(0.137)));
  y = fr(f(f(y * f(0.1030)) + f(0.137)));
  const d = f(f(x * f(y + f(33.33))) + f(y * f(x + f(33.33))));
  x = f(x + d); y = f(y + d);
  hx = fr(f(f(f(x + y) * x) * f(7.13)));
  hy = fr(f(f(f(x + y) * y) * f(7.13)));
  return hx;
}
const h1 = (x, y) => h2(f(x + f(17.7)), f(y + f(17.7)));
function br(u, v, n) { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = mod(i, n), b = mod(j, n), c = mod(i + 1, n), d = mod(j + 1, n); return mix(mix(h1(a, b), h1(c, b), f), mix(h1(a, d), h1(c, d), f), g); }
const fb = (u, v, n) => br(u, v, n) * 0.5 + br(u + 0.37, v + 0.37, n * 2) * 0.27 + br(u + 0.71, v + 0.71, n * 4) * 0.15 + br(u + 0.13, v + 0.13, n * 8) * 0.08;
const S = [0, 0, 0, 0];
function paves(U, V) {
  const u = U + (br(U, V, 9) - 0.5) * 0.013 + (br(U, V, 40) - 0.5) * 0.0032, v = V + (br(U + 0.5, V + 0.5, 9) - 0.5) * 0.013 + (br(U + 0.3, V + 0.3, 40) - 0.5) * 0.0032, NR = 21, y = fr(v) * NR; let j = Math.floor(y);
  const bord = (k) => k + 0.34 * (h1(mod(k, NR), 3) - 0.5); let b0 = bord(j), b1 = bord(j + 1); if (y < b0) { j -= 1; b1 = b0; b0 = bord(j); } else if (y > b1) { j += 1; b0 = b1; b1 = bord(j + 1); }
  const r = mod(j, NR), NC = 13 + Math.floor(5 * h1(r, 8)), x = fr(u + h1(r, 5)) * NC, JX = (a) => a + 0.55 * (h1(mod(a, NC), r + 40) - 0.5); let i = Math.floor(x), a0 = JX(i), a1 = JX(i + 1); if (x < a0) { i -= 1; a1 = a0; a0 = JX(i); } else if (x > a1) { i += 1; a0 = a1; a1 = JX(i + 1); }
  const ix = mod(i, NC), iy = r + 70, dx = ((a1 - a0) / NC) * 3, dy = ((b1 - b0) / NR) * 3, cx = ((x - (a0 + a1) * 0.5) / NC) * 6, cy = ((y - (b0 + b1) * 0.5) / NR) * 6; h2(ix, iy); const Hx = hx, Hy = hy; h2(ix + 31, iy + 31); const gx = hx, gy = hy;
  const ar = mix(0.03, 0.085, gx), joint = 0.007 + 0.009 * Hy, qx = Math.abs(cx) - dx + ar + joint, qy = Math.abs(cy) - dy + ar + joint; let e = ar - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0); e += (fb(U, V, 64) - 0.5) * 0.016;
  const grain = fb(U + 0.2, V + 0.2, 90), eclat = pas(0.62, 0.8, br(U, V, 30) + 0.25 * br(U, V, 120)), bombe = pas(0, 0.03 + 0.03 * gy, e); let haut = 0.70 + 0.26 * Hx + ((cx / dx) * (Hx - 0.5) + (cy / dy) * (Hy - 0.5)) * 0.13 - 0.05 * pas(0.05, 0.13, e) * gx; haut += (grain - 0.5) * 0.09 - eclat * 0.12 * bombe;
  S[0] = borne(mix(0.10 + 0.12 * fb(U, V, 36), haut, bombe)); S[1] = 0.08 + 0.92 * Hx; S[2] = grain; S[3] = eclat;
}
function dalles(U, V) {
  const u = U + (br(U, V, 17) - 0.5) * 0.010 + (br(U, V, 60) - 0.5) * 0.0022, v = V + (br(U + 0.5, V + 0.5, 17) - 0.5) * 0.010 + (br(U + 0.3, V + 0.3, 60) - 0.5) * 0.0022, n = 12, jeu = 0.86, px = u * n, py = v * n, i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j; let m = 9, mx = 0, my = 0, gx = 0, gy = 0;
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { h2(mod(i + x, n), mod(j + y, n)); const rx = x + 0.5 + jeu * (hx - 0.5) - fx, ry = y + 0.5 + jeu * (hy - 0.5) - fy, d = rx * rx + ry * ry; if (d < m) { m = d; mx = rx; my = ry; gx = x; gy = y; } }
  m = 9; for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) { h2(mod(i + x, n), mod(j + y, n)); const rx = x + 0.5 + jeu * (hx - 0.5) - fx, ry = y + 0.5 + jeu * (hy - 0.5) - fy, ex = rx - mx, ey = ry - my, l = ex * ex + ey * ey; if (l > 1e-5) m = Math.min(m, (0.5 * (mx + rx) * ex + 0.5 * (my + ry) * ey) / Math.sqrt(l)); }
  const cx = mod(i + gx, n), cy = mod(j + gy, n); h2(cx + 5, cy + 5); const Hx = hx, Hy = hy; h2(cx + 61, cy + 61); const Gx = hx, Gy = hy; let e = m * (8 / 12) - 0.006 - 0.006 * Gy; e += (fb(U, V, 90) - 0.5) * 0.012;
  const grain = fb(U + 0.2, V + 0.2, 110), pique = pas(0.60, 0.78, br(U + 0.1, V + 0.1, 190)) * pas(0.35, 0.7, br(U, V, 14)), sl = Math.hypot(Hx - 0.499, Hy - 0.499) || 1, ligne = Math.abs((fr(u * 12) - 0.5) * ((Hx - 0.499) / sl) + (fr(v * 12) - 0.5) * ((Hy - 0.499) / sl) + 0.256 * (fb(U, V, 40) - 0.5) + 0.1 * (Gx - 0.5)), fente = Gx >= 0.70 ? 1 - pas(0.004, 0.022, ligne) : 0;
  const bombe = pas(0, 0.026, e); let haut = 0.80 + 0.17 * Hx - 0.10 * pas(0.05, 0.28, e) * (0.4 + 0.6 * Gy) + (grain - 0.5) * 0.06 - pique * 0.07; haut = mix(haut, 0.42, fente * bombe);
  S[0] = borne(mix(0.12 + 0.12 * fb(U, V, 40), haut, bombe)); S[1] = 0.08 + 0.92 * Hx; S[2] = grain; S[3] = Math.max(fente, pique * 0.5);
}
if (!isMainThread) { const { motif, de, a } = workerData, f = motif === 'paves' ? paves : dalles, d = new Uint8Array((a - de) * T * 4); for (let y = de, o = 0; y < a; y++) for (let x = 0; x < T; x++) { f((x + 0.5) / T, (y + 0.5) / T); for (let k = 0; k < 4; k++) d[o++] = S[k] * 255 + 0.5; } parentPort.postMessage(d); }
/** Rend une image de 2048 × 2048 en quatre canaux : hauteur, tirage, grain, éclats. */
export async function pierres(motif) {
  const n = Math.max(2, Math.min(4, availableParallelism() - 3)), d = new Uint8Array(T * T * 4);
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, non) => { const de = Math.floor((T * i) / n), a = Math.floor((T * (i + 1)) / n), w = new Worker(fileURLToPath(import.meta.url), { workerData: { motif, de, a } }); w.on('message', (m) => { d.set(m, de * T * 4); ok(); }); w.on('error', non); }))); return d;
}
