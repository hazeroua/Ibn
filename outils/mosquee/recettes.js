// Recettes des matières de la mosquée, jouées dans Edge par fabriquer_mosquee.mjs. Chaque recette rend, pour une image N x N qui se
// raccorde : couleur (sRVB 0..1), hauteur (0..1, en unités de `creux` pixels) et rugosité. Aucun texte dans les motifs.
export const N = 1024;
const TAU = Math.PI * 2, borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lisse = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hache = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Bruit de valeur qui se raccorde : px, py périodes entières ; u, v de 0 à 1. */
function bruit(u, v, px, py, s) {
  const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), m = (k, p) => ((k % p) + p) % p, i0 = m(i, px), i1 = m(i + 1, px), j0 = m(j, py), j1 = m(j + 1, py);
  const p = hache(i0, j0, s), q = hache(i1, j0, s), r = hache(i0, j1, s), t = hache(i1, j1, s); return p + (q - p) * f + (r - p) * g + (p - q - r + t) * f * g;
}
function nuage(u, v, px, py, s, oct = 5) { let a = 0.5, t = 0, w = 0; for (let k = 0; k < oct; k++) { t += a * bruit(u, v, px << k, py << k, s + k * 17); w += a; a *= 0.5; } return t / w; }
/** Cellules : distances à la plus proche et à la suivante, numéro de la plus proche. */
function cellules(u, v, p, s, hasard = 0.9) {
  const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, c = 0;
  for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const I = i + di, J = j + dj, k = (((I % p) + p) % p), l = (((J % p) + p) % p), d = Math.hypot(I + 0.5 + (hache(k, l, s) - 0.5) * hasard - x, J + 0.5 + (hache(k, l, s + 9) - 0.5) * hasard - y); if (d < a) { b = a; a = d; c = k + l * p; } else if (d < b) b = d; }
  return [a, b, c];
}
const rvb = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255], mel = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

