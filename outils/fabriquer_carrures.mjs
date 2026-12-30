// Mesure hors ligne de vrais corps : node outils/fabriquer_carrures.mjs <dossier data de MakeHuman>
// Chaque corps (sexe, âge, poids, muscle) est composé, ramené à 1,75 m et posé sur le squelette du jeu, puis coupé en tranches.
// Il n'en reste que des nombres, dans ressources/carrures.bin : aucune surface de peau. Le jeu mélange les corps voisins (carrures.js).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { ouvrir, composer, baisserBras } from './makehuman.mjs';

const mh = ouvrir(isMainThread ? process.argv[2] : workerData), corps = mh.base.faces.filter((f) => f.g === 'body'), sommets = mh.base.groupes.get('body');
const SEXES = ['male', 'female'], AGES = [-1, 0, 1, 2], POIDS = [-1, 0, 1], MUSCLES = [-1, 0, 1], ORIGINES = { caucasian: 0.7, african: 0.3 };
/** Tranches du tronc (hauteurs du jeu), rayons tous les 15 degrés de l'avant (0) à l'arrière (12), côté gauche. */
const TRONC = [0.78, 0.82, 0.86, 0.9, 0.94, 0.98, 1.02, 1.06, 1.1, 1.14, 1.18, 1.22, 1.26, 1.3, 1.34, 1.37, 1.39, 1.41, 1.43, 1.45, 1.47, 1.49], RAYONS = 13;
const JAMBE = [0.74, 0.62, 0.545, 0.495, 0.45, 0.375, 0.3, 0.21, 0.135, 0.09];
/** Le long du bras : part du bras (0 à 1), puis de l'avant-bras (1 à 2). */
/** Ligne d'épaule : hauteur du dessus du corps, bras baissés, à ces écarts du milieu. */
const LIGNE = [0.07, 0.09, 0.11, 0.13, 0.15, 0.17, 0.19, 0.21, 0.225];
const BRAS = [0.3, 0.55, 0.8, 1.0, 1.2, 1.45, 1.75, 1.95];

const poidsDe = new Map();
for (const [os, l] of Object.entries(mh.poids)) for (const [i, w] of l) { if (!poidsDe.has(i)) poidsDe.set(i, []); poidsDe.get(i).push([os, w]); }
const part = (motif) => { const r = new Float64Array(mh.base.sommets.length / 3); for (const [i, l] of poidsDe) for (const [o, w] of l) if (motif.test(o)) r[i] += w; return r; };
const pBras = part(/^(upperarm|lowerarm|wrist|metacarpal|finger).*\.L$/), pBrasD = part(/^(upperarm|lowerarm|wrist|metacarpal|finger).*\.R$/), pJambe = part(/^(upperleg|lowerleg|foot|toe).*\.L$/);
const pTete = part(/^(neck|head|jaw|tongue|eye|orbic|oris|levator|risorius|temporalis|special)/);
const facettes = (garde) => corps.filter((f) => f.v.every(garde)).flatMap((f) => (f.v.length === 4 ? [[f.v[0], f.v[1], f.v[2]], [f.v[0], f.v[2], f.v[3]]] : [f.v]));
const T_TRONC = facettes((i) => pBras[i] < 0.5 && pBrasD[i] < 0.5), T_JAMBE = facettes((i) => pJambe[i] > 0.5), T_BRAS = facettes((i) => pBras[i] > 0.4), T_COU = facettes((i) => pTete[i] > 0.2), T_CORPS = facettes((i) => mh.base.sommets[3 * i] > -0.1 && pTete[i] < 0.5 && pJambe[i] < 0.5);

