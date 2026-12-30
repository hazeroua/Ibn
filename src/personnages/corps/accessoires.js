// Objets portés : ceux cousus dans la géométrie du personnage (sacoche, sabre, lance, bouclier, outre)
// et ceux qui n'apparaissent que le temps d'un geste (balai, marteau, corde, caisse).
import * as THREE from 'three';
import { Batisseur, MATIERE, MATIERES, eclat, niveau, nuance, virer } from './batisseur.js';
import { PAUME, D, phalange } from './squelette.js';
import { OBJETS_ETAL } from './gestes_etal.js';
import { AFFAIRES } from './affaires.js';
import { section } from './vetements.js';
import { PIECE } from './etoffes.js';

const BOIS = '#4e3623', CUIR = '#4a3122', FER = '#6a6c70', OR = '#8a6b35';
const VRAIES = { [BOIS]: MATIERES.bois, [CUIR]: MATIERES.cuir, [FER]: MATIERES.metal, [OR]: MATIERES.metal };

/** Sangle en travers du buste, de l'épaule droite (m = 1) ou gauche (m = -1) à la hanche opposée. */
function bandouliere(b, t, couleur, m = 1, detail = 2) {
  const os = ['bassin', 0.75, 'ventre', 0.25], x = 0.172 * t.carrure;
  const P = [[-0.075, 1.45, 0.03], [-0.06, 1.4, 0.108], [0.02, 1.3, 0.142], [0.1, 1.18, 0.13], [0.165, 1.06, 0.06], [x - 0.01, 0.99, 0.0], [0.14, 1.12, -0.09], [0.04, 1.28, -0.125], [-0.05, 1.41, -0.115], [-0.075, 1.45, -0.05], [-0.075, 1.465, -0.01], [-0.075, 1.45, 0.03]];
  const k = 1 + (t.carrure - 1) * 0.9, L = P.length - 1, S = niveau(detail, 1, 1, 3);
  // Courbe douce le long du corps, bords légèrement rentrés.
  const lire = (u, q) => { const i = Math.min(L - 1, Math.floor(u)), f = u - i, v = (n) => P[(n + L) % L][q]; return v(i) + 0.5 * f * (v(i + 1) - v(i - 1) + f * (2 * v(i - 1) - 5 * v(i) + 4 * v(i + 1) - v(i + 2) + f * (3 * (v(i) - v(i + 1)) + v(i + 2) - v(i - 1)))); };
  const C = detail > 1 ? 2 : 1;
  b.grille(L * S, C, (i, j) => {
    const u = i / S, x = lire(u, 0), y = lire(u, 1), z = lire(u, 2), r = Math.hypot(x, z) || 1, h = (2 * j) / C - 1, e = 0.012 - 0.007 * h * h;
    const p = [m * (x * k + (x / r) * e), y + h * 0.013, z * k + (z / r) * e];
    if (t.corps && y < 1.45) { const q = section(t, p[1]), f = 0.007 + e * 0.5, R = Math.hypot(p[0] / (q.rx + f), p[2] / ((p[2] > 0 ? q.av : q.ar) + f)); if (R < 1 && R > 0.2) { p[0] /= R; p[2] /= R; } } // elle passe sur la poitrine, pas dedans
    return p;
  }, couleur, (i, j, p) => (p[1] > 1.2 ? 'torse' : os), { ferme: false });
}

function sacoche(b, t, o, detail) {
  const os = ['bassin', 0.75, 'ventre', 0.25], x = 0.166 * t.carrure;
  const N = { n: niveau(detail, 8, 8, 12), m: niveau(detail, 3, 3, 5) };
  b.coussin([x + 0.022, 0.93, 0.0], 0.064, 0.155, 0.195, CUIR, os, { ...N, eff: 0.92, carre: 3.6, nuancer: (i, j, p, c) => eclat(c, 0.7 + 0.35 * Math.min(1, (p[1] - 0.85) / 0.12)) });
  if (!detail) return;
  // Rabat de cuir souple et son bouton
  b.coussin([x + 0.044, 0.966, 0.0], 0.026, 0.092, 0.186, nuance(CUIR, '#7d6b4c', 0.3), os, { ...N, carre: 3.2 });
  b.boule([x + 0.058, 0.936, 0.0], 0.006, 0.0105, 0.0105, OR, os, niveau(detail, 4, 5, 9), 3);
  // Un livre dépasse
  b.coussin([x + 0.012, 1.02, 0.02], 0.03, 0.07, 0.122, '#50262a', os, { ...N, carre: 7 });
  b.boite([x + 0.012, 1.0545, 0.02], 0.018, 0.006, 0.112, '#a89c84', os);
}

