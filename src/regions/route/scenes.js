/**
 * Ce qui traîne sur la route de Fès et dans la cour du caravansérail : travail en cours, oublis, accidents, usure. Statut [P].
 * Même écriture que monde/decors/piste_scenes.js. BORD : `x` le long de la route, `c` 1 au nord, -1 au sud, `d` mètres de l'axe ;
 * la scène regarde la route. Rien de dur à moins de 5 m : on passe au galop.
 */
import { ROUTE } from './relief.js';

const PI = Math.PI, T = [0.45, 0, 0], U = [0.3, 0, 0], F = [0.3, 0.2, 0];

/** Cour (coordonnées du bâtiment, qui sont celles du monde). */
export const COUR = [
  { nom: 'le feu des muletiers', x: -1.4, z: 1.6, a: 0, sale: F, portee: 1.2, objets: [['trepied', 0, 0, { a: 0.4 }], ['buches', 1.7, -1.1, { n: 8 }], ['natte', -2.3, 0.3, { a: 1.45, l: 2, p: 1 }], ['natte', 0.3, 2.3, { a: 0.1, l: 2.2, p: 1 }], ['natte', 2.4, 0.9, { a: 1.7, l: 1.8, p: 0.95 }], ['ecuelle', -1.3, 0.6, { plein: 'pois' }], ['ecuelle', 0.7, 1.4, { plein: 'olives' }], ['pain', 0.1, 1.6, { entame: true }], ['cruche_haute', -1.4, -0.9, {}], ['tissu_jete', 2.6, 1.6, { l: 1.1, p: 0.8 }]], traces: [['tache', 0, 0.2, 1.7, 'suie', {}]] },
  { nom: 'les ballots de laine', x: 9.6, z: 6.6, a: -0.3, sale: U, portee: 1.2, objets: [['ballot', 0, 0, { a: 0.1 }], ['ballot', 0.95, 0.1, { a: 0.02 }], ['ballot', -0.9, 0.2, { a: -0.2 }], ['ballot', 0.4, 0.05, { y: 0.48, a: 0.3 }], ['ballot', -0.5, 0.1, { y: 0.48, a: -0.1 }], ['ballot', 0, 0, { y: 0.96, a: 0.2 }], ['corde_lovee', -1.7, 0.7, {}], ['selle', 1.9, 0.6, {}], ['tapis_roule', 0.6, 0.95, { a: 0.4 }], ['sac', -1.8, 0, { ouvert: 'laine', h: 0.7 }]], solides: [[0, 0.05, 1.4, 0.45, 1.2]] },
  { nom: 'le sel du Sud', x: -11.6, z: 6.4, a: 0.6, sale: U, portee: 1.2, objets: [['sac', 0, 0, { ouvert: 'sel', h: 0.75 }], ['sac', 0.6, 0.1, { ouvert: 'sel', h: 0.7 }], ['sac', -0.55, 0.15, {}], ['sac', 0.2, -0.5, {}], ['sac', 1.1, -0.2, { couche: true }], ['couffin', 0.3, 0.8, { plein: 'dattes' }], ['couffin', -0.8, 0.75, { plein: 'noix' }]], solides: [[0.1, -0.1, 0.9, 0.5, 0.7]] },
  { nom: 'l’attache', x: 10.6, z: -9.6, a: -PI / 2, sale: T, portee: 1.3, objets: [['ligne_attache', 0, 0, { a: 0, l: 7, n: 4 }], ['mangeoire', -1.8, -1, { a: 0, l: 2 }], ['mangeoire', 1.8, -1, { a: 0.04, l: 1.8 }], ['foin', 3.6, -1.1, { k: 0.7, h: 0.4 }], ['crottin', -0.6, 1.3, {}], ['crottin', 1.4, 1.7, {}], ['seau', 0.2, -0.9, { plein: 'eau' }], ['pelle', 3.9, 0.1, { fourche: true, rx: -0.3 }]], traces: [['tache', 0, 0.9, 2.6, 'paille', {}]] },
  { nom: 'le bourrelier', x: -13.4, z: -9.4, a: PI / 2, sale: F, portee: 1.1, objets: [['natte', 0, 0, { a: 0, l: 2, p: 1.2 }], ['selle', -0.6, 0, { a: 0.3 }], ['selle', 1.5, -0.6, { a: 1.2 }], ['billot', 0.5, 0.2, {}], ['marteau', 0.5, 0.2, { y: 0.45 }], ['bride', 0.1, 0.5, {}], ['pile_peaux', -1.8, -0.6, { n: 5 }], ['couffin', 1.2, 0.5, {}], ['corde_lovee', -1.4, 0.6, {}]] },
  { nom: 'les dormeurs du matin', x: 6.6, z: 13.4 - 1.7, a: PI, sale: U, portee: 0.8, objets: [['natte', 0, 0, { a: 0, l: 2, p: 1 }], ['dormeur', 0, 0, { a: 0 }], ['natte', 2.4, 0.1, { a: 0.1, l: 1.9, p: 0.9 }], ['babouches', 1.1, 0.7, {}], ['outre', -1.3, -0.1, {}], ['tapis_roule', 2.5, 0.1, { y: 0.03 }]] },
  { nom: 'le désordre près du puits', x: 2.2, z: -7.4, a: 0.4, sale: U, objets: [['seau', 0, 0, { plein: 'eau' }], ['outre', -0.7, 0.2, {}], ['outre', -1.0, -0.2, {}], ['jarre_cassee', 1.0, -0.9, { h: 0.6 }], ['tessons', 1.2, -0.4, { n: 12 }], ['corde_lovee', 0.5, 0.6, {}]], traces: [['tache', 0.6, 0.3, 1.5, 'boue_seche', {}]] },
  { nom: 'les nattes de la prière', x: -8.2, z: -5.6, a: -0.42, y: 0.62, sale: [0.15, 0, 0], objets: [['natte', 0, -0.9, { a: PI / 2, l: 4.2, p: 1.1 }], ['natte', -1.3, -0.1, { a: PI / 2, l: 4.4, p: 1.1 }], ['natte', 1.3, 0, { a: PI / 2, l: 4.2, p: 1.1 }], ['cruche_haute', -2.4, 2, {}]] },
  { nom: 'sur la terrasse', x: -18.4, z: -4, a: 1.3, y: 4.88, sale: T, portee: 0.8, objets: [['natte', 0, 0, { a: 0.2, l: 1.9, p: 1 }], ['cruche_haute', 1.1, 0.3, {}], ['coussin', -0.6, 0, {}], ['sechoir', 0.4, 2.6, { a: 0.1, l: 2.2 }], ['couffin', -0.9, 2.4, { plein: 'dattes' }]] },
  // Devant la porte, côté route
  { nom: 'les marchandes de la porte', x: -9.4, z: 21.6, a: 0.12, sale: F, portee: 1.6, objets: [['auvent_ilot', 0, 0, { a: 0, l: 3.4, p: 2.3, h: 2.4, couleur: 0x8f7048, raies: 0x5c3a30 }], ['treteau', 0, 0.4, { a: 0, l: 1.8, p: 0.6, garni: ['dattes', 'olives', 'noix', 'pois'] }], ['pain', 0.4, 0.5, { y: 0.7 }], ['pain', 0.55, 0.4, { y: 0.77 }], ['couffin', -1.4, 0.9, { plein: 'oignon' }], ['grande_jarre', 1.5, 0, { h: 0.9 }], ['banc_rue', -2.6, 0.4, { a: 0.2 }], ['balai', 1.7, -0.5, { rx: -0.12 }]], solides: [[0, 0.4, 0.95, 0.35, 0.7]] },
  { nom: 'le chargement en retard', x: 11.4, z: 24.4, a: -0.5, sale: T, portee: 1.6, objets: [['ballot', -1.2, 0, { a: 0.4 }], ['ballot', -0.3, 0.3, { a: 0.2 }], ['ballot', -0.8, 0.1, { y: 0.48 }], ['sac', 0.9, -0.2, { couche: true }], ['sac', 1.4, 0.2, {}], ['selle', 2.1, 0.7, {}], ['corde_trainee', 0.4, 1.3, { l: 3.5 }], ['crottin', 3.4, 1.7, {}], ['crottin', -2.6, 1.6, {}], ['tapis_roule', 1.2, 0.9, {}]], solides: [[-0.8, 0.1, 0.9, 0.4, 0.8]] },
  { nom: 'la charrette sans roue', x: 25.8, z: 17.4, a: -0.9, sale: T, portee: 1.6, objets: [['charrette', 0, 0, { a: 0.1, brisee: true }], ['roue', 1.9, 0.6, { cassee: true, rx: 0.2, y: 0.1 }], ['marteau', 1.4, 1.1, {}], ['planche', 1.1, 1.4, { l: 1.3 }], ['touffe', -1.7, 0.4, { h: 0.45 }]], solides: [[0, 0, 0.9, 1.1, 0.8]] },
  { nom: 'le fumier, derrière', x: -27.6, z: -6, a: 1.4, sale: U, portee: 1.4, objets: [['fumier', 0, 0, { k: 2, h: 1.1 }], ['pelle', 1.4, 1, { fourche: true, rx: -0.4 }], ['herbes_sauvages', -2, 0.8, { n: 8 }], ['touffe', 1.9, -0.8, { h: 0.5 }]] },
];

