// Coiffes : turbans enroulés, foulard, voile, casque enturbanné, bonnet de Tamerlan, chéchia.
import { nuance } from './batisseur.js';
import { YT, surface } from './tete.js';
import { gabarit, poidsBuste } from './vetements.js';

const TAU = Math.PI * 2;


/** Turban : calotte puis rouleaux croisés. c : { type, couleur, accent, pan, volume } */
function turban(b, c, detail) {
  const n = detail ? 13 : 8, m = 4, v = c.volume ?? 1;
  const clair = nuance(c.couleur, '#ffffff', 0.18), fonce = nuance(c.couleur, '#5a3a6a', 0.16);
  const R = (y, rx, rz, tube, ix, iz, coul) => b.rouleau([0, YT + y, -0.008], rx, rz, tube, coul, 'tete', { n, m, ix, iz, aplat: 1.12, bosse: 0.07 });
  // Deux bandes croisées en V sur le front, une bande de tête, un tour supérieur.
  R(0.088, 0.077, 0.095, 0.0215 * v, -0.1, 0.17, c.couleur);
  R(0.09, 0.078, 0.096, 0.0215 * v, -0.1, -0.19, clair);
  if (detail) R(0.113, 0.069 + 0.006 * v, 0.086 + 0.006 * v, 0.0235 * v, -0.02, 0.09, fonce);
  R(0.137, 0.046 + 0.012 * v, 0.06 + 0.014 * v, 0.026 * v, 0.03, -0.08, c.couleur);
  b.fuseau([{ c: [0, YT + 0.1, -0.01], rx: 0.074, av: 0.092 }, { c: [0, YT + 0.14, -0.01], rx: 0.052 + 0.01 * v, av: 0.066 + 0.01 * v }], { n: detail ? 10 : 7, couleur: c.accent || clair, os: 'tete', bas: false, haut: [0, 0.014 + 0.014 * v, 0] });
  if (v > 1.15) R(0.156, 0.034 + 0.012 * v, 0.046 + 0.012 * v, 0.022 * v, 0.05, 0.1, clair);
  if (c.pan !== false && detail) pan(b, c.couleur, c.longueur ?? 0.3);
}

/** Pan d'étoffe libre derrière la tête. */
function pan(b, couleur, l, x = 0.03) {
  b.grille(3, 2, (i, j) => {
    const t = i / 3, w = 0.018 + 0.016 * t;
    return [x + (j - 1) * w, YT + 0.075 - l * t, -0.122 - 0.022 * Math.sin(t * 2.4) - (j === 1 ? 0.009 : 0) + (j - 1) * w * 0.7];
  }, (i) => (i === 2 ? nuance(couleur, '#2a1712', 0.25) : couleur), (i) => ['pan', i / 3, 'tete', 1 - i / 3], { ferme: false });
}

/** Chèche de nomade : turban, étoffe sous le menton et sur la nuque. */
function cheche(b, c, detail) {
  turban(b, { ...c, pan: true, longueur: 0.36 }, detail);
  foulardCou(b, c.couleur, detail, 1.12);
  if (!detail) return;
  // Bande qui encadre le visage
  b.grille(8, 2, (i, j) => {
    const a = -2.5 + (5 * i) / 8, y = 0.03 - 0.145 * Math.cos(a / 2.5 * 1.4) ** 2;
    const p = surface(Math.max(y, -0.112), a * 0.62 + Math.sign(a) * 0.35 * Math.min(1, Math.abs(a)), 0.012, null);
    return [p[0] * (1 + 0.03 * j), YT + y - 0.012 - j * 0.016, p[2] - 0.004 - 0.012 * j];
  }, nuance(c.couleur, '#1d1430', 0.12), 'tete', { ferme: false });
}

