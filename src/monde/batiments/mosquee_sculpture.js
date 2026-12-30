// Pierres sculptées de la Zitouna : chaque pièce est une surface R(tour, hauteur) autour de son axe, en rayons de fût.
// Lu deux fois : par outils/fabriquer_mosquee.mjs, qui en cuit le relief fin, et par le jeu, qui en tire les volumes.
// [H] colonnes et chapiteaux antiques remployés, tous différents ; [P] leur dessin exact.
const TAU = Math.PI * 2, borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hache = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Bruit qui se referme après un tour : a de 0 à 1, p cases par tour, y libre. */
function bruit(a, y, p, s) { const x = a * p, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), m = (k) => ((k % p) + p) % p, q = hache(m(i), j, s), r = hache(m(i + 1), j, s), t = hache(m(i), j + 1, s), w = hache(m(i + 1), j + 1, s); return q + (r - q) * f + (t - q) * g + (q - r - t + w) * f * g; }
/** Écart signé, en tours, au plus proche des n rayons régulièrement placés (décalés de d). */
const ecart = (a, n, d = 0) => { const x = a * n - d; return (x - Math.round(x)) / n; };
/** Éclats : ce que la pierre a perdu. */
const eclats = (a, v, s, seuil = 0.7, force = 0.5) => Math.max(0, bruit(a, v * 5, 7, s) * 0.65 + bruit(a, v * 13, 19, s + 3) * 0.35 - seuil) * force * 0.55;

/** Feuille d'acanthe : da en tours depuis sa nervure, w demi-largeur en tours, de v0 à v1 ; `sortie` : combien la pointe se courbe. */
function feuille(da, v, w, v0, v1, sortie, lobes = 4) {
  const t = (v - v0) / (v1 - v0); if (t < 0 || t > 1) return 0;
  const l = w * Math.sqrt(Math.max(0, 1 - t ** 4)) * (0.84 + 0.16 * Math.abs(Math.cos(t * lobes * Math.PI))), u = Math.abs(da) / Math.max(l, 1e-5); if (u >= 1) return 0;
  const galbe = 0.1 + sortie * t ** 3, nerf = 0.045 * Math.exp(-u * u * 60), cannelure = 0.028 * Math.cos((u * 1.5 - t * lobes) * TAU) * lisse(0.05, 0.3, u);
  return (galbe + nerf + cannelure) * (0.35 + 0.65 * lisse(1, 0.72, u)) * lisse(1.02, 0.94, t);
}
/** Volute d'angle : bosse enroulée. dx, dy en rayons de fût. */
function volute(dx, dy, r, h) { const d = Math.hypot(dx, dy) / r; if (d >= 1) return 0; return h * Math.sqrt(1 - d * d * 0.8) * lisse(1, 0.86, d) + 0.05 * Math.cos(d * 2.6 * TAU - Math.atan2(dy, Math.abs(dx))) * lisse(1, 0.7, d); }
/** Contour carré à flancs creusés, coins abattus. */
function carre(a, demi, creux, coin) { const t = a * TAU, m = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))), d = 1 - Math.abs(ecart(a, 4)) * 8; return Math.min(coin, (demi / m) * (1 - creux * lisse(0, 1, d))); }
const cavet = (v) => 0.94 + 0.1 * v + 0.26 * v ** 4;

