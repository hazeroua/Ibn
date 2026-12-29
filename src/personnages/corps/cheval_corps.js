// Modelé des équidés (cheval barbe, âne) : corps, encolure, tête, membres, crins, harnachement.
import { Batisseur, nuance } from './batisseur.js';
import { planOs, MEMBRES } from './quadrupede.js';
import { hasard, borner, mixer } from './maths.js';

/** Mesures du cheval barbe : 1,48 m au garrot, dos court, encolure rouée. */
export const MESURES = {
  hanche: [0, 1.22, -0.5], epaule: [0, 1.18, 0.4], dos: [1.2, -0.05], selle: [1.435, 0],
  cou: [[1.22, 0.54], [1.54, 0.8]], tete: [1.775, 0.93], machoire: [1.62, 1.0], oreille: [0.043, 1.8, 0.905], oeil: [0.08, 1.672, 1.03],
  queue: [[1.29, -0.71], [1.08, -0.83], [0.78, -0.88]], couche: 0.42,
  ant: { x: 0.145, y: [0.93, 0.5, 0.175, 0.075], z: [0.38, 0.42, 0.41, 0.47] },
  post: { x: 0.14, y: [1.12, 0.83, 0.56, 0.18, 0.075], z: [-0.5, -0.33, -0.67, -0.62, -0.555] },
  extras: [['crin1', 'cou1', 0, 1.45, 0.62], ['crin2', 'cou2', 0, 1.72, 0.83], ['toupet', 'tete', 0, 1.8, 0.95], ['renes', 'tronc', 0, 1.56, 0.24]],
};

const poidsCorps = (x, y, z) => {
  if (z < -0.42) return 'bassin';
  if (z < -0.12) { const t = (z + 0.42) / 0.3; return ['bassin', 1 - t, 'tronc', t]; }
  if (z < 0.12) return 'tronc';
  if (z < 0.36) { const t = (z - 0.12) / 0.24; return ['tronc', 1 - t, 'poitrail', t]; }
  return 'poitrail';
};
const CORPS = [
  // z, centre y, demi-largeur, haut, bas
  [-0.765, 1.2, 0.045, 0.07, 0.08], [-0.71, 1.14, 0.15, 0.17, 0.2], [-0.56, 1.12, 0.228, 0.27, 0.27], [-0.36, 1.1, 0.245, 0.29, 0.25], [-0.12, 1.08, 0.255, 0.285, 0.275],
  [0.12, 1.08, 0.255, 0.31, 0.31], [0.3, 1.1, 0.222, 0.36, 0.325], [0.46, 1.12, 0.19, 0.31, 0.28], [0.6, 1.12, 0.135, 0.2, 0.2], [0.665, 1.12, 0.055, 0.09, 0.1],
];
const lire = (z, k) => { let i = 1; while (i < CORPS.length - 1 && CORPS[i][0] < z) i++; const a = CORPS[i - 1], b = CORPS[i]; return mixer(a[k], b[k], borner((z - a[0]) / (b[0] - a[0]), 0, 1)); };
/** Point de la surface du corps à l'abscisse z et à l'angle a (0 = dos), écarté de e. */
export const surfaceCorps = (z, a, e = 0) => {
  const c = Math.cos(a), h = c > 0 ? lire(z, 3) : lire(z, 4);
  return [Math.sin(a) * (lire(z, 2) + e), lire(z, 1) + c * (h + e), z];
};

// Tête : axe incliné du sommet du crâne vers le bout du nez.
const NUQUE = [1.795, 0.905], AXE = [-0.8, 0.6], CHANFREIN = [0.6, 0.8], INCL = -0.6435;
const surTete = (l, v, x = 0) => [x, NUQUE[0] + AXE[0] * l + CHANFREIN[0] * v, NUQUE[1] + AXE[1] * l + CHANFREIN[1] * v];
const TETE = [[0, 0.05, 0.045, 0.06], [0.07, 0.078, 0.064, 0.105], [0.17, 0.086, 0.07, 0.132], [0.27, 0.068, 0.064, 0.098], [0.37, 0.05, 0.054, 0.066], [0.46, 0.05, 0.053, 0.058], [0.525, 0.046, 0.042, 0.05]];

/**
 * @param {object} c couleurs { robe, robeClaire, crins, membres, nez, liste, balzanes, harnais, tapis, or }
 * @param {{ harnache?: boolean, ane?: boolean, bat?: boolean }} o
 */
