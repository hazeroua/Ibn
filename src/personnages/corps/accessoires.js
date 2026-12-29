// Objets portés : ceux cousus dans la géométrie du personnage (sacoche, sabre, lance, bouclier, outre)
// et ceux qui n'apparaissent que le temps d'un geste (balai, marteau, corde, caisse).
import * as THREE from 'three';
import { Batisseur, MATIERE, nuance } from './batisseur.js';
import { PAUME, D } from './squelette.js';

const BOIS = '#7a4f2c', CUIR = '#7b4a2a', FER = '#8d9299', OR = '#d8a93f';

/** Sangle en travers du buste, de l'épaule droite (m = 1) ou gauche (m = -1) à la hanche opposée. */
function bandouliere(b, t, couleur, m = 1) {
  const os = ['bassin', 0.75, 'ventre', 0.25], x = 0.172 * t.carrure;
  const P = [[-0.075, 1.45, 0.03], [-0.06, 1.4, 0.108], [0.02, 1.3, 0.142], [0.1, 1.18, 0.13], [0.165, 1.06, 0.06], [x - 0.01, 0.99, 0.0], [0.14, 1.12, -0.09], [0.04, 1.28, -0.125], [-0.05, 1.41, -0.115], [-0.075, 1.45, -0.05], [-0.075, 1.465, -0.01], [-0.075, 1.45, 0.03]];
  b.grille(P.length - 1, 1, (i, j) => {
    const p = P[i], k = 1 + (t.carrure - 1) * 0.9;
    return [m * p[0] * k, p[1] + (j ? 0.014 : -0.014), p[2] * k + Math.sign(p[2]) * 0.006];
  }, couleur, (i) => (P[i][1] > 1.2 ? 'torse' : os), { ferme: false });
}

function sacoche(b, t) {
  const os = ['bassin', 0.75, 'ventre', 0.25], x = 0.166 * t.carrure;
  bandouliere(b, t, CUIR);
  b.boite([x + 0.022, 0.93, 0.0], 0.055, 0.15, 0.19, CUIR, os, 0.92);
  b.boite([x + 0.045, 0.965, 0.0], 0.018, 0.09, 0.18, nuance(CUIR, '#e8c98f', 0.18), os, 1.04);
  b.boite([x + 0.057, 0.93, 0.0], 0.006, 0.02, 0.022, OR, os);
  // Un livre dépasse
  b.boite([x + 0.012, 1.02, 0.02], 0.028, 0.07, 0.12, '#8c2f39', os);
  b.boite([x + 0.012, 1.057, 0.02], 0.018, 0.008, 0.112, '#f4ead6', os);
}

function sabre(b, t, o) {
  const os = 'bassin', x = 0.185 * t.carrure, f = o.fourreau || '#3b2a2a', P = [];
  for (let i = 0; i <= 6; i++) P.push([x + 0.012 + 0.012 * Math.sin(i), 1.03 - i * 0.075, 0.1 - i * 0.072 - 0.006 * i * i]);
  for (let i = 0; i < 6; i++) b.tige(P[i], P[i + 1], 0.021 - i * 0.0015, 0.0195 - i * 0.0015, i === 0 || i === 5 ? OR : f, os, 5);
  b.tige([x + 0.012, 1.035, 0.105], [x + 0.012, 1.1, 0.175], 0.012, 0.014, CUIR, os, 5);
  b.tige([x + 0.012, 1.005, 0.13], [x + 0.012, 1.07, 0.09], 0.009, 0.009, OR, os, 4);
  b.boule([x + 0.012, 1.112, 0.187], 0.017, 0.017, 0.017, OR, os, 6, 4);
}

function lance(b, t, o) {
  const [x, y, z] = PAUME, l = o.longueur ?? 1.45, base = -1.0;
  b.tige([x, y + base, z], [x, y + l, z], 0.0135, 0.0115, BOIS, 'outil', 6);
  if (o.pointe === false) { b.boule([x, y + l, z], 0.02, 0.024, 0.02, BOIS, 'outil', 6, 4); return; }
  b.fuseau([{ c: [x, y + l - 0.03, z], rx: 0.017, av: 0.017 }, { c: [x, y + l + 0.05, z], rx: 0.013, av: 0.013 }, { c: [x, y + l + 0.09, z], rx: 0.036, av: 0.008 }, { c: [x, y + l + 0.3, z], rx: 0.002, av: 0.002 }],
    { n: 6, couleur: (i) => (i ? nuance(FER, '#ffffff', 0.3) : OR), os: 'outil' });
  // Flamme d'étoffe sous le fer
  if (o.flamme) b.grille(4, 1, (i, j) => [x + 0.012 * Math.sin(i * 1.8), y + l - 0.08 - (j ? 0.13 * (1 - i / 4.3) : 0) - i * 0.012, z - 0.012 - i * 0.07], (i) => (i % 2 ? nuance(o.flamme, '#ffffff', 0.15) : o.flamme), 'outil', { ferme: false });
}

/** Bouclier rond en cuir : au bras gauche ('bras') ou dans le dos ('dos'). */
function bouclier(b, t, o) {
  const dos = o.place === 'dos', r = o.rayon ?? 0.27, n = 16;
  const c = dos ? [0, 1.2, -0.2 * t.carrure] : [D.epaule[0] + 0.085, D.poignet + 0.12, 0.01];
  const os = dos ? 'torse' : 'avantBrasG', cuir = o.couleur || '#8a5230', clair = nuance(cuir, '#e8c98f', 0.35), fonce = nuance(cuir, '#1d1430', 0.35);
  const R = [[0.03, 0.055, OR], [0.2, 0.05, clair], [0.55, 0.036, cuir], [0.88, 0.012, fonce], [1, 0, fonce]];
  b.grille(4, n, (i, j) => {
    const a = (j / n) * Math.PI * 2, q = R[i], p = [Math.sin(a) * q[0] * r, Math.cos(a) * q[0] * r];
    return dos ? [c[0] + p[0], c[1] + p[1], c[2] - q[1] * 1.3] : [c[0] + q[1] * 1.3, c[1] + p[1], c[2] + p[0]];
  }, (i, j) => (i === 2 && j % 4 === 0 ? OR : i === 1 && j % 2 ? cuir : R[i + (i < 3 ? 0 : 1)][2]), os, { bas: true });
}

