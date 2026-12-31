// Mensurations des gens, en vraie taille : node jeu/corps/outils/controle_carrures.mjs <dossier data de MakeHuman> [<nom> ...]
// Tours (enveloppe tendue, comme un mètre de couturière) de taille, de hanches, de poitrine, de cou, de bras ; largeur d'épaules ; main ; et la plus petite différence entre deux silhouettes.
import { charger, incarner } from './chair.mjs';
import { PARTS, part } from './habits.mjs';
import { RANG } from './squelette.mjs';
import { GENS } from './gens.mjs';

const c = charger(process.argv[2]), noms = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(GENS);
/** Tour de l'enveloppe convexe d'une tranche horizontale, en mètres. */
export function tour(P, garde, y, e = 0.012) {
  const N = []; for (const i of c.corps) if (Math.abs(P[3 * i + 1] - y) < e && garde(c.poids[i], P[3 * i])) N.push([P[3 * i], P[3 * i + 2]]); if (N.length < 4) return 0;
  N.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const H = [], t = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  for (const L of [N, [...N].reverse()]) { const d = H.length; for (const q of L) { while (H.length >= d + 2 && t(H.at(-2), H.at(-1), q) <= 0) H.pop(); H.push(q); } H.pop(); }
  return H.reduce((s, a, i) => { const b = H[(i + 1) % H.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0);
}
const tronc = (w) => part(w, PARTS.bras) < 0.15, bras = (w, x) => part(w, PARTS.bras) > 0.6 && x > 0, L = [];
for (const nom of noms) {
  const G = GENS[nom], H = incarner(G.m), k = (100 * G.taille) / 1.77, P = H.P, max = (f, a, b) => { let m = 0; for (let y = a; y <= b; y += 0.02) m = Math.max(m, tour(P, f, y)); return m * k; }; let large = 0, main = 0;
  for (const i of c.corps) { if (P[3 * i + 1] > 1.28 && P[3 * i + 1] < 1.42) large = Math.max(large, P[3 * i]); if (c.poids[i].some(([o, w]) => o === RANG.mainG && w > 0.6)) main = Math.max(main, Math.abs(P[3 * i + 2] + 0.005)); }
  const v = { taille: max(tronc, 1.04, 1.16), hanches: max((w) => part(w, PARTS.bras) < 0.05, 0.84, 0.98), poitrine: max(tronc, 1.2, 1.3), cou: Math.min(...[1.47, 1.49, 1.51].map((y) => tour(P, (w) => part(w, PARTS.bras) < 0.01, y) * k)), bras: tour(P, bras, 1.24) * k, epaules: 2 * large * k, main: 2 * main * k };
  L.push([nom, v]); console.log(nom.padEnd(11), `${(100 * G.taille).toFixed(0)} cm |`, Object.entries(v).map(([n, x]) => `${n} ${x.toFixed(0)}`).join(', '));
}
let pire = [9e9]; for (const [a, u] of L) for (const [b, v] of L) if (a < b) { const d = Math.hypot(u.taille - v.taille, u.poitrine - v.poitrine, 2 * (u.epaules - v.epaules), 100 * (GENS[a].taille - GENS[b].taille)); if (d < pire[0]) pire = [d, a, b]; }
if (L.length > 1) console.log(`taille de ${Math.min(...L.map((l) => l[1].taille)).toFixed(0)} à ${Math.max(...L.map((l) => l[1].taille)).toFixed(0)} cm ; les deux silhouettes les plus proches : ${pire[1]} et ${pire[2]}, à ${pire[0].toFixed(0)} cm`);
// Visages : écart moyen entre deux visages centrés sur les yeux, à la même taille ; puis autour des yeux seulement
{
  const F = noms.map((n) => { const H = incarner(GENS[n].m), y = H.yeux.map((o) => o.c), m = [0, 1, 2].map((k) => (y[0][k] + y[1][k]) / 2); return [n, H.P, m]; }), pres = c.corps.filter((i) => c.canon[3 * i + 1] > 1.525 && c.canon[3 * i + 1] < 1.71 && c.canon[3 * i + 2] > 0.03), oeil = pres.filter((i) => Math.hypot(Math.abs(c.canon[3 * i]) - 0.03, c.canon[3 * i + 1] - 1.645) < 0.024);
  for (const [quoi, l] of [['visages', pres], ['regards', oeil]]) { let p = [9e9]; for (const [a, A, m] of F) for (const [b, B, n] of F) if (a < b) { let s = 0; for (const i of l) s += Math.hypot(...[0, 1, 2].map((k) => A[3 * i + k] - m[k] - B[3 * i + k] + n[k])); s = (1000 * s) / l.length; if (s < p[0]) p = [s, a, b]; } if (F.length > 1) console.log(`${quoi} les plus proches : ${p[1]} et ${p[2]}, ${p[0].toFixed(1)} mm d'écart moyen`); }
}
