// Les attitudes de la prière, écrites dans le format de poses de corps/squelette.js. Sol à y = 0, visage vers +Z.
// Debout, bras le long du corps : position malikite la plus connue [P]. Suite des gestes : [H], à faire relire par un imam.
// Les mains sont données dans le repère du personnage, pas du buste : une paume posée au sol y reste quand le dos se penche.
import * as THREE from 'three';
import { I, D } from '../corps/squelette.js';
import { mettreMain, mettrePied, repos } from '../corps/poses.js';
import { adoucir, mixer, onduler } from '../corps/maths.js';

const BRAS = D.epaule[1] - D.coude, AVANT = D.coude - D.poignet;
const qBuste = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler();
const p = new THREE.Vector3(), epaule = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), axe = new THREE.Vector3(), haut = new THREE.Vector3(), prof = new THREE.Vector3();
const base = new THREE.Matrix4(), os = new THREE.Vector3();

/** Orientation et origine du buste dans le repère du personnage, pour la pose P. */
function lireBuste(P) {
  q1.setFromEuler(e1.set(P[3], P[4], P[5], 'YXZ')); os.set(P[0], D.bassin + P[1], P[2]);
  p.set(0, D.ventre - D.bassin, 0).applyQuaternion(q1); os.add(p);
  q1.multiply(q2.setFromEuler(e1.set(P[6], P[7], P[8], 'YXZ'))); p.set(0, D.torse - D.ventre, 0).applyQuaternion(q1); os.add(p);
  qBuste.copy(q1).multiply(q2.setFromEuler(e1.set(P[9], P[10], P[11], 'YXZ')));
}

/** Orientations de main voulues : axes locaux (x, y, z) de la main gauche dans le repère du personnage ; la droite en est le miroir. */
const POSEE = [[0, 1, 0], [0, 0, -1], [-1, 0, 0]];          // paume vers le bas, doigts vers la qibla
const GENOU = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];           // paume sur le genou, doigts vers le bas
const LEVEE = [[0, 0, -1], [0, -1, 0], [-1, 0, 0]];         // paume en avant, doigts vers le haut

/**
 * Main s (+1 gauche, -1 droite) au point (x, y, z) du personnage, x compté vers l'extérieur ; coude vers (px, py, pz).
 * Refait le calcul du bras de squelette.js pour en déduire l'angle du poignet.
 */
function mainAu(P, s, x, y, z, px, py, pz, axes, doigts = 0.05) {
  const inverse = q2.copy(qBuste).invert(); p.set(s * x, y, z).sub(os).applyQuaternion(inverse); u.set(s * px, py, pz).applyQuaternion(inverse);
  const mx = p.x, my = p.y + D.torse, mz = p.z, cx = u.x, cy = u.y, cz = u.z, leve = P[s > 0 ? I.EG : I.ED];
  epaule.set(s * (D.epaule[0] - Math.max(0, leve) * 0.25), D.epaule[1] - D.torse + leve, D.epaule[2]);
  u.copy(p).sub(epaule); let d = u.length(); u.divideScalar(d); d = Math.min(Math.max(d, 0.05), (BRAS + AVANT) * 0.9995);
  w.set(cx, cy, cz); w.addScaledVector(u, -w.dot(u)).normalize();
  const cosA = Math.min(1, Math.max(-1, (BRAS * BRAS + d * d - AVANT * AVANT) / (2 * BRAS * d))), sinA = Math.sqrt(1 - cosA * cosA), pli = Math.PI - Math.acos(Math.min(1, Math.max(-1, (BRAS * BRAS + AVANT * AVANT - d * d) / (2 * BRAS * AVANT))));
  haut.copy(u).multiplyScalar(-cosA).addScaledVector(w, -sinA); axe.copy(u).cross(w).normalize(); prof.crossVectors(axe, haut);
  q1.setFromRotationMatrix(base.makeBasis(axe, haut, prof)); e1.set(-pli, 0, 0, 'XYZ'); q1.multiply(q2.setFromEuler(e1));
  // Main voulue, ramenée au repère de l'avant-bras
  const [X, Y, Z] = axes; if (s > 0) base.makeBasis(axe.set(...X), haut.set(...Y), prof.set(...Z)); else base.makeBasis(axe.set(X[0], -X[1], -X[2]), haut.set(-Y[0], Y[1], Y[2]), prof.set(-Z[0], Z[1], Z[2]));
  q2.setFromRotationMatrix(base).premultiply(q1.premultiply(qBuste).invert()); e1.setFromQuaternion(q2, 'YXZ');
  const k = s > 0 ? I.BRASG : I.BRASD; P[k] = mx; P[k + 1] = my; P[k + 2] = mz; P[k + 3] = cx; P[k + 4] = cy; P[k + 5] = cz; P[k + 6] = e1.x; P[k + 7] = e1.y; P[k + 8] = e1.z; P[k + 9] = doigts;
}
const deux = (P, ...v) => { lireBuste(P); mainAu(P, 1, ...v); mainAu(P, -1, ...v); };

