/**
 * L'encombrement de la tente : cloisons de tentures, tas, premiers plans, petites lumières et gens. Complète `quartier.js`.
 * La salle fait 24 m ; ces cloisons la referment autour du siège, comme on le ferait un soir de neige. Statut [P].
 *
 * Même repère que `mobilier.js` : z = 0 à l'ancre ZT, entrée vers -z, la gauche du visiteur du côté des x positifs.
 * `feu` : hauteur de la flamme au-dessus de l'objet ; `lueur` : sa force en candelas (absente : une flamme qui n'éclaire pas).
 * Restent libres : l'allée (|x| < 0,9), Rachid (-5,7 ; 4,5) → (-2,6 ; 2), les regards entre le siège et l'invité.
 */
import { MATIERES as m } from '../../coeur/matieres.js';
import { MATS, toit } from './tente.js';
import { lisse, ton } from './mailleur.js';
import { OBJETS as O } from '../decors/catalogue.js';
import { habiter } from '../../personnages/corps/variete.js';
import { hommeDeTimour } from '../../personnages/corps/gens_armes.js';

const E = 0.33, PI = Math.PI, C = 2.6, OR = [0.1, 0.18, 0], VIEUX = [0.3, 0.2, 0], PROPRE = [0.06, 0.05, 0], BOUGIE = 0.105;
const bougie = (x, z, y = 0, lueur, h = 0.1) => ['bougie', x, z, { y, h, feu: h + 0.005, lueur }];