/** nom : { h : hauteur nominale en rayons ; f(a, v) : rayon } */
export const PIECES = {
  corinthien: { h: 2.5, f(a, v) {
    let R = cavet(v); R = Math.max(R, cavet(v) + feuille(ecart(a, 8), v, 0.061, 0.0, 0.42, 0.3), cavet(v) + feuille(ecart(a, 8, 0.5), v, 0.056, 0.02, 0.68, 0.34) * (v > 0.12 ? 1 : 0));
    const d = ecart(a, 4, 0.5), c = ecart(a, 4); if (v > 0.55 && v < 0.93) R = Math.max(R, cavet(v) + 0.12 * lisse(0.012, 0.006, Math.abs(Math.abs(d) - 0.075 * lisse(0.95, 0.6, v))), cavet(v) + 0.14 + volute(d * TAU * 1.4, (v - 0.77) * 2.5, 0.33, 0.36) - (volute(d * TAU * 1.4, (v - 0.77) * 2.5, 0.33, 0.36) > 0 ? 0 : 0.14), cavet(v) + volute(c * TAU * 1.2, (v - 0.8) * 2.5, 0.17, 0.16));
    if (v > 0.87) R = carre(a, 1.42, 0.13, 1.74) + 0.03 * lisse(0.93, 0.95, v) + 0.12 * lisse(0.035, 0.015, Math.abs(c)); return R - eclats(a, v, 11, 0.62, 0.7); } },
  composite: { h: 2.3, f(a, v) {
    const b = 0.95 + 0.14 * v; let R = Math.max(b, b + feuille(ecart(a, 8), v, 0.06, 0, 0.5, 0.36, 5), v > 0.05 ? b + feuille(ecart(a, 8, 0.5), v, 0.035, 0, 0.44, 0.1, 3) : 0);
    if (v > 0.52 && v < 0.6) R = Math.max(R, 1.14 + 0.05 * Math.sqrt(borne(1 - ((v - 0.56) / 0.035) ** 2)) * (0.5 + 0.5 * Math.abs(Math.cos(a * 24 * Math.PI)))); if (v >= 0.6 && v < 0.78) { const e = ecart(a, 16) * 16, o = Math.hypot(e * 1.5, (v - 0.7) * 11); R = Math.max(R, 1.12 + 0.14 * lisse(0.6, 0.78, v) + 0.09 * lisse(0.78, 0.5, o) - 0.05 * lisse(0.12, 0.0, Math.abs(o - 0.85))); }
    const w = volute(ecart(a, 4, 0.5) * TAU * 1.5, (v - 0.72) * 2.3, 0.42, 0.44); if (w > 0) R = Math.max(R, 1.2 + w); if (v > 0.87) R = carre(a, 1.4, 0.1, 1.76); return R - eclats(a, v, 23, 0.64, 0.7); } },
  // Corbeille byzantine : dentelle de pierre fouillée au trépan
  corbeille: { h: 2.2, f(a, v) {
    const k = lisse(0, 0.9, v), fond = (1 - k) * 0.98 + k * carre(a, 1.36, 0, 1.68); if (v < 0.07) return 1.04 + 0.05 * Math.sin((v / 0.07) * Math.PI); if (v > 0.88) return carre(a, 1.42, 0, 1.78);
    const u = a * 16, w = v * 6.2, m = Math.floor(w), x = (((u + (m % 2) * 0.5) % 1) + 1) % 1 - 0.5, y = w - m - 0.5, o = Math.hypot(x, y), tresse = lisse(0.13, 0.05, Math.abs(o - 0.42)), fleur = lisse(0.3, 0.18, o * (1 + 0.4 * Math.cos(Math.atan2(y, x) * 5))), bande = Math.max(lisse(0.05, 0.03, Math.abs(ecart(a, 4, 0.5)) * 4), lisse(0.84, 0.86, v)); return fond - 0.15 + 0.17 * Math.max(tresse, fleur * 0.8, bande) - eclats(a, v, 37, 0.66, 0.8); } },
  // Chapiteau à feuilles lisses, tel que les ateliers d'Ifriqiya en taillaient encore
  lisse: { h: 2.2, f(a, v) {
    const b = 0.95 + 0.08 * v; let R = Math.max(b, b + feuille(ecart(a, 4), v, 0.115, 0, 0.62, 0.3, 0.01), b + feuille(ecart(a, 4, 0.5), v, 0.12, 0, 0.8, 0.5, 0.01)); if (v < 0.05) R = Math.max(R, 1.05); if (v > 0.66 && v < 0.85) R = Math.max(R, b + volute(ecart(a, 4, 0.5) * TAU * 1.5, (v - 0.76) * 2.2, 0.24, 0.5)); if (v > 0.84) R = carre(a, 1.36, 0.05, 1.72); return R - eclats(a, v, 5, 0.66, 0.6); } },
  // Simple coussin mouluré, sorti d'un bâtiment sans prétention
  coussin: { h: 1.7, f(a, v) {
    let R = 0.96; if (v < 0.12) R = 0.97 + 0.09 * Math.sin((v / 0.12) * Math.PI); else if (v < 0.3) R = 0.95; else if (v < 0.38) R = 1.06; else if (v < 0.72) R = 1.04 + 0.36 * Math.sin(((v - 0.38) / 0.34) * 1.45); else R = carre(a, 1.36, 0, 1.76); return R - eclats(a, v, 71, 0.6, 0.8); } },
  // Fûts
  fut: { h: 13, f(a, v) { let R = 1 - 0.1 * v + 0.03 * Math.sin(v * Math.PI); if (v < 0.022) R += 0.07 * lisse(0.022, 0.008, v); if (v > 0.972) R = 0.92 + 0.08 * Math.sin(((v - 0.972) / 0.028) * Math.PI); return R + 0.012 * (bruit(a, v * 9, 5, 3) - 0.5) - eclats(a, v * 2.2, 13, 0.74, 0.55); } },
  fut_casse: { h: 13, f(a, v) { const c = 0.47 + 0.05 * Math.sin(a * TAU + 1) + 0.03 * bruit(a, 2, 9, 5), j = lisse(0.007, 0.002, Math.abs(v - c)); return PIECES.fut.f(a, v) - 0.06 * j - eclats(a, v * 3.1, 29, 0.6, 0.6) * lisse(0.45, 0.0, v) - eclats(a, v * 2.6, 43, 0.67, 0.7) * lisse(0.12, 0.02, Math.abs(v - c)); } },
  cannele: { h: 13, f(a, v) { const e = 1 - 0.1 * v + 0.03 * Math.sin(v * Math.PI), x = Math.abs(ecart(a, 20)) * 40, bout = lisse(0.025, 0.045, v) * lisse(0.965, 0.945, v), creux = 0.085 * Math.sqrt(borne(1 - (x / 0.84) ** 2)) * bout, plein = v < 0.34 ? 0.058 * Math.sqrt(borne(1 - (x / 0.62) ** 2)) * bout : 0, casse = lisse(0.55, 0.75, bruit(a, v * 22, 20, 7)) * 0.045 * lisse(0.6, 1, x); return e + (v > 0.975 ? 0.05 : 0) + (v < 0.02 ? 0.05 : 0) - creux + plein - casse - eclats(a, v * 2.4, 53, 0.7, 0.6); } },
  torse: { h: 13, f(a, v) { const b = (((a + v * 1.1) % 1) + 1) % 1, x = Math.abs(ecart(b, 14)) * 28, bout = lisse(0.03, 0.06, v) * lisse(0.96, 0.93, v); return 1 - 0.1 * v + (v > 0.975 || v < 0.02 ? 0.05 : 0) - 0.09 * Math.sqrt(borne(1 - (x / 0.86) ** 2)) * bout - eclats(a, v * 2.4, 59, 0.7, 0.6); } },
  // Bases
  attique: { h: 1.15, f(a, v) { let R; if (v < 0.34) R = carre(a, 1.36, 0, 1.78) + 0.02; else if (v < 0.58) R = 1.22 + 0.14 * Math.sqrt(borne(1 - ((v - 0.46) / 0.12) ** 2)); else if (v < 0.76) R = 1.2 - 0.1 * Math.sin(((v - 0.58) / 0.18) * Math.PI); else if (v < 0.94) R = 1.08 + 0.1 * Math.sqrt(borne(1 - ((v - 0.85) / 0.09) ** 2)); else R = 1.04; return R - eclats(a, v, 83, 0.52, 0.9) * lisse(1, 0.3, v); } },
  usee: { h: 1.0, f(a, v) { let R; if (v < 0.42) R = carre(a, 1.3, 0, 1.6) - 0.1 * lisse(0.25, 0.42, v); else R = 1.03 + 0.24 * Math.sqrt(borne(1 - ((v - 0.6) / 0.42) ** 2)); return R - 0.12 * bruit(a, v * 2, 5, 91) - eclats(a, v, 97, 0.45, 0.9); } },
};
export const NOMS_PIECES = Object.keys(PIECES);