/** Foulard noué autour du cou. */
export function foulardCou(b, couleur, detail, k = 1, avecPan = false) {
  const n = detail ? 12 : 8, f = nuance(couleur, '#8c2f39', 0.22), os = ['torse', 0.55, 'cou', 0.45];
  b.rouleau([0, 1.478, 0.006], 0.058 * k, 0.06 * k, 0.021 * k, couleur, os, { n, m: 4, ix: 0.2, bosse: 0.2 });
  b.rouleau([0, 1.455, 0.004], 0.071 * k, 0.07 * k, 0.02 * k, f, os, { n, m: 4, ix: 0.32, iz: 0.12, bosse: 0.2 });
  if (!avecPan) return;
  b.boule([0.035, 1.45, 0.088], 0.02, 0.018, 0.016, couleur, 'torse', 6, 4);
  b.grille(2, 2, (i, j) => [0.045 + 0.012 * i + (j - 1) * (0.014 + 0.013 * i), 1.445 - 0.07 * i, 0.094 + 0.014 * i + (j === 1 ? 0.007 : 0)], (i) => (i ? f : couleur), 'torse', { ferme: false });
  b.grille(3, 2, (i, j) => [-0.03 - 0.02 * i + (j - 1) * (0.018 + 0.012 * i), 1.47 - 0.075 * i, -0.078 - 0.028 * i - (j === 1 ? 0.008 : 0)], couleur, 'torse', { ferme: false });
}

/** Voile de femme : couvre la tête, tombe sur les épaules et le dos. */
function voile(b, c, detail, t) {
  const n = detail ? 18 : 12, m = detail ? 6 : 5, g = gabarit(t).corps;
  const f = nuance(c.couleur, '#5a3a6a', 0.14), bas = c.bas ?? 1.02;
  // Coque de tête : bord au-dessus du front, le long des joues, puis chute sur la nuque.
  const bord = (a) => { const q = Math.abs(a) > Math.PI ? TAU - Math.abs(a) : Math.abs(a); return q < 0.62 ? 0.078 : q < 0.85 ? 0.05 : -0.165; };
  b.grille(m, n, (i, j) => {
    let a = (j / n) * TAU; if (a > Math.PI) a -= TAU;
    const h = bord(a), t = (i / m) ** 0.9, y = h + (0.134 - h) * t;
    const large = 0.014 + 0.012 * Math.max(0, Math.min(1, (0.03 - y) / 0.16)) + (i === 0 ? 0.004 : 0);
    const p = surface(Math.max(y, -0.04), a, large, null);
    p[1] = YT + y + 0.018 * t; if (Math.abs(a) > 2) p[2] -= 0.012;
    return p;
  }, (i, j) => (i === 0 ? c.accent || f : (i + j) % 3 ? c.couleur : f), (i, j, p) => (p[1] < 1.5 ? ['tete', 0.4, 'cou', 0.6] : 'tete'), { haut: [0, 0.01, 0] });
  // Pèlerine : du cou aux hanches, ouverte devant.
  const T = [[1.52, 0.088, 0.092, 0.1], [1.455, 0.12, 0.092, 0.11], [1.41, 0.195, 0.12, 0.128], [1.3, 0.24, 0.142, 0.145], [1.16, 0.245, 0.15, 0.155], [bas, 0.25, 0.155, 0.17]];
  const o = 0.16;
  b.fuseau(T.map(([y, rx, av, ar]) => ({ c: [0, y, 0], rx, av: Math.max(av, g.av * 0.9), ar })), {
    n: detail ? 16 : 9, arc: [o, TAU - o], forme: (a, i) => 1 + (i > 2 ? 0.035 * Math.cos(a * 8) : 0),
    couleur: (i, j) => (i === T.length - 2 ? c.accent || f : j % 2 ? c.couleur : f),
    os: (i, j, p) => (p[1] > 1.5 ? ['cou', 0.5, 'tete', 0.5] : p[1] > 1.35 ? ['torse', 1 - Math.min(0.55, Math.abs(p[0]) * 2.4), 'bras' + (p[0] > 0 ? 'G' : 'D'), Math.min(0.55, Math.abs(p[0]) * 2.4)] : poidsBuste(p[0], p[1], p[2], 0.9)),
  });
}