export const ENTASSEMENT = [
  // ——— Autour du siège : à portée de main ———
  { nom: 'à la droite du maître', x: -1.55, z: 4.75, y: E, a: 0.25, sale: PROPRE, ombre: true, finesse: 0, objets: [
    ['table_servie', 0, 0, { a: 0.1, h: 0.28 }], bougie(-0.12, 0.02, 0.3, 0, 0.07), ['tas_coussins', -0.62, 0.35, { n: 4 }], ['coupe', 0.3, -0.42, { rz: 1.5, y: 0.05 }], ['fruits', 0.42, -0.28, { quoi: 'citron', n: 2 }], ['grenade_ouverte', 0.18, -0.36, {}], ['os', -0.3, -0.4, { n: 3 }], ['tissu_jete', -0.55, -0.35, { l: 0.7, soie: true, couleur: 0x6e2a22 }], ['poignard', 0.45, 0.3, { rz: 1.5, y: 0.02 }]],
    traces: [['tache', 0.3, -0.45, 0.16, 'vin', { etire: 1.6 }]] },
  { nom: 'les ordres du jour', x: -0.72, z: 4.38, y: E + 0.012, a: 0.4, sale: PROPRE, ombre: true, finesse: 0, objets: [
    ['carte', 0, 0, { a: 0.2, t: 0.95 }], ['feuillets', -0.35, 0.15, { n: 8, k: 0.25 }], ['rouleau', 0.12, -0.27, { a: 0.5, pan: 0.25 }], ['rouleau', -0.32, -0.22, { a: 1.2 }], ['caillou', 0.27, 0.12, {}], ['caillou', -0.26, -0.1, {}], ['livre_ouvert', -0.5, -0.12, { a: 0.9 }], ['monnaies', 0.3, -0.28, { n: 26, k: 0.1, h: 0.01 }]] },
  { nom: 'les armes du maître', x: 0.98, z: 4.72, y: E, a: -0.3, sale: OR, ombre: true, finesse: 0, objets: [
    ['coussin', 0, 0, { couleur: 0x6e2a22, l: 1.1 }], ['casque', 0, 0, { y: 0.17, a: 2.9 }], ['sabre', -0.2, -0.32, { a: 0.5 }], ['arc', 0.25, -0.35, { a: 0.9 }], ['carquois', 0.4, 0.05, { a: 1.2 }], ['gant', 0.1, -0.42, {}], ['coupe', -0.28, 0.12, {}]] },
  { nom: 'le trône s’appuie au butin', x: 1.35, z: 6.55, y: E, a: PI - 0.15, sale: OR, ombre: true, finesse: 0, objets: [
    ['tas_coffres', 0, 0, { n: 2, l: 1.0, haut: 'cuivres' }], ['grand_chandelier', 0.62, 0.45, { h: 0.72, bougie: 0.12, feu: 0.835, lueur: 2.2 }], ['lampe_mosquee', 0.15, 0.55, { h: 0.33 }], ['vase_haut', -0.45, 0.5, {}], ['monnaies', 0.3, 0.75, { n: 90, k: 0.24, h: 0.02 }], ['rouleau_soie', -0.1, 0.8, { a: 0.3, couleur: 0x7a5a2c }], ['coupe', 0.55, 0.85, { rz: 1.5, y: 0.05 }]] },
  { nom: 'les livres qu’il se fait lire', x: -1.2, z: 6.75, y: E, a: 2.9, sale: OR, ombre: true, finesse: 0, objets: [
    ['tas_livres', 0, 0, { k: 0.34, n: 4 }], ['caisse', 0.75, 0.05, { a: 0.1, couvercle: true }], ['pile_livres', 0.8, 0.05, { y: 0.36, n: 6 }], ['aiguiere', 0.58, 0.1, { y: 0.36 }], ['lampe_mosquee', 1.0, 0.0, { y: 0.36, h: 0.32, bleu: 0x2f5a48 }], ['grand_chandelier', 0.42, 0.42, { h: 0.6, bougie: 0.1, feu: 0.695 }]] },
  { nom: 'au bord de l’échiquier', x: 0, z: 3.75, sale: OR, ombre: true, finesse: 0, objets: [
    ['coupe', 0.035, -0.3, { y: 0.762, t: 0.5 }], ['chandelier', -0.6, 0.12, { y: E, h: 0.5, eteint: false }], bougie(-0.6, 0.12, E + 0.49, 0.35, 0.1), ['coussin', 0.78, -0.5, { y: E, couleur: 0x2c3d44 }], ['tissu_jete', 1.5, -0.35, { y: E, l: 0.8, soie: true, couleur: 0x5a3344 }], ['plateau', -1.0, 0.2, { y: E, k: 0.24 }], ['coupe', -1.05, 0.25, { y: E + 0.02 }], ['coupe', -0.92, 0.12, { y: E + 0.02, t: 0.8 }]] },
  // ——— Devant l'estrade ———
  { nom: 'la table de l’invité', x: 0.03, z: 1.93, a: 0.2, sale: PROPRE, ombre: true, finesse: 0, objets: [['table_servie', 0, 0, { h: 0.5, l: 0.5, a: 1.9 }], ['aiguiere', 0.06, -0.02, { y: 0.53, t: 0.95, a: 1.2 }]] },
  { nom: 'au pied de l’estrade, à droite', x: -1.7, z: 2.55, a: 0.15, sale: OR, ombre: true, finesse: 0, objets: [
    ['tissu_jete', 0.55, -0.1, { l: 1.4, p: 0.9, couleur: 0x4a3b2e, h: 0.03 }], ['chien', 0.55, -0.12, { y: 0.04, a: -1.9 }], ['os', 0.1, -0.5, { n: 2, t: 1.4 }], ['bassine', -0.35, 0.12, { t: 0.9 }], ['aiguiere', -0.2, -0.12, { a: 2 }]] },
  { nom: 'au pied de l’estrade, à gauche', x: 1.75, z: 2.3, a: -0.2, sale: OR, ombre: true, finesse: 0, objets: [
    ['tas_cuivres', 0, 0, { k: 0.45, n: 8 }], ['tas_coussins', -0.8, -0.75, { n: 4, k: 0.3 }], ['babouches', -0.45, -0.95, { a: 0.4 }], ['rouleau_soie', 0.75, -0.55, { a: 0.7, pan: 0.8, couleur: 0x6e2a22 }], ['livre_ouvert', -0.15, -0.95, { a: 0.3 }]], traces: [['tache', 0.2, -0.7, 0.5, 'poussiere', {}]] },
  // ——— Le long de l'allée ———
  { nom: 'le chandelier de l’allée', x: -1.52, z: 0.62, sale: OR, ombre: true, finesse: 0, objets: [['grand_chandelier', 0, 0, { h: 1.12, bougie: 0.12, feu: 1.235, lueur: 1.2 }], ['plateau', -0.42, -0.12, { k: 0.26 }], ['fruits', -0.42, -0.12, { y: 0.03, quoi: 'grenade', n: 4 }], ['coupe', -0.2, -0.35, {}], ['tas_livres', -0.85, 0.05, { k: 0.3, n: 3 }], ['coussin', -0.5, -0.75, { couleur: 0x5e2620 }]] },
  { nom: 'le présent qu’on n’a pas ouvert', x: 1.5, z: 0.15, a: -0.35, sale: OR, ombre: true, finesse: 0, objets: [
    ['tas_coffres', 0, 0, { n: 1, l: 1, haut: 'lampe' }], ['cage', 0.7, 0.35, { h: 0.55 }], ['tas_etoffes', 0.35, -1.05, { k: 0.4 }], ['lampe_mosquee', -0.5, 0.5, { couchee: true }], bougie(-0.42, -0.45, 0, 0), bougie(-0.5, -0.4, 0, 0, 0.06)], traces: [['tache', -0.46, -0.42, 0.13, 'cire', {}]] },
  { nom: 'les hardes du notable', x: -2.05, z: -3.3, a: 0.3, sale: VIEUX, objets: [['natte', -0.2, 0.3, { l: 1.4, p: 0.9 }], ['ballot', -0.75, 0.05, { l: 0.65, h: 0.4 }], ['coussin', -0.7, 0.05, { y: 0.4 }], ['babouches', 0.45, 0.1, { a: 0.3 }], ['rouleau', 0.35, 0.6, { a: 1 }], ['ecuelle', 0.4, 0.42, { plein: 'eau' }], ['pain', 0.28, 0.32, {}], ['lampe_huile', -0.35, -0.45, { feu: 0.035, lueur: 2.4, couleur: 0x8c6a34 }]] },
  { nom: 'ce qu’on a posé en entrant', x: -1.55, z: -6.2, a: 0.2, sale: VIEUX, objets: [['tas_coffres', 0, 0, { n: 1, l: 1.05, haut: 'cuivres' }], ['selle', -0.95, 0.15, { y: 0.0 }], ['bride', -0.85, 0.6, {}], ['tapis_roule', 0.1, 0.62, { a: 0.1 }], ['bouclier', 0.52, 0.32, { rx: 1.15, y: 0.32, a: 0.6 }], ['cruche_haute', -0.55, 0.62, { t: 0.8 }]] },
  { nom: 'les cadeaux de l’entrée', x: 1.55, z: -4.7, a: -0.25, sale: VIEUX, objets: [['tas_coffres', 0, 0, { n: 2, l: 1.0, haut: 'cuivres' }], ['tas_cuivres', 1.0, 0.55, { k: 0.42, n: 7 }], ['grande_jarre', 0.95, -0.55, { h: 0.95 }], ['tapis_roule', -0.15, 0.7, { a: 0.15 }], ['tapis_roule', 0.05, 0.92, { a: 0.05 }], ['lampe_huile', -0.72, 0.35, { feu: 0.035, lueur: 2, couleur: 0x8c6a34 }], ['sac', 0.62, -0.4, {}]] },
  { nom: 'les armes rendues au seuil', x: 1.95, z: -7.2, a: -0.6, sale: [0.2, 0.1, 0.05], objets: [['tas_armes', 0, 0, { n: 5 }], ['faisceau', 0.75, -0.35, { n: 5, h: 2.2 }], ['bouclier', -0.6, 0.55, { y: 0.03 }], ['botte', -0.75, 0.1, {}]] },
  // ——— Les îlots de lumière, contre les cloisons ———
  { nom: 'la lampe volée, posée par terre', x: 3.85, z: 5.15, a: -2.6, sale: OR, finesse: 0, objets: [
    ['lampe_mosquee', 0, 0, { h: 0.38, feu: 0.2, lueur: 7 }], ['tas_cuivres', 0.75, -0.35, { k: 0.5, n: 11 }], ['tas_cuivres', -0.85, -0.25, { k: 0.45, n: 8 }], ['monnaies', 0.05, 0.42, { n: 130, k: 0.4, h: 0.02 }], ['plateau', -0.35, 0.45, { k: 0.28, rx: 0.1, y: 0.02 }], ['tas_coffres', -0.1, -1.1, { n: 3, l: 1.15, haut: 'livres' }], ['tissu_jete', 0.6, 0.6, { soie: true, couleur: 0x2c3d44, l: 1.1 }], ['livre_ouvert', -0.65, 0.6, {}]] },
  { nom: 'le conseil autour de la carte', x: -3.75, z: 5.2, a: 0.3, sale: OR, finesse: 0, objets: [
    bougie(-0.42, -0.2, 0.45, 4.5, 0.12), bougie(-0.36, -0.28, 0.45, 0, 0.06), ['tas_coussins', -0.7, 0.75, { n: 4 }], ['tas_livres', 0.85, 0.75, { k: 0.32, n: 4 }], ['coupe', 0.75, -0.3, {}], ['coupe', -0.75, -0.35, { rz: 1.5, y: 0.05 }], ['feuillets', 0.4, -0.6, { n: 9, k: 0.35 }], ['tas_coffres', -1.7, 0.95, { n: 2, haut: 'livres', a: 0.5 }], ['tas_cuivres', -1.55, -0.2, { k: 0.42, n: 8 }], ['grand_chandelier', -2.35, 0.2, { h: 0.75, bougie: 0.12, feu: 0.865, lueur: 4 }], ['tas_etoffes', -2.8, 0.75, { k: 0.45 }]] },
  { nom: 'le jeu des gardes', x: -2.95, z: -5.3, a: 0.5, sale: VIEUX, finesse: 0, objets: [
    ['caisse', 0, 0, { couvercle: true, a: 0.1 }], ['plateau', 0.05, 0, { y: 0.36, k: 0.19 }], ['caillou', -0.05, 0.03, { y: 0.385, t: 0.35 }], ['caillou', 0.05, -0.04, { y: 0.385, t: 0.35 }], ['caillou', 0.1, 0.06, { y: 0.385, t: 0.3 }], ['monnaies', -0.24, 0.05, { y: 0.36, n: 14, k: 0.07, h: 0.01 }], ['lampe_huile', 0.28, -0.1, { y: 0.36, feu: 0.035, lueur: 5 }], ['cruche_haute', 0.55, 0.4, { t: 0.8 }], ['ecuelle', -0.5, 0.45, {}], ['tapis_roule', -1.5, 0.6, { a: 0.8 }], ['tas_armes', -1.6, -0.5, { n: 3, a: 0.6 }], ['ballot', 1.2, -1.2, {}]] },
  { nom: 'les plats qui attendent', x: 4.9, z: 1.5, a: -1.9, sale: OR, ombre: true, finesse: 0, objets: [['grand_chandelier', 0.95, 0.35, { h: 0.62, bougie: 0.13, feu: 0.745, lueur: 4.5 }], ['tas_cuivres', 1.5, -0.35, { k: 0.42, n: 7, pieces: false }], ['tas_coussins', -1.05, -0.45, { n: 5 }], ['grande_jarre', 1.7, 0.75, { h: 0.85 }], ['couffin', 1.05, 0.95, { plein: 'oignon' }], ['corbeille', -0.7, -0.95, {}]] },
  { nom: 'la réserve de gauche', x: 5.4, z: -2.0, a: -1.4, sale: VIEUX, objets: [['tas_coffres', 0, 0, { n: 3, haut: 'etoffes' }], ['tas_etoffes', 1.3, 0.25, {}], ['tas_livres', -1.2, 0.3, { k: 0.45 }], ['tas_coffres', 1.9, -1.0, { n: 2, haut: 'lampe' }], ['grande_jarre', -0.8, -0.75, {}], ['sac', 0.75, 0.75, {}], ['sac', 1.05, 0.95, { couche: true }], ['lampe_huile', -0.55, 0.65, { feu: 0.035, lueur: 3.5 }]] },
  { nom: 'derrière le scribe', x: -6.1, z: 0.35, a: 0.35, sale: VIEUX, objets: [['tas_coffres', 0, 0, { n: 2, haut: 'livres' }], ['tas_livres', 1.15, -0.1, { k: 0.4, n: 5 }], ['tas_livres', -1.1, 0, { k: 0.45, n: 6 }], ['tas_coffres', -1.9, -0.5, { n: 3, haut: 'lampe', a: 0.7 }], ['sac', 0.65, 0.35, {}]] },
  { nom: 'le mur de derrière', x: 0.4, z: 7.7, a: PI, sale: VIEUX, objets: [['tas_coffres', 1.9, 0, { n: 3, haut: 'etoffes' }], ['tas_coffres', -1.7, -0.05, { n: 3, haut: 'livres' }], ['tas_armes', 2.95, 0.25, { n: 4 }], ['tas_cuivres', -2.7, 0.2, { k: 0.45, n: 8 }]] },
];