/** Coupe des facettes par le plan d = h, en segments. d : hauteur d'un sommet ; u, v : ses coordonnées dans le plan. */
function couper(tris, d, u, v, h) {
  const S = [];
  for (const t of tris) {
    const d0 = d(t[0]) - h, d1 = d(t[1]) - h, d2 = d(t[2]) - h; if ((d0 < 0) === (d1 < 0) && (d1 < 0) === (d2 < 0)) continue;
    const D = [d0, d1, d2], l = [];
    for (let k = 0; k < 3; k++) {
      const a = D[k], b = D[(k + 1) % 3]; if (a < 0 === b < 0) continue;
      const x = a / (a - b), i = t[k], j = t[(k + 1) % 3]; l.push([u(i) + (u(j) - u(i)) * x, v(i) + (v(j) - v(i)) * x]);
    }
    if (l.length === 2) S.push(l);
  }
  return S;
}
/** Rayon le plus long de la coupe S, depuis (cx, cz) dans la direction (sx, sz). */
function rayon(S, cx, cz, sx, sz) {
  let r = 0;
  for (const [a, b] of S) {
    const ax = a[0] - cx, az = a[1] - cz, bx = b[0] - cx, bz = b[1] - cz, p = ax * sz - az * sx, q = bx * sz - bz * sx; if (p < 0 === q < 0) continue;
    const t = p / (p - q), l = (ax + (bx - ax) * t) * sx + (az + (bz - az) * t) * sz; if (l > r) r = l;
  }
  return r;
}
/** Enveloppe tendue d'une coupe : un habit passe d'un point d'appui à l'autre, il n'entre pas dans les creux. Rendue en segments. */
function tendre(S) {
  const P = S.flat().flatMap(([x, z]) => [[x, z], [-x, z]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), H = [], tourne = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  for (const L of [P, [...P].reverse()]) { const debut = H.length; for (const q of L) { while (H.length >= debut + 2 && tourne(H.at(-2), H.at(-1), q) <= 0) H.pop(); H.push(q); } H.pop(); }
  return H.map((q, i) => [q, H[(i + 1) % H.length]]);
}
const lire = (T, y, k) => { if (y <= T[0][0]) return T[0][k]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[k] + ((b[k] - a[k]) * (y - a[0])) / (b[0] - a[0]); } return T.at(-1)[k]; };
const etendue = (l) => (l.length ? [Math.min(...l), Math.max(...l)] : [0, 0]);

