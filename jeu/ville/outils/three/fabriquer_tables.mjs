/**
 * L'image finale de Three.js (src/coeur/rendu/nuanceurs.js, « FINAL ») mise en tables de couleurs :
 * node jeu/ville/outils/three/fabriquer_tables.mjs, après exporter.mjs. Écrit `.moteur/export/tables.bin` et `tables.json`.
 *
 * Godot range la lumière avec une courbe de Reinhard (blanc 16) et sRGB ; la table défait les deux, puis applique la vraie chaîne.
 */
import { writeFileSync } from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url'; import path from 'node:path';
const RACINE = fileURLToPath(new URL('../../../..', import.meta.url)), OU = path.join(RACINE, '.moteur/export/'), { AMBIANCES } = await import(pathToFileURL(path.join(RACINE, 'src/coeur/rendu/ambiances.js')).href);
const N = 64, BLANC = 16, PAS = 4, SIMPLES = ['contraste', 'noir', 'saturation'];
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pas = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const versLineaire = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), W2 = BLANC * BLANC, versScene = (y) => (W2 / 2) * (y - 1 + Math.sqrt((1 - y) ** 2 + (4 * y) / W2));
/** Matrices écrites par colonnes, comme en GLSL. */
const fois = (m, [r, g, b]) => [m[0] * r + m[3] * g + m[6] * b, m[1] * r + m[4] * g + m[7] * b, m[2] * r + m[5] * g + m[8] * b];
const A = [0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956], B = [0.856627153, 0.137318973, 0.111898213, 0.095121241, 0.761241991, 0.076799419, 0.048251606, 0.101439036, 0.811302368];
const C = [1.127100582, -0.141329763, -0.141329763, -0.110606643, 1.157823702, -0.110606643, -0.016493939, -0.016493939, 1.251936407], D = [1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187];
function filmer(c, contraste) {
  c = fois(B, fois(A, c)).map((v) => { v = borne((Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.5); const a = v * v, b = a * a; return 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + 0.4298 * a + 0.1191 * v - 0.00232; });
  const l = lum(c); c = c.map((v) => Math.max(0, l + (Math.max(v, 0) ** contraste * 0.5 ** (1 - contraste) - l) * 1.06));
  return fois(D, fois(C, c).map((v) => Math.max(v, 0) ** 2.2)).map((v) => borne(v));
}
export function developper(scene, E) {
  let c = filmer(scene, E.contraste), l = lum(c); const t = pas(0, 0.32, l); c = c.map((v, i) => v * mix(E.ombres[i], E.lumieres[i], t));
  l = lum(c); const s = E.saturation * mix(0.42, 1, pas(0, 0.11, l)); c = c.map((v) => Math.max(0, l + (v - l) * s));
  const k = 1 - ((1 - pas(0, 0.12, l)) * E.noir) / (l + E.noir); return c.map((v) => { v *= k; return borne(v < 0.0031308 ? v * 12.92 : 1.055 * Math.max(v, 1e-6) ** (1 / 2.4) - 0.055); });
}
const table = (E) => { const d = new Uint8Array(N * N * N * 3), s = Array.from({ length: N }, (_, i) => versScene(versLineaire((i + 0.5) / N))); let o = 0; for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) for (const v of developper([s[r], s[g], s[b]], E)) d[o++] = v * 255 + 0.5; return d; };
const meler = (a, b, t) => { const e = {}; for (const k of SIMPLES) e[k] = mix(a[k], b[k], t); for (const k of ['ombres', 'lumieres']) e[k] = a[k].map((v, i) => mix(v, b[k][i], t)); return e; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Chaque fondu possible, par quarts : la différence d'un pas à l'autre ne se voit pas
  const LIENS = [['jour', 'dore'], ['dore', 'nuit_monde'], ['jour', 'souk'], ['dore', 'souk'], ['souk', 'nuit_monde'], ['jour', 'mosquee'], ['dore', 'mosquee'], ['mosquee', 'nuit_monde'], ['souk', 'mosquee'], ['jour', 'nuit_monde']], noms = [], blocs = [], garder = (nom, E) => { noms.push(nom); blocs.push(table(E)); };
  const pris = ['jour', 'dore', 'nuit_monde', 'souk', 'mosquee']; for (const n of pris) garder(n, AMBIANCES[n]); for (const [a, b] of LIENS) for (let i = 1; i < PAS; i++) garder(`${a}|${b}|${i}`, meler(AMBIANCES[a], AMBIANCES[b], i / PAS));
  writeFileSync(OU + 'tables.bin', Buffer.concat(blocs)); writeFileSync(OU + 'tables.json', JSON.stringify({ cote: N, pas: PAS, blanc: BLANC, noms, ambiances: Object.fromEntries(pris.map((n) => [n, AMBIANCES[n]])) })); console.log('tables', noms.length, 'Mo', (blocs.length * N ** 3 * 3) / 1e6);
}