/** Tapis ajoutés, de travers, les uns sur les autres : [x, y, z, large, long, angle, dessin, options]. */
export const TAPIS_JETES = [
  [1.35, 0.045, -1.3, 1.5, 2.4, 0.85, 1, { plis: 0.035, coin: [1, -1, 0.42] }], [-1.6, 0.05, -2.2, 1.7, 2.6, -0.6, 3, { plis: 0.04, faux: [0.6, 0.06] }], [0.4, 0.04, -3.6, 1.4, 2.3, 1.25, 1, { plis: 0.03, coin: [-1, 1, 0.36] }], [-0.5, 0.056, -5.3, 1.5, 2.2, -0.35, 2, { plis: 0.036, coin: [1, 1, 0.5], faux: [0.35, 0.055] }], [2.6, 0.05, 1.1, 1.6, 2.5, -1.0, 0, { plis: 0.034, faux: [0.45, 0.06] }], [-2.5, 0.055, 0.9, 1.6, 2.4, 0.9, 0, { plis: 0.034 }],
  [-3.4, 0.06, 3.5, 1.7, 2.6, -0.75, 1, { plis: 0.03 }], [3.3, 0.06, 3.4, 1.6, 2.5, 0.55, 2, { plis: 0.03 }], [1.9, 0.352, 5.7, 1.3, 2.1, 0.5, 3, { plis: 0.018 }], [-1.8, 0.352, 5.6, 1.4, 2.3, -0.4, 2, { plis: 0.018 }], [2.9, 0.055, -2.9, 1.6, 2.5, -0.3, 3, { plis: 0.04, coin: [-1, -1, 0.45] }], [-5.4, 0.06, 5.2, 1.8, 2.7, 0.9, 0, { plis: 0.03 }],
];

