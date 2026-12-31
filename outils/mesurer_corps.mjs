// Mensurations des treize gens, en vraie taille : node outils/mesurer_corps.mjs <dossier data de MakeHuman>
// Pose des bras le long du corps par chair.mjs (squelette commun), puis échelle à la taille de chacun dans gens.mjs.
import { charger, incarner } from '../jeu/corps/outils/chair.mjs';
import { PARTS, part } from '../jeu/corps/outils/habits.mjs';
import { J, RANG } from '../jeu/corps/outils/squelette.mjs';
import { GENS } from '../jeu/corps/outils/gens.mjs';

const c = charger(process.argv[2]), noms = Object.keys(GENS);
/** Périmètre de l'enveloppe convexe d'une tranche horizontale (m), un membre à la fois si le garde isole un côté. */
function tour(P, garde, y, e = 0.012) {
  const N = []; for (const i of c.corps) if (Math.abs(P[3 * i + 1] - y) < e && garde(c.poids[i], P[3 * i])) N.push([P[3 * i], P[3 * i + 2]]);
  if (N.length < 4) return 0;
  N.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const H = [], t = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  for (const L of [N, [...N].reverse()]) { const d = H.length; for (const q of L) { while (H.length >= d + 2 && t(H.at(-2), H.at(-1), q) <= 0) H.pop(); H.push(q); } H.pop(); }
  return H.reduce((s, a, i) => { const b = H[(i + 1) % H.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0);
}
const tronc = (w) => part(w, PARTS.bras) < 0.15, cou = (w) => part(w, PARTS.bras) < 0.01;
const bras = (w, x) => part(w, PARTS.bras) > 0.6 && x > 0, jambe = (w, x) => part(w, PARTS.jambe) > 0.6 && x > 0.02;
const ext = (mode, f, a, b, pas = 0.02) => { let m = f(a); for (let y = a + pas; y <= b + 1e-9; y += pas) m = mode(m, f(y)); return m; };

const L = [];
for (const nom of noms) {
  const G = GENS[nom], H = incarner(G.m), P = H.P, k = G.taille / 1.77, cm = (x) => x * k * 100;
  let large = 0, main = 1e9, tete = [0, 1e9];
  for (const i of c.corps) {
    const y = P[3 * i + 1], w = c.poids[i];
    if (y > 1.32 && y < 1.44) large = Math.max(large, P[3 * i]);
    if (part(w, PARTS.bras) > 0.6 && P[3 * i] > 0 && y < main) main = y;
    if (part(w, PARTS.tete) > 0.6) { tete[0] = Math.max(tete[0], y); tete[1] = Math.min(tete[1], y); }
  }
  const v = {
    stature: 100 * G.taille,
    epaules: cm(2 * large),
    cou: cm(ext(Math.min, (y) => tour(P, cou, y), 1.46, 1.53, 0.01)),
    hautBras: cm(ext(Math.max, (y) => tour(P, bras, y), 1.27, 1.35)),
    biceps: cm(ext(Math.max, (y) => tour(P, bras, y), 1.14, 1.27)),
    coude: cm(ext(Math.max, (y) => tour(P, bras, y), 1.04, 1.16)),
    poignet: cm(ext(Math.min, (y) => tour(P, bras, y), 0.82, 0.91, 0.01)),
    poitrine: cm(ext(Math.max, (y) => tour(P, tronc, y), 1.18, 1.32)),
    taille: cm(ext(Math.min, (y) => tour(P, tronc, y), 1.0, 1.18)),
    hanches: cm(ext(Math.max, (y) => tour(P, tronc, y), 0.8, 1.0)),
    cuisse: cm(ext(Math.max, (y) => tour(P, jambe, y), 0.58, 0.8)),
    mollet: cm(ext(Math.max, (y) => tour(P, jambe, y), 0.24, 0.42)),
    brasLong: cm(J.epaule[1] - J.poignet[1]),
    mainLong: cm(J.poignet[1] - main),
    tete: cm(tete[0] - tete[1]),
  };
  L.push([nom, v]);
}
const entetes = [['stature', 'stature'], ['epaules', 'épaules'], ['cou', 'cou'], ['hautBras', 'haut bras'], ['biceps', 'biceps'], ['coude', 'coude'], ['poignet', 'poignet'], ['poitrine', 'poitrine'], ['taille', 'taille'], ['hanches', 'hanches'], ['cuisse', 'cuisse'], ['mollet', 'mollet'], ['brasLong', 'bras'], ['mainLong', 'main'], ['tete', 'tête']];
const largeur = ([n, l]) => Math.max(l.length + 1, ...L.map(([x, v]) => String(Math.round(v[n])).length + 1));
const ligne = (cell, f) => cell.padEnd(11) + entetes.map(([n, l]) => String(f(n, l)).padStart(largeur([n, l]))).join('');
console.log(ligne('cm', (n, l) => l));
for (const [nom, v] of L) console.log(ligne(nom, (n) => Math.round(v[n])));
let pire = [1e9]; for (const [a, u] of L) for (const [b, v] of L) if (a < b) {
  const d = Math.hypot(u.poitrine - v.poitrine, u.taille - v.taille, 2 * (u.epaules - v.epaules), u.cuisse - v.cuisse);
  if (d < pire[0]) pire = [d, a, b];
}
console.log(`silhouettes les plus proches : ${pire[1]} et ${pire[2]} (${pire[0].toFixed(1)} cm)`);
