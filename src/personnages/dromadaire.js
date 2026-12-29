// Dromadaire : marche à l'amble, charges de caravane ou selle, version couchée.
import { nuance } from './corps/batisseur.js';
import { modelerBete } from './corps/betes_corps.js';
import { animerQuadrupede } from './corps/quadrupede.js';
import { hasard } from './corps/maths.js';

const MESURES = {
  hanche: [0, 1.52, -0.62], epaule: [0, 1.45, 0.5], dos: [1.5, -0.08], selle: [2.06, -0.02],
  cou: [[1.4, 0.78], [1.5, 1.22]], tete: [2.05, 1.5], machoire: [2.0, 1.56], oreille: [0.062, 2.12, 1.47], oeil: [0, 2.07, 1.63],
  queue: [[1.55, -0.9], [1.35, -0.98], [1.12, -1.0]], couche: 0.62,
  ant: { x: 0.17, y: [1.12, 0.63, 0.2, 0.08], z: [0.42, 0.47, 0.43, 0.5] },
  post: { x: 0.17, y: [1.4, 1.02, 0.68, 0.2, 0.08], z: [-0.62, -0.46, -0.76, -0.7, -0.63] },
};
const ROBES = ['#c79a62', '#b98852', '#d8b480', '#a8794a', '#cba878'];
const CORPS = [
  [-0.95, 1.46, 0.05, 0.08, 0.1], [-0.86, 1.4, 0.17, 0.2, 0.24], [-0.62, 1.38, 0.25, 0.26, 0.27], [-0.4, 1.36, 0.27, 0.36, 0.25], [-0.2, 1.34, 0.29, 0.6, 0.3],
  [0.0, 1.32, 0.3, 0.7, 0.36], [0.2, 1.32, 0.3, 0.52, 0.4], [0.4, 1.32, 0.27, 0.32, 0.4], [0.6, 1.33, 0.23, 0.27, 0.34], [0.78, 1.36, 0.15, 0.19, 0.24], [0.86, 1.38, 0.06, 0.09, 0.12],
];

