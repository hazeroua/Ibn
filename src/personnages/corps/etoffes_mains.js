// La place que le burnous ou le voile laisse aux mains. Mesurée une fois sur l'étoffe cousue, lue à chaque image par squelette.js :
// une main au repos ou en marche ne va jamais plus loin que l'étoffe. Elle reste dessous, ou sort par l'ouverture.
import { PIECE } from './etoffes.js';

const TAU = Math.PI * 2, SECTEURS = 24, RANGS = 9, BAS = 0.66, PAS = 0.08;
/** Épaisseur d'une main et de sa manche ; et de combien la place s'élargit par case, en s'éloignant d'un bord. */
const MAIN = 0.074, OUVRIR = 0.04;

/** p : places, H : pièce de chaque sommet, index : facettes. Rend, par hauteur et par direction, le rayon permis. */
export function envelopper(p, H, index) {
  const R = new Float32Array(SECTEURS * RANGS).fill(9);
  for (let f = 0; f < index.length; f += 3) {
    const h = H[index[f]] & 15; if (h !== PIECE.burnous && h !== PIECE.voile) continue;
    const a = 3 * index[f], b = 3 * index[f + 1], c = 3 * index[f + 2]; if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < BAS || Math.min(p[a + 1], p[b + 1], p[c + 1]) > BAS + PAS * RANGS) continue;
    const n = Math.min(12, 1 + Math.ceil(Math.max(Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2])) / 0.03));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n, v = j / n, w = 1 - u - v, x = w * p[a] + u * p[b] + v * p[c], y = w * p[a + 1] + u * p[b + 1] + v * p[c + 1], z = w * p[a + 2] + u * p[b + 2] + v * p[c + 2], r = Math.round((y - BAS) / PAS); if (r < 0 || r >= RANGS) continue;
      const k = r * SECTEURS + (Math.round((Math.atan2(x, z) / TAU + 1) * SECTEURS) % SECTEURS), l = Math.max(0.1, Math.hypot(x, z) - MAIN); if (l < R[k]) R[k] = l;
    }
  }
  // Près d'un bord, la place s'ouvre peu à peu : la main n'y saute pas
  for (let t = 0; t < 12; t++) for (let r = 0; r < RANGS; r++) for (let s = 0; s < SECTEURS; s++) {
    const k = r * SECTEURS + s; let m = Math.min(R[r * SECTEURS + ((s + 1) % SECTEURS)], R[r * SECTEURS + ((s + SECTEURS - 1) % SECTEURS)]); if (r) m = Math.min(m, R[k - SECTEURS]); if (r < RANGS - 1) m = Math.min(m, R[k + SECTEURS]); if (R[k] > m + OUVRIR) R[k] = m + OUVRIR;
  }
  return R;
}

function lire(R, y, s) {
  const v = Math.min(RANGS - 1.001, Math.max(0, (y - BAS) / PAS)), r = Math.floor(v), q = Math.floor(s), t = v - r, u = s - q, a = q % SECTEURS, b = (q + 1) % SECTEURS;
  return (R[r * SECTEURS + a] * (1 - u) + R[r * SECTEURS + b] * u) * (1 - t) + (R[(r + 1) * SECTEURS + a] * (1 - u) + R[(r + 1) * SECTEURS + b] * u) * t;
}
/** Rayon permis au poignet (x, y, z) : l'étoffe est aussi lue à hauteur des doigts, qui pendent dessous. */
export function place(R, x, y, z) { const s = (Math.atan2(x, z) / TAU + 1) * SECTEURS; return Math.min(lire(R, y, s), lire(R, y - 0.09, s), lire(R, y - 0.17, s) + 0.02); }
