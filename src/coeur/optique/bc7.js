/**
 * Compression d'images pour la carte graphique (BC7, mode 6) : quatre fois moins de mémoire, quatre voies, sans liseré ni bandes.
 * Calcul pur, sans Three.js : sert dans un fil séparé (comprimer_fil.js) et dans les essais hors navigateur.
 *
 *   comprimer(points, l, h)              → Uint8Array, 16 octets par carré de 4 × 4 ; l et h multiples de 4, ou 1 et 2 (complétés)
 *   reduire(points, l, h, srgb)          → l'image moitié plus petite ; `srgb` : moyenne en lumière réelle, comme la carte graphique
 *   etages(points, l, h, srgb)           → [{ data, width, height }] comprimés, de la pleine taille à un point
 */
const POIDS = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64];
const P = new Float32Array(64), M = new Float32Array(4), A = new Float32Array(4), V = new Float32Array(4), C = new Float32Array(16), E = new Float32Array(8);
const Q = new Uint8Array(8), pb = new Uint8Array(2), rangs = new Uint8Array(16), essai = new Uint8Array(16), meilleurs = new Uint8Array(16), bornes = new Uint8Array(8);

/** Arrondit les deux bouts sur 7 bits et un bit commun, celui qui trompe le moins. Remplit Q, pb et bornes. */
function arrondir() {
  for (let e = 0; e < 2; e++) {
    let pire = Infinity;
    for (let p = 0; p < 2; p++) {
      let s = 0; for (let k = 0; k < 4; k++) { const v = E[4 * e + k], q = Math.max(0, Math.min(127, Math.round((v - p) / 2))), d = q * 2 + p - v; s += d * d; }
      if (s < pire) { pire = s; pb[e] = p; }
    }
    for (let k = 0; k < 4; k++) { const q = Math.max(0, Math.min(127, Math.round((E[4 * e + k] - pb[e]) / 2))); Q[4 * e + k] = q; bornes[4 * e + k] = q * 2 + pb[e]; }
  }
}
/** Donne à chaque point la nuance la plus proche entre les deux bouts ; renvoie l'erreur totale. */
function choisir(sortie) {
  const a = bornes, x = a[4] - a[0], y = a[5] - a[1], z = a[6] - a[2], w = a[7] - a[3], n = x * x + y * y + z * z + w * w; let erreur = 0;
  for (let i = 0; i < 16; i++) {
    const o = 4 * i, t = n ? ((P[o] - a[0]) * x + (P[o + 1] - a[1]) * y + (P[o + 2] - a[2]) * z + (P[o + 3] - a[3]) * w) / n : 0, r = t <= 0 ? 0 : t >= 1 ? 15 : Math.round(t * 15), k = POIDS[r];
    sortie[i] = r; for (let c = 0; c < 4; c++) { const d = ((64 - k) * a[c] + k * a[4 + c] + 32 >> 6) - P[o + c]; erreur += d * d; }
  }
  return erreur;
}
/** Meilleurs bouts pour les nuances déjà choisies (moindres carrés). Faux si toutes sont pareilles. */
function ajuster(r) {
  let a = 0, b = 0, c = 0; A.fill(0); V.fill(0);
  for (let i = 0; i < 16; i++) { const t = POIDS[r[i]] / 64, u = 1 - t; a += u * u; b += u * t; c += t * t; for (let k = 0; k < 4; k++) { A[k] += u * P[4 * i + k]; V[k] += t * P[4 * i + k]; } }
  const d = a * c - b * b; if (Math.abs(d) < 1e-6) return false;
  for (let k = 0; k < 4; k++) { E[k] = Math.max(0, Math.min(255, (c * A[k] - b * V[k]) / d)); E[4 + k] = Math.max(0, Math.min(255, (a * V[k] - b * A[k]) / d)); }
  return true;
}