export function modelerEquide(c, o = {}, graine = 1) {
  const m = MESURES, b = new Batisseur(planOs(m).map((l) => l[0])), r = hasard(graine);
  b.ombrage = (x, y, z) => 1 - 0.2 * borner((0.95 - y) / 0.25, 0, 1) * (Math.abs(x) < 0.2 && y > 0.7 ? 1 : 0.2) - 0.1 * borner((y - 1.3) / -0.6, 0, 0.5);
  const fonce = nuance(c.robe, '#120b0a', 0.3), clair = c.robeClaire || nuance(c.robe, '#c98a4c', 0.25);

  b.fuseau(CORPS.map(([z, y, rx, av, ar]) => ({ c: [0, y, z], rx, av, ar })), {
    n: 14, axe: 'z', couleur: (i, j) => { const k = Math.min(j, 13 - j); return k === 0 ? fonce : k >= 5 ? clair : k === 4 && i > 1 && i < 7 ? clair : c.robe; },
    os: (i, j, p) => poidsCorps(p[0], p[1], p[2]),
  });
  encolure(b, c, fonce, clair, o);
  tete(b, c, fonce, clair, o);
  for (const n of MEMBRES) membre(b, n, c, clair);
  crins(b, c, r, o);
  if (o.harnache) harnais(b, c);
  if (o.bat) bat(b, c, r);
  const g = b.geometrie();
  g.userData.triangles = b.triangles;
  return g;
}

function encolure(b, c, fonce, clair, o) {
  const k = o.ane ? 0.88 : 1;
  const E = [
    [1.13, 0.4, 0.175, 0.26, 0.26, 0.85, 'poitrail'], [1.27, 0.545, 0.125, 0.2, 0.205, 0.8, ['poitrail', 0.55, 'cou1', 0.45]], [1.41, 0.67, 0.096, 0.158, 0.175, 0.7, 'cou1'],
    [1.55, 0.775, 0.08, 0.128, 0.152, 0.58, ['cou1', 0.5, 'cou2', 0.5]], [1.67, 0.85, 0.07, 0.108, 0.125, 0.48, 'cou2'], [1.775, 0.905, 0.058, 0.08, 0.075, 0.45, ['cou2', 0.4, 'tete', 0.6]],
  ];
  b.fuseau(E.map(([y, z, rx, av, ar, incl, os]) => ({ c: [0, y, z], rx: rx * k, av: av * k, ar: ar * k, incl, os })), {
    n: 10, couleur: (i, j) => { const q = Math.min(j, 9 - j); return q === 4 ? fonce : q === 0 ? clair : c.robe; }, bas: false,
  });
}

