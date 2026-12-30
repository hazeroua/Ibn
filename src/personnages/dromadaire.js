// Dromadaire : marche à l'amble, charges de caravane ou selle, version couchée.
import { MATIERES, eclat, lireDetail, munirDetail, niveau, nuance, virer } from './corps/batisseur.js';
import { peserCorps } from './corps/betes_corps.js';
import { CHAIR, MESURES, modelerDromadaire, surTete, surfaceTete } from './corps/dromadaire_corps.js';
import { animerQuadrupede } from './corps/quadrupede.js';
import { TAU, bosse, courbeDouce } from './corps/maths.js';

/** Sable, blanc cassé, fauve, brun grisé, fauve clair, brun. */
const ROBES = ['#a08c6e', '#cdc3ae', '#8a7258', '#564b43', '#b7a07c', '#6a5b4e'];
const K = { surTete, peser: peserCorps(MESURES), surface: CHAIR.surface };
function modeler(couleur, o, graine, detail) {
  return modelerDromadaire({ robe: couleur }, !!o.charge, (b, r, n) => {
    b.matiere = MATIERES.laine; licol(b, n);
    if (o.charge) charger(b, K, r, n);
    if (o.selle) seller(b, K, n);
  }, graine, detail);
}

/** Licol de laine tressée, posé sur la peau, avec ses pompons sombres. */
function licol(b, detail) {
  const l = '#4a302b', or = '#7d5f30', n = niveau(detail, 6, 9, 22), m = niveau(detail, 1, 1, 4);
  b.grille(m, n, (i, j) => { const a = (j / n) * TAU, c = Math.cos(a); return surfaceTete(0.3 + (i / m) * 0.028, a, (m > 1 && (i === 0 || i === m) ? 0.002 : 0.008) + (c < 0 ? 0.02 * c * c : 0)); }, l, 'tete', {});
  for (const s of [1, -1]) {
    b.meche((detail > 1 ? [0.03, 0.09, 0.15, 0.21, 0.27, 0.315] : [0.05, 0.18, 0.32]).map((q) => [...surfaceTete(q, s * 1.8, 0.006), 0.009]), { n: niveau(detail, 3, 3, 6), sub: niveau(detail, 1, 1, 2), couleur: l, os: 'tete', aplat: 0.5, ref: [s, 0, 0] });
    if (detail) { const p = surfaceTete(0.1, s * 1.8, 0.012); b.meche([[...p, 0.006], [p[0] + s * 0.006, p[1] - 0.045, p[2], 0.016], [p[0] + s * 0.008, p[1] - 0.12, p[2], 0.013]], { n: niveau(detail, 3, 5, 9), sub: niveau(detail, 1, 1, 2), couleur: or, os: 'tete' }); }
  }
}

/** Couverture rayée qui épouse le dos, de z0 à z1. */
function couverture(b, k, z0, z1, a, couleurs, detail) {
  const n = niveau(detail, 6, 14, 28), m = niveau(detail, 3, 5, 8);
  b.grille(m, n, (i, j) => k.surface(z0 + ((z1 - z0) * i) / m, -a + (2 * a * j) / n, 0.02), (i, j) => couleurs[Math.floor((Math.min(j, n - 1 - j) * 14) / n) % couleurs.length], (i, j, p) => k.peser(p[2]), { ferme: false });
}