/** Debout, les yeux vers l'endroit où le front se posera. */
export function debout(P, t, c) {
  repos(P, t, c); P[I.B] *= 0.3; P[5] *= 0.3; P[I.V + 2] *= 0.3; P[I.T + 2] = 0;
  P[I.H] += 0.2; P[I.C] += 0.1; P[I.C + 1] = P[I.H + 1] = 0;
  const e = c.carrure * 0.222; mettreMain(P, 1, e, 0.9, 0.03, 0.35, 0, -1, 0, 0.1, 0, 0.3); mettreMain(P, -1, e, 0.9, 0.02, 0.35, 0, -1, 0, 0.1, 0, 0.3);
  mettrePied(P, 1, 0.115, 0.085, 0.0, 0, 0.12); mettrePied(P, -1, 0.115, 0.085, 0.0, 0, 0.12);
}
/** Mains levées à hauteur d'épaules, au premier « Dieu est grand ». */
export function mainsLevees(P, t, c) { debout(P, t, c); P[I.H] -= 0.1; deux(P, 0.25 * c.carrure, 1.36, 0.14, 0.7, -0.9, -0.2, LEVEE); }
/** Incliné : dos presque plat, mains sur les genoux. */
export function incline(P, t, c) {
  P.fill(0); const r = 0.008 * Math.sin(t * 1.5 + c.decalage);
  P[I.B + 1] = -0.04; P[I.B + 2] = -0.2; P[3] = 1.2; P[I.V] = 0.2; P[I.T] = 0.1 + r; P[I.C] = 0.02; P[I.H] = 0.06;
  mettrePied(P, 1, 0.115, 0.085, 0, 0, 0.12); mettrePied(P, -1, 0.115, 0.085, 0, 0, 0.12);
  deux(P, 0.12, 0.56, -0.01, 1, 0.3, 0.1, GENOU, 0.12);
}
const PIED = -0.2; // en se prosternant, le pied recule un peu et se dresse sur les orteils
function agenouiller(P, dresse) { for (const s of [1, -1]) mettrePied(P, s, 0.105, mixer(0.05, 0.12, dresse), PIED - 0.04 * (1 - dresse), mixer(1.75, 1.05, dresse), 0.02, 1.0 * dresse, 0.16, -0.55, 1); }
/** Prosterné : front, mains, genoux et orteils au sol. */
export function prosterne(P, t, c) {
  P.fill(0); const r = 0.01 * Math.sin(t * 1.4 + c.decalage);
  P[I.B + 1] = -0.475 + r * 0.3; P[I.B + 2] = 0.0; P[3] = 1.72; P[I.V] = 0.38 + r; P[I.T] = 0.4; P[I.C] = -0.3; P[I.H] = -0.4;
  agenouiller(P, 1);
  deux(P, 0.235, 0.045, 0.5, 1, 0.7, -0.35, POSEE, 0);
}
/** Assis sur les talons, mains sur les cuisses. */
export function assisPriere(P, t, c) {
  P.fill(0); const r = 0.012 * Math.sin(t * 1.4 + c.decalage);
  P[I.B + 1] = -0.7; P[I.B + 2] = -0.185; P[3] = 0.04; P[I.V] = 0.08; P[I.T] = 0.06 + r; P[I.C] = 0.1; P[I.H] = 0.2;
  agenouiller(P, 0.25);
  deux(P, 0.11, 0.235, 0.09, 0.9, 0.25, -0.5, POSEE, 0.02);
}
/** Le salut final : la tête se tourne à droite, puis revient vers la gauche. k de -1 (droite) à 1 (gauche). */
export function tournerTete(P, k) { P[I.H + 1] += 0.62 * k; P[I.C + 1] += 0.36 * k; P[I.T + 1] += 0.05 * k; }
/** Assis en tailleur sur la natte, à écouter ou à égrener. */
export function ecoute(P, t, c) {
  P.fill(0); const r = Math.sin(t * 1.4 + c.decalage); P[I.B + 1] = -0.835; P[I.B + 2] = -0.08; P[3] = -0.06; P[I.V] = 0.2; P[I.T] = 0.12 + 0.012 * r; P[I.H] = 0.06; P[I.H + 1] = 0.07 * onduler(t * 0.3, c.decalage);
  mettrePied(P, 1, -0.08, 0.075, 0.245, 0.7, -1.1, 0, 1, 0.3, 0.35); mettrePied(P, -1, -0.1, 0.075, 0.175, 0.7, -1.1, 0, 1, 0.3, 0.35);
  deux(P, 0.16, 0.24, 0.17, 1, 0, -0.4, POSEE, 0.25);
}

