/**
 * Terroir : ce que les gens et l'eau ont fait du pays. Parcelles et leurs limites, lits d'oued, sentiers de chèvres,
 * affleurements. Le relief, le sol, la végétation et les traces humaines lisent tous ces mêmes fonctions : le muret,
 * le sillon et le chardon tombent donc au même endroit. Aucune dépendance à Three.js.
 */
import { bruit, fbm, lisse, hacher } from './hasard.js';
import { DEMI, LIEUX, interieur, distanceLac, distanceSebkha, poidsDunes, poidsMassifs, profilDjebel, poidsOliviers, friche } from './relief.js';
import { distanceOued } from './oueds.js';

/** Usages du sol. */
export const FRICHE = 0, CHAUME = 1, LABOUR = 2, JACHERE = 3, OLIVAIE = 4, JARDIN = 5;
/** Limites entre deux parcelles. */
export const MURET = 1, HAIE = 2, TALUS = 3;

const COTE = 74, N = Math.ceil((2 * DEMI) / COTE) + 4;
const parcelles = new Array(N * N);
const part = (i, j, g) => hacher(i, j, g) / 4294967296;

/** Part des terres travaillées : autour de Tunis, du village, du lac et de Carthage, puis plus rien. */
export function culture(x, z) {
  if (poidsDunes(x, z) > 0.12 || profilDjebel(x, z) > 0.03 || poidsMassifs(x, z) > 0.05 || interieur(x, z) < 70 || distanceLac(x, z) < 14 || distanceSebkha(x, z) < 1.45) return 0;
  const d = Math.hypot(x, z), v = LIEUX.village, c = LIEUX.carthage, u = LIEUX.puits;
  let k = lisse(1120, 620, d) * 0.92;
  k = Math.max(k, lisse(470, 190, Math.hypot(x - v.x, z - v.z)) * 0.95, lisse(300, 110, Math.hypot(x - u.x, z - u.z)) * 0.6);
  k = Math.max(k, lisse(430, 190, Math.hypot(x - c.x, z - c.z)) * 0.7, lisse(330, 60, distanceLac(x, z)) * 0.85, lisse(58, 25, distanceOued(x, z)) * 0.6);
  return Math.min(0.96, k + 0.12 * bruit(x / 160 + 4, z / 160));
}

/** Parcelle de la case (i, j) : { i, j, x, z, type, angle, id }. */
function parcelleDe(i, j) {
  if (i < 0 || j < 0 || i >= N || j >= N) { i = Math.min(N - 1, Math.max(0, i)); j = Math.min(N - 1, Math.max(0, j)); }
  const k = j * N + i; let p = parcelles[k];
  if (p) return p;
  const x = (i - 1.5 + (part(i, j, 1) - 0.5) * 0.66) * COTE - DEMI, z = (j - 1.5 + (part(i, j, 2) - 0.5) * 0.66) * COTE - DEMI, t = part(i, j, 3), oued = distanceOued(x, z), eau = Math.min(distanceLac(x, z), oued < 55 ? oued + 50 : 999, Math.hypot(x - LIEUX.village.x, z - LIEUX.village.z) - 40);
  let type = FRICHE;
  if (Math.hypot(x, z) < 205 || friche?.(x, z)) type = FRICHE;
  else if (poidsOliviers(x, z) > 0.42 && t < 0.72) type = OLIVAIE;
  else if (part(i, j, 4) < culture(x, z)) type = eau < 130 && t < 0.42 ? JARDIN : t < 0.4 ? CHAUME : t < 0.64 ? LABOUR : t < 0.86 ? JACHERE : OLIVAIE;
  // Les sillons suivent à peu près la pente générale, jamais deux champs de la même façon
  p = { i, j, x, z, type, angle: (0.32 + (part(i, j, 5) - 0.5) * 1.5 + (part(i, j, 6) < 0.35 ? Math.PI / 2 : 0) + Math.PI) % Math.PI, id: k };
  return (parcelles[k] = p);
}

/** Résultat réutilisé d'un appel à l'autre : p la parcelle, q sa voisine la plus proche, bord la distance à leur limite. */
const R = { p: null, q: null, bord: 0 };
export function parcelle(x, z) {
  const i = Math.floor((x + DEMI) / COTE + 2), j = Math.floor((z + DEMI) / COTE + 2);
  let a = null, b = null, da = 1e12, db = 1e12;
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
    const p = parcelleDe(i + u, j + v), d = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
    if (d < da) { b = a; db = da; a = p; da = d; } else if (d < db && p !== a) { b = p; db = d; }
  }
  R.p = a; R.q = b; R.bord = b ? (db - da) / (2 * Math.hypot(a.x - b.x, a.z - b.z) || 1) : 50;
  return R;
}