function sabre(b, t, o, detail) {
  const os = 'bassin', x = 0.185 * t.carrure, f = o.fourreau || '#3b2a2a', P = [], X = x + 0.014;
  // Sous un manteau fermé, il pend presque droit contre la cuisse : de travers, il percerait la laine devant et derrière
  const droit = t.burnous && !t.burnous.rejete ? 0.68 : 0, C = Math.cos(droit), S = Math.sin(droit), poser = (y, z, r) => [X, 1.03 + y * C + z * S, 0.1 - 0.07 * (droit ? 1 : 0) + z * C - y * S, r];
  const n = niveau(detail, 4, 5, 8), lame = (i) => poser(-i * 0.075, -i * 0.072 - 0.006 * i * i, 0.0215 - i * 0.0014), F = { n, sub: 1, os, aplat: 0.55, ref: [1, 0, 0] };
  for (let i = 0; i <= 6; i += detail > 1 ? 1 : 2) P.push(lame(i));
  // Fourreau courbe d'une pièce, deux garnitures d'or ; garde, poignée et pommeau prolongent la même ligne.
  b.meche(P, { ...F, couleur: f, bouts: true });
  if (detail > 1) for (const i of [0.02, 5.1]) { const q = [lame(i), lame(i + 0.4), lame(i + 0.8)]; for (const p of q) p[3] += 0.0016; b.meche(q, { ...F, sub: 1, couleur: OR, bouts: true }); }
  // Point à s mètres de l'embouchure le long de la poignée, e en travers (vers le tranchant), rayon r.
  const L = (s, e, r) => poser(0.721 * s - 0.693 * e, 0.693 * s + 0.721 * e, r), h = { n: niveau(detail, 4, 5, 9), sub: niveau(detail, 1, 1, 2), os, ref: [1, 0, 0] };
  if (detail > 1) b.meche([L(-0.012, 0, 0.0225), L(0.006, 0, 0.022), L(0.02, 0, 0.0165), L(0.028, 0, 0.0145)], { ...h, aplat: 0.72, couleur: OR, bouts: true });
  b.meche([L(0.012, -0.056, 0.0085), L(0.01, -0.04, 0.0062), L(0.01, 0, 0.0092), L(0.01, 0.04, 0.0062), L(0.012, 0.056, 0.0085)], { ...h, n: niveau(detail, 3, 4, 7), aplat: 0.9, couleur: OR, bouts: true });
  b.meche([L(0.018, 0, 0.0138), L(0.05, -0.001, 0.0148), L(0.085, 0, 0.0142), L(0.118, 0.004, 0.0135)], { ...h, aplat: 0.82, couleur: CUIR, nuancer: (u, a, p, c) => eclat(c, 0.86 + 0.2 * Math.sin(u * 60)) });
  b.meche([L(0.112, 0.003, 0.0148), L(0.124, 0.006, 0.0165), L(0.136, 0.013, 0.0165), L(0.144, 0.022, 0.012), L(0.147, 0.029, 0.004)], { ...h, aplat: 0.86, couleur: OR, bouts: true });
}

function lance(b, t, o, detail) {
  const [x, y, z] = PAUME, l = o.longueur ?? 1.45, base = -1.0, n = niveau(detail, 4, 5, 9);
  b.tige([x, y + base, z], [x, y + l, z], 0.0135, 0.0115, BOIS, 'outil', n);
  if (o.pointe === false) { b.boule([x, y + l, z], 0.02, 0.024, 0.02, BOIS, 'outil', n, niveau(detail, 3, 4, 8)); return; }
  b.fuseau([{ c: [x, y + l - 0.03, z], rx: 0.017, av: 0.017 }, { c: [x, y + l + 0.05, z], rx: 0.013, av: 0.013 }, { c: [x, y + l + 0.09, z], rx: 0.036, av: 0.008 }, { c: [x, y + l + 0.3, z], rx: 0.002, av: 0.002 }],
    { n: niveau(detail, 4, 5, 8), couleur: (i) => (i ? nuance(FER, '#ffffff', 0.3) : OR), os: 'outil', pli: 50 });
  // Flamme d'étoffe sous le fer
  const f = niveau(detail, 2, 4, 10);
  if (o.flamme) b.grille(f, 2, (i, j) => { const q = (4 * i) / f; return [x + 0.016 * Math.sin(q * 1.8 + j * 0.3), y + l - 0.08 - 0.065 * j * (1 - q / 4.05) - q * 0.012, z - 0.012 - q * 0.07]; }, o.flamme, 'outil', { ferme: false, nuancer: (i, j, p, c) => virer(c, '#ffffff', 0.1 + 0.1 * Math.sin((7.2 * i) / f)) });
}