const levee = (x, c, d, l = 10, h = 0.8) => ({ nom: 'le talus de la route', x, c, d, sale: [0.1, 0, 0], ombre: false, portee: 1.6, objets: [['talus', 0, -0.95, { a: 0, l: l * 1.2, h: h * 1.6, p: 3 }]] });
const touffes = (x, c, d, n = 0) => ({ nom: 'pierres et herbes', x, c, d, sale: U, portee: 1.3, objets: [['roche', -1.4, 0, { t: 3.4 + n }], ['roche', 0.3, -0.7, { t: 2.2 }], ['touffe', -0.6, 0.6, { h: 0.5 }], ['herbes_sauvages', 1.3, 0.2, { n: 8 }], ['touffe', 2.2, -0.6, { h: 0.42 }]] });
export const BORD = [
  { nom: 'le dernier puits de Tunis', x: 1270, c: 1, d: 9.5, sale: U, portee: 1.8, objets: [['puits_rural', 0, 0, { a: 0 }], ['seau', 1.3, 0.8, { plein: 'eau' }], ['outre', -1.4, 0.6, {}], ['crottin', 2.4, 1.6, {}], ['crottin', -2.2, 1.9, {}], ['muret_sec', 3.6, -1, { a: 0.3, l: 3, h: 0.6, ruine: 0.6 }]], solides: [[0, 0, 0.9, 0.9, 0.8]] },
  touffes(1238, -1, 8), levee(1200, 1, 7.4, 11, 0.9), touffes(1168, 1, 10, 1),
  { nom: 'le parc du berger', x: 1128, c: -1, d: 15, sale: U, portee: 1.7, objets: [['epineux', 0, 0, { a: 0, k: 4, ouvert: 0.9, h: 0.95 }], ['abri_roseaux', -6.2, 0, { a: 0.3 }], ['couche', -6.3, 0.1, { a: 1.5, sorte: 'alfa' }], ['foyer_eteint', -4.7, 2.3, { forme: 'petit' }], ['mangeoire', 0.3, -2.2, { a: 0.1 }], ['seau', 2.6, 3.9, { plein: 'eau' }], ['crottin', 1, 1, {}], ['crottin', -1, 0.2, {}]] },
  touffes(1092, 1, 8.6), levee(1058, -1, 7.2, 9, 0.7),
  { nom: 'le bât qui a lâché', x: 1014, c: 1, d: 6.8, sale: T, portee: 1.3, objets: [['ballot', 0, 0, { a: 0.6 }], ['sac', 0.9, 0.5, { couche: true, h: 0.8 }], ['sac', -0.9, 0.4, { ouvert: 'orge', h: 0.5 }], ['brins', 0.5, 0.9, { k: 1.2, n: 90 }], ['corde_trainee', -0.4, 1.2, { l: 4 }], ['selle', -1.7, -0.2, { rz: 0.4 }]] },
  { nom: 'le bois du gué', x: 956, c: -1, d: 8.5, sale: T, portee: 1.4, objets: [['souche', 0, 0, { t: 1.3 }], ['branchages', 1.2, 0.3, { n: 14, t: 1.8 }], ['branchages', -1.4, -0.2, { n: 10, t: 1.6 }], ['galets', 0.4, 1.4, {}], ['planche', 2.4, 0.9, { l: 2.2 }]] },
  levee(904, 1, 7.4, 12, 1), touffes(868, -1, 9, 2), touffes(826, 1, 11, 1),
  { nom: 'trois tombes, un chiffon', x: 790, c: 1, d: 13, sale: T, portee: 1.6, objets: [['tombe', -1.6, 0, { a: 1.2 }], ['tombe', 0.2, 0.1, { a: 1.25 }], ['tombe', 1.8, -0.2, { a: 1.15, stele: false }], ['muret_sec', 0, -1.9, { a: 0, l: 5, h: 0.45, ruine: 0.8 }], ['touffe', 3, 0.3, { h: 0.5 }], ['cruche_haute', 0.8, 1.2, {}]] },
  levee(744, -1, 7.2, 10, 0.8),
  { nom: 'la longe rompue', x: 690, c: 1, d: 6.4, sale: T, portee: 1.3, objets: [['piquet_arrache', 0, 0, {}], ['corde_trainee', 0.6, -0.8, { l: 4.5 }], ['crottin', -0.6, -1.2, {}], ['foyer_eteint', 2.2, 0.2, { k: 0.5 }], ['brins', -1, 0.4, { k: 0.8, n: 50 }]] },
  touffes(640, -1, 8.4, 1), levee(596, 1, 7.2, 11, 0.95), touffes(552, 1, 9),
  { nom: 'la roue laissée là', x: 508, c: -1, d: 6.8, sale: [0.5, 0, 0], portee: 1.3, objets: [['roue', 0, 0, { cassee: true, y: 0.1, rx: 0.15 }], ['planche', 0.9, 0.3, { l: 1.2 }], ['roche', -1.2, 0.5, { t: 2.2 }], ['touffe', -0.6, 0.2, { h: 0.4 }]] },
  { nom: 'le vieux mur des champs', x: 452, c: 1, d: 8.6, sale: U, portee: 1.6, objets: [['muret_sec', -3, 0, { a: 0.08, l: 6, h: 0.75, ruine: 0.5 }], ['muret_sec', 3.6, 0.3, { a: -0.05, l: 5, h: 0.6, ruine: 0.8 }], ['cairn', 7, 0.4, { k: 0.7, h: 0.5, n: 18 }], ['souche', 0.4, 0.9, { t: 0.7 }]] },
  touffes(396, -1, 9, 2), levee(338, 1, 7.4, 12, 0.8),
  { nom: 'la halte brûlée', x: 282, c: -1, d: 9.4, sale: F, portee: 1.5, objets: [['foyer_eteint', 0, 0.4, { k: 0.7 }], ['abri_effondre', -2.6, -0.8, { a: 0.4, neige: 0 }], ['os', 0.9, 1, { n: 4 }], ['tessons', 1.8, 0.2, { n: 12 }], ['buches', 1.6, -0.8, { n: 4 }], ['babouches', -0.9, 1.3, { seule: true }]] },
  touffes(222, 1, 8), { nom: 'le champ d’orge du gardien', x: 158, c: 1, d: 15, sale: U, portee: 1.6, objets: [['carre', 0, 0, { a: 0, l: 9, rangs: 5 }], ['muret_sec', 0, 3, { a: 0, l: 9, h: 0.55, ruine: 0.4 }], ['pelle', 4.9, 1, { rx: -0.3 }], ['couffin', 5.4, 1.6, {}]] },
  // Après le caravansérail : la montée, le froid, la roche
  levee(-118, 1, 7.4, 11, 0.9), touffes(-168, -1, 8, 2), { nom: 'le repère aux chiffons', x: -232, c: 1, d: 6.8, sale: U, portee: 1.6, objets: [['cairn', 0, 0, { k: 0.95, h: 1.4, n: 40 }], ['chiffon_noue', 0.1, 0, { y: 1.1, h: 0.9 }], ['roche', 1.5, 0.4, { t: 3 }], ['touffe', -1.1, 0.3, { h: 0.45 }]], solides: [[0, 0, 0.6, 0.6, 1.1]] },
  touffes(-292, 1, 7.6, 3), touffes(-352, -1, 8, 3), touffes(-404, 1, 8.4, 4),
  { nom: 'l’éboulement déblayé', x: -462, c: 1, d: 7, sale: T, portee: 1.7, objets: [['roche', 0, 0, { t: 7 }], ['roche', 1.9, -0.4, { t: 5 }], ['roche', -1.8, 0.3, { t: 4.2 }], ['roche', 0.8, 1.3, { t: 2.6 }], ['roche', -0.7, 1.6, { t: 2 }], ['pelle', 2.9, 1, { rx: 1.4, y: 0.05 }], ['couffin', 3.5, 0.9, { couche: true }]], solides: [[0, 0, 1.4, 0.7, 1]] },
  touffes(-520, -1, 8, 4), touffes(-586, 1, 8, 4), touffes(-716, -1, 8.4, 3), touffes(-772, 1, 7.6, 4), touffes(-836, 1, 9, 2),
  { nom: 'le repas interrompu', x: -905, c: -1, d: 7.4, sale: U, portee: 1.3, objets: [['natte', 0, 0, { a: 0.2, l: 2.1, p: 1.3 }], ['ecuelle', 0.2, 0.1, { plein: 'olives' }], ['pain', 0.5, -0.1, { entame: true }], ['cruche_haute', -0.9, -0.2, { rz: 1.5, y: 0.1 }], ['tissu_jete', -1.4, 0.5, { l: 0.9, p: 0.6 }], ['babouches', 1.3, 0.6, { seule: true }]] },
  // Le balcon : un banc, un arbre, et l'autre pays en bas
  { nom: 'le banc du balcon', x: -1022, c: -1, d: 7.4, sale: U, portee: 1.7, objets: [['muret_sec', 0, -1.4, { a: 0, l: 7, h: 0.55, ruine: 0.3 }], ['roche', -2.6, 0.2, { t: 4 }], ['roche', 2.9, 0, { t: 3.4 }], ['cairn', 4.3, -0.4, { k: 0.6, h: 0.8 }], ['couffin', 0.8, -0.4, { plein: 'olives' }], ['cruche_haute', 1.3, -0.5, {}]] },
  touffes(-1086, 1, 9, 1),
  { nom: 'les ruches de terre', x: -1172, c: 1, d: 12, sale: U, portee: 1.6, objets: [['muret_sec', 0, -0.8, { a: 0, l: 7, h: 0.8, ruine: 0.1 }], ...[-2.4, -1.4, -0.4, 0.6, 1.6, 2.6].map((x, i) => ['grande_jarre', x, 0, { rx: 1.5, y: 0.42, h: 0.85, a: i * 0.05 }]), ['herbes_sauvages', 3.6, 0.6, { n: 9 }]] },
  { nom: 'la cueillette', x: -1250, c: -1, d: 9.6, sale: U, portee: 1.6, objets: [['natte', 0, 0, { a: 0.2, l: 3, p: 2.2 }], ['couffin', 0.9, 0.4, { plein: 'olives' }], ['couffin', 1.5, -0.2, { plein: 'olives' }], ['couffin', -1.2, 0.8, { couche: true }], ['echelle', -0.4, -1.6, { h: 3.2, casse: 0, rx: -0.25 }], ['sac', 2.2, 0.5, { ouvert: 'olives', h: 0.7 }]] },
  { nom: 'le jardin près du torrent', x: -1322, c: 1, d: 16, sale: U, portee: 1.7, objets: [['carre', -4, 0, { a: 0, l: 7, rangs: 6 }], ['carre', 4.2, 0, { a: 0, l: 7, rangs: 6 }], ['muret_sec', 0, 3.4, { a: 0, l: 15, h: 0.65, ruine: 0.2 }], ['cabane', -9, -1, { a: 0.5 }], ['pelle', 0.1, 1.6, { rx: -0.25 }], ['seau', 0.6, 1.2, { plein: 'eau' }]], solides: [[0, 3.4, 7.4, 0.3, 0.6]] },
  levee(-1390, -1, 7.4, 12, 0.8), { nom: 'la dernière borne', x: -1452, c: 1, d: 6.6, sale: U, portee: 1.6, objets: [['cairn', 0, 0, { k: 0.8, h: 1.2, n: 34 }], ['roche', 1.3, 0.4, { t: 2.6 }], ['branchages', -1.6, 0, { n: 14, t: 1.7 }]], solides: [[0, 0, 0.5, 0.5, 1]] },
];

/** Un point du bord de la route : `x` le long du tracé, à `d` mètres du côté `c`. Renvoie { x, z, a, dx, dz }, `a` tourné vers la route. */
export function auBord(x, c = 1, d = 0) {
  const P = ROUTE.points; let i = 0; while (i < P.length - 2 && P[i + 1].x > x) i++;
  const p = P[i], q = P[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, t = (x - p.x) / (q.x - p.x || 1), nx = -dz * c, nz = dx * c;
  return { x: x + nx * d, z: p.z + (q.z - p.z) * t + nz * d, a: Math.atan2(-nx, -nz), dx, dz };
}
export const scenesDuBord = () => BORD.map((S) => ({ ...S, ...(({ x, z, a }) => ({ x, z, a }))(auBord(S.x, S.c, S.d)) }));