const mat = (i) => [MATS[i][0], MATS[i][1] + C];
/** Corde tendue entre deux points, avec ce qu'on y a jeté : [[place 0 à 1, (hauteur) => pose], …]. */
function corde(A, a, b, h, garder, creux = 0.18) {
  const n = 12, y = (t) => h - creux * Math.sin(t * PI), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  A.matiere(m.cuir).tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, y(t), a[1] + (b[1] - a[1]) * t, 0.012]; }), 5, 0x7a6440, { corde: 10 });
  for (const [t, f] of garder) { A.poser(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t, ry); f(y(t)); A.fin(); }
}

/** Cloisons, dais, cordes et lanternes : ce qui coupe la salle et ferme les regards. */
export function cloisons(A) {
  const pan = (l, avant, couleur, raies, soie = false) => (h) => O.tissu_pendu(A, { h, l, avant, arriere: 0.35, couleur, raies, soie }), manteau = (couleur, poil) => (h) => O.manteau_pendu(A, { h, couleur, poil });
  // De chaque mât de devant jusqu'au mur : la salle s'arrête là
  corde(A, mat(0), [-10.3, 1.5], 2.75, [[0.13, pan(1.6, 2.35, 0x6a3226, 0xa08048)], [0.34, pan(1.5, 2.5, 0x34424c, 0x8a7a58)], [0.56, pan(1.6, 2.2, 0x6a5232, 0x3a2a22)], [0.8, pan(1.7, 2.45, 0x54302a, 0x8a6a3a)]]);
  corde(A, mat(1), [10.3, -1.0], 2.75, [[0.13, pan(1.6, 2.4, 0x3f4a34, 0x9a8450)], [0.35, pan(1.6, 2.2, 0x6e2a22, 0x9a7a44)], [0.58, pan(1.5, 2.5, 0x4a4438, 0x7a5a2c)], [0.82, pan(1.7, 2.3, 0x37393f, 0x7a6a50)]]);
  // Derrière le conseil, et derrière la lampe volée
  corde(A, mat(2), [-9.8, 3.6], 2.85, [[0.12, pan(1.4, 2.5, 0x7a5a2c, 0x5a231b)], [0.33, pan(1.6, 2.6, 0x5e2620, 0xa08048)], [0.57, pan(1.5, 2.4, 0x2f4448, 0x8a7a58)], [0.82, pan(1.7, 2.6, 0x4a3a2a, 0x7a5a34)]]);
  corde(A, mat(3), [9.6, 4.6], 2.85, [[0.14, pan(1.5, 2.5, 0x5a3344, 0x9a7a44)], [0.38, pan(1.6, 2.6, 0x6a5232, 0x5a231b)], [0.64, pan(1.6, 2.4, 0x5e2620, 0x8a6a3a)], [0.88, pan(1.4, 2.5, 0x31343f, 0x7a6a50)]]);
  // Entre les mâts de gauche : manteaux trempés
  corde(A, mat(1), mat(3), 2.55, [[0.12, manteau(0x4a2f26)], [0.23, manteau(0x37393f, 0x5a4a38)], [0.8, pan(0.9, 1.3, 0x5a4a34, 0x3a2a22)], [0.92, manteau(0x4c4638)]]); corde(A, mat(0), mat(2), 2.6, [[0.09, (h) => O.bride(A, { h })], [0.16, manteau(0x3d2a22)], [0.9, manteau(0x4a3a4a)]]);
  // Au fond, serré derrière le siège : quatre pièces prises aux palais, l'une sur l'autre
  corde(A, [-3.7, 8.2], [3.7, 8.15], 3.5, [[0.12, pan(1.7, 3.1, 0x4a4a30, 0x8a6a3a, true)], [0.31, pan(1.8, 3.0, 0x6e2a22, 0xa08048)], [0.5, pan(1.7, 3.15, 0x2c3d44, 0x9a8450, true)], [0.69, pan(1.8, 2.9, 0x7a5a2c, 0x5a231b)], [0.88, pan(1.6, 3.1, 0x5a2a2a, 0x8a7a58, true)]], 0.1);
  dais(A);
  // En travers de l'allée, au-dessus des têtes : lanternes, herbes, une manche qui pend
  corde(A, mat(0), mat(1), 3.35, [[0.14, pan(0.7, 0.8, 0x4a4438, 0x7a5a2c)], [0.3, (h) => O.lanterne(A, { h: h - 0.95, long: 0.6 })], [0.62, (h) => O.lanterne(A, { h: h - 0.72, long: 0.38, t: 0.32, bleu: 0x2f5a48 })], [0.72, (h) => O.lanterne(A, { h: h - 1.05, long: 0.72, t: 0.33, bleu: 0x4a2f5e })], [0.86, pan(0.8, 1.0, 0x5a3a2a, 0x8a7a58)]], 0.14);
  // Perches de renfort et la corde des gardes
  const P = [[-2.75, -3.95], [2.85, -4.0], [-6.7, 2.1], [6.6, 1.9], [-5.9, -4.3], [6.1, -4.6]]; for (const [i, [x, z]] of P.entries()) { A.poser(x, 0, z, i * 1.3); O.perche(A, { h: toit(Math.hypot(x, z - C)) - 0.1, penche: i % 2 ? 0.012 : -0.012 }); A.fin(); }
  corde(A, P[0], P[4], 2.35, [[0.3, manteau(0x3d2a22)], [0.62, pan(1.1, 1.6, 0x4a4438, 0x6a5238)]]); corde(A, P[1], P[5], 2.4, [[0.2, pan(1.2, 1.9, 0x57493a, 0x3a2a22)], [0.6, manteau(0x37393f)], [0.85, pan(1.0, 1.7, 0x5a3a2a, 0x8a6a3a)]]); corde(A, P[0], mat(0), 2.5, [[0.5, pan(1.1, 1.5, 0x6a5232, 0x3a2a22)]]); corde(A, P[1], mat(1), 2.5, [[0.5, pan(1.2, 1.7, 0x4a2f26, 0x7a5a34)]]);
}