function mesurer(sexe, age, poids, muscle) {
  const p = composer(mh, { sexe, age, poids, muscle, origines: ORIGINES }); let a = 1e9, b = -1e9;
  for (const i of sommets) { a = Math.min(a, p[3 * i + 1]); b = Math.max(b, p[3 * i + 1]); }
  const e = 1.75 / (b - a), Q = Float64Array.from(p, (x, i) => (i % 3 === 1 ? x - a : x) * e), X = (i) => Q[3 * i], Y = (i) => Q[3 * i + 1], Z = (i) => Q[3 * i + 2], os = (n) => { const q = mh.os(p, n).tete; return [q[0] * e, (q[1] - a) * e, q[2] * e]; };
  const cheville = os('foot.L'), genou = os('lowerleg01.L'), hanche = os('upperleg01.L'), epaule = os('upperarm01.L'), cou = os('neck01'), coude = os('lowerarm01.L'), poignet = os('wrist.L'), crane = os('head');
  // Bras : tranches perpendiculaires à l'os, rayon moyen
  const bras = []; for (const u of BRAS) {
    const A = u < 1 ? epaule : coude, B = u < 1 ? coude : poignet, f = u < 1 ? u : u - 1, d = B.map((x, k) => x - A[k]), L = Math.hypot(...d), n = d.map((x) => x / L), lg = Math.hypot(n[0], n[2]);
    const G = [-n[2] / lg, 0, n[0] / lg], H = [n[1] * G[2] - n[2] * G[1], n[2] * G[0] - n[0] * G[2], n[0] * G[1] - n[1] * G[0]];
    const rel = (i, v) => (X(i) - A[0]) * v[0] + (Y(i) - A[1]) * v[1] + (Z(i) - A[2]) * v[2];
    const S = couper(T_BRAS, (i) => rel(i, n), (i) => rel(i, G), (i) => rel(i, H), f * L).filter((l) => Math.hypot(...l[0]) < 0.12), P = S.flat(), [cx, cy] = [0, 1].map((k) => P.reduce((s, q) => s + q[k], 0) / P.length);
    let r = 0; for (let k = 0; k < 24; k++) r += rayon(S, cx, cy, Math.sin((k * Math.PI) / 12), Math.cos((k * Math.PI) / 12)) / 24; bras.push(r);
  }
  const dessus = (x) => { let h = 0; for (const t of T_CORPS) for (let k = 0; k < 3; k++) { const i = t[k], j = t[(k + 1) % 3], u = X(i) - x, v = X(j) - x; if (u < 0 === v < 0) continue; h = Math.max(h, Y(i) + ((Y(j) - Y(i)) * u) / (u - v)); } return h; }, leves = LIGNE.map(dessus);
  const E = baisserBras(mh, Q, os('clavicle.L'), epaule, coude);
  // Hauteur du jeu -> hauteur de ce corps, et recul : les articulations tombent sur celles du squelette commun.
  const V = [[0, 0, cheville[2]], [0.085, cheville[1], cheville[2]], [0.49, genou[1], genou[2]], [0.925, hanche[1], hanche[2]], [1.385, epaule[1], epaule[2] + 0.005], [1.478, cou[1], cou[2] + 0.012], [1.722, 1.75, cou[2] + 0.012]];
  const m = [];
  for (const y of TRONC) {
    const S = tendre(couper(T_TRONC, Y, X, Z, lire(V, y, 1))), z0 = lire(V, y, 2);
    for (let k = 0; k < RAYONS; k++) { const t = (k * Math.PI) / (RAYONS - 1), s = Math.sin(t), c = Math.cos(t); m.push(rayon(S, 0, z0, s, c)); }
  }
  const axe = [cheville, genou, hanche].map((q) => [q[1], q[0], q[2]]);
  for (const y of JAMBE) {
    const h = lire(V, y, 1), S = couper(T_JAMBE, Y, X, Z, h), [x0, x1] = etendue(S.flat().map((q) => q[0])), cx = (x0 + x1) / 2, cz = lire(axe, h, 2);
    m.push((x1 - x0) / 2, rayon(S, cx, cz, 0, 1), rayon(S, cx, cz, 0, -1));
  }
  m.push(...bras);
  // Tête : du menton au sommet, demi-largeur ; cou à mi-hauteur : demi-largeur, demi-profondeur ; écart de l'articulation de l'épaule ; pied ; taille vraie de ce corps
  let menton = 1e9, large = 0; for (const i of sommets) { if (Math.abs(X(i)) < 0.012 && Z(i) > crane[2] + 0.035 && Y(i) > cou[1] - 0.01) menton = Math.min(menton, Y(i)); if (Y(i) > crane[1] + 0.03) large = Math.max(large, Math.abs(X(i))); }
  const S = couper(T_COU, Y, X, Z, (cou[1] + crane[1]) / 2).flat(), [x0, x1] = etendue(S.map((q) => q[0])), [z0, z1] = etendue(S.map((q) => q[1])), [t0, t1] = etendue(sommets.filter((i) => Y(i) < 0.06 && X(i) > 0).map(Z));
  m.push(1.75 - menton, large, (x1 - x0) / 2, (z1 - z0) / 2, E[0], t1 - t0, (b - a) / 10);
  const versJeu = V.map(([y, h]) => [h, y]); // hauteur de ce corps -> hauteur du jeu
  // Bras baissé, la peau se tasse et gonfle sur l'épaule ; bras écarté, la clavicle est haute : le vrai repos est sous les deux
  for (const [n, x] of LIGNE.entries()) { const h = Math.min(leves[n], dessus(x)); m.push(h ? lire(versJeu, h, 1) : m.at(-1) - 0.03); }
  m.push(lire(versJeu, E[1], 1)); // hauteur de l'articulation de l'épaule au repos
  return m;
}