function modeler(couleur, o, graine) {
  const r = hasard(graine), dos = nuance(couleur, '#5a3420', 0.34);
  return modelerBete({
    mesures: MESURES, n: 14, corps: CORPS, couleurs: { robe: couleur, ventre: nuance(couleur, '#f4ead6', 0.18), dos, nez: nuance(couleur, '#5a3a30', 0.45), genou: nuance(couleur, '#4a3020', 0.45), pied: nuance(couleur, '#4a3428', 0.55) },
    peindre: (i, j) => { const k = Math.min(j, 13 - j); return k === 0 && i > 1 && i < 8 ? dos : k === 1 && i > 3 && i < 6 ? nuance(couleur, dos, 0.55) : k >= 5 ? nuance(couleur, '#f4ead6', 0.14) : couleur; },
    // Cou en col de cygne : il plonge avant de remonter.
    cou: [
      [1.36, 0.62, 0.17, 0.25, 0.25, 1.35, 'poitrail'], [1.3, 0.84, 0.115, 0.17, 0.18, 1.4, ['poitrail', 0.5, 'cou1', 0.5]], [1.32, 1.05, 0.095, 0.135, 0.145, 1.2, 'cou1'],
      [1.45, 1.24, 0.085, 0.12, 0.125, 0.8, ['cou1', 0.5, 'cou2', 0.5]], [1.66, 1.36, 0.077, 0.105, 0.105, 0.4, 'cou2'], [1.88, 1.43, 0.072, 0.095, 0.095, 0.25, 'cou2'], [2.05, 1.475, 0.068, 0.08, 0.085, 0.2, ['cou2', 0.4, 'tete', 0.6]],
    ],
    nuque: [2.1, 1.43], incl: -1.2,
    tete: [[0, 0.05, 0.045, 0.06], [0.08, 0.082, 0.072, 0.09], [0.18, 0.084, 0.075, 0.092], [0.29, 0.06, 0.052, 0.074], [0.38, 0.054, 0.052, 0.056], [0.455, 0.056, 0.05, 0.05], [0.49, 0.042, 0.034, 0.036]],
    oeil: [0.185, 0.034, 0.074, 0.02], oreille: [0.03, 0.075, -0.035, 0.022],
    ant: [
      [1.5, 0.48, 0.06, 0.16, 0.16, 0], [1.25, 0.45, 0.095, 0.15, 0.15, 0.5], [1.05, 0.43, 0.08, 0.1, 0.1, 1], [0.83, 0.455, 0.056, 0.066, 0.066, 1], [0.68, 0.468, 0.056, 0.066, 0.058, 1.3, 'genou'], [0.58, 0.468, 0.052, 0.06, 0.056, 1.7, 'genou'],
      [0.48, 0.458, 0.04, 0.042, 0.046, 2], [0.28, 0.437, 0.036, 0.038, 0.042, 2], [0.2, 0.44, 0.044, 0.046, 0.05, 2.5], [0.11, 0.48, 0.05, 0.06, 0.056, 3], [0.05, 0.505, 0.082, 0.105, 0.085, 3.6, 'pied'], [0.0, 0.51, 0.09, 0.118, 0.092, 4, 'pied'],
    ],
    post: [
      [1.55, -0.6, 0.08, 0.18, 0.2, 0], [1.34, -0.59, 0.13, 0.21, 0.22, 0.55], [1.12, -0.52, 0.11, 0.16, 0.19, 1], [0.98, -0.52, 0.078, 0.105, 0.12, 1.65], [0.82, -0.65, 0.054, 0.07, 0.07, 2], [0.71, -0.745, 0.049, 0.06, 0.068, 2.3, 'genou'], [0.63, -0.755, 0.047, 0.054, 0.062, 2.7, 'genou'],
      [0.5, -0.74, 0.039, 0.042, 0.046, 3], [0.28, -0.712, 0.035, 0.037, 0.041, 3], [0.2, -0.695, 0.043, 0.045, 0.049, 3.5], [0.11, -0.655, 0.049, 0.058, 0.055, 4], [0.05, -0.63, 0.078, 0.1, 0.08, 4.6, 'pied'], [0.0, -0.625, 0.086, 0.112, 0.088, 5, 'pied'],
    ],
    queue: [[1.57, -0.88, 0.035, 'bassin'], [1.36, -0.97, 0.024, 'queue1'], [1.14, -1.0, 0.02, 'queue2'], [1.02, -1.0, 0.045, 'queue3', dos], [0.82, -1.0, 0.008, 'queue3', dos]],
    plus(b, k) {
      // Toison sur la bosse et sous la gorge
      for (let i = 0; i < 9; i++) { const z = -0.2 + r() * 0.42, a = (r() - 0.5) * 0.9, p = k.surface(z, a, -0.012); b.boule(p, 0.055, 0.045, 0.06, i % 2 ? dos : nuance(couleur, dos, 0.5), k.peser(z), 5, 3); }
      for (let i = 0; i < 5; i++) b.tige([0, 1.24 + i * 0.07, 0.98 + i * 0.075], [0, 1.1 + i * 0.085, 1.03 + i * 0.08], 0.045, 0.004, dos, i < 3 ? 'cou1' : 'cou2', 4);
      for (const s of [1, -1]) b.boule(k.surTete(0.44, 0.036, s * 0.026), 0.008, 0.014, 0.008, '#2a1712', 'tete', 5, 3);
      b.fuseau([[0.3, 0.036, -0.055], [0.4, 0.04, -0.043], [0.465, 0.034, -0.035]].map(([l, w, v]) => ({ c: k.surTete(l, v), rx: w, av: 0.024, ar: 0.026, incl: -1.2 })), { n: 6, couleur: nuance(couleur, '#5a3a30', 0.35), os: 'machoire' });
      licol(b, k);
      if (o.charge) charger(b, k, r);
      if (o.selle) seller(b, k);
    },
  });
}

