/** Fil séparé : calcule les six reliefs de reliefs.js sans retenir le chargement. Rend un tableau de points. */
import { hasard } from './maths.js';

const N = 1024;
/** Développement du visage de référence : l'angle autour du crâne et la hauteur. */
export const deplier = (x, y, z) => [0.5 + Math.atan2(x, z) / 3.4, (y - 1.452) / 0.3];
const surFace = (x, y) => { const [u, v] = deplier(x, y, 0.102 - 8 * x * x); return [u * N, (1 - v) * N]; };

/**
 * Trace des sillons dans un relief en pixels. boucle : le motif se répète.
 * sillon(points, l, force, creux) : creux de demi-largeur l, pente douce, bourrelets de part et d'autre.
 */
function pinceau(boucle = false) {
  const h = new Float32Array(N * N), D = new Float32Array(N * N).fill(1e9), U = new Float32Array(N * N);
  const tracer = (q, l, force, creux = true) => {
    const n = q.length > 2 ? 18 : 6, R = Math.ceil(l * 3.6), P = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * (q.length - 1), k = Math.min(q.length - 2, Math.floor(u)), f = u - k, v = (j) => q[Math.max(0, Math.min(q.length - 1, j))];
      P.push([0, 1].map((w) => v(k)[w] + 0.5 * f * (v(k + 1)[w] - v(k - 1)[w] + f * (2 * v(k - 1)[w] - 5 * v(k)[w] + 4 * v(k + 1)[w] - v(k + 2)[w] + f * (3 * (v(k)[w] - v(k + 1)[w]) + v(k + 2)[w] - v(k - 1)[w])))));
    }
    const vus = [];
    for (let i = 0; i < n; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      for (let y = Math.floor(Math.min(ay, by) - R); y <= Math.max(ay, by) + R; y++) for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) {
        if (!boucle && (x < 0 || y < 0 || x >= N || y >= N)) continue;
        const o = (((y % N) + N) % N) * N + (((x % N) + N) % N), t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)), d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (d < D[o]) { if (D[o] === 1e9) vus.push(o); D[o] = d; U[o] = (i + t) / n; }
      }
    }
    const A = 0.55 * l * force * (creux ? 1 : -1);
    for (const o of vus) { const t = Math.sin(Math.PI * U[o]) ** 0.7, e = D[o] / (l * (0.45 + 0.55 * t)); h[o] += A * t * (-Math.exp(-e * e) + 0.3 * Math.exp(-((e - 2) ** 2) / 1.1)); D[o] = 1e9; }
  };
  return { h, tracer, sillon: (pts, l, force, creux) => tracer(pts.map(([x, y]) => surFace(x, y)), l * 0.9, force * 0.8, creux) };
}