/** Allongé sur le dos, les mains sur le ventre : la sieste à l'ombre des colonnes. */
function allonge(P, t, c) {
  P.fill(0); const r = 0.02 * Math.sin(t * 1.1 + c.decalage); P[I.B + 1] = -0.84; P[3] = -1.5; P[I.T] = r; P[I.H] = -0.12; P[I.H + 1] = 0.5;
  mettrePied(P, 1, 0.13, 0.09, 0.86, -1.3, 0.3, 0, 0.5, 0.8, 0.3); mettrePied(P, -1, 0.1, 0.1, 0.8, -1.3, 0.35, 0, 0.5, 0.8, 0.3);
  deux(P, 0.07, 0.27, -0.2, 1, 0.1, 0, POSEE, 0.2);
}
/** Assis en tailleur, penché : la main droite écrit sur la planche posée au genou. */
function ecrit(P, t, c) {
  ecoute(P, t, c); P[I.V] = 0.32; P[I.T] = 0.26; P[I.H] = 0.32; P[I.H + 1] = -0.1; const x = 0.07 + 0.035 * Math.sin(t * 1.57), y = 0.35 + 0.004 * Math.sin(t * 12.57);
  lireBuste(P); mainAu(P, 1, 0.12, 0.3, 0.24, 0.45, -0.6, -0.4, POSEE, 0.35); mainAu(P, -1, x, y, 0.27, 0.5, -0.5, -0.45, POSEE, 0.7);
}
/** Assis en tailleur, la planche de bois tenue à deux mains sur les genoux ; il se balance en récitant. */
function recite(P, u, t, c) {
  ecoute(P, t, c); const b = Math.sin(u * Math.PI * 2); P[I.V] = 0.18 + 0.05 * b; P[I.T] = 0.14 + 0.05 * b; P[I.H] = 0.26 + 0.04 * b; P[I.H + 1] = 0; lireBuste(P); const z = 0.33 + 0.035 * b;
  mainAu(P, 1, 0.115, 0.4, z, 0.4, -0.75, -0.4, [[0, 0.5, 0.86], [0, 0.86, -0.5], [-1, 0, 0]], 0.5); mainAu(P, -1, 0.115, 0.4, z, 0.4, -0.75, -0.4, [[0, 0.5, 0.86], [0, 0.86, -0.5], [-1, 0, 0]], 0.5);
}
// Les ablutions, assis sur le tabouret de pierre : mains, bouche, visage, avant-bras, tête, pieds [H pour l'ordre]. Clés : [avancement, main gauche, main droite, penché, tête]
const EAU = [
  [0, [0.03, 0.72, 0.5], [0.03, 0.72, 0.5], 0.42, 0.2], [0.17, [0.03, 0.74, 0.48], [0.03, 0.72, 0.52], 0.42, 0.2], [0.24, [0.04, 1.06, 0.36], [0.03, 1.07, 0.37], 0.3, 0.12], [0.3, [0.04, 0.74, 0.5], [0.04, 0.74, 0.5], 0.42, 0.2],
  [0.36, [0.05, 1.12, 0.35], [0.05, 1.12, 0.35], 0.3, 0.25], [0.45, [0.06, 1.04, 0.37], [0.06, 1.04, 0.37], 0.34, 0.25], [0.5, [0.04, 0.74, 0.5], [0.06, 0.74, 0.46], 0.42, 0.2],
  [0.55, [-0.13, 0.86, 0.4], [0.13, 0.8, 0.46], 0.32, 0.2], [0.6, [-0.24, 0.9, 0.22], [0.13, 0.8, 0.46], 0.3, 0.2], [0.66, [0.13, 0.8, 0.46], [-0.13, 0.86, 0.4], 0.32, 0.2], [0.71, [0.13, 0.8, 0.46], [-0.24, 0.9, 0.22], 0.3, 0.2],
  [0.77, [0.08, 1.2, 0.22], [0.08, 1.2, 0.22], 0.22, 0.42], [0.82, [0.09, 1.21, 0.06], [0.09, 1.21, 0.06], 0.22, 0.42], [0.9, [0.06, 0.2, 0.42], [0.17, 0.18, 0.44], 0.95, 0.1], [0.96, [0.17, 0.18, 0.44], [0.06, 0.2, 0.42], 0.95, 0.1], [1, [0.03, 0.72, 0.5], [0.03, 0.72, 0.5], 0.42, 0.2],
];
function ablution(P, u, t, c) {
  let k = 0; while (k < EAU.length - 2 && u >= EAU[k + 1][0]) k++; const a = EAU[k], b = EAU[k + 1], q = adoucir(0, 1, (u - a[0]) / (b[0] - a[0])), m = (i, j) => mixer(a[i][j], b[i][j], q), pen = mixer(a[3], b[3], q), frotte = 0.018 * Math.sin(t * 7);
  P.fill(0); P[I.B + 1] = -0.5; P[I.B + 2] = -0.1; P[3] = pen * 0.45; P[I.V] = pen * 0.5; P[I.T] = pen * 0.4; P[I.H] = mixer(a[4], b[4], q); P[I.C] = 0.05;
  mettrePied(P, 1, 0.13, 0.085, 0.32, 0, 0.15); mettrePied(P, -1, 0.13, 0.085, 0.36, 0, 0.15); lireBuste(P);
  mainAu(P, 1, m(1, 0) + frotte * 0.5, m(1, 1) + frotte, m(1, 2), 1, -0.4, -0.3, POSEE, 0.3); mainAu(P, -1, m(2, 0), m(2, 1) - frotte, m(2, 2), 1, -0.4, -0.3, POSEE, 0.3);
}

