/**
 * Le camp serré le long du chemin : bagages, armes en faisceaux, dormeurs, traîneaux, abris, et les hommes autour des feux.
 * Complète `bivouac.js`. Statut [P]. Rien à moins de 3,4 m de l'axe, sauf les premiers plans du récit (voir en bas).
 */
import { creerFoule } from '../../personnages/humain.js';
import { FEUX_CHEMIN } from './dehors.js';

const GIVRE = [0.08, 0.05, 0.38], BOUE = [0.35, 0.05, 0.18], PI = Math.PI;
const neige = (x, z, k = 0.5) => ['paquet_neige', x, z, { k, boueux: 0.25 }];
const autourDuFeu = (x, z, s, n) => ({ nom: 'autour du feu ' + n, x, z, sale: BOUE, objets: [
  ['dormeur', s * 2.5, -1.5, { a: 0.4 + n }], ['dormeur', s * 3.1, 0.4, { a: 1.5 + n * 0.7 }], ['tas_coussins', s * 2.1, 1.7, { n: 3 }], ['buches', s * 1.3, -2.1, { n: 12, a: 0.5 }], ['marmite', -s * 1.05, 0.9, {}], ['ecuelle', -s * 1.4, 0.45, {}], ['ecuelle', s * 1.2, 0.9, {}], ['outre', s * 1.7, -0.6, {}], ['os', -s * 1.3, -0.6, { n: 6 }], ['pain', s * 1.35, 0.3, {}], ['ballot', s * 3.4, -2.3, {}], ['bouclier', s * 3.3, -1.7, { rx: 1.15, y: 0.32, a: -s }], ['casque', s * 1.9, 0.75, {}], neige(-s * 1.8, 1.6)],
  traces: [['tache', 0, 0, 2.2, 'boue', {}], ['tache', 0.4, 0.3, 1.3, 'cendre', {}], ['pas', [[-s * 3, -3], [-s * 1.4, -1], [-s * 1.3, 1.2]], 'boue', {}]] });
const bagages = (x, z, a, n, haut) => ({ nom: 'les bagages ' + n, x, z, a, sale: GIVRE, objets: [
  ['tas_coffres', 0, 0, { n: 3, haut }], ['tas_etoffes', 1.3, 0.2, { soie: false }], ['ballot', -1.0, 0.1, {}], ['ballot', -0.95, 0.12, { y: 0.48, l: 0.7 }], ['ballot', -1.75, 0.3, { a: 1.2 }], ['sac', 0.6, 0.85, {}], ['sac', 0.95, 1.05, { couche: true }], ['grande_jarre', -0.4, 0.95, {}], ['corde_lovee', 0.1, 1.2, {}], ['bride', -1.3, 1.0, {}], ['selle', 2.2, 0.55, {}], neige(1.8, -0.4, 0.6), neige(-1.5, -0.4, 0.55)], traces: [['tache', 0, 0.9, 1.7, 'boue', {}]] });
const armes = (x, z, a, n) => ({ nom: 'les armes de la dizaine ' + n, x, z, a, sale: GIVRE, objets: [
  ['faisceau', 0, 0, { n: 7 }], ['faisceau', 1.5, 0.5, { n: 5, h: 2.1 }], ['tas_armes', -1.3, 0.4, { n: 5 }], ['tas_armes', 0.75, 1.2, { n: 3 }], ['bouclier', 0.5, -0.35, { rx: 1.15, y: 0.32, a: 2.6 }], ['tambour', 2.3, 0.1, { k: 0.34 }], ['botte', 1.6, 1.3, {}], neige(0.1, 0.1, 0.45), neige(-0.6, -0.4, 0.5)], traces: [['tache', 0, 0.6, 1.6, 'neige_sale', {}]] });