/** Charge de caravane : ballots de laine, jarres, tapis roulés, cordes. */
function charger(b, k, r, detail) {
  couverture(b, k, -0.55, 0.42, 1.5, ['#4a302b', '#94866a', '#4a302b', '#2f4c5c', '#94866a', '#63432f', '#86692f'], detail);
  const T = ['#63432f', '#8a7650', '#2f4c5c', '#4a302b', '#555a3a'], un = () => T[Math.floor(r() * T.length)], n = niveau(detail, 6, 8, 16), sub = 1;
  // Sections d'un ballot : gonflé entre les cordes, étranglé sous elles.
  const B = [[-0.53, 0.05, 0.08], [-0.505, 0.13, 0.195], [-0.45, 0.188, 0.268], [-0.36, 0.212, 0.302], [-0.3, 0.198, 0.288], [-0.24, 0.217, 0.31], [-0.05, 0.226, 0.32], [0.14, 0.215, 0.308], [0.2, 0.198, 0.288], [0.26, 0.212, 0.302], [0.35, 0.186, 0.266], [0.405, 0.128, 0.19], [0.43, 0.05, 0.08]];
  for (const s of [1, -1]) {
    const c1 = un(), c2 = nuance(c1, '#1d1430', 0.5);
    b.fuseau((detail > 1 ? B : (detail ? [0, 1, 3, 4, 6, 8, 9, 11, 12] : [0, 2, 6, 10, 12]).map((i) => B[i])).map(([z, w, h]) => ({ c: [s * 0.47, 1.33, z], rx: w, av: h, ar: h })), { n, sub, axe: 'z', carre: 2.7, couleur: c1, os: 'tronc', nuancer: (q, a, p, c) => { virer(c, c2, 0.22 + 0.22 * Math.cos(a * 6 + 2 * Math.sin(p[2] * 9))); virer(c, c2, 0.5 * Math.max(bosse((p[2] + 0.3) ** 2, 0.035), bosse((p[2] - 0.2) ** 2, 0.035))); } });
    if (detail > 1) for (const z of [-0.3, 0.2]) b.fuseau([z - 0.013, z, z + 0.013].map((q, i) => ({ c: [s * 0.47, 1.33, q], rx: 0.2 + (i === 1 ? 0.01 : 0), av: 0.29 + (i === 1 ? 0.01 : 0), ar: 0.29 + (i === 1 ? 0.01 : 0) })), { n, axe: 'z', carre: 2.7, couleur: '#94866a', os: 'tronc', bas: false, haut: false });
    // Jarre accrochée derrière
    if (r() < 0.6) b.fuseau([[1.0, 0.04], [1.08, 0.1], [1.2, 0.13], [1.24, 0.128], [1.33, 0.08], [1.38, 0.05], [1.42, 0.065]].map(([y, w]) => ({ c: [s * 0.4, y + 0.1, -0.68], rx: w, av: w })), { n: niveau(detail, 4, 6, 12), sub: 1, couleur: (i) => (i === 2 ? '#94866a' : '#63432f'), os: 'bassin' });
  }
  // Tapis roulés en travers, au-dessus du bât : spirale visible au bout
  const rouler = (y, z, l, w, c) => {
    const m = niveau(detail, 1, 3, 5), X = m === 1 ? [-1, 1] : m === 3 ? [-1, -0.7, 0.7, 1] : [-1, -0.8, -0.7, 0.7, 0.8, 1], clair = nuance(c, '#a09580', 0.6);
    b.grille(m, niveau(detail, 5, 8, 14), (i, j) => { const a = (j / niveau(detail, 5, 8, 14)) * Math.PI * 2; return [X[i] * l, y + Math.sin(a) * w, z + Math.cos(a) * w]; }, (i) => (m === 5 ? i === 1 || i === 3 : i !== 1) && m > 1 ? clair : c, 'tronc', { bas: true, haut: true, nuancer: (i, j, p, q) => eclat(q, 1 + 0.08 * Math.sin(j * 2.1)) });
  };
  rouler(1.82, 0.27, 0.48, 0.085, un()); rouler(1.86, -0.34, 0.46, 0.09, un()); if (r() < 0.7) rouler(2.02, -0.02, 0.4, 0.075, un());
  b.tige([-0.3, 1.72, 0.28], [0.3, 1.72, 0.28], 0.02, 0.02, '#7a4f2c', 'tronc', niveau(detail, 3, 5, 9));
}

