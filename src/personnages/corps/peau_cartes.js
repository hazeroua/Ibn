// Cartes de peau fabriquées au premier gros plan :
//  - PORES (répétable, 5 cm) : pente du relief (rouge, vert), creux des pores (bleu), marbrures lentes du teint (alpha) ;
//  - TEINT (tout le visage déplié) : veines (rouge), vaisseaux des joues et du nez (vert), taches de vieillesse (bleu), poils rasés (alpha).
import * as THREE from 'three';
import { hasard } from './maths.js';
import { deplier } from './reliefs.js';

export const TUILE = 0.05;
function pores() {
  const N = 512, h = new Float32Array(N * N), r = hasard(77), M = N - 1;
  // Peau quadrillée de microsillons : frontière des cellules d'un pavage irrégulier.
  const G = 58, px = new Float32Array(G * G), py = new Float32Array(G * G); for (let i = 0; i < G * G; i++) { px[i] = r(); py[i] = r(); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * G, v = (y / N) * G, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9;
    for (let q = -1; q <= 1; q++) for (let k = -1; k <= 1; k++) { const c = ((j + q + G) % G) * G + ((i + k + G) % G), d = Math.hypot(i + k + px[c] - u, j + q + py[c] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    h[y * N + x] = -0.5 * Math.exp(-(((b - a) / 0.16) ** 2)) + 0.25 * (0.6 - a);
  }
  // Pores : petits entonnoirs, de tailles très inégales.
  const creux = new Float32Array(N * N);
  for (let i = 0; i < 2100; i++) {
    const cx = r() * N, cy = r() * N, l = 1.5 + 2.4 * r() ** 3, f = 0.5 + 0.7 * r(), R = Math.ceil(l * 2.4), e = 0.75 + 0.5 * r();
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const o = ((Math.round(cy) + y) & M) * N + ((Math.round(cx) + x) & M), d = f * Math.exp(-((x * e) ** 2 + (y / e) ** 2) / (l * l)); h[o] -= 1.5 * d; creux[o] = Math.max(creux[o], d); }
  }
  // Marbrures : somme de vagues répétables.
  const V = Array.from({ length: 16 }, () => [Math.round((r() - 0.5) * 9), Math.round((r() - 0.5) * 9), r() * 6.28, 0.5 + r()]);
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = y * N + x, dx = h[y * N + ((x + 1) & M)] - h[y * N + ((x - 1) & M)], dy = h[((y + 1) & M) * N + x] - h[((y - 1) & M) * N + x]; let m = 0;
    for (const [a, b, p, w] of V) m += w * Math.sin(((a * x + b * y) / N) * 6.2832 + p);
    d[4 * o] = Math.max(0, Math.min(255, 128 + dx * 100)); d[4 * o + 1] = Math.max(0, Math.min(255, 128 + dy * 100)); d[4 * o + 2] = 255 * Math.min(1, creux[o]); d[4 * o + 3] = Math.max(0, Math.min(255, 128 + m * 26));
  }
  return texture(d, N, true);
}

function texture(d, N, boucle) {
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  t.wrapS = t.wrapT = boucle ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}

function teint() {
  const N = 1024, toile = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#fff'; return g; };
  const r = hasard(31), P = (x, y, z = 0.1 - 7 * x * x) => { const [u, v] = deplier(x, y, z); return [u * N, v * N]; };
  // Veines : elles serpentent, bifurquent et s'amincissent.
  const vaisseau = (g, x, y, a, l, w, niveau, tortueux) => {
    for (let i = 0; i < l; i++) { const nx = x + Math.cos(a) * 3, ny = y + Math.sin(a) * 3; g.lineWidth = Math.max(0.6, w * (1 - (0.6 * i) / l)); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (r() - 0.5) * tortueux; if (niveau && r() < 0.045) vaisseau(g, x, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + 0.5 * r()), l * 0.45, w * 0.6, niveau - 1, tortueux); }
  };
  const veines = toile();
  for (const s of [1, -1]) { for (const [x, y, a, l] of [[0.064, 1.648, 1.25, 38], [0.069, 1.655, 1.7, 30], [0.056, 1.67, 1.2, 26]]) { const [u, v] = P(s * x, y, 0.045); vaisseau(veines, u, v, s > 0 ? a : Math.PI - a, l, 5.5, 2, 0.5); } const [u, v] = P(s * 0.012, 1.672); vaisseau(veines, u, v, 1.5, 24, 4, 1, 0.3); }
  const sang = toile(); sang.globalAlpha = 0.6;
  for (let i = 0; i < 190; i++) { const s = r() < 0.5 ? 1 : -1, nez = r() < 0.3, x = nez ? 0.004 + 0.014 * r() : 0.03 + 0.03 * (r() + r()) / 1.3, y = nez ? 1.596 + 0.012 * r() : 1.595 + 0.026 * r(), [u, v] = P(s * x, y); vaisseau(sang, u, v, r() * 6.28, 5 + 9 * r(), 1.1, 1, 1.1); }
  const taches = toile();
  for (let i = 0; i < 150; i++) {
    const s = r() < 0.5 ? 1 : -1, haut = r() < 0.6, x = haut ? 0.075 * r() ** 0.7 : 0.035 + 0.04 * r(), y = haut ? 1.668 + 0.05 * r() : 1.585 + 0.075 * r(), [u, v] = P(s * x, y, haut ? 0.09 - 9 * x * x : 0.09 - 10 * x * x), t = 1.5 + 8 * r() ** 4 * (haut ? 1 : 1.3);
    taches.globalAlpha = 0.25 + 0.55 * r(); for (let k = 0; k < 4; k++) { taches.beginPath(); taches.ellipse(u + (r() - 0.5) * t, v + (r() - 0.5) * t, t * (0.5 + 0.5 * r()), t * (0.4 + 0.5 * r()), r() * 3, 0, 7); taches.fill(); }
  }
  const ras = toile(); ras.lineWidth = 1.25;
  for (let i = 0; i < 26000; i++) { const u = r() * N, v = r() * N * 0.62, a = -1.4 + 0.5 * (r() - 0.5); ras.globalAlpha = 0.4 + 0.6 * r(); ras.beginPath(); ras.moveTo(u, v); ras.lineTo(u + Math.cos(a) * 1.7, v + Math.sin(a) * 2.2); ras.stroke(); }
  const flouter = (g, l) => { const h = toile(); h.filter = `blur(${l}px)`; h.drawImage(g.canvas, 0, 0); return h; };
  const L = [flouter(veines, 2.6), flouter(sang, 0.7), flouter(taches, 1.6), ras].map((g) => g.getImageData(0, 0, N, N).data), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 4; k++) d[4 * i + k] = L[k][4 * i];
  return texture(d, N, false);
}

let cartes = null;
/** Les deux cartes, fabriquées une seule fois. */
export const cartesDePeau = () => (cartes ??= { pores: pores(), teint: teint() });
