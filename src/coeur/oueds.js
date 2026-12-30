/**
 * Oueds : lits à sec la plus grande partie de l'année, qui descendent des hauteurs vers le lac, la mer ou la sebkha.
 * Le relief s'y creuse, le sol y devient galets, les lauriers-roses y poussent. Aucune dépendance.
 */
import { bruit, lisse } from './hasard.js';
import { REGION } from '../regions/region.js';
import { OUEDS } from '../regions/oueds.js';

const TRACES = OUEDS[REGION];
const CASE = 100, grille = new Map(), PORTEE = 60;
for (const t of TRACES) {
  const p = t.points, q = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 18);
    for (let k = 0; k < n; k++) {
      const s = k / n, f = (e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * s + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * s * s + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * s * s * s);
      const x = f(0), z = f(1), m = t.sinue ?? 15; q.push([x + m * bruit(x / 52 + 9, z / 52), z + m * bruit(x / 52, z / 52 + 33)]);
    }
  }
  q.push(p[p.length - 1]);
  for (let i = 0; i < q.length - 1; i++) {
    // Il naît d'une simple rigole et s'éteint doucement à l'arrivée
    const f = i / (q.length - 1), s = { x: q[i][0], z: q[i][1], dx: q[i + 1][0] - q[i][0], dz: q[i + 1][1] - q[i][1], l: t.l * lisse(0, 0.35, f + 0.12), p: t.p * lisse(0, 0.25, f) * lisse(1, 0.86, f) };
    s.d2 = s.dx * s.dx + s.dz * s.dz || 1;
    for (let v = Math.floor((Math.min(s.z, s.z + s.dz) - PORTEE) / CASE); v <= (Math.max(s.z, s.z + s.dz) + PORTEE) / CASE; v++) for (let u = Math.floor((Math.min(s.x, s.x + s.dx) - PORTEE) / CASE); u <= (Math.max(s.x, s.x + s.dx) + PORTEE) / CASE; u++) {
      const c = u * 1000 + v; if (!grille.has(c)) grille.set(c, []); grille.get(c).push(s);
    }
  }
}
let prof = 0;
/** Distance au bord du lit (négative dedans, 60 au plus). */
export function distanceOued(x, z) {
  const c = grille.get(Math.floor(x / CASE) * 1000 + Math.floor(z / CASE)); let m = PORTEE; prof = 0;
  if (c) for (let i = 0; i < c.length; i++) {
    const s = c[i], t = Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.d2)), d = Math.hypot(x - s.x - t * s.dx, z - s.z - t * s.dz) - s.l;
    if (d < m) { m = d; prof = s.p; }
  }
  return m;
}
/** Profondeur creusée par l'oued en ce point, en mètres : berge raide d'un côté, douce de l'autre. */
export function creuserOued(x, z) {
  const d = distanceOued(x, z);
  if (d > 16) return 0;
  return prof * lisse(8.5 + 5 * bruit(x / 27 + 8, z / 27), -1.2, d);
}