function outre(b, t) {
  const z = -0.2 * t.carrure, p = '#6b4630', f = nuance(p, '#1d1430', 0.3);
  b.fuseau([
    { c: [-0.2, 1.33, z + 0.05], rx: 0.02, av: 0.02 }, { c: [-0.15, 1.27, z - 0.01], rx: 0.055, av: 0.06 }, { c: [0, 1.16, z - 0.045], rx: 0.1, av: 0.105 },
    { c: [0.13, 1.08, z - 0.03], rx: 0.09, av: 0.092 }, { c: [0.21, 1.05, z + 0.02], rx: 0.03, av: 0.03 },
  ].map((r) => ({ ...r, incl: 0 })), { n: 8, couleur: (i, j) => ((i + j) % 3 ? p : f), os: 'torse' });
  bandouliere(b, t, '#d8b67a', 1);
}

function bijoux(b) {
  b.rouleau([0, 1.452, 0.03], 0.075, 0.09, 0.006, OR, 'torse', { n: 12, m: 3, ix: 0.62 });
  b.boule([0, 1.385, 0.128], 0.014, 0.018, 0.007, '#2a9d8f', 'torse', 6, 3);
}

function chapelet(b, t) {
  const x = 0.165 * t.carrure;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    b.boule([x + 0.012, 0.99 + 0.055 * Math.cos(a), 0.075 + 0.026 * Math.sin(a)], 0.0075, 0.0075, 0.0075, '#5a2f1c', 'bassin', 4, 3);
  }
}

const COUSUS = { sacoche, sabre, lance, bouclier, outre, bijoux, chapelet };
/** Coud dans la géométrie les objets permanents d'une tenue : [['sabre', {...}], ...]. */
export function equiper(b, t, detail) {
  for (const [nom, o] of t.objets || []) {
    if (!detail && (nom === 'bijoux' || nom === 'chapelet')) continue;
    COUSUS[nom](b, t, o || {}, detail);
  }
}

// ——— Accessoires de geste ———
const cache = new Map();
const FABRIQUES = {
  // Repères : manche le long de +Y, prise de la main haute à l'origine.
  balai(b) {
    b.tige([0, 0.18, 0], [0, -1.02, 0], 0.012, 0.014, BOIS, 'x', 6);
    b.rouleau([0, -1.02, 0], 0.024, 0.024, 0.008, '#8c2f39', 'x', { n: 8, m: 4 });
    b.fuseau([{ c: [0, -1.0, 0], rx: 0.022, av: 0.022 }, { c: [0, -1.12, 0], rx: 0.07, av: 0.034 }, { c: [0, -1.31, 0], rx: 0.13, av: 0.045 }], { n: 12, forme: (a) => 1 + 0.09 * Math.cos(a * 6), couleur: (i, j) => (j % 2 ? '#d9b36a' : '#b98d45'), os: 'x' });
  },
  marteau(b) {
    // Tenu au poing : manche vers l'avant de la main (+Z).
    b.tige([0, 0, -0.07], [0, 0, 0.25], 0.012, 0.0135, BOIS, 'x', 6);
    b.boite([0, -0.012, 0.25], 0.042, 0.13, 0.046, FER, 'x', 0.88);
  },
  caisse(b) {
    const c = '#c79a58', f = '#8f6534';
    b.fuseau([{ c: [0, -0.12, 0], rx: 0.17, av: 0.13 }, { c: [0, 0.0, 0], rx: 0.205, av: 0.16 }, { c: [0, 0.1, 0], rx: 0.215, av: 0.17 }], { n: 12, couleur: (i, j) => ((i + j) % 2 ? c : f), os: 'x', haut: false });
    b.rouleau([0, 0.1, 0], 0.213, 0.168, 0.014, f, 'x', { n: 12, m: 4 });
    const fig = ['#5b2f55', '#6d3a5e', '#7c8450', '#4a2546'];
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4, r = 0.045 * Math.sqrt(i);
      b.boule([Math.sin(a) * r * 1.05, 0.12 - r * 0.22, Math.cos(a) * r * 0.8], 0.038, 0.034, 0.038, fig[i % 4], 'x', 6, 4);
    }
  },
  corde(b) {
    b.tige([0, 9, 0], [0, -1.1, 0], 0.0135, 0.0135, '#c9a56a', 'x', 5);
    for (let i = 0; i < 24; i++) b.rouleau([0, -1 + i * 0.16, 0], 0.012, 0.012, 0.0045, '#a5824a', 'x', { n: 5, m: 3, iz: 0.5, bosse: 0 });
  },
};

/** Accessoire de geste (géométrie partagée entre personnages). */
export function creerAccessoire(nom) {
  let g = cache.get(nom);
  if (!g) {
    const b = new Batisseur(['x']);
    FABRIQUES[nom](b);
    g = b.geometrie(false);
    cache.set(nom, g);
  }
  const m = new THREE.Mesh(g, MATIERE);
  m.castShadow = true;
  m.name = nom;
  return m;
}