export const CAMP_SERRE = [
  ...FEUX_CHEMIN.map(([x, z], i) => autourDuFeu(x, z, Math.sign(x), i + 1)),
  bagages(6.1, 131.5, -1.9, 1, 'etoffes'), bagages(-5.4, 119.5, 1.6, 2, 'cuivres'), bagages(5.8, 104.5, -1.5, 3, 'livres'), bagages(-5.6, 95.5, 1.5, 4, 'etoffes'), bagages(5.6, 74.5, -1.4, 5, 'cuivres'), bagages(-5.8, 63.5, 1.7, 6, 'livres'), bagages(5.6, 38.5, -1.5, 7, 'etoffes'), bagages(-5.4, 27.5, 1.3, 8, 'cuivres'),
  armes(-5.3, 131.8, 1.4, 1), armes(5.4, 116.5, -1.6, 2), armes(-5.2, 86, 1.7, 3), armes(5.4, 60.5, -1.4, 4), armes(-5.4, 48.5, 1.5, 5), armes(5.5, 28, -1.7, 6),
  { nom: 'le butin qu’on trie', x: 5.6, z: 86.5, a: -1.4, sale: GIVRE, objets: [['tas_cuivres', 0, 0, { k: 0.6, n: 14 }], ['tas_cuivres', 1.3, 0.3, { k: 0.5, n: 10 }], ['tas_livres', -1.2, 0.5, { k: 0.5, n: 6 }], ['traineau', 0.4, -1.5, { a: 1.4, charge: false }], ['tas_coffres', 0.3, -1.4, { y: 0.36, n: 2 }], ['zellige_brise', -0.3, 1.2, { n: 18, k: 0.4 }], ['lampe_mosquee', 0.8, 1.1, { couchee: true }], ['tissu_jete', 1.7, 1.0, { l: 1.4, soie: true, couleur: 0x6e2a22 }]], traces: [['tache', 0, 0.4, 1.6, 'boue', {}]] },
  { nom: 'le linge raidi de gel', x: -6.6, z: 55, a: 1.5, sale: GIVRE, objets: [['linge', 0, 0, { h: 1.9, n: 5 }], ['piquet', -1.7, 0, { t: 2.2 }], ['piquet', 1.7, 0, { t: 2.2 }], ['baquet', 0.4, 0.9, {}], ['seau', -0.5, 1.1, { plein: 'eau' }], ['corbeille', 1.1, 1.0, {}]], traces: [['tache', 0.2, 0.8, 1.1, 'eau', {}]] },
  { nom: 'la charrette des blessés', x: -5.9, z: 79.5, a: 0.4, sale: BOUE, objets: [['charrette', 0, 0, { brisee: false }], ['dormeur', 0, 0, { y: 0.68, a: 1.5 }], ['tissu_jete', 0.9, 0.9, { l: 1.1 }], ['seau', 1.1, 0.2, {}], ['brins', 0, 0.9, { k: 1.2, n: 120 }], ['botte', -1.0, 1.2, {}]], traces: [['tache', 0.7, 0.6, 0.6, 'sang', { force: 0.7 }]] },
  // ——— Premiers plans du récit : le rempart, le pied du mur, le chemin ———
  { nom: 'la bannière du sultan, laissée au rempart', x: -7.75, z: 1.5, y: 12, sale: [0.1, 0.1, 0.3], objets: [['banniere', 0, 0, { a: 0.5, h: 5.0, l: 0.95 }], ['bouclier', 0.9, -0.3, { rx: 1.15, y: 0.75, a: 2.8 }], ['lance', 1.35, 0.1, { rx: 0.12, rz: 0.08 }], ['lance', 1.6, 0.05, { rx: 0.1, rz: -0.05 }], ['casque', 0.5, -0.8, { y: 0.42 }], ['carquois', -0.5, -0.9, { y: 0.42 }]] },
  { nom: 'l’échelle d’assaut', x: -3.1, z: 4.9, a: 0, sale: GIVRE, objets: [['echelle', 0, 0, { a: 0.05, rx: -0.36, h: 8 }], ['echelle', -2.6, 1.7, { a: 0.9, rx: 1.5, h: 5, y: 0.1 }]] },
  { nom: 'flèches perdues dans la neige', x: 1.42, z: 9.35, sale: [0.05, 0, 0.3], objets: [['lance', 0, 0, { rz: 0.42, rx: 0.12, l: 1.5, t: 0.9 }], ['bouclier', -0.45, -0.5, { rx: 0.5, y: 0.08 }], ['casque', 0.35, -0.75, { rz: 1.2, y: 0.06 }], ['fleches', -0.7, -1.2, { n: 6 }], neige(0.1, 0.05, 0.3)] },
  { nom: 'tout près du chemin', x: 3.95, z: 33.6, sale: GIVRE, objets: [['faisceau', 0, 0, { n: 5, h: 2.2 }], ['tas_armes', 0.6, 0.6, { n: 4 }], ['ballot', 0.4, -0.7, {}], neige(0, 0.2, 0.4)] },
];