/** Casque conique ceint d'un turban. */
function casque(b, c, detail) {
  const n = detail ? 12 : 8, acier = c.accent || '#8d9299', vif = nuance(acier, '#ffffff', 0.25);
  b.fuseau([
    { c: [0, YT + 0.07, -0.008], rx: 0.091, av: 0.112 }, { c: [0, YT + 0.12, -0.008], rx: 0.084, av: 0.1 },
    { c: [0, YT + 0.165, -0.01], rx: 0.058, av: 0.066 }, { c: [0, YT + 0.2, -0.011], rx: 0.024, av: 0.026 }, { c: [0, YT + 0.255, -0.012], rx: 0.004, av: 0.004 },
  ], { n, couleur: (i, j) => (j % 3 === 0 ? vif : acier), os: 'tete', bas: false });
  const f = nuance(c.couleur, '#5a3a4a', 0.2);
  b.rouleau([0, YT + 0.086, -0.008], 0.085, 0.104, 0.02, c.couleur, 'tete', { n, m: 5, iz: 0.13, ix: -0.06, bosse: 0.07 });
  b.rouleau([0, YT + 0.092, -0.008], 0.085, 0.104, 0.02, f, 'tete', { n, m: 5, iz: -0.13, ix: -0.06, bosse: 0.07 });
  // Camail sur la nuque et les joues
  b.fuseau([{ c: [0, YT + 0.075, -0.004], rx: 0.088, av: 0.104 }, { c: [0, YT - 0.05, -0.004], rx: 0.094, av: 0.108 }, { c: [0, YT - 0.155, -0.006], rx: 0.125, av: 0.105 }], {
    n: detail ? 12 : 8, arc: [0.78, TAU - 0.78], couleur: (i, j) => ((i + j) % 2 ? nuance(acier, '#1d1430', 0.35) : nuance(acier, '#1d1430', 0.5)),
    os: (i) => (i < 2 ? 'tete' : ['torse', 0.6, 'cou', 0.4]),
  });
  if (c.pan !== false && detail) pan(b, c.couleur, 0.26);
}

/** Bonnet pointu à bord de fourrure de Tamerlan. */
function bonnet(b, c, detail) {
  const n = detail ? 14 : 8, or = c.accent || '#d8a93f';
  b.fuseau([
    { c: [0, YT + 0.075, -0.008], rx: 0.092, av: 0.112 }, { c: [0, YT + 0.13, -0.01], rx: 0.09, av: 0.105 }, { c: [0, YT + 0.15, -0.011], rx: 0.08, av: 0.094 },
    { c: [0, YT + 0.21, -0.016], rx: 0.05, av: 0.058 }, { c: [0, YT + 0.265, -0.022], rx: 0.018, av: 0.02 }, { c: [0, YT + 0.28, -0.023], rx: 0.006, av: 0.006 },
  ], { n, couleur: (i, j) => (i === 1 ? or : j % 4 === 0 ? or : j % 2 ? c.couleur : nuance(c.couleur, '#1d1430', 0.2)), os: 'tete', bas: false });
  b.boule([0, YT + 0.29, -0.023], 0.014, 0.016, 0.014, '#a3262e', 'tete', 6, 4);
  b.rouleau([0, YT + 0.086, -0.008], 0.09, 0.108, 0.026, '#5b4231', 'tete', { n: detail ? 18 : 9, m: 5, ix: -0.08, bosse: 0.16, aplat: 1.15 });
}

/** Petite chéchia de feutre. */
function chechia(b, c, detail) {
  const n = detail ? 12 : 8;
  b.fuseau([
    { c: [0, YT + 0.072, -0.01], rx: 0.091, av: 0.112 }, { c: [0, YT + 0.1, -0.012], rx: 0.089, av: 0.108 }, { c: [0, YT + 0.15, -0.016], rx: 0.074, av: 0.088 },
  ], { n, couleur: (i, j) => (i === 0 ? nuance(c.couleur, '#1d1430', 0.2) : c.couleur), os: 'tete', bas: false, haut: [0, 0.006, 0] });
}

const COIFFES = { turban, cheche, voile, casque, bonnet, chechia };
/** Pose la coiffe décrite par t.coiffe. */
export function coiffer(b, t, detail) {
  if (t.coiffe) COIFFES[t.coiffe.type](b, t.coiffe, detail, t);
}