function tete(b, c, fonce, clair, o) {
  const nez = c.nez || '#2a1c1a';
  b.fuseau(TETE.map(([l, rx, av, ar]) => ({ c: surTete(l, 0), rx, av, ar, incl: INCL, os: 'tete' })), {
    n: 10, carre: 2.3, couleur: (i, j) => { const q = Math.min(j, 9 - j); return i >= 5 ? nez : i === 4 ? nuance(c.robe, nez, 0.55) : q >= 3 ? clair : c.robe; }, haut: true,
  });
  // Ganache et lèvre inférieure, mobiles
  b.fuseau([[0.3, 0.036, 0.03, 0.03, -0.075], [0.42, 0.036, 0.03, 0.028, -0.052], [0.505, 0.033, 0.022, 0.026, -0.042]].map(([l, rx, av, ar, v]) => ({ c: surTete(l, v), rx, av, ar, incl: INCL })), { n: 7, couleur: nez, os: 'machoire' });
  for (const s of [1, -1]) {
    const oe = surTete(0.155, 0.022, s * 0.078), O = s > 0 ? 'oreilleG' : 'oreilleD';
    b.boule(oe, 0.014, 0.021, 0.024, '#1a0f0c', 'tete', 7, 4);
    b.boite([oe[0] + s * 0.012, oe[1] + 0.008, oe[2] + 0.008], 0.005, 0.006, 0.006, '#ffffff', 'tete');
    // Paupière et arcade
    b.grille(2, 5, (i, j) => { const u = -1 + (2 * j) / 5, t = 0.35 + i * 0.75, e = Math.sqrt(1 - u * u * 0.8); return [oe[0] + s * (0.001 + 0.016 * Math.sin(Math.max(0.3, t)) * e), oe[1] + 0.0245 * Math.sin(t) * e, oe[2] + u * 0.026]; }, fonce, 'paupieres', { ferme: false });
    b.boule(surTete(0.5, 0.022, s * 0.035), 0.011, 0.014, 0.01, '#120a0a', 'tete', 6, 3);
    // Oreille en feuille
    const lo = o.ane ? 0.25 : 0.135, e0 = MESURES.oreille, w = o.ane ? 0.034 : 0.026;
    b.fuseau([{ c: [s * e0[0], e0[1] - 0.02, e0[2]], rx: w * 0.75, av: w * 0.6 }, { c: [s * (e0[0] + 0.01), e0[1] + lo * 0.45, e0[2] - 0.004], rx: w, av: w * 0.5 }, { c: [s * (e0[0] + 0.004), e0[1] + lo, e0[2] + 0.012], rx: 0.003, av: 0.003 }], {
      n: 6, couleur: (i, j) => (j === 0 || j === 5 ? nuance(c.robe, '#e0b083', o.ane ? 0.5 : 0.25) : i === 1 ? fonce : c.robe), os: O,
    });
  }
  if (c.liste === 'eclair') {
    // Barq : tache blanche en éclair, du front au chanfrein.
    const Z = [[0.045, 0.004, 0.02], [0.13, -0.024, 0.021], [0.135, 0.012, 0.024], [0.215, -0.012, 0.019], [0.22, 0.016, 0.017], [0.36, 0.0, 0.003]];
    const hauteur = (l) => { let i = 1; while (i < TETE.length - 1 && TETE[i][0] < l) i++; const a = TETE[i - 1], d = TETE[i]; return mixer(a[2], d[2], (l - a[0]) / (d[0] - a[0])); };
    b.grille(Z.length - 1, 2, (i, j) => { const [l, x, w] = Z[i], xx = x + (j - 1) * w; return surTete(l, hauteur(l) + 0.0055 - 1.1 * xx * xx * 6, xx); }, '#fbf5ea', 'tete', { ferme: false });
  } else if (c.liste) b.grille(3, 1, (i, j) => surTete([0.05, 0.16, 0.3, 0.44][i], [0.062, 0.073, 0.066, 0.058][i] + 0.002, (j ? 1 : -1) * [0.012, 0.02, 0.012, 0.014][i]), '#fbf5ea', 'tete', { ferme: false });
}

function membre(b, n, c, clair) {
  const av = n[0] === 'A', s = n[1] === 'G' ? 1 : -1, l = av ? MESURES.ant : MESURES.post, x = s * l.x;
  const H = 'haut' + n, M = 'milieu' + n, C = 'canon' + n, B = 'boulet' + n, S = 'sabot' + n;
  const blanc = c.balzanes && c.balzanes.includes(n), bas = blanc ? '#f4ead6' : c.membres, mi = nuance(c.robe, c.membres, 0.5), sabot = blanc ? '#b9a285' : '#2c211d';
  // y, z, demi-largeur, avant, arrière, os, couleur
  const R = av ? [
    [1.2, 0.4, 0.05, 0.13, 0.13, 'poitrail', c.robe], [1.04, 0.41, 0.078, 0.13, 0.13, ['poitrail', 0.55, H, 0.45], c.robe], [0.9, 0.39, 0.071, 0.095, 0.1, H, c.robe], [0.72, 0.4, 0.053, 0.066, 0.064, H, mi], [0.56, 0.415, 0.041, 0.047, 0.046, [H, 0.85, M, 0.15], c.membres],
    [0.5, 0.42, 0.044, 0.051, 0.046, [H, 0.5, M, 0.5], c.membres], [0.44, 0.416, 0.034, 0.036, 0.042, [H, 0.1, M, 0.9], c.membres], [0.3, 0.412, 0.0275, 0.029, 0.036, M, bas],
  ] : [
    [1.24, -0.48, 0.07, 0.17, 0.17, 'bassin', c.robe], [1.08, -0.47, 0.105, 0.19, 0.2, ['bassin', 0.45, H, 0.55], c.robe], [0.92, -0.42, 0.095, 0.15, 0.19, [H, 0.9, M, 0.1], c.robe], [0.8, -0.44, 0.073, 0.1, 0.12, [H, 0.35, M, 0.65], clair], [0.68, -0.555, 0.05, 0.066, 0.066, M, mi],
    [0.585, -0.65, 0.039, 0.05, 0.057, [M, 0.7, C, 0.3], c.membres], [0.53, -0.665, 0.039, 0.046, 0.053, [M, 0.3, C, 0.7], c.membres], [0.45, -0.655, 0.0325, 0.036, 0.04, C, c.membres], [0.31, -0.637, 0.029, 0.031, 0.036, C, bas],
  ];
  const D = av ? M : C, zb = l.z[l.z.length - 2], zs = l.z[l.z.length - 1];
  R.push([0.205, zb, 0.033, 0.034, 0.043, [D, 0.7, B, 0.3], bas], [0.165, zb + 0.008, 0.034, 0.035, 0.046, [D, 0.3, B, 0.7], bas], [0.115, (zb + zs) / 2 + 0.004, 0.029, 0.031, 0.033, B, bas], [0.078, zs, 0.04, 0.045, 0.043, [B, 0.4, S, 0.6], sabot], [0.0, zs + 0.012, 0.052, 0.064, 0.05, S, sabot]);
  b.fuseau(R.map(([y, z, rx, a, ar, os, coul]) => ({ c: [x, y, z], rx, av: a, ar, os, coul })), { n: 7, bas: false, haut: true });
}