/** Debout, une main posée sur l'épaule d'un enfant, devant soi. */
function mainEpaule(P, t, c) { debout(P, t, c); P[I.V] += 0.16; P[I.T] += 0.08; P[I.H] += 0.2; lireBuste(P); mainAu(P, -1, 0.05, 1.03, 0.52, 0.8, -0.7, -0.2, POSEE, 0.12); }
/** Assis sur une marche, le bâton dans la main gauche. */
function assisMarche(P, t, c) {
  P.fill(0); const r = 0.012 * Math.sin(t * 1.4 + c.decalage); P[I.B + 1] = -0.63; P[I.B + 2] = -0.32; P[I.V] = 0.06; P[I.T] = 0.05 + r; P[I.H] = 0.16; P[I.C] = 0.06;
  mettrePied(P, 1, 0.13, 0.085, 0.06, 0, 0.15); mettrePied(P, -1, 0.13, 0.085, 0.09, 0, 0.15); lireBuste(P); mainAu(P, 1, 0.33, 0.9, 0.2, 1, -0.6, -0.3, POSEE, 0.9); mainAu(P, -1, 0.13, 0.5, 0.02, 1, 0.1, -0.4, POSEE, 0.1);
}
/** Debout en chaire : la gauche sur le bâton, la droite accompagne à peine la parole. */
function preche(P, t, c) {
  debout(P, t, c); const a = (t * Math.PI) / 3; P[I.H] -= 0.16 + 0.03 * Math.sin(2 * a); P[I.H + 1] = 0.4 * Math.sin(a); P[I.T + 1] = 0.1 * Math.sin(a); lireBuste(P);
  mainAu(P, 1, 0.33, 1.16, 0.2, 1, -0.6, -0.3, POSEE, 0.9); mainAu(P, -1, 0.2 + 0.03 * Math.sin(a), 1.06 + 0.05 * Math.sin(2 * a), 0.3, 1, -0.6, -0.2, POSEE, 0.12);
}