function carre(sortie, o) {
  M.fill(0); for (let i = 0; i < 64; i++) M[i & 3] += P[i] / 16;
  C.fill(0); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) for (let k = j; k < 4; k++) C[4 * j + k] += (P[4 * i + j] - M[j]) * (P[4 * i + k] - M[k]);
  for (let j = 1; j < 4; j++) for (let k = 0; k < j; k++) C[4 * j + k] = C[4 * k + j];
  // Direction où les couleurs varient le plus : on part de la voie la plus agitée
  let f = 0; for (let k = 1; k < 4; k++) if (C[5 * k] > C[5 * f]) f = k;
  for (let k = 0; k < 4; k++) V[k] = C[4 * f + k];
  for (let t = 0; t < 6; t++) { let n = 0; for (let j = 0; j < 4; j++) { A[j] = C[4 * j] * V[0] + C[4 * j + 1] * V[1] + C[4 * j + 2] * V[2] + C[4 * j + 3] * V[3]; n = Math.max(n, Math.abs(A[j])); } if (!n) break; for (let j = 0; j < 4; j++) V[j] = A[j] / n; }
  const n = V[0] * V[0] + V[1] * V[1] + V[2] * V[2] + V[3] * V[3]; let bas = 0, haut = 0;
  if (n > 1e-9) { bas = Infinity; haut = -Infinity; for (let i = 0; i < 16; i++) { const t = ((P[4 * i] - M[0]) * V[0] + (P[4 * i + 1] - M[1]) * V[1] + (P[4 * i + 2] - M[2]) * V[2] + (P[4 * i + 3] - M[3]) * V[3]) / n; if (t < bas) bas = t; if (t > haut) haut = t; } }
  for (let k = 0; k < 4; k++) { E[k] = Math.max(0, Math.min(255, M[k] + V[k] * bas)); E[4 + k] = Math.max(0, Math.min(255, M[k] + V[k] * haut)); }
  arrondir(); let erreur = choisir(rangs), q0, p0, p1; meilleurs.set(rangs); const garde = Q.slice(); p0 = pb[0]; p1 = pb[1];
  for (let t = 0; t < 2 && erreur > 0; t++) {
    if (!ajuster(meilleurs)) break; arrondir(); const e = choisir(essai); if (e >= erreur) break;
    erreur = e; meilleurs.set(essai); garde.set(Q); p0 = pb[0]; p1 = pb[1];
  }
  // Le premier point doit tenir sur trois bits : au besoin, on échange les deux bouts
  if (meilleurs[0] > 7) { for (let k = 0; k < 4; k++) { q0 = garde[k]; garde[k] = garde[4 + k]; garde[4 + k] = q0; } q0 = p0; p0 = p1; p1 = q0; for (let i = 0; i < 16; i++) meilleurs[i] = 15 - meilleurs[i]; }
  let bit = 0; const ecrire = (v, nb) => { for (let i = 0; i < nb; i++, bit++) if (v >> i & 1) sortie[o + (bit >> 3)] |= 1 << (bit & 7); };
  ecrire(64, 7); for (let k = 0; k < 4; k++) { ecrire(garde[k], 7); ecrire(garde[4 + k], 7); } ecrire(p0, 1); ecrire(p1, 1); ecrire(meilleurs[0], 3); for (let i = 1; i < 16; i++) ecrire(meilleurs[i], 4);
}

export function comprimer(d, l, h) {
  const L = Math.ceil(l / 4), H = Math.ceil(h / 4), s = new Uint8Array(L * H * 16);
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const o = (Math.min(h - 1, 4 * y + j) * l + Math.min(l - 1, 4 * x + i)) * 4, q = (4 * j + i) * 4; P[q] = d[o]; P[q + 1] = d[o + 1]; P[q + 2] = d[o + 2]; P[q + 3] = d[o + 3]; }
    carre(s, (y * L + x) * 16);
  }
  return s;
}

const CLAIR = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; CLAIR[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }
const SOMBRE = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) { const v = i / 4096; SOMBRE[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); }
export function reduire(d, l, h, srgb) {
  const L = Math.max(1, l >> 1), H = Math.max(1, h >> 1), s = new Uint8Array(L * H * 4), dx = l > 1 ? 4 : 0, dy = h > 1 ? 4 * l : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    const a = ((h > 1 ? 2 * y : 0) * l + (l > 1 ? 2 * x : 0)) * 4, o = (y * L + x) * 4;
    for (let k = 0; k < 4; k++) { const p = d[a + k], q = d[a + dx + k], r = d[a + dy + k], t = d[a + dx + dy + k]; s[o + k] = srgb && k < 3 ? SOMBRE[Math.round((CLAIR[p] + CLAIR[q] + CLAIR[r] + CLAIR[t]) * 1024)] : (p + q + r + t + 2) >> 2; }
  }
  return s;
}
export function etages(d, l, h, srgb) {
  const e = []; for (;;) { e.push({ data: comprimer(d, l, h), width: l, height: h }); if (l === 1 && h === 1) return e; d = reduire(d, l, h, srgb); l = Math.max(1, l >> 1); h = Math.max(1, h >> 1); }
}