function crins(b, c, r, o) {
  const noir = c.crins, reflet = nuance(noir, '#8a5a3a', 0.22);
  // Ligne de crête : du garrot à la nuque
  const L = [[1.47, 0.36, 'poitrail'], [1.48, 0.42, 'crin1'], [1.525, 0.49, 'crin1'], [1.59, 0.555, 'crin1'], [1.655, 0.62, 'crin1'], [1.72, 0.68, 'crin2'], [1.785, 0.745, 'crin2'], [1.832, 0.81, 'crin2'], [1.85, 0.87, 'crin2']];
  const fixe = (y) => (y < 1.6 ? 'cou1' : 'cou2');
  if (o.ane) {
    for (let i = 1; i < L.length; i++) b.tige([0, L[i][0] - 0.06, L[i][1] + 0.03], [0, L[i][0] + 0.015, L[i][1] - 0.01], 0.034, 0.02, i % 2 ? noir : reflet, fixe(L[i][0]), 4);
  } else {
    // Mèches qui versent à droite, plus longues au milieu
    for (let i = 1; i < L.length; i++) {
      const [y, z, os] = L[i], lg = (0.27 + 0.1 * Math.sin((i / L.length) * Math.PI)) * (0.85 + 0.3 * r()), f = fixe(y);
      for (const s of i % 3 === 0 ? [-1, 1] : [-1]) {
        const q = s > 0 ? 0.6 : 1;
        b.grille(3, 3, (k, j) => {
          const t = k / 3, u = j / 3 - 0.5, chute = lg * q * t;
          return [s * (0.012 + 0.095 * Math.sin(Math.min(1, t * 1.3) * 1.5) + 0.012 * (j % 2)), y - 0.03 + 0.03 * Math.sin(t * 2.5) - chute * 0.95 + u * 0.05, z + 0.02 + u * (0.15 - 0.06 * t) - 0.035 * t];
        }, (k, j) => ((i + j) % 2 ? noir : reflet), (k) => [os, k / 3, f, 1 - k / 3], { ferme: false });
      }
    }
    b.grille(2, 2, (k, j) => { const p = surTete(0.0 + 0.085 * k, 0.05 + 0.016 * k, (j - 1) * (0.03 - 0.009 * k)); return p; }, (k, j) => (j ? noir : reflet), (k) => ['toupet', k / 2, 'tete', 1 - k / 2], { ferme: false });
  }
  // Queue
  const Q = o.ane
    ? [[1.29, -0.7, 0.024, 'bassin'], [1.12, -0.79, 0.018, 'queue1'], [0.85, -0.83, 0.016, 'queue2'], [0.72, -0.84, 0.036, 'queue3'], [0.52, -0.84, 0.008, 'queue3']]
    : [[1.31, -0.69, 0.034, 'bassin'], [1.24, -0.775, 0.042, 'queue1'], [1.08, -0.84, 0.06, ['queue1', 0.5, 'queue2', 0.5]], [0.88, -0.87, 0.075, 'queue2'], [0.68, -0.885, 0.07, ['queue2', 0.3, 'queue3', 0.7]], [0.48, -0.89, 0.046, 'queue3'], [0.34, -0.895, 0.008, 'queue3']];
  b.fuseau(Q.map(([y, z, w, os], i) => ({ c: [0, y, z], rx: w, av: w * 0.75, incl: i < 2 ? -0.9 : 0, os })), { n: 7, couleur: (i, j) => ((i + j) % 2 ? noir : o.ane && i < 2 ? c.robe : reflet), forme: (a, i) => 1 + (i > 2 ? 0.12 * Math.sin(a * 3) : 0) });
}