/** Abris serrés près du chemin : [x, z, yourte ?, taille]. */
export const ABRIS = [[-13.4, 21, 1, 0.95], [12.6, 24.5, 0, 0.9], [-12.6, 33, 0, 1], [13.6, 46, 1, 1], [-13.2, 43.5, 1, 1.05], [-12.4, 52.5, 0, 0.9], [13, 55.5, 0, 1.05], [-12.8, 66.5, 1, 0.95], [13.2, 69.5, 1, 1], [-13.4, 73.5, 0, 1], [12.8, 77, 0, 0.9], [13.4, 91, 1, 1.05], [-12.6, 92.5, 0, 0.95], [-14.4, 100, 1, 1], [13, 98, 0, 1], [13.4, 108, 1, 0.95], [-12.4, 113.5, 0, 1.05], [-13.4, 121, 1, 1], [14.4, 117, 0, 1], [12.4, 133, 0, 0.95], [-12.2, 131.5, 0, 0.9]];

/** Les hommes du camp : autour de chaque feu, assis ou debout, tournés vers la chaleur ; quelques-uns vont d'un feu à l'autre. */
export function creerHommes(sol, r) {
  const L = [], tenues = ['nomade', 'soldat', 'porteur', 'nomade', 'marchand'], entre = (a, b) => a + (b - a) * r();
  const ajouter = (x, z, angle, o) => L.push({ x, y: sol(x, z), z, angle, tenue: tenues[Math.floor(r() * tenues.length)], graine: L.length + 5, ...o });
  FEUX_CHEMIN.forEach(([x, z]) => { const s = Math.sign(x), n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = (s > 0 ? 0 : PI) + (i - (n - 1) / 2) * 0.72 + entre(-0.15, 0.15), assis = r() < 0.6, d = assis ? entre(1.45, 1.8) : entre(1.9, 2.4), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; ajouter(X, Z, Math.atan2(x - X, z - Z) + entre(-0.3, 0.3), { assis }); } });
  // Ceux qui s'affairent aux bagages, adossés, penchés, jamais alignés
  for (const [x, z, a, assis] of [[6.6, 130, 2, 0], [-6.4, 121, -1, 0], [-4.6, 118.3, 2.4, 1], [6.7, 103, -2.6, 0], [4.9, 87.6, -1.2, 1], [6.6, 85.4, 0.4, 0], [-6.3, 94, 0.7, 0], [-5.0, 81.2, 2.7, 0], [6.4, 75.8, -2, 0], [-4.8, 62, 1.9, 1], [-6.2, 65, 2.8, 0], [6.3, 59, -1, 0], [-6.0, 47, 0.8, 0], [4.8, 39.8, -1.9, 1], [-6.2, 28.8, 1.2, 0]]) ajouter(x, z, a, { assis: !!assis });
  for (const [x, z, a, v] of [[-10.5, 88, 0.2, 0.7], [11, 64, 3.0, 0.8], [-11.2, 58, 3.3, 0.6], [10.8, 101, 0.1, 0.7], [-10.6, 116, 3.0, 0.6]]) ajouter(x, z, a, { vitesse: v, marche: true, z0: z });
  const foule = creerFoule(L); foule.groupe.name = 'hommes du camp';
  return {
    groupe: foule.groupe, n: L.length,
    /** Seuls les marcheurs changent de place ; ils font vingt mètres, puis reviennent. */
    maj(dt) { for (const m of foule.membres) if (m.marche) { m.x += Math.sin(m.angle) * m.vitesse * dt; m.z += Math.cos(m.angle) * m.vitesse * dt; if (Math.abs(m.z - m.z0) > 10) { m.z = m.z0 + Math.sign(m.z - m.z0) * 10; m.angle += PI; } m.y = sol(m.x, m.z); } foule.maj(dt); },
  };
}