/** Selle de méhariste : assise devant la bosse, pommeau en palmette, tapis à franges. */
function seller(b, k, detail) {
  Object.assign(b.parCouleur, { '#7a6035': MATIERES.bois_fonce });
  couverture(b, k, 0.13, 0.66, 1.3, ['#232a45', '#86692f', '#4a302b', '#a09580', '#4a302b', '#232a45', '#86692f'], detail);
  // Tout le siège est dessiné autour de zéro puis posé sur le garrot, en avant de la bosse
  const AV = 0.44, BAS = -0.19, S = [[-0.28, 0.12, 2.13], [-0.25, 0.17, 2.12], [-0.18, 0.2, 2.12], [-0.02, 0.22, 2.05], [0.17, 0.19, 2.08], [0.27, 0.13, 2.2], [0.34, 0.1, 2.36]], n = niveau(detail, 5, 8, 16), m = niveau(detail, 4, 6, 12);
  b.grille(n, m, (i, j) => { const u = -1 + (2 * j) / m, z = -0.28 + (0.62 * i) / n; return [u * courbeDouce(S, z, 1), courbeDouce(S, z, 2) - 0.09 * Math.abs(u) ** 2.2 + BAS, z + AV]; }, (i, j) => (i === 0 || i === n - 1 || j === 0 || j === m - 1 ? '#7a6035' : '#4a302b'), 'tronc', { ferme: false });
  b.fuseau([{ c: [0, 1.56, AV + 0.03], rx: 0.25, av: 0.27 }, { c: [0, 1.67, AV + 0.03], rx: 0.24, av: 0.26 }, { c: [0, 1.78, AV + 0.03], rx: 0.205, av: 0.225 }, { c: [0, 1.845, AV + 0.03], rx: 0.17, av: 0.19 }], { n: niveau(detail, 7, 12, 24), sub: niveau(detail, 1, 1, 2), couleur: '#432a2a', os: 'tronc', haut: true, nuancer: (q, a, p, c) => eclat(c, 1 + 0.16 * Math.cos(a * 12)) });
  // Palmette arrondie : trois lobes bas, rien qui dessine une croix.
  b.meche([[0, 2.34, 0.345, 0.024], [0, 2.41, 0.362, 0.034], [0, 2.47, 0.37, 0.047], [0, 2.53, 0.372, 0.03], [0, 2.555, 0.372, 0.004]].map(([x, y, z, w]) => [x, y + BAS, z + AV, w]), { n: niveau(detail, 4, 6, 14), sub: niveau(detail, 1, 1, 3), couleur: '#7a6035', os: 'tronc', aplat: 0.42, ref: [0, 0, 1] });
  if (detail) for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    const z = 0.16 + i * 0.058, p = k.surface(z, s * 1.35, 0.03);
    b.meche([[p[0], p[1], z, 0.007], [p[0] * 1.02, p[1] - 0.07, z, 0.02], [p[0] * 1.03, p[1] - 0.15, z, 0.014]], { n: niveau(detail, 3, 3, 6), sub: niveau(detail, 1, 1, 2), couleur: i % 2 ? '#86692f' : '#4a302b', os: k.peser(z) });
  }
}

const cache = new Map();
/**
 * @param {{ couleur?: string, charge?: boolean, selle?: boolean, couche?: boolean, graine?: number, taille?: number, detail?: 0|1|2 }} options
 * reglerDetail(n) : 2 (proche), 1 (moyen), 0 (foule).
 * Sans précision : chargé. `selle: true` : monté (l'enfant de .selle s'y assoit, monte: d.cavalier).
 */
export function creerDromadaire(options = {}) {
  const graine = options.graine ?? 1, selle = !!options.selle, charge = options.charge ?? !selle;
  const couleur = options.couleur || options.couleurs?.robe || ROBES[Math.abs(Math.floor(graine * 2.7)) % ROBES.length];
  const variante = graine % 6, cle = [couleur, selle, charge, variante].join(), detail = lireDetail(options);
  const fabriquer = (n) => { let g = cache.get(cle + '/' + n); if (!g) cache.set(cle + '/' + n, (g = modeler(couleur, { selle, charge }, variante + 1, n))); return g; };
  const bete = animerQuadrupede(fabriquer(detail), MESURES, {
    foulees: [[0, 1.2], [1.3, 2.1], [2.5, 2.9], [5, 3.9], [9, 5.2], [14, 6.6]], transitions: [2.9, 7, 13], lent: 'amble', portee: 1.0, broute: [0.55, 0.75, -0.5], etend: 0.5, nod: 2.2,
    rumine: true, dromadaire: true, couche: options.couche, couCouche: -0.12, echelle: options.taille || 1, queue: 0.5, traine: 0.45, plein: 0.6,
  }, { rayon: 2.8, graine });
  munirDetail(bete, fabriquer, detail);
  bete.groupe.name = 'dromadaire';
  bete.hauteur = 2.3; bete.detailProche = 10;
  bete.maj(0.0001, {});
  return bete;
}