/** Bouclier rond en cuir : au bras gauche ('bras') ou dans le dos ('dos'). */
function bouclier(b, t, o, detail) {
  const dos = o.place === 'dos', r = o.rayon ?? 0.27, n = niveau(detail, 9, 13, 26);
  const c = dos ? [0, 1.2, -0.2 * t.carrure] : [D.epaule[0] + 0.085, D.poignet + 0.12, 0.01];
  const os = dos ? 'torse' : 'avantBrasG', cuir = o.couleur || '#4e3320', clair = nuance(cuir, '#7d6b4c', 0.4), fonce = nuance(cuir, '#1d1430', 0.35);
  const R = [[0.03, 0.075, OR], [0.11, 0.066, OR], [0.18, 0.052, clair], [0.24, 0.05, clair], [0.45, 0.041, cuir], [0.7, 0.026, cuir], [0.9, 0.01, fonce], [1, 0, fonce]];
  if (detail < 2) R.splice(4, 1);
  if (!detail) { R.splice(4, 1); R.splice(1, 2); }
  b.grille(R.length - 1, n, (i, j) => {
    const a = (j / n) * Math.PI * 2, q = R[i], p = [Math.sin(a) * q[0] * r, Math.cos(a) * q[0] * r];
    return dos ? [c[0] + p[0], c[1] + p[1], c[2] - q[1] * 1.3] : [c[0] + q[1] * 1.3, c[1] + p[1], c[2] + p[0]];
  }, (i) => R[i][2], os, { bas: true, nuancer: (i, j, p, c) => { if (i > 2 && i < 6) eclat(c, 1 + 0.1 * Math.cos((j / n) * Math.PI * 16)); } });
}

/** Outre de peau pleine d'eau : le col lié à l'épaule, le ventre rond contre les reins. */
function outre(b, t, o, detail) {
  const p = '#6b4630', f = nuance(p, '#1d1430', 0.3), dos = (x, y, r) => [x, y, -0.118 * t.carrure - 0.72 * r, r];
  const P = [dos(-0.125, 1.395, 0.013), dos(-0.108, 1.368, 0.019), dos(-0.085, 1.335, 0.05), dos(-0.04, 1.275, 0.082), dos(0.02, 1.2, 0.099), dos(0.08, 1.125, 0.094), dos(0.125, 1.065, 0.062), dos(0.15, 1.03, 0.022)];
  b.meche(detail ? P : P.filter((_, k) => k % 2 === 0 || k === 7), { n: niveau(detail, 5, 7, 12), sub: niveau(detail, 1, 1, 2), couleur: p, os: 'torse', aplat: 0.86, ref: [0, 0, 1], bouts: true });
  if (detail) b.meche([dos(-0.116, 1.38, 0.021), dos(-0.105, 1.362, 0.0235)], { n: niveau(detail, 5, 5, 9), sub: 1, couleur: f, os: 'torse', ref: [0, 0, 1], bouts: true }); // la ligature du col
  bandouliere(b, t, '#6b5533', 1, detail);
}

function bijoux(b, t, o, detail) {
  b.rouleau([0, 1.452, 0.03], 0.075, 0.09, 0.006, OR, 'torse', { n: niveau(detail, 8, 12, 24), m: niveau(detail, 3, 3, 4), ix: 0.62 });
  b.accrocher([0, 1.385, 0.128], 0.005, [PIECE.robe], () => b.boule([0, 1.385, 0.128], 0.014, 0.018, 0.007, '#2f5a52', 'torse', niveau(detail, 5, 6, 14), niveau(detail, 3, 4, 7)));
}