/** Cuit le relief fin : normale (tour, hauteur) et occlusion, sur l x h points. Rend des octets RVBA. */
export function cuire(piece, l = 512, h = 256) {
  const R = new Float32Array(l * h), o = new Uint8ClampedArray(l * h * 4), at = (x, y) => R[borne(y, 0, h - 1) * l + ((x % l) + l) % l], px = TAU / l, py = piece.h / h; let moyen = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) moyen += R[y * l + x] = piece.f((x + 0.5) / l, (y + 0.5) / h); moyen /= l * h;
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    const r = at(x, y), nx = (at(x - 1, y) - at(x + 1, y)) / (2 * px * r), ny = (at(x, y - 1) - at(x, y + 1)) / (2 * py), n = Math.hypot(nx, ny, 1); let c = 0, w = 0;
    for (let k = 0; k < 12; k++) for (const d of [0.05, 0.12, 0.26]) { const t = (k / 12) * TAU, q = at(Math.round(x + Math.cos(t) * d / px), Math.round(y + Math.sin(t) * d / py)) - r; c += Math.max(0, Math.min(1, q / d)); w++; }
    const i = (y * l + x) * 4; o[i] = (nx / n * 0.5 + 0.5) * 255; o[i + 1] = (ny / n * 0.5 + 0.5) * 255; o[i + 2] = borne(1 - 1.5 * c / w, 0.12) * 255; o[i + 3] = 255;
  }
  return o;
}

/** Volume : nt tranches autour, nh en hauteur. Rayon 1, hauteur 1 ; la normale est celle du corps lisse, le relief cuit fait le reste. */
export function volume(piece, nt, nh, retrait = 0) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= nh; j++) for (let i = 0; i <= nt; i++) { const a = (i % nt) / nt, v = j / nh, R = piece.f(a, borne(v, 0.002, 0.998)) - retrait, t = a * TAU; P.push(Math.cos(t) * R, v, Math.sin(t) * R); N.push(Math.cos(t), 0, Math.sin(t)); U.push(i / nt, v); }
  const L = nt + 1; for (let j = 0; j < nh; j++) for (let i = 0; i < nt; i++) { const a = j * L + i, b = a + 1, c = a + L, d = c + 1; I.push(a, c, b, b, c, d); }
  const haut = P.length / 3; P.push(0, 1, 0); N.push(0, 1, 0); U.push(0.5, 1); for (let i = 0; i < nt; i++) I.push(haut, nh * L + i + 1, nh * L + i); return { P, N, U, I };
}