/** Dais de campagne : un drap de soie tendu au-dessus du siège, qui creuse, avec sa frange. */
function dais(A) {
  const X = 1.72, Z0 = 4.42, Z1 = 8.1, y = (u, v) => 2.86 + 0.42 * v - 0.2 * Math.sin(u * PI) * Math.sin(Math.min(1, v * 1.1) * PI) + 0.018 * Math.sin(u * 23 + v * 6) - 0.07 * Math.sin(u * PI * 3) ** 2 * (1 - v);
  A.matiere(m.satin).nappe(40, 20, (u, v) => [(u - 0.5) * 2 * X, y(u, v), Z0 + v * (Z1 - Z0)], (x, h, z, u, v) => (Math.abs(u - 0.5) > 0.455 || v < 0.04 ? ton(0x8a6a34, 0.9) : ton(0x5e2620, 0.8 + 0.25 * Math.sin(u * 23))), { envers: true });
  A.nappe(60, 3, (u, v) => [(u - 0.5) * 2 * X, y(u, 0) - v * (0.24 + 0.06 * Math.abs(Math.sin(u * PI * 9))), Z0 - 0.012 + 0.02 * Math.sin(u * 60) * v], (x, h, z, u, v) => (v > 0.8 ? ton(0x9a7a3c, 0.9) : ton(0x6e2a22, 0.75 + 0.25 * lisse(1, 0, v))), { envers: true });
  for (const s of [-1, 1]) { A.matiere(m.bois_fonce).tube([[s * (X + 0.05), E, Z0 + 0.02, 0.035], [s * (X + 0.02), 1.6, Z0, 0.032], [s * X, 3.0, Z0, 0.028]], 9, 0x3a281a, { sub: 2 }); A.matiere(m.metal).masse(s * X, 3.0, Z0, 0.05, 0.06, 0.05, 0x8c6a34, { bosse: 0 }); A.matiere(m.cuir); A.tube([[s * X, 2.92, Z0, 0.009], [s * 3.8, 3.55, 6.9, 0.009]], 4, 0x7a6440); }
}