/** Chapelet de la main gauche : il passe sur l'index, descend de part et d'autre des doigts et pend sous l'auriculaire. */
function chapelet(b, t, o, detail) {
  const m = t.mains || 1, e = 0.0135 * m, r = detail > 1 ? 0.0046 : 0.0062, F = [2, 3, 4, 5].map((d) => phalange(d)), noms = ['indexG', 'majeurG', 'annulaireG', 'auriculaireG'], bas = F[3], L = [];
  const haut = F[0].map((v, k) => v + (F[0][k] - F[1][k]) * 0.62);
  // Du dessous du poing, côté dos, par-dessus l'index, jusqu'au dessous côté paume ; puis la boucle libre, verticale au repos.
  for (let i = 3; i >= 0; i--) L.push([F[i][0] + e, F[i][1], F[i][2], noms[i]]);
  L.push([haut[0], haut[1], haut[2], 'indexG']);
  for (let i = 0; i < 4; i++) L.push([F[i][0] - e, F[i][1], F[i][2], noms[i]]);
  for (let i = 0; i <= 12; i++) { const u = i / 12, a = u * Math.PI, y = 0.014 + 0.115 * Math.sin(a) ** 0.8; L.push([bas[0] - e * Math.cos(a) * (1 + 0.25 * Math.sin(a)), bas[1] - y, bas[2] - 0.004 * Math.sin(a * 2), 'pendant']); }
  L.push(L[0]);
  // Grains à pas égal le long du fil
  const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]));
  const nb = Math.floor(S[S.length - 1] / (r * (detail > 1 ? 2.05 : 2.4))), n = detail > 2 ? 8 : niveau(detail, 3, 3, 5), h = detail > 2 ? 5 : niveau(detail, 2, 2, 3);
  for (let k = 0, j = 1; k < nb; k++) {
    const s = ((k + 0.5) / nb) * S[S.length - 1]; while (S[j] < s) j++;
    const u = (s - S[j - 1]) / (S[j] - S[j - 1]), a = L[j - 1], c = L[j], p = [0, 1, 2].map((q) => a[q] + (c[q] - a[q]) * u);
    b.boule(p, r, r, r, '#5a2f1c', a[3] === c[3] ? a[3] : [a[3], 1 - u, c[3], u], n, h);
  }
  const y = bas[1] - 0.135; b.boule([bas[0], y, bas[2]], r * 1.1, r * 2, r * 1.1, OR, 'pendant', n, h);
  if (detail > 1) b.meche([[bas[0], y - 0.006, bas[2], 0.0025], [bas[0], y - 0.02, bas[2], 0.0045], [bas[0], y - 0.042, bas[2], 0.006]], { n: 6, sub: 1, couleur: '#3c4a3a', os: 'pendant', bouts: true });
}

const COUSUS = { sacoche, sabre, lance, bouclier, outre, bijoux, chapelet };
/** Coud dans la géométrie les objets permanents d'une tenue : [['sabre', {...}], ...]. */
export function equiper(b, t, detail) {
  b.tissu = null; b.matiere = MATIERES.cuir; b.parCouleur = { ...VRAIES, [nuance(FER, '#ffffff', 0.3)]: MATIERES.metal };
  for (const [nom, o] of t.objets || []) {
    if (!detail && (nom === 'bijoux' || nom === 'chapelet' || AFFAIRES[nom])) continue; // de loin, dans la foule, on ne les voit pas
    b.matiere = MATIERES.cuir; const faire = () => (COUSUS[nom] ?? AFFAIRES[nom])(b, t, o || {}, detail);
    if (nom === 'sacoche') { bandouliere(b, t, CUIR, 1, detail); b.accrocher([0.166 * t.carrure + 0.022, 0.93, 0], 0.036, [PIECE.robe, PIECE.gilet], faire); } else if (nom === 'sabre') b.accrocher([0.185 * t.carrure + 0.014, 1.03, t.burnous && !t.burnous.rejete ? 0.03 : 0.1], 0.024, [PIECE.robe, PIECE.gilet], faire); else faire();
  }
}