function visage(style, graine) {
  const { h, sillon } = pinceau(), r = hasard(graine), b = (e) => (r() - 0.5) * 2 * e, vieux = style === 'vieux' ? 1 : 0.75;
  // Front : lignes longues, brisées, jamais parallèles.
  [1.6735, 1.682, 1.6915, 1.7, 1.7085].forEach((y, i) => {
    const w = 0.043 - 0.004 * i + b(0.004), f = [0.55, 0.95, 1, 0.75, 0.5][i] * vieux;
    for (const [a, c] of [[-w, -0.004 + b(0.006)], [-0.007 + b(0.006), w]]) sillon([0, 0.25, 0.5, 0.75, 1].map((t) => { const x = a + (c - a) * t; return [x, y + 0.0022 * Math.sin(x * 70 + i) - 1.6 * x * x + b(0.0009)]; }), 5.5, f);
  });
  for (let i = 0; i < 9; i++) { const x = b(0.03), y = 1.67 + r() * 0.04; sillon([[x - 0.008, y + b(0.001)], [x, y + b(0.001)], [x + 0.008, y + b(0.002)]], 2.4, 0.4 * vieux); }
  const dur = style === 'vieux' ? 0.7 : 1.1;
  for (const s of [-1, 1]) {
    const S = (l) => l.map(([x, y]) => [s * x + b(0.0005), y + b(0.0006)]);
    sillon(S([[0.0055, 1.673], [0.0068, 1.664], [0.0085, 1.655], [0.0095, 1.649]]), 6, dur); // lion
    sillon(S([[0.0105, 1.668], [0.012, 1.66], [0.0135, 1.654]]), 4, dur * 0.6);
    // Coin de l'œil
    for (const [a, l, f] of [[0.42, 0.016, 0.8], [0.12, 0.019, 1], [-0.22, 0.02, 0.9], [-0.55, 0.018, 0.7], [-0.85, 0.013, 0.45]]) sillon(S([0, 0.35, 0.7, 1].map((t) => [0.0465 + Math.cos(a) * l * t, 1.6395 + Math.sin(a) * l * t - 0.003 * t * t])), 3.4, f * vieux);
    // Poches et plis sous l'œil
    sillon(S([[0.0165, 1.6335], [0.023, 1.6275], [0.032, 1.625], [0.041, 1.6285], [0.047, 1.6335]]), 5, 0.75);
    sillon(S([[0.0185, 1.627], [0.026, 1.6185], [0.036, 1.6165], [0.047, 1.6225]]), 5.5, 0.85 * vieux);
    for (let i = 0; i < 6; i++) { const x = 0.02 + i * 0.0045, y = 1.6305 - 0.002 * Math.sin(i); sillon(S([[x, y], [x + 0.003, y - 0.003], [x + 0.007, y - 0.0045]]), 1.7, 0.45 * vieux); }
    sillon(S([[0.0175, 1.6475], [0.024, 1.6525], [0.032, 1.6535], [0.041, 1.65], [0.047, 1.6455]]), 4.5, 0.8);
    sillon(S([[0.022, 1.6555], [0.032, 1.657], [0.043, 1.653]]), 2.6, 0.5 * vieux);
    // Du nez à la bouche, puis au menton
    sillon(S([[0.0165, 1.6045], [0.023, 1.5965], [0.0285, 1.585], [0.0315, 1.572], [0.031, 1.561]]), 8, 1);
    sillon(S([[0.0255, 1.569], [0.0285, 1.558], [0.0285, 1.547], [0.0265, 1.54]]), 5.5, 0.85);
    sillon(S([[0.037, 1.596], [0.041, 1.582], [0.0415, 1.566], [0.038, 1.553]]), 4.5, 0.7 * vieux);
    sillon(S([[0.05, 1.605], [0.054, 1.588], [0.053, 1.57], [0.049, 1.556]]), 4, 0.55 * vieux);
    for (let i = 0; i < 7; i++) { const x = 0.04 + r() * 0.022, y = 1.565 + r() * 0.045, d = 0.006 + r() * 0.006; sillon(S([[x, y + d], [x + 0.002, y], [x + 0.001, y - d]]), 2, 0.4 * vieux); }
    for (let i = 0; i < 6; i++) { const x = 0.002 + i * 0.0038; sillon(S([[x, 1.5905], [x * 1.05, 1.5865], [x * 1.08, 1.583]]), 1.8, 0.42 * vieux); }
    for (let i = 0; i < 4; i++) { const x = 0.004 + i * 0.005; sillon(S([[x, 1.5665], [x * 1.02, 1.562]]), 1.8, 0.35 * vieux); }
    sillon(S([[0.012, 1.53], [0.018, 1.51], [0.021, 1.485], [0.02, 1.46]]), 9, 0.6 * vieux); // cordes du cou
  }
  sillon([[-0.011, 1.6475], [0, 1.646], [0.011, 1.6475]], 4, 0.7);
  sillon([[-0.014, 1.5565], [0, 1.5535], [0.014, 1.5565]], 5, 0.6);
  for (const y of [1.514, 1.501, 1.487, 1.474]) sillon([[-0.045, y + 0.006], [-0.02, y + b(0.002)], [0, y - 0.001], [0.02, y + b(0.002)], [0.045, y + 0.005]], 4.5, 0.7 * vieux);
  if (style === 'balafre') { // du front à la joue droite, en sautant l'œil ; bords gonflés, fond lisse
    for (const l of [[[-0.022, 1.681], [-0.0265, 1.67], [-0.031, 1.6565]], [[-0.0375, 1.628], [-0.0405, 1.612], [-0.047, 1.595], [-0.0505, 1.577]]]) { sillon(l, 15, 1.1, false); sillon(l, 8, 1.5); }
    for (const [x, y] of [[-0.04, 1.616], [-0.044, 1.603], [-0.049, 1.588]]) sillon([[x - 0.005, y + 0.0015], [x, y], [x + 0.005, y - 0.001]], 2.4, 0.7);
  }
  return { h: flouter(h), force: 0.5, creux: 0.16 };
}