/** Les flammes écrites dans les scènes, ramenées au repère de la tente. */
export function flammes(scenes) {
  const L = []; for (const S of scenes) { const c = Math.cos(S.a ?? 0), s = Math.sin(S.a ?? 0); for (const [nom, x, z, o = {}] of S.objets) if (o.feu !== undefined) { const dz = nom === 'lampe_huile' ? 0.092 : 0, a = (S.a ?? 0) + (o.a ?? 0); L.push({ x: S.x + x * c + z * s + Math.sin(a) * dz, y: (S.y ?? 0) + (o.y ?? 0) + o.feu, z: S.z - x * s + z * c + Math.cos(a) * dz, force: o.lueur ?? 0 }); } }
  return L;
}

/**
 * Ceux qui servent, jouent, attendent ou dorment. `lent` : allure du geste (1 : normale). `ombre` : porte une ombre.
 */
export const GENS = [
  { nom: 'scribe', x: -5.62, z: -1.2, a: 1.15, assis: 0.08, ombre: true, options: { detail: 2, ...habiter('savant', 21, { corps: 'sec', coupe: 'longue', age: 0.5, couleur: '#4a4438' }) }, geste: 'ecrire', lent: 0.8, vers: [-4.6, 0.2, -0.8] },
  { nom: 'interprète', x: 3.05, z: 1.35, a: -1.2, ombre: true, options: { detail: 2, ...habiter('homme', 45, { corps: 'grand', coupe: 'gilet', tete: 'turban', age: 0.4, couleur: '#3f3c44', accent: '#2c2a30', fiche: { barbe: 'pleine' } }) }, geste: 'juger', vers: [0, 1.2, 0.9] },
  { nom: 'serviteur', x: 5.7, z: 3.3, a: -2.0, options: habiter('ado', 12, { coupe: 'longue', tete: 'calotte', couleur: '#54493a' }), geste: 'porter', lent: 0.7, vers: [2, 0.6, 5] },
  { nom: 'joueur', x: -3.72, z: -5.65, a: 1.1, assis: 0.1, ombre: true, options: hommeDeTimour(33), geste: 'prendre', lent: 0.4, vers: [-2.9, 0.4, -5.3] },
  { nom: 'joueur', x: -2.15, z: -5.35, a: -1.75, assis: 0.05, ombre: true, options: hommeDeTimour(57, 'homme', { taille: 1.6, fiche: { ventre: 0.1, large: 1.1, barbe: 'moustache' } }), geste: 'reflechir', lent: 0.6, vers: [-3.1, 0.4, -5.4] },
  { nom: 'dormeur', x: 3.6, z: -5.65, a: -0.5, assis: 0.05, options: hommeDeTimour(52, 'homme', { fiche: { barbe: 'pleine' } }), geste: 'somnoler', lent: 0.8, vers: [2.4, 0.3, -4] },
  { nom: 'notable de Damas', x: -2.4, z: -2.85, a: 0.35, assis: 0.03, ombre: true, options: { detail: 2, ...habiter('savant', 88, { corps: 'rond', coupe: 'riche', age: 0.78, couleur: '#6a6250' }) }, geste: 'egrener', lent: 0.6, vers: [-0.4, 1.1, 4] },
  { nom: 'page endormi', x: 4.15, z: 3.05, a: -2.3, assis: 0.12, options: habiter('enfant', 14, { taille: 1.34, tete: 'nu', couleur: '#5a4636' }), geste: 'somnoler', lent: 0.6, vers: [3, 0.2, 2.4] },
  { nom: 'émir', x: -4.75, z: 5.55, a: 1.35, assis: 0.16, ombre: true, options: { detail: 2, ...hommeDeTimour(71, 'emir', { fiche: { large: 1.1, ventre: 0.08, barbe: 'pleine' } }) }, geste: 'reflechir', lent: 0.6, vers: [-3.6, 0.5, 5.3] },
  { nom: 'émir', x: -3.35, z: 6.35, a: 2.95, assis: 0.12, ombre: true, options: hommeDeTimour(64, 'emir', { taille: 1.83, fiche: { large: 0.94, ventre: 0, barbe: 'bouc' } }), geste: 'montrer', lent: 0.35, vers: [-3.6, 0.5, 5.3] },
  { nom: 'garde du fond', x: -6.9, z: 4.35, a: 1.9, options: hommeDeTimour(75, 'garde', { taille: 1.86 }), vers: [0, 1.2, 3] },
  { nom: 'garde du seuil', x: -1.62, z: -7.25, a: 1.0, ombre: true, options: { detail: 2, ...hommeDeTimour(91, 'garde', { taille: 1.68, fiche: { large: 1.09, carrure: 1.14 } }) }, vers: [0, 1.5, -6.5] },
];