function harnais(b, c) {
  const cuir = c.harnais || '#7a2f2a', or = c.or || '#d8a93f', tapis = c.tapis || '#8c2f39', fond = nuance(tapis, '#1d1430', 0.25);
  // Tapis brodé : bandes, losanges d'or, bord clair, franges
  const Z = [-0.4, -0.36, -0.24, -0.12, 0.0, 0.12, 0.2, 0.24], n = 14, A = 1.72;
  b.grille(Z.length - 1, n, (i, j) => { const a = -A + (2 * A * j) / n, p = surfaceCorps(Z[i], a, 0.016); if (Math.abs(a) > 1.4) p[0] *= 1.03; return p; }, (i, j) => {
    const k = Math.min(j, n - 1 - j), bz = i === 0 || i === Z.length - 2;
    if (k === 0 || bz) return or;
    if (k === 1) return '#f4ead6';
    return (i + k) % 2 ? tapis : (i + k) % 4 === 0 ? '#2f6f8f' : fond;
  }, (i, j, p) => poidsCorps(...p), { ferme: false });
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    const z = -0.38 + i * 0.075, p = surfaceCorps(z, s * A, 0.02);
    b.ruban([[p[0] * 1.03, p[1], z, 0, 0.014], [p[0] * 1.05, p[1] - 0.06, z, 0, 0.018]], i % 2 ? or : tapis, poidsCorps(0, 0, z));
  }
  // Selle : siège creux, pommeau dressé, haut troussequin enveloppant
  const S = [[0.19, 0.055, 1.6], [0.165, 0.085, 1.575], [0.12, 0.115, 1.465], [0.02, 0.155, 1.43], [-0.1, 0.17, 1.43], [-0.2, 0.175, 1.475], [-0.285, 0.15, 1.53], [-0.335, 0.105, 1.575]];
  b.grille(S.length - 1, 8, (i, j) => { const [z, w, y] = S[i], u = -1 + j / 4; return [u * w, y - Math.abs(u) ** 2.2 * (i === 0 || i === 7 ? 0.09 : 0.1), z + (i > 5 ? 0.075 * u * u : i < 2 ? -0.03 * u * u : 0)]; },
    (i, j) => (i === 0 || i === 6 ? or : j === 0 || j === 7 ? or : i === 1 || i === 5 ? cuir : nuance(cuir, '#c0603a', 0.4)), 'tronc', { ferme: false });
  b.grille(S.length - 1, 8, (i, j) => { const [z, w, y] = S[i], u = -1 + j / 4, sol = surfaceCorps(z, u * 0.72, 0.02); return [u * w * 0.98 + (Math.abs(u) === 1 ? u * 0.012 : 0), Math.min(sol[1], y - 0.02), z + (i > 5 ? 0.02 : 0)]; }, fond, 'tronc', { ferme: false });
  for (const s of [1, -1]) {
    // Quartiers, étrivières et larges étriers barbes
    b.grille(3, 3, (i, j) => { const a = s * (0.62 + 0.42 * i), z = -0.13 + 0.1 * j + (j - 1.5) * -0.012 * i; return surfaceCorps(z, a, 0.034); }, (i, j) => (i === 2 ? or : cuir), (i, j, p) => poidsCorps(...p), { ferme: false });
    b.ruban([[s * 0.25, 1.32, 0.02, 0, 0.014], [s * 0.315, 1.05, 0.04, 0, 0.012], [s * 0.345, 0.86, 0.08, 0, 0.012]], cuir, 'tronc');
    b.boite([s * 0.345, 0.782, 0.1], 0.1, 0.012, 0.17, or, 'tronc'); b.boite([s * 0.396, 0.83, 0.1], 0.008, 0.1, 0.15, or, 'tronc', 0.5); b.boite([s * 0.294, 0.83, 0.1], 0.008, 0.1, 0.15, or, 'tronc', 0.5);
  }
  // Sangle, collier de poitrail à pompons
  b.grille(1, 12, (i, j) => surfaceCorps(0.06 + 0.06 * i, 1.6 + (3.08 * j) / 12, 0.012), cuir, 'tronc', { ferme: false });
  b.grille(1, 10, (i, j) => { const u = -1 + j / 5, a = u * 1.55; return [Math.sin(a) * (0.235 - 0.015 * Math.cos(a)), 1.2 - 0.13 * Math.cos(a) + (i ? 0.02 : -0.02), 0.27 + 0.4 * Math.cos(a) ** 0.8]; }, or, 'poitrail', { ferme: false });
  for (let k = -2; k <= 2; k++) { const a = k * 0.42; b.fuseau([{ c: [Math.sin(a) * 0.225, 1.195 - 0.13 * Math.cos(a), 0.285 + 0.4 * Math.cos(a) ** 0.8], rx: 0.012, av: 0.012 }, { c: [Math.sin(a) * 0.23, 1.11 - 0.13 * Math.cos(a), 0.29 + 0.4 * Math.cos(a) ** 0.8], rx: 0.022, av: 0.022 }], { n: 5, couleur: k % 2 ? '#e9a21b' : tapis, os: 'poitrail' }); }
  // Bride : têtière, frontal, muserolle, pompon, rênes
  const cercle = (l, e, coul) => { let i = 1; while (i < TETE.length - 1 && TETE[i][0] < l) i++; const A0 = TETE[i - 1], B0 = TETE[i], t = (l - A0[0]) / (B0[0] - A0[0]); const w = [1, 2, 3].map((k) => mixer(A0[k], B0[k], t) + e); b.fuseau([-0.011, 0.011].map((d) => ({ c: surTete(l + d, 0), rx: w[0], av: w[1], ar: w[2], incl: INCL })), { n: 10, carre: 2.3, couleur: coul, os: 'tete', bas: false, haut: false }); };
  cercle(0.075, 0.006, or); cercle(0.36, 0.006, cuir);
  for (const s of [1, -1]) {
    b.tige(surTete(0.08, -0.01, s * 0.086), surTete(0.36, -0.012, s * 0.058), 0.007, 0.007, cuir, 'tete', 4);
    b.fuseau([{ c: surTete(0.1, -0.02, s * 0.092), rx: 0.01, av: 0.01 }, { c: surTete(0.2, -0.1, s * 0.098), rx: 0.022, av: 0.022 }], { n: 5, couleur: '#e9a21b', os: 'tete' });
    b.boule(surTete(0.42, -0.03, s * 0.054), 0.008, 0.016, 0.016, or, 'tete', 6, 3);
    b.tige(surTete(0.42, -0.03, s * 0.058), [s * 0.03, 1.56, 0.24], 0.0065, 0.0065, cuir, 'tete', 4, 'renes');
  }
}