function licol(b, k) {
  const l = '#8c2f39', or = '#e9a21b';
  b.fuseau([0.31, 0.335].map((d) => ({ c: k.surTete(d, 0), rx: 0.063, av: 0.058, ar: 0.075, incl: -1.2 })), { n: 8, couleur: l, os: 'tete', bas: false, haut: false });
  for (const s of [1, -1]) {
    b.tige(k.surTete(0.05, 0, s * 0.079), k.surTete(0.32, -0.01, s * 0.064), 0.008, 0.008, l, 'tete', 4);
    b.fuseau([{ c: k.surTete(0.12, -0.04, s * 0.088), rx: 0.01, av: 0.01 }, { c: k.surTete(0.18, -0.16, s * 0.09), rx: 0.024, av: 0.024 }], { n: 5, couleur: or, os: 'tete' });
  }
}

/** Couverture rayée qui épouse le dos, de z0 à z1. */
function couverture(b, k, z0, z1, a, couleurs) {
  b.grille(6, 14, (i, j) => k.surface(z0 + ((z1 - z0) * i) / 6, -a + (2 * a * j) / 14, 0.02), (i, j) => couleurs[Math.min(j, 13 - j) % couleurs.length], (i, j, p) => k.peser(p[2]), { ferme: false });
}

/** Charge de caravane : ballots de laine, jarres, tapis roulés, cordes. */
function charger(b, k, r) {
  couverture(b, k, -0.55, 0.42, 1.5, ['#8c2f39', '#e8c98f', '#8c2f39', '#2f6f8f', '#e8c98f', '#b5623c', '#e9a21b']);
  const T = ['#b5623c', '#c9a56a', '#2f6f8f', '#8c2f39', '#7c8450'], un = () => T[Math.floor(r() * T.length)];
  for (const s of [1, -1]) {
    const c1 = un(), c2 = nuance(c1, '#1d1430', 0.2);
    b.fuseau([[-0.5, 0.13, 0.2], [-0.44, 0.19, 0.27], [-0.05, 0.215, 0.31], [0.34, 0.19, 0.27], [0.4, 0.13, 0.2]].map(([z, w, h]) => ({ c: [s * 0.47, 1.33, z], rx: w, av: h, ar: h })), { n: 10, axe: 'z', carre: 3, couleur: (i, j) => (j % 5 === 0 ? c2 : c1), os: 'tronc' });
    for (const z of [-0.3, 0.2]) b.fuseau([z - 0.014, z + 0.014].map((q) => ({ c: [s * 0.47, 1.33, q], rx: 0.217, av: 0.312, ar: 0.312 })), { n: 10, axe: 'z', carre: 3, couleur: '#e8d3a4', os: 'tronc', bas: false, haut: false });
    // Jarre ou couffin accroché derrière
    if (r() < 0.6) b.fuseau([[1.0, 0.04], [1.08, 0.1], [1.22, 0.13], [1.33, 0.08], [1.38, 0.05], [1.42, 0.065]].map(([y, w]) => ({ c: [s * 0.4, y + 0.1, -0.68], rx: w, av: w })), { n: 8, couleur: (i) => (i === 2 ? '#e8c98f' : '#b5623c'), os: 'bassin' });
  }
  // Tapis roulés en travers, au-dessus du bât
  const roul = (y, z, l, w, c) => b.grille(3, 7, (i, j) => { const a = (j / 7) * Math.PI * 2; return [(-1 + (2 * i) / 3) * l, y + Math.sin(a) * w, z + Math.cos(a) * w]; }, (i) => (i === 1 ? c : nuance(c, '#f4ead6', 0.35)), 'tronc', { bas: true, haut: true });
  roul(1.82, 0.27, 0.48, 0.085, un()); roul(1.86, -0.34, 0.46, 0.09, un()); if (r() < 0.7) roul(2.02, -0.02, 0.4, 0.075, un());
  b.tige([-0.3, 1.72, 0.28], [0.3, 1.72, 0.28], 0.02, 0.02, '#7a4f2c', 'tronc', 5);
}