// ——— Accessoires de geste ———
const cache = new Map();
const FABRIQUES = {
  ...OBJETS_ETAL(MATIERES, eclat, virer),
  // Pièce d'échecs tournée dans l'ivoire (chatrandj) : la tête à l'origine, le pied vers -Y.
  piece(b) {
    b.matiere = MATIERES.ivoire;
    const P = [[0.0062, 0.0015], [0.004, 0.0052], [-0.0005, 0.0074], [-0.005, 0.0056], [-0.0072, 0.004], [-0.0084, 0.0062], [-0.0098, 0.004], [-0.017, 0.0052], [-0.0245, 0.0082], [-0.0262, 0.0098], [-0.0275, 0.0086], [-0.031, 0.0115], [-0.035, 0.0118]];
    b.fuseau(P.map(([y, r]) => ({ c: [0, y, 0], rx: r, av: r })), { n: 28, sub: 3, couleur: '#8f7f62', os: 'x', nuancer: (r, a, p, c) => eclat(c, 0.75 + 0.35 * Math.min(1, Math.hypot(p[0], p[2]) / 0.009)) });
  },
  // Lampe à huile dans sa cage de cuivre : l'anneau à l'origine, dans le poing, le reste pend.
  lanterne(b) {
    b.matiere = MATIERES.metal; const L = '#5d4a2c';
    b.meche(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [0.016 * Math.sin(a) * 0.4, -0.012 + 0.018 * Math.cos(a), 0.018 * Math.sin(a), 0.0022]; }), { n: 6, sub: 1, couleur: L, os: 'x' });
    b.fuseau([[-0.03, 0.004], [-0.045, 0.011], [-0.062, 0.034], [-0.075, 0.05], [-0.08, 0.052], [-0.084, 0.045]].map(([y, r]) => ({ c: [0, y, 0], rx: r, av: r })), { n: 12, sub: 2, couleur: L, os: 'x' });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, s = Math.sin(a) * 0.043, c = Math.cos(a) * 0.043; b.tige([s, -0.08, c], [s * 1.05, -0.185, c * 1.05], 0.0028, 0.0028, L, 'x', 5); }
    b.fuseau([[-0.18, 0.047], [-0.186, 0.052], [-0.196, 0.05], [-0.206, 0.03], [-0.21, 0.004]].map(([y, r]) => ({ c: [0, y, 0], rx: r, av: r })), { n: 12, sub: 2, couleur: L, os: 'x' });
    b.boule([0, -0.135, 0], 0.03, 0.044, 0.03, '#e8c48a', 'x', 10, 8);
  },
  // Repères : manche le long de +Y, prise de la main haute à l'origine.
  balai(b) {
    b.tige([0, 0.18, 0], [0, -1.02, 0], 0.012, 0.014, BOIS, 'x', 12);
    b.rouleau([0, -1.02, 0], 0.024, 0.024, 0.008, '#8c2f39', 'x', { n: 16, m: 8 });
    b.fuseau([{ c: [0, -1.0, 0], rx: 0.022, av: 0.022 }, { c: [0, -1.12, 0], rx: 0.07, av: 0.034 }, { c: [0, -1.31, 0], rx: 0.13, av: 0.045 }], { n: 40, sub: 4, forme: (a) => 1 + 0.06 * Math.cos(a * 10), couleur: '#cba25a', os: 'x', nuancer: (r, a, p, c, m) => eclat(c, 1 + (m - 1) * 4) });
  },
  marteau(b) {
    // Tenu au poing : manche vers l'avant de la main (+Z).
    b.tige([0, 0, -0.07], [0, 0, 0.25], 0.012, 0.0135, BOIS, 'x', 12);
    b.coussin([0, -0.012, 0.25], 0.044, 0.13, 0.048, FER, 'x', { n: 20, m: 8, carre: 6, eff: 0.88 });
  },
  caisse(b) {
    const c = '#c79a58', f = '#8f6534';
    b.fuseau([{ c: [0, -0.12, 0], rx: 0.17, av: 0.13 }, { c: [0, 0.0, 0], rx: 0.205, av: 0.16 }, { c: [0, 0.1, 0], rx: 0.215, av: 0.17 }], { n: 32, sub: 7, couleur: c, os: 'x', haut: false, nuancer: (r, a, p, q) => virer(q, f, 0.35 + 0.35 * Math.cos(a * 16) * Math.cos(p[1] * 90)) });
    b.rouleau([0, 0.1, 0], 0.213, 0.168, 0.014, f, 'x', { n: 32, m: 7 });
    b.matiere = MATIERES.peau; const fig = ['#33202f', '#41293a', '#5a5f38', '#2a1a28', '#4d4a30'], V = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = 0; i < 27; i++) {
      const a = i * 2.4, r = 0.034 * Math.sqrt(i), t = 0.023 + 0.005 * Math.sin(i * 5.1), o = [Math.sin(a) * r * 1.08, 0.105 - r * 0.2 + 0.012 * Math.sin(i * 3.7), Math.cos(a) * r * 0.82], [A, U, W] = V;
      A.set(Math.sin(i * 2.9) * 0.9, 0.5 + 0.5 * Math.sin(i * 1.3), Math.cos(i * 4.1) * 0.9).normalize(); U.set(A.y, -A.x, 0.01).normalize(); W.crossVectors(A, U);
      const P = [[-0.95, 0.12], [-0.8, 0.55], [-0.35, 0.96], [0.15, 0.94], [0.65, 0.56], [1.05, 0.24], [1.45, 0.13], [1.75, 0.08]];
      b.grille(P.length - 1, 11, (q, j) => { const e = (j / 11) * Math.PI * 2, k = P[q][1] * t * (1 + 0.03 * Math.sin(e * 5)), s = Math.sin(e) * k, c2 = Math.cos(e) * k, h = P[q][0] * t; return [o[0] + A.x * h + U.x * s + W.x * c2, o[1] + A.y * h + U.y * s + W.y * c2, o[2] + A.z * h + U.z * s + W.z * c2]; }, fig[i % 5], 'x', { bas: true, haut: true, nuancer: (q, j, p, c) => { eclat(c, 0.75 + 0.5 * Math.abs(Math.sin(j * 2.6 + i))); if (q > 4) virer(c, '#5d6136', 0.3 * (q - 4)); virer(c, '#7d7a80', 0.14 * Math.max(0, Math.sin(q * 2 + j + i))); } });
    }
  },
  // Bâton de marche, poli par la main : la prise à l'origine, le pied au sol.
  baton(b) {
    b.meche([[0.006, 0.42, 0.01, 0.019], [-0.006, 0.36, 0, 0.0165], [0.004, 0.1, 0.004, 0.014], [-0.004, -0.3, -0.004, 0.0135], [0.004, -0.7, 0, 0.0125], [0, -1.04, 0, 0.011]], { n: 9, sub: 3, couleur: '#5a4029', os: 'x', bouts: true, nuancer: (u, a, p, c) => eclat(c, 0.85 + 0.2 * Math.sin(u * 23)) });
  },
  // Faucille : manche court dans l'axe de la main, lame en croissant.
  faucille(b) {
    b.tige([0, 0, -0.06], [0, 0, 0.09], 0.013, 0.0145, BOIS, 'x', 10);
    b.meche(Array.from({ length: 9 }, (_, i) => { const a = -0.5 + (i / 8) * 3.1; return [0, 0.15 - 0.17 * Math.cos(a), 0.15 + 0.17 * Math.sin(a), 0.017 * (1 - (i / 8) ** 2.2) + 0.002]; }), { n: 6, sub: 3, couleur: FER, os: 'x', aplat: 0.16, ref: [1, 0, 0] });
  },
  // Calame de roseau taillé, le bec noir d'encre.
  calame(b) { b.tige([0, 0.1, 0], [0, -0.055, 0], 0.0042, 0.0038, '#7d6338', 'x', 7); b.tige([0, -0.055, 0], [0, -0.078, 0], 0.0036, 0.0006, '#1a1310', 'x', 6); },
  corde(b) {
    b.tige([0, 9, 0], [0, -1.1, 0], 0.0135, 0.0135, '#c9a56a', 'x', 8);
    for (let i = 0; i < 24; i++) b.rouleau([0, -1 + i * 0.16, 0], 0.012, 0.012, 0.0045, '#a5824a', 'x', { n: 8, m: 4, iz: 0.5, bosse: 0 });
  },
};

/** Accessoire de geste (géométrie partagée entre personnages). */
export function creerAccessoire(nom) {
  let g = cache.get(nom);
  if (!g) {
    const b = new Batisseur(['x']); b.parCouleur = VRAIES;
    FABRIQUES[nom](b);
    g = b.geometrie(false);
    cache.set(nom, g);
  }
  const m = new THREE.Mesh(g, MATIERE);
  m.castShadow = true;
  m.name = nom;
  return m;
}