/** Toutes les parcelles du monde. */
export function toutesParcelles() {
  const l = [];
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) l.push(parcelleDe(i, j));
  return l;
}

let limites = null;
/** Toutes les limites qui se voient : [{ x0, z0, x1, z1, genre, h }], h tirage de 0 à 1. */
export function lesLimites() {
  if (limites) return limites;
  limites = [];
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const a = parcelleDe(i, j);
    for (const [u, v] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      const b = parcelleDe(i + u, j + v);
      if (a === b || (a.type === FRICHE && b.type === FRICHE)) continue;
      const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, ux = -dz / L, uz = dx / L;
      let t0 = -90, t1 = 90;
      for (let q = -2; q <= 3 && t0 < t1; q++) for (let p = -2; p <= 3; p++) { // on ne garde que ce qui est plus près de a que de toute autre
        const c = parcelleDe(i + p, j + q); if (c === a || c === b) continue;
        const ex = c.x - a.x, ez = c.z - a.z, s = ux * ex + uz * ez, m = (c.x * c.x + c.z * c.z - a.x * a.x - a.z * a.z) / 2 - mx * ex - mz * ez;
        if (Math.abs(s) < 1e-6) { if (m < 0) t0 = t1; } else if (s > 0) t1 = Math.min(t1, m / s); else t0 = Math.max(t0, m / s);
      }
      if (t1 - t0 < 9) continue;
      const h = part(Math.min(a.id, b.id), Math.max(a.id, b.id), 7), olive = a.type === OLIVAIE || b.type === OLIVAIE, vert = a.type === JARDIN || b.type === JARDIN, ch = part(a.id, b.id, 8);
      const genre = vert ? (h < 0.6 ? HAIE : MURET) : olive ? (h < 0.6 ? MURET : h < 0.75 ? HAIE : TALUS) : h < 0.34 ? MURET : h < 0.6 ? HAIE : h < 0.9 ? TALUS : 0;
      if (genre) limites.push({ x0: mx + ux * t0, z0: mz + uz * t0, x1: mx + ux * t1, z1: mz + uz * t1, genre, h: ch });
    }
  }
  return limites;
}

/** Distance signée à la sente la plus proche : elles serpentent dans tout le pays et se rejoignent. */
export function distanceSente(x, z) {
  const f = (a, b) => bruit(a / 126 + 31, b / 126 + 17) + 0.34 * bruit(a / 41 + 3, b / 41 + 77) - 0.06, n = f(x, z), e = 2;
  const gx = (f(x + e, z) - n) / e, gz = (f(x, z + e) - n) / e;
  return n / Math.max(0.0035, Math.hypot(gx, gz));
}

/** Roche qui perce la terre, en bancs orientés comme les couches du sous-sol : 0 à 1. */
export function affleurement(x, z) {
  if (poidsDunes(x, z) > 0.1 || interieur(x, z) < 30 || distanceLac(x, z) < 25 || distanceSebkha(x, z) < 1.3 || Math.hypot(x, z) < 232) return 0;
  const u = x * 0.82 + z * 0.57, v = -x * 0.57 + z * 0.82, mont = Math.max(profilDjebel(x, z), poidsMassifs(x, z));
  const n = fbm(u / 95 + 12, v / 34 + 40, 2) + 0.35 * bruit(x / 240 + 60, z / 240) + Math.min(0.35, mont * 1.2) - (culture(x, z) > 0.5 ? 0.22 : 0);
  return lisse(0.34, 0.62, n);
}

export { distanceOued };

/**
 * Écrit un point des deux cartes lues par le nuanceur du sol (0 à 255).
 * usage : chaume, labour, jardin, friche nue · trace : angle des sillons, sente (128 = dessus), oued (128 = berge), roche
 */
export function ecrireTerroir(x, z, usage, trace, k) {
  const { p, q, bord } = parcelle(x, z), w = lisse(0.6, 3.4, bord) * 255, t = p.type;
  usage[k] = t === CHAUME ? w : 0; usage[k + 1] = t === LABOUR ? w : t === OLIVAIE ? w * 0.42 : 0; usage[k + 2] = t === JARDIN ? w : 0;
  usage[k + 3] = t === JACHERE ? w * 0.6 : 0;
  trace[k] = (p.angle / Math.PI) * 255; trace[k + 1] = 128 + Math.max(-127, Math.min(127, distanceSente(x, z) * 12));
  trace[k + 2] = 128 + Math.max(-127, Math.min(127, distanceOued(x, z) * 10)); trace[k + 3] = affleurement(x, z) * 255;
}