/** Tous les corps d'un sexe. */
const serie = (s) => { const l = []; for (const a of AGES) for (const po of POIDS) for (const mu of MUSCLES) l.push(mesurer(s, a, po, mu)); return l; };
if (!isMainThread) { parentPort.postMessage(serie('female')); process.exit(0); }
const femmes = new Promise((oui, non) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: process.argv[2] }); w.on('message', oui); w.on('error', non); }); // un sexe par fil : deux fois plus vite
const tous = [...serie('male'), ...(await femmes)], blocs = [], lignes = [];
for (const s of SEXES) for (const a of AGES) for (const po of POIDS) for (const mu of MUSCLES) {
  const m = tous[lignes.length], trous = m.flatMap((x, i) => (x > 0 ? [] : [i])); if (trous.length) console.log('trou', s, a, po, mu, trous.join(' '));
  lignes.push([s, a, po, mu, m]); blocs.push(...m);
}
const n = lignes[0][4].length, tete = Buffer.from(JSON.stringify({ version: 1, sexes: SEXES, ages: AGES, poids: POIDS, muscles: MUSCLES, tronc: TRONC, rayons: RAYONS, jambe: JAMBE, bras: BRAS, ligne: LIGNE, n }), 'utf8'), long = Math.ceil((tete.length + 4) / 4) * 4;
const tout = Buffer.alloc(long + 2 * blocs.length, 32); tout.writeUInt32LE(long - 4, 0); tete.copy(tout, 4); blocs.forEach((x, i) => tout.writeUInt16LE(Math.round(x * 20000), long + 2 * i)); // au vingtième de millimètre
fs.writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../ressources/carrures.bin'), tout);
console.log(lignes.length, 'corps,', n, 'mesures chacun,', (tout.length / 1024).toFixed(0), 'Ko');
const tour = (m, y) => { const i = TRONC.indexOf(y) * RAYONS; let l = 0; for (let k = 0; k < 12; k++) { const [r, q] = [m[i + k], m[i + k + 1]]; l += 2 * Math.sqrt(r * r + q * q - 2 * r * q * Math.cos(Math.PI / 12)); } return l * 100; };
const c = (x) => (x * 100).toFixed(1), J0 = TRONC.length * RAYONS, B0 = J0 + 3 * JAMBE.length, F0 = B0 + BRAS.length, tr = (m, y, k) => m[TRONC.indexOf(y) * RAYONS + k], trois = (m, y) => [6, 0, 12].map((k) => c(tr(m, y, k))).join(' ');
for (const [s, a, po, mu, m] of lignes) if ((!po && !mu) || (a === 1 && (!po || !mu))) console.log([
  `${s} âge ${a} poids ${po} muscle ${mu}`, `taille ${m[F0 + 6].toFixed(2)} têtes ${(1.75 / m[F0]).toFixed(2)} tête ${c(m[F0])} larg ${c(m[F0 + 1])}`, `cou ${c(m[F0 + 2])} ${c(m[F0 + 3])}`, `épaule ${c(m[F0 + 4])}`, `poitrine ${trois(m, 1.3)}`, `ceinture ${trois(m, 1.1)}`, `hanche ${trois(m, 0.94)}`, `tours poitrine ${tour(m, 1.3).toFixed(0)} ceinture ${tour(m, 1.1).toFixed(0)} hanche ${tour(m, 0.94).toFixed(0)}`,
  `trapèze ${[1.37, 1.41, 1.45, 1.47].map((y) => c(tr(m, y, 6))).join(' ')}`, `cuisse ${c(m[J0])} genou ${c(m[J0 + 9])} mollet ${c(m[J0 + 15])} cheville ${c(m[J0 + 27])}`, `bras ${m.slice(B0, F0).map(c).join(' ')}`, `pied ${c(m[F0 + 5])}`, `ligne ${m.slice(F0 + 7).map(c).join(' ')}`].join(' | '));