/** Bât d'âne et deux couffins chargés. */
function bat(b, c, r) {
  const paille = '#c79a58', f = '#8f6534';
  b.grille(5, 10, (i, j) => surfaceCorps(-0.34 + i * 0.1, -1.35 + 0.27 * j, 0.025), (i, j) => (j % 3 ? '#b5623c' : '#e8c98f'), (i, j, p) => poidsCorps(...p), { ferme: false });
  const fruits = ['#d9772f', '#7c8450', '#e9a21b', '#8c2f39'];
  for (const s of [1, -1]) {
    b.fuseau([{ c: [s * 0.36, 0.86, -0.08], rx: 0.09, av: 0.17 }, { c: [s * 0.39, 1.05, -0.08], rx: 0.14, av: 0.22 }, { c: [s * 0.4, 1.24, -0.08], rx: 0.155, av: 0.24 }], { n: 10, couleur: (i, j) => ((i + j) % 2 ? paille : f), os: 'tronc', haut: false });
    for (let i = 0; i < 13; i++) b.boule([s * 0.4 + (r() - 0.5) * 0.2, 1.24 + r() * 0.05, -0.08 + (r() - 0.5) * 0.36], 0.052, 0.048, 0.052, fruits[(i + (s > 0 ? 1 : 0)) % 4], 'tronc', 6, 4);
  }
  b.tige([-0.3, 1.27, -0.08], [0.3, 1.27, -0.08], 0.018, 0.018, f, 'tronc', 5);
}