function peindre(f, creux) { const c = new Float32Array(N * N * 3), h = new Float32Array(N * N), r = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, [k, z, w] = f((x + 0.5) / N, (y + 0.5) / N, i); c[3 * i] = k[0]; c[3 * i + 1] = k[1]; c[3 * i + 2] = k[2]; h[i] = z; r[i] = w; } return { c, h, r, creux }; }
const toile = () => { const c = new OffscreenCanvas(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.lineJoin = g.lineCap = 'round'; return g; };
const gris = (g) => { const d = g.getImageData(0, 0, N, N).data, o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = d[4 * i] / 255; return o; };
const photo = async (nom) => { const b = await createImageBitmap(await (await fetch('/photo/' + nom)).blob(), { resizeWidth: N, resizeHeight: N, resizeQuality: 'high', colorSpaceConversion: 'none' }), g = toile(); g.drawImage(b, 0, 0); return g.getImageData(0, 0, N, N).data; };
const marbrePhoto = async (nom) => { const [c, r, h] = await Promise.all(['Color', 'Roughness', 'Displacement'].map((k) => photo(nom + '_' + k))); return (i) => [[c[4 * i] / 255, c[4 * i + 1] / 255, c[4 * i + 2] / 255], h[4 * i] / 255, r[4 * i] / 255]; };
/** Adoucit une carte (boîte, trois passes) en se raccordant aux bords. */
export function flou(a, R) { let s = a; for (let k = 0; k < 2; k++) for (const pas of [1, N]) { const o = new Float32Array(N * N), w = 2 * R + 1; for (let l = 0; l < N; l++) { const at = (q) => (pas === 1 ? l * N + ((q + N) % N) : ((q + N) % N) * N + l); let t = 0; for (let q = -R; q <= R; q++) t += s[at(q)]; for (let q = 0; q < N; q++) { o[at(q)] = t / w; t += s[at(q + R + 1)] - s[at(q - R)]; } } s = o; } return s; }

// --- Dessins géométriques et végétaux ---
const etoile = (g, x, y, R, r, n = 8, d = 0) => { g.beginPath(); for (let i = 0; i < 2 * n; i++) { const a = d + (i / (2 * n)) * TAU, q = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const petale = (g, x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3, -w, l * 0.75, -w, l, 0); g.bezierCurveTo(l * 0.75, w, l * 0.3, w, 0, 0); g.closePath(); g.restore(); };
const palmette = (g, x, y, a, l) => { for (const [d, k] of [[0, 1], [0.55, 0.8], [-0.55, 0.8], [1.15, 0.55], [-1.15, 0.55]]) { petale(g, x, y, a + d, l * k, l * 0.17); g.fill(); } };
const partout = (f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy); };

export const RECETTES = {
  // Marbre blanc veiné de gris, réchauffé par l'huile et les mains
  async marbre() { const m = await marbrePhoto('Marble012'); return peindre((u, v, i) => { const [c, h, r] = m(i), l = (c[0] + c[1] + c[2]) / 3, k = lisse(0.42, 0.78, l), t = nuage(u, v, 3, 3, 5); return [fois(mel([0.44, 0.44, 0.43], [0.9, 0.87, 0.8], k), 0.9 + 0.16 * t), h, 0.2 + 0.3 * r + 0.1 * t]; }, 3); },
  // Cipolin : lits verts et blancs qui ondulent, à partir du travertin
  async cipolin() { const m = await marbrePhoto('Travertine009'); return peindre((u, v) => { const o = (nuage(u, v, 3, 2, 11) - 0.5) * 0.12, X = Math.floor(u * N), Y = ((Math.floor((v + o) * N) % N) + N) % N, [c, h] = m(Y * N + X), l = lisse(0.66, 0.9, (c[0] + c[1] + c[2]) / 3), w = nuage(u, v + o, 2, 14, 23, 4), k = borne(l * 0.62 + (w - 0.42) * 1.1); return [mel(mel([0.27, 0.32, 0.27], [0.5, 0.53, 0.45], lisse(0, 0.5, k)), [0.8, 0.81, 0.71], lisse(0.45, 1, k)), h * 0.5 + 0.3 * k, 0.4 + 0.16 * (1 - k)]; }, 4); },
  granit: () => peindre((u, v) => { const a = nuage(u, v, 170, 170, 3, 2), [d1, d2, n1] = cellules(u, v, 120, 7, 1), g = nuage(u, v, 5, 5, 2, 3), q = hache(n1, 3, 5), jeu = 0.9 + 0.2 * hache(n1, 5, 8); let k = q < 0.42 ? [0.6, 0.585, 0.56] : q < 0.72 ? [0.52, 0.515, 0.51] : q < 0.88 ? [0.62, 0.53, 0.48] : [0.36, 0.36, 0.37]; k = mel(fois(k, jeu), [0.52, 0.51, 0.5], 1 - lisse(0.02, 0.2, d2 - d1) * 0.85); k = mel(k, [0.33, 0.33, 0.34], lisse(0.64, 0.76, a) * 0.6); return [fois(k, 0.88 + 0.24 * g), 0.5 + (a - 0.5) * 0.3, 0.42 + 0.16 * a]; }, 2.5),
  breche: () => { const P = [0xb58a7c, 0xc09a8a, 0xcdb8a6, 0xa67a6e, 0x988580, 0xc6a593, 0xb39479, 0xd3c4b4].map(rvb); return peindre((u, v) => { const du = (nuage(u, v, 6, 6, 41, 4) - 0.5) * 0.09, dv = (nuage(u, v, 6, 6, 47, 4) - 0.5) * 0.09, [a, b, c] = cellules(u + du, v + dv, 8, 5, 1), [p, q, d] = cellules(u + dv, v + du, 27, 8, 1), t = nuage(u, v, 9, 9, 3, 5); const e = b - a, gros = lisse(0.03, 0.22, e + 0.12 * (t - 0.5)) * (hache(c, 1, 2) > 0.4 ? 0.92 : 0), petit = lisse(0.1, 0.2, q - p); let k = mel([0.47, 0.3, 0.26], P[d % 8], petit * 0.7); k = mel(k, fois(P[Math.floor(hache(c, 3, 4) * 8)], 0.9 + 0.22 * t), gros); const veine = lisse(0.035, 0.0, Math.abs(nuage(u, v, 4, 4, 77, 5) - 0.5)); return [mel(k, [0.86, 0.8, 0.72], veine * 0.6), 0.5 + 0.2 * gros, 0.3 + 0.14 * (1 - gros) + 0.08 * t]; }, 2.5); },
  async sombre() { const m = await marbrePhoto('Marble016'); return peindre((u, v, i) => { const [c, h, r] = m(i), t = nuage(u, v, 3, 3, 9), l = lisse(0.12, 0.6, c[1]); return [mel(mel([0.2, 0.25, 0.22], [0.31, 0.35, 0.3], t), [0.72, 0.75, 0.66], l), h, 0.2 + 0.4 * r]; }, 3); },
  async travertin() { const m = await marbrePhoto('Travertine009'); return peindre((u, v, i) => { const [c, h, r] = m(i), t = nuage(u, v, 3, 3, 19); return [mel(fois(c, 0.86), [0.62, 0.52, 0.4], 0.35 * t), h, 0.35 + 0.35 * r]; }, 6); },
  // Chaux ancienne : couches passées à la brosse, faïençage, écailles qui montrent la couche d'avant
  chaux: () => peindre((u, v) => {
    const g = nuage(u, v, 3, 3, 1, 6), brosse = nuage(u + 0.03 * g, v, 6, 46, 4, 4), brosse2 = nuage(u, v + 0.03 * g, 38, 7, 6, 4), w = lisse(0.4, 0.6, nuage(u, v, 4, 4, 8, 3)), trait = brosse * w + brosse2 * (1 - w), fin = nuage(u, v, 64, 64, 12, 3);
    const du = (nuage(u, v, 12, 12, 51, 3) - 0.5) * 0.05, dv = (nuage(u, v, 12, 12, 57, 3) - 0.5) * 0.05, [a, b] = cellules(u + du, v + dv, 7, 21), fente = lisse(0.013, 0.002, b - a) * lisse(0.58, 0.72, nuage(u, v, 3, 3, 33, 3)), e0 = nuage(u, v, 7, 7, 61, 6), ecaille = lisse(0.72, 0.735, e0), bord = lisse(0.695, 0.72, e0) * (1 - ecaille);
    let k = mel([0.8, 0.74, 0.63], [0.9, 0.86, 0.77], lisse(0.32, 0.68, g)); k = fois(k, 0.93 + 0.13 * trait + 0.05 * (fin - 0.5)); k = mel(k, [0.78, 0.71, 0.6], ecaille * 0.3); k = mel(k, [0.6, 0.53, 0.44], fente * 0.45); return [fois(k, 1 + 0.03 * bord), 0.45 + 0.3 * (trait - 0.5) + 0.12 * (g - 0.5) + 0.07 * (fin - 0.5) + 0.03 * bord - 0.05 * ecaille - 0.12 * fente, 0.84 + 0.1 * ecaille - 0.08 * (trait - 0.5)];
  }, 9),
  // Natte de jonc : brins de sept millimètres passés dessus-dessous, en chevrons
  jonc: () => { const L = 128, C = 32; return peindre((u, v) => {
    const y = v * L, j = Math.floor(y), dans = y - j - 0.5, x = u * C, i = Math.floor(x), t = x - i, dessus = ((j >> 1) + i) % 2 === 0, brin = hache(j, 0, 3), long = bruit(u, v, 9, L, 5), rond = Math.sqrt(borne(1 - 4 * dans * dans)), arc = Math.sin(t * Math.PI);
    const h = dessus ? 0.5 + 0.5 * rond * (0.55 + 0.45 * arc) : 0.18 + 0.32 * rond * (1 - 0.7 * arc), fibre = bruit(u, v, 24, 1024, 8); let k = mel([0.7, 0.57, 0.36], [0.88, 0.78, 0.55], borne(0.25 + 0.6 * brin + 0.5 * (long - 0.5))); k = mel(k, [0.5, 0.5, 0.29], brin > 0.86 ? 0.5 : 0); return [fois(k, (0.68 + 0.38 * h) * (0.88 + 0.24 * fibre)), h, 0.6 + 0.2 * (1 - rond)];
  }, 5); },
  bois: () => peindre((u, v) => { const o = nuage(u, v, 2, 3, 3, 4), veine = Math.sin((v * 17 + o * 1.7) * TAU) * 0.5 + 0.5, fil = nuage(u, v, 5, 190, 9, 3), pore = lisse(0.66, 0.8, bruit(u, v, 26, 420, 12)), fente = lisse(0.02, 0, Math.abs(nuage(u, v, 2, 26, 27, 3) - 0.5)) * lisse(0.52, 0.62, nuage(u, v, 4, 6, 31, 2)); let k = mel([0.33, 0.21, 0.13], [0.55, 0.38, 0.24], borne(0.1 + 0.26 * veine ** 1.4 + 0.62 * (fil - 0.25))); k = mel(k, [0.16, 0.1, 0.07], borne(pore * 0.5 + fente * 0.85)); return [k, 0.5 + 0.22 * (fil - 0.5) + 0.04 * veine - 0.12 * pore - 0.45 * fente, 0.62 + 0.16 * (1 - fil)]; }, 6),
  // Plafond peint : étoiles à huit branches et rinceaux, mangés par la fumée et le temps [P]
  async peint() {
    const g = toile(), b = await RECETTES.bois(), T = N / 2, V = '#33524c', R = '#7d3527', O = '#b98f4a', I = '#d8c9a4', S = '#231a14'; g.fillStyle = R; g.fillRect(0, 0, N, N);
    partout((dx, dy) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = dx + (i + 0.5) * T, y = dy + (j + 0.5) * T; g.fillStyle = V; etoile(g, x, y, T * 0.47, T * 0.36); g.fill(); g.lineWidth = 15; g.strokeStyle = I; g.stroke(); g.lineWidth = 5; g.strokeStyle = S; g.stroke(); etoile(g, x, y, T * 0.36, T * 0.275); g.fillStyle = (i + j) % 2 ? S : '#5d2a20'; g.fill(); g.lineWidth = 7; g.strokeStyle = O; g.stroke();
      for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? O : I; petale(g, x, y, (k / 8) * TAU, T * 0.25, T * 0.05); g.fill(); } g.beginPath(); g.arc(x, y, T * 0.045, 0, TAU); g.fillStyle = R; g.fill();
      const X = x + T / 2, Y = y + T / 2; g.fillStyle = O; for (let k = 0; k < 4; k++) palmette(g, X, Y, (k / 4) * TAU, T * 0.17); g.beginPath(); g.arc(X, Y, T * 0.05, 0, TAU); g.fillStyle = I; g.fill();
    } });
    const d = g.getImageData(0, 0, N, N).data; return peindre((u, v, i) => { const use = lisse(0.5, 0.63, nuage(u, v, 5, 9, 71, 6)) * 0.9, joint = Math.abs(((v * 4) % 1) - 0.5) > 0.488 ? 1 : 0, w = [b.c[3 * i], b.c[3 * i + 1], b.c[3 * i + 2]], p = [d[4 * i] / 255, d[4 * i + 1] / 255, d[4 * i + 2] / 255], t = 0.8 + 0.3 * nuage(u, v, 4, 4, 15); return [fois(mel(fois(p, t), w, use), 1 - 0.75 * joint), b.h[i] + 0.12 * (1 - use) - 0.6 * joint, 0.6 + 0.15 * use]; }, 5);
  },
  // Stuc fouillé : entrelacs à huit, feuilles dans les creux
  stuc() {
    const g = toile(), T = N / 2; g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    partout((dx, dy) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = dx + (i + 0.5) * T, y = dy + (j + 0.5) * T; g.fillStyle = '#8c8c8c'; for (let k = 0; k < 8; k++) palmette(g, x + Math.cos((k / 8) * TAU + 0.39) * T * 0.1, y + Math.sin((k / 8) * TAU + 0.39) * T * 0.1, (k / 8) * TAU + 0.39, T * 0.19); for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let k = 0; k < 4; k++) palmette(g, x + (a - 0.5) * T, y + (c - 0.5) * T, (k + 0.5) / 4 * TAU, T * 0.2);
      for (const [w, c] of [[34, '#000'], [24, '#fff'], [5, '#a8a8a8']]) { g.lineWidth = w; g.strokeStyle = c; for (const d of [0, TAU / 8]) { g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(x + Math.cos(d + k * TAU / 4 + TAU / 8) * T * 0.45, y + Math.sin(d + k * TAU / 4 + TAU / 8) * T * 0.45); g.closePath(); g.stroke(); } g.beginPath(); g.arc(x, y, T * 0.085, 0, TAU); g.stroke(); }
    } });
    const fond = toile(); fond.fillStyle = '#000'; fond.fillRect(0, 0, N, N); fond.fillStyle = '#666'; fond.strokeStyle = '#585858'; fond.lineWidth = 7; partout((dx, dy) => { for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const x = dx + (i + 0.5) * N / 10, y = dy + (j + 0.5) * N / 10, a = ((i * 3 + j * 5) % 8) / 8 * TAU; palmette(fond, x, y, a, 58); fond.beginPath(); fond.arc(x, y, 38, a + 0.6, a + 4.4); fond.stroke(); } }); const bas = gris(fond), haut = gris(g), h = flou(haut.map((q, i) => Math.max(q, bas[i])), 3); return peindre((u, v, i) => { const t = nuage(u, v, 6, 6, 5, 5), casse = lisse(0.68, 0.74, t), z = h[i] * (1 - 0.6 * casse); return [fois(mel([0.74, 0.65, 0.53], [0.9, 0.85, 0.75], lisse(0, 0.55, z)), 0.86 + 0.25 * t), z + 0.05 * bruit(u, v, 200, 200, 3), 0.86]; }, 22);
  },
  // Panneaux de la chaire : seize caissons, aucun pareil
  async panneau() {
    const g = toile(), b = await RECETTES.bois(), T = N / 4; g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, N, N);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * T, y = (j + 0.5) * T, m = (i * 5 + j * 3) % 8, q = T * 0.38; g.fillStyle = '#707070'; g.fillRect(x - q, y - q, 2 * q, 2 * q); g.fillStyle = '#303030'; g.fillRect(x - q * 0.86, y - q * 0.86, q * 1.72, q * 1.72); g.save(); g.beginPath(); g.rect(x - q * 0.84, y - q * 0.84, q * 1.68, q * 1.68); g.clip(); g.strokeStyle = '#d0d0d0'; g.fillStyle = '#b0b0b0'; g.lineWidth = 9;
      if (m === 0) { for (const d of [0, TAU / 8]) { g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(x + Math.cos(d + k * TAU / 4) * q * 0.8, y + Math.sin(d + k * TAU / 4) * q * 0.8); g.closePath(); g.stroke(); } palmette(g, x, y, 0, q * 0.3); palmette(g, x, y, Math.PI, q * 0.3); }
      else if (m === 1) { for (let a = -4; a < 5; a++) { g.beginPath(); g.moveTo(x + a * q * 0.32 - q, y - q); g.lineTo(x + a * q * 0.32 + q, y + q); g.moveTo(x + a * q * 0.32 + q, y - q); g.lineTo(x + a * q * 0.32 - q, y + q); g.stroke(); } }
      else if (m === 2) { for (let k = 0; k < 8; k++) { petale(g, x, y, (k / 8) * TAU, q * 0.8, q * 0.14); g.fill(); } etoile(g, x, y, q * 0.3, q * 0.2); g.fill(); }
      else if (m === 3) { g.beginPath(); g.moveTo(x, y + q); g.bezierCurveTo(x - q, y + q * 0.3, x + q, y - q * 0.3, x, y - q); g.stroke(); for (const [a, c, d] of [[-0.25, 0.4, 2.6], [0.3, 0.1, 0.4], [0.2, -0.3, -0.5], [-0.3, -0.05, 3.5], [0, -0.55, -1.57]]) palmette(g, x + a * q, y + c * q, d, q * 0.42); }
      else if (m === 4) { for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) { etoile(g, x + (a - 1) * q * 0.56, y + (c - 1) * q * 0.56, q * 0.27, q * 0.17); g.stroke(); } }
      else if (m === 5) { for (const R of [0.75, 0.5, 0.25]) { g.beginPath(); g.arc(x, y, q * R, 0, TAU); g.stroke(); } for (let k = 0; k < 12; k++) { petale(g, x, y, (k / 12) * TAU, q * 0.74, q * 0.07); g.fill(); } }
      else if (m === 6) { for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) { g.beginPath(); g.arc(x + (a - 1.5) * q * 0.42, y + (c - 1.5) * q * 0.42, q * 0.3, 0, TAU); g.stroke(); } }
      else { for (let k = 0; k < 4; k++) palmette(g, x, y, (k / 4) * TAU + TAU / 8, q * 0.85); g.strokeRect(x - q * 0.62, y - q * 0.62, q * 1.24, q * 1.24); } g.restore();
    }
    const h = flou(gris(g), 2); return peindre((u, v, i) => { const p = lisse(0.45, 0.75, h[i]) * nuage(u, v, 5, 5, 3); return [fois([b.c[3 * i], b.c[3 * i + 1], b.c[3 * i + 2]], 0.42 + 0.8 * h[i] + 0.25 * p), h[i] + 0.12 * b.h[i], 0.62 - 0.22 * p]; }, 16);
  },
  // Tapis de laine tissé à plat : bandes, losanges, couleurs de garance, d'indigo et de noix [P]
  tapis() {
    const P = [0x7a2f26, 0x2c3a4c, 0xc7b48e, 0x9a6a34, 0x4d2a22, 0x5a5f46].map(rvb), B = [[0, 0.1, 4, 0, 2], [0.1, 0.15, 2, 1, 0], [0.15, 0.35, 0, 1, 2], [0.35, 0.4, 3, 4, 0], [0.4, 0.6, 1, 0, 3], [0.6, 0.65, 2, 4, 1], [0.65, 0.85, 0, 5, 2], [0.85, 0.9, 3, 1, 0], [0.9, 1, 4, 0, 2]];
    return peindre((u, v) => { const L = 256, j = Math.floor(v * L), V = j / L, U = Math.floor(u * 200) / 200, b = B.find((q) => V < q[1]) ?? B[8], t = (V - b[0]) / (b[1] - b[0]), n = b[1] - b[0] > 0.12 ? 5 : 12, d = Math.abs((((U * n) % 1) + 1) % 1 - 0.5) * 2 + Math.abs(t - 0.5) * 2; const c = d < 0.35 ? b[4] : d < 0.62 ? b[3] : d < 0.76 ? 2 : b[2], fil = Math.abs(Math.sin(v * L * Math.PI)), chaine = Math.abs(Math.sin(u * 128 * Math.PI + (j % 2) * 1.57)), use = lisse(0.52, 0.72, nuage(u, v, 5, 5, 7, 5)), ab = hache(j, Math.floor(u * 6), 5); return [mel(fois(P[c], (0.72 + 0.3 * fil * (0.6 + 0.4 * chaine)) * (0.85 + 0.3 * ab)), [0.6, 0.52, 0.42], use * 0.38), 0.35 + 0.45 * fil * (0.5 + 0.5 * chaine) - 0.2 * use, 0.95]; }, 4);
  },
  // Dallage de marbres remployés, inégaux, joints sales
  async dalles() {
    const M = [await RECETTES.marbre(), await RECETTES.travertin(), await RECETTES.granit()], Y = [0, 0.19, 0.36, 0.58, 0.77, 1];
    return peindre((u, v) => { const o = (nuage(u, v, 20, 20, 3, 2) - 0.5) * 0.006; let j = 0; while (j < 4 && v + o >= Y[j + 1]) j++; const n = 3 + ((j * 7) % 3), x = ((u + o + j * 0.137) % 1 + 1) % 1 * n, i = Math.floor(x), bx = Math.min(x - i, 1 - x + i) / n, by = Math.min(v + o - Y[j], Y[j + 1] - v - o), e = Math.min(bx, by), d = hache(i % n, j, 9), q = M[d < 0.55 ? 0 : d < 0.88 ? 1 : 2], s = Math.floor(d * 971), I = ((Math.floor(v * N) + s) % N) * N + ((Math.floor(u * N) + s * 3) % N), joint = lisse(0.0045, 0.002, e), use = nuage(u, v, 4, 4, 6, 4); return [mel(fois([q.c[3 * I], q.c[3 * I + 1], q.c[3 * I + 2]], (0.72 + 0.3 * hache(i % n, j, 4)) * (0.8 + 0.3 * use)), [0.24, 0.2, 0.16], joint), 0.6 + 0.12 * hache(i % n, j, 14) - 0.5 * joint + 0.1 * lisse(0, 0.02, e), 0.34 + 0.2 * use + 0.4 * joint]; }, 7);
  },
};
export const ORDRE = ['marbre', 'cipolin', 'granit', 'breche', 'sombre', 'travertin', 'chaux', 'jonc', 'bois', 'peint', 'stuc', 'panneau', 'tapis', 'dalles'];

/** Range une matière : 1024 x 1536. En haut la couleur ; dessous, en demi-taille : relief x (rouge), relief y (vert), rugosité (bleu) ; puis occlusion. */
export function ranger({ c, h, r, creux }) {
  const im = new ImageData(N, N * 1.5), d = im.data, at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)], f1 = flou(h, 6), f2 = flou(h, 22); d.fill(255);
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) d[4 * i + k] = borne(c[3 * i + k]) * 255;
  for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) { const nx = (at(x - 1, y) - at(x + 2, y)) * creux / 3, ny = (at(x, y + 2) - at(x, y - 1)) * creux / 3, l = Math.hypot(nx, ny, 1), i = y * N + x, o = ((N + y / 2) * N + x / 2) * 4, q = o + N * 2, ao = borne(1 - Math.max(0, f1[i] - h[i]) * creux * 0.12 - Math.max(0, f2[i] - h[i]) * creux * 0.05, 0.15); d[o] = (nx / l * 0.5 + 0.5) * 255; d[o + 1] = (ny / l * 0.5 + 0.5) * 255; d[o + 2] = borne(r[i], 0.05) * 255; d[q] = d[q + 1] = d[q + 2] = ao * 255; }
  return im;
}