const A = new Float32Array(I.TAILLE), B = new Float32Array(I.TAILLE);
/** Passe d'une attitude à l'autre : le buste, les mains et les jambes ne partent pas ensemble. */
function passer(P, de, vers, k, t, c, dos = k, bras = k, jambes = k) {
  de(A, t, c); vers(B, t, c);
  for (let i = 0; i < I.TAILLE; i++) { const q = i < 3 ? k : i < I.BRASG ? dos : i < I.JAMBEG ? bras : jambes; P[i] = A[i] + (B[i] - A[i]) * q; }
}
/** À genoux, buste droit : passage obligé entre debout et prosterné. */
function genoux(P, t, c) {
  P.fill(0); P[I.B + 1] = -0.44; P[I.B + 2] = 0.13; P[3] = 0.12; P[I.V] = 0.1; P[I.T] = 0.1; P[I.H] = 0.15; agenouiller(P, 1);
  deux(P, 0.24, 0.58, 0.28, 0.8, 0, -1, POSEE, 0.25);
}
/** Accroupi à mi-descente, mains sur les cuisses. */
function flechi(P, t, c) {
  P.fill(0); P[I.B + 1] = -0.3; P[I.B + 2] = -0.17; P[3] = 0.5; P[I.V] = 0.2; P[I.T] = 0.1; P[I.H] = 0.1;
  for (const s of [1, -1]) mettrePied(P, s, 0.112, 0.13, -0.08, 0.5, 0.08, 0.5, 0.2, -0.1, 1);
  deux(P, 0.17, 0.66, 0.2, 1, 0.1, -0.4, POSEE, 0.15);
}
const adou = (a, b, x) => adoucir(a, b, x);
function descendre(P, u, t, c) {
  if (u < 0.36) { const k = adou(0, 0.38, u); passer(P, debout, flechi, k, t, c); } else if (u < 0.62) passer(P, flechi, genoux, (u - 0.36) / 0.26, t, c);
  else passer(P, genoux, prosterne, adou(0.6, 1, u), t, c, adou(0.6, 1, u), adou(0.6, 0.9, u));
}

/**
 * Les mouvements, chacun avec sa durée en secondes. Une attitude tenue est le dernier dessin du mouvement qui y mène.
 * `boucle` : mouvement qui se répète.
 */
export const MOUVEMENTS = {
  takbir: { duree: 2.1, poser(P, u, t, c) { const k = adou(0, 0.36, u) * (1 - adou(0.5, 1, u)); passer(P, debout, mainsLevees, k, t, c); } },
  incliner: { duree: 1.5, poser(P, u, t, c) { const k = adou(0, 1, u); passer(P, debout, incline, k, t, c, k, adou(0.05, 0.9, u)); } },
  redresser: { duree: 1.5, poser(P, u, t, c) { const k = adou(0, 1, u); passer(P, incline, debout, k, t, c, k, adou(0.1, 0.95, u)); } },
  descendre: { duree: 2.5, poser: descendre },
  asseoir: { duree: 1.3, poser(P, u, t, c) { const k = adou(0, 1, u); passer(P, prosterne, assisPriere, k, t, c, adou(0, 0.92, u), adou(0, 0.8, u)); } },
  replonger: { duree: 1.3, poser(P, u, t, c) { const k = adou(0, 1, u); passer(P, assisPriere, prosterne, k, t, c, k, adou(0.1, 0.85, u)); } },
  relever: { duree: 2.4, poser(P, u, t, c) { descendre(P, 1 - u, t, c); } },
  lever: { duree: 2.4, poser(P, u, t, c) { if (u < 0.35) passer(P, assisPriere, genoux, adou(0, 0.35, u), t, c); else descendre(P, 0.62 * (1 - adou(0.35, 1, u)), t, c); } },
  // Rite malikite (Risala) : un seul salut, vers la droite ; le fidèle rend ensuite celui de son voisin de gauche.
  saluer: { duree: 2.6, poser(P, u, t, c) { assisPriere(P, t, c); tournerTete(P, -adou(0.04, 0.42, u) * (1 - adou(0.62, 1, u))); } },
  rendre: { duree: 2.2, poser(P, u, t, c) { assisPriere(P, t, c); P[I.T] += 0.12 * adou(0, 0.4, u) * (1 - adou(0.6, 1, u)); } },
  ecouter: { duree: 6, poser(P, u, t, c) { ecoute(P, t, c); } },
  ramener: { duree: 4, poser(P, u, t, c) { const k = adou(0, 0.24, u) * (1 - adou(0.8, 1, u)); passer(P, debout, mainEpaule, k, t, c); } },
  siege: { duree: 1.5, poser(P, u, t, c) { const k = adou(0, 1, u); passer(P, debout, assisMarche, k, t, c); } },
  precher: { duree: 6, poser(P, u, t, c) { preche(P, u * 6, c); } },
  laver: { duree: 11, poser: ablution },
  reciter: { duree: 2.4, poser(P, u, t, c) { recite(P, u, t, c); } },
  dormir: { duree: 5.7, poser(P, u, t, c) { allonge(P, t, c); } },
  ecrire: { duree: 4, poser(P, u, t, c) { ecrit(P, u * 4, c); } },
  tailleur: { duree: 1.6, poser(P, u, t, c) { passer(P, assisPriere, ecoute, adou(0, 1, u), t, c); } },
};
export const NOMS_MOUVEMENTS = Object.keys(MOUVEMENTS);