function flouter(h) {
  const r = new Float32Array(h.length);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = y * N, xm = (x + N - 1) % N, xp = (x + 1) % N, u = ((y + N - 1) % N) * N, v = ((y + 1) % N) * N;
    r[a + x] = (4 * h[a + x] + 2 * (h[a + xm] + h[a + xp] + h[u + x] + h[v + x]) + h[u + xm] + h[u + xp] + h[v + xm] + h[v + xp]) / 16;
  }
  return r;
}

/** Plis tombants (répétables) : longs creux souples qui se rejoignent et se perdent. */
function tombant() {
  const { h, tracer } = pinceau(true), r = hasard(4);
  for (let i = 0; i < 17; i++) {
    const x = ((i + 0.9 * r()) / 17) * N, y = r() * N, l = (0.5 + 0.6 * r()) * N, d = (r() - 0.5) * 130;
    tracer([0, 0.33, 0.66, 1].map((t) => [x + d * t + (r() - 0.5) * 50, y + l * t]), 11 + 24 * r() ** 2, 0.55 + 0.5 * r(), r() < 0.75);
  }
  return { h: flouter(h), force: 0.5, creux: 0.05 };
}
/** Froissement (répétable) : cassures courtes et molles, de toutes tailles, plutôt en travers. */
function froisser() {
  const { h, tracer } = pinceau(true), r = hasard(9);
  for (let i = 0; i < 46; i++) {
    const x = r() * N, y = r() * N, l = (0.12 + 0.34 * r()) * N, a = (r() - 0.5) * 1.1 + (r() < 0.2 ? 1.2 : 0), c = (r() - 0.5) * 110;
    tracer([0, 0.5, 1].map((t) => { const e = c * Math.sin(Math.PI * t); return [x + Math.cos(a) * l * t - Math.sin(a) * e, y + Math.sin(a) * l * t + Math.cos(a) * e]; }), 9 + 22 * r() ** 2, 0.5 + 0.5 * r(), r() < 0.65);
  }
  return { h: flouter(h), force: 0.5, creux: 0.05 };
}
/** Cotte de mailles (répétable) : rangs d'anneaux qui se chevauchent. */
function mailles() {
  const h = new Float32Array(N * N), p = 64, R = 24;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let m = -14;
    for (let q = -1; q <= 1; q++) for (let k = -1; k <= 1; k++) {
      const j = Math.floor(y / (p * 0.5)) + q, dx = x - (Math.floor(x / p) + k + (j & 1 ? 0.5 : 0) + 0.25) * p, dy = y - (j + 0.5) * p * 0.5, d = (Math.hypot(dx, dy) - R) / 7;
      if (Math.abs(d) < 1) m = Math.max(m, 7 * Math.sqrt(1 - d * d) + dy * 0.12 * (j & 1 ? 1 : -1));
    }
    h[y * N + x] = m;
  }
  return { h: flouter(h), force: 0.5, creux: 0.07 };
}

export function calculerReliefs() {
const lots = [visage('vieux', 3), visage('dur', 8), visage('balafre', 21), tombant(), froisser(), mailles()];
const image = new Uint8Array(N * N * 4 * lots.length);
lots.forEach(({ h, force, creux }, c) => {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    // L'image se lit de bas en haut, comme les coordonnées de texture.
    const L = c < 3 ? N - 1 - j : j, k = L * N + i, haut = c < 3 ? ((L + N - 1) % N) * N : ((L + 1) % N) * N, bas = c < 3 ? ((L + 1) % N) * N : ((L + N - 1) % N) * N;
    const dx = (h[L * N + ((i + 1) % N)] - h[L * N + ((i + N - 1) % N)]) * force, dy = (h[haut + i] - h[bas + i]) * force, o = 4 * (c * N * N + j * N + i), l = Math.hypot(dx, dy, 1);
    image[o] = 128 - (127 * dx) / l; image[o + 1] = 128 - (127 * dy) / l; image[o + 2] = 255 * Math.min(1, Math.max(0, -h[k] * creux)); image[o + 3] = 255;
  }
});
return image;
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const image = calculerReliefs(); postMessage(image, [image.buffer]); }
