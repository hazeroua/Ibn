// Mesure du vrai crâne : à chaque hauteur et à chaque angle, la distance de la peau à l'axe de la tête.
// Les coiffes, voiles et foulards s'y posent.
import { lireTete } from './donnees.js';

export const YT = 1.62;
export const YEUX = { x: 0.0298, y: 1.642, z: 0.078 };
const ZC = -0.01, Y0 = 1.5, PAS = 0.01, NY = 27, NA = 36, TAU = Math.PI * 2, tables = new Map();

const estOreille = (c, i) => Math.abs(c[3 * i]) > 0.0765 && c[3 * i + 1] > 1.585 && c[3 * i + 1] < 1.675 && c[3 * i + 2] < 0.03;

function mesurer(forme) {
  const q = lireTete(forme, 1), T = new Float32Array(NY * NA), { p, index, canon } = q;
  for (let f = 0; f < index.length; f += 3) {
    const a = index[f], b = index[f + 1], c = index[f + 2];
    if (estOreille(canon, a) || estOreille(canon, b) || estOreille(canon, c)) continue;
    const y0 = Math.min(p[3 * a + 1], p[3 * b + 1], p[3 * c + 1]), y1 = Math.max(p[3 * a + 1], p[3 * b + 1], p[3 * c + 1]);
    for (let j = Math.max(0, Math.ceil((y0 - Y0) / PAS)); j < NY && Y0 + j * PAS <= y1; j++) {
      // Coupe du triangle à cette hauteur : un segment, dont on marque chaque angle.
      const y = Y0 + j * PAS, S = [];
      for (const [u, v] of [[a, b], [b, c], [c, a]]) { const yu = p[3 * u + 1], yv = p[3 * v + 1]; if ((yu - y) * (yv - y) <= 0 && yu !== yv) { const t = (y - yu) / (yv - yu); S.push([p[3 * u] + (p[3 * v] - p[3 * u]) * t, p[3 * u + 2] + (p[3 * v + 2] - p[3 * u + 2]) * t - ZC]); } }
      if (S.length < 2) continue;
      for (let k = 0; k <= 6; k++) { const x = S[0][0] + ((S[1][0] - S[0][0]) * k) / 6, z = S[0][1] + ((S[1][1] - S[0][1]) * k) / 6, i = Math.round(((Math.atan2(x, z) + TAU) % TAU) / TAU * NA) % NA, r = Math.hypot(x, z); if (r > T[j * NA + i]) T[j * NA + i] = r; }
    }
  }
  // Trous (sommet du crâne, oreilles) : prolongés depuis les voisins.
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) {
    if (T[j * NA + i]) continue;
    let g = 1, d = 1; while (g < NA && !T[j * NA + ((i - g + NA) % NA)]) g++; while (d < NA && !T[j * NA + ((i + d) % NA)]) d++;
    T[j * NA + i] = g < NA ? (T[j * NA + ((i - g + NA) % NA)] * d + T[j * NA + ((i + d) % NA)] * g) / (g + d) : j ? T[(j - 1) * NA + i] * 0.55 : 0.07;
  }
  return T;
}

export const oublierCrane = (forme) => { if (forme.includes(':')) tables.delete(forme); };
/** Point de la surface du crâne à la hauteur YT + y et à l'angle a (0 = face), écarté de `e`. */
export function surface(y, a, e = 0, forme = 'homme1') {
  let T = tables.get(forme);
  if (!T) tables.set(forme, (T = mesurer(forme)));
  const v = Math.min(NY - 1.001, Math.max(0, (YT + y - Y0) / PAS)), u = ((((a % TAU) + TAU) % TAU) / TAU) * NA, j = Math.floor(v), i = Math.floor(u) % NA, l = (i + 1) % NA, fv = v - j, fu = u - Math.floor(u);
  const r = (T[j * NA + i] * (1 - fu) + T[j * NA + l] * fu) * (1 - fv) + (T[(j + 1) * NA + i] * (1 - fu) + T[(j + 1) * NA + l] * fu) * fv + e;
  return [Math.sin(a) * r, YT + y, ZC + Math.cos(a) * r];
}

/** Colonnes resserrées sur le visage, là où l'œil les cherche. */
export const azimut = (j, n) => { const u = (j / n) * TAU; return u - 0.46 * Math.sin(u); };