/** Selle de méhariste : assise devant la bosse, pommeau en croix, tapis à franges. */
function seller(b, k) {
  couverture(b, k, -0.4, 0.42, 1.35, ['#2b3560', '#e9a21b', '#8c2f39', '#f4ead6', '#8c2f39', '#2b3560', '#e9a21b']);
  const S = [[0.34, 0.11, 2.36], [0.27, 0.13, 2.2], [0.17, 0.19, 2.08], [-0.02, 0.22, 2.05], [-0.17, 0.2, 2.1], [-0.25, 0.17, 2.34], [-0.28, 0.12, 2.42]];
  b.grille(6, 6, (i, j) => { const u = -1 + j / 3; return [u * S[i][1], S[i][2] - 0.09 * u * u, S[i][0]]; }, (i, j) => (i === 0 || i === 5 ? '#d8a93f' : j === 0 || j === 5 ? '#d8a93f' : '#8c2f39'), 'tronc', { ferme: false });
  b.fuseau([{ c: [0, 1.75, 0.03], rx: 0.27, av: 0.36 }, { c: [0, 2.0, 0.03], rx: 0.2, av: 0.24 }, { c: [0, 2.04, 0.03], rx: 0.18, av: 0.2 }], { n: 10, couleur: (i, j) => (j % 2 ? '#8c2f39' : '#6b2430'), os: 'tronc', haut: true });
  b.boite([0, 2.42, 0.36], 0.05, 0.16, 0.03, '#d8a93f', 'tronc'); b.boite([0, 2.44, 0.36], 0.16, 0.04, 0.03, '#d8a93f', 'tronc');
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const z = -0.36 + i * 0.09, p = k.surface(z, s * 1.35, 0.03); b.ruban([[p[0], p[1], z, 0, 0.018], [p[0] * 1.03, p[1] - 0.15, z, 0, 0.022]], i % 2 ? '#e9a21b' : '#8c2f39', k.peser(z)); }
}

const cache = new Map();
/**
 * @param {{ couleur?: string, charge?: boolean, selle?: boolean, couche?: boolean, graine?: number, taille?: number }} options
 * Sans précision : chargé. `selle: true` : monté (l'enfant de .selle s'y assoit, monte: d.cavalier).
 */
export function creerDromadaire(options = {}) {
  const graine = options.graine ?? 1, selle = !!options.selle, charge = options.charge ?? !selle;
  const couleur = options.couleur || options.couleurs?.robe || ROBES[Math.abs(Math.floor(graine * 2.7)) % ROBES.length];
  const variante = graine % 6, cle = [couleur, selle, charge, variante].join();
  let g = cache.get(cle);
  if (!g) cache.set(cle, (g = modeler(couleur, { selle, charge }, variante + 1)));
  const bete = animerQuadrupede(g, MESURES, {
    foulees: [[0, 1.2], [1.3, 2.1], [2.5, 2.9], [5, 3.9], [9, 5.2], [14, 6.6]], transitions: [2.9, 7, 13], lent: 'amble', portee: 1.0, broute: [0.55, 0.75, -0.5], etend: 0.5, nod: 2.2,
    rumine: true, dromadaire: true, couche: options.couche, couCouche: -0.12, echelle: options.taille || 1, queue: 0.5, plein: 0.6,
  }, { rayon: 2.8, graine });
  bete.groupe.name = 'dromadaire';
  bete.hauteur = 2.3;
  bete.maj(0.0001, {});
  return bete;
}
