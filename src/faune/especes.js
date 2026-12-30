/**
 * LE tableau de la faune : qui vit où, quand, à combien, et de quoi il a peur. Tout se règle ici.
 *
 *   fait      fabrique du corps · corps : nombre de corps détaillés prêts (près du joueur) · h : hauteur en mètres
 *   milieux   chance de trouver un groupe dans une case de 180 m, selon terrain.biome
 *   ville     [min, max] distance au centre de la ville · eau : [min, max] profondeur où il se tient · bord : distance maximale à l'eau
 *   pente     inclinaison supportée (normale.y minimale) · heures : plages où il est dehors · mois : 1 à 12 (absent : toute l'année)
 *   groupe    [min, max] · etale : rayon du groupe
 *   pas, course   allures (m/s) · vol : vitesse de vol, pour ceux qui s'envolent · silhouette : dessin en vol (silhouettes.js)
 *   fuite     [à pied, en courant, à cheval] distance à laquelle il part ; la nuit, une lanterne la multiplie
 *   boit      heures où le groupe descend à l'eau · dort : couché hors de ces plages d'activité · chasse : qui il poursuit
 *   voix      { nom, options, chaque (s), heures } sons du jeu · trace : empreinte laissée (traces.js)
 *
 * Septembre 1347 : les hirondelles se rassemblent, les flamants sont encore peu nombreux, ni grues ni étourneaux. [P]
 */
import { creerFennec, creerLoup, creerRenard } from './corps/carnassiers.js';
import { creerGazelle, creerMouflon, creerSanglier } from './corps/ongules.js';
import { creerHerisson, creerLievre, creerRat, creerTortue } from './corps/menus.js';
import { creerAigrette, creerCochevis, creerEchasse, creerHeron, creerHuppe, creerOutarde, creerPerdrix, creerPigeon, creerVautour } from './corps/oiseaux.js';
import { creerFlamant } from '../personnages/animaux.js';

const JOUR = [[5.6, 19.2]], NUIT = [[18.6, 24], [0, 6.2]], FRAIS = [[5, 11], [15.5, 20.2]];
const FEV_SEPT = [2, 3, 4, 5, 6, 7, 8, 9];

export const ESPECES = {
  // ——— Steppe et sable ———
  gazelle: { fait: creerGazelle, corps: 7, h: 0.95, milieux: { steppe: 0.16, dune: 0.12 }, ville: [420, 9e9], groupe: [4, 8], etale: 15, pas: 0.9, course: 14, fuite: [42, 60, 78], heures: FRAIS, boit: [[6, 7.4], [18, 19.3]], broute: 0.7, veille: 0.28, bondit: true, trace: 'fendu' },
  outarde: { fait: creerOutarde, corps: 2, h: 0.62, milieux: { steppe: 0.13, dune: 0.05 }, ville: [450, 9e9], groupe: [1, 3], etale: 12, pas: 0.7, course: 5, vol: 14, silhouette: 'outarde', fuite: [30, 45, 60], heures: JOUR, broute: 0.5, veille: 0.3, trace: 'patte' },
  loup: { fait: creerLoup, corps: 3, h: 0.62, milieux: { steppe: 0.09, olivier: 0.05, montagne: 0.09, dune: 0.05 }, ville: [380, 9e9], groupe: [1, 3], etale: 16, pas: 1.3, course: 11, fuite: [38, 50, 65], heures: [[17.4, 24], [0, 7.2]], veille: 0.4, joue: 0.15, chasse: ['gazelle', 'lievre'], voix: { nom: 'chacal', chaque: 70, heures: NUIT, volume: 1 }, trace: 'griffe' },
  renard: { fait: creerRenard, corps: 2, h: 0.4, milieux: { steppe: 0.08, olivier: 0.1, montagne: 0.06 }, ville: [270, 9e9], groupe: [1, 2], etale: 12, pas: 1, course: 9, fuite: [22, 32, 45], heures: [[16.8, 24], [0, 8]], veille: 0.35, joue: 0.12, chasse: ['lievre', 'perdrix'], trace: 'griffe' },
  fennec: { fait: creerFennec, corps: 3, h: 0.3, milieux: { dune: 0.4 }, ville: [420, 9e9], groupe: [1, 4], etale: 7, pas: 0.8, course: 8, fuite: [13, 22, 34], heures: [[17.5, 24], [0, 7]], veille: 0.35, joue: 0.3, broute: 0.2, trace: 'griffe' },
  lievre: { fait: creerLievre, corps: 3, h: 0.32, milieux: { steppe: 0.24, olivier: 0.24, montagne: 0.08 }, ville: [250, 9e9], groupe: [1, 2], etale: 9, pas: 0.7, course: 13, fuite: [9, 14, 20], heures: [[4.5, 10], [16, 23]], broute: 0.65, veille: 0.3, joue: 0.1, trace: 'griffe' },
  cochevis: { fait: creerCochevis, corps: 5, h: 0.12, milieux: { steppe: 0.45, olivier: 0.3, dune: 0.15 }, ville: [240, 9e9], groupe: [3, 9], etale: 8, pas: 0.45, course: 1, vol: 9, silhouette: 'passereau', fuite: [6, 10, 14], heures: JOUR, broute: 0.6, veille: 0.15, voix: { nom: 'oiseau', espece: 'alouette', chaque: 13, heures: [[5.5, 11.5], [15.5, 18.5]], volume: 0.7 }, trace: 'patte' },
  // ——— Oliveraies et jardins ———
  huppe: { fait: creerHuppe, corps: 2, h: 0.17, milieux: { olivier: 0.35, steppe: 0.05 }, mois: FEV_SEPT, ville: [240, 9e9], groupe: [1, 2], etale: 8, pas: 0.35, course: 0.8, vol: 8, silhouette: 'huppe', fuite: [8, 13, 18], heures: JOUR, broute: 0.75, veille: 0.1, trace: 'patte' },
  perdrix: { fait: creerPerdrix, corps: 6, h: 0.22, milieux: { olivier: 0.22, montagne: 0.25, steppe: 0.12 }, ville: [260, 9e9], groupe: [5, 11], etale: 6, pas: 0.6, course: 3.2, vol: 13, silhouette: 'perdrix', fuite: [9, 14, 20], heures: FRAIS, broute: 0.6, veille: 0.2, trace: 'patte' },
  pigeon: { fait: creerPigeon, corps: 6, h: 0.19, milieux: { olivier: 0.18, steppe: 0.05, cote: 0.1 }, ville: [235, 1300], groupe: [6, 16], etale: 6, pas: 0.4, course: 0.8, vol: 12, silhouette: 'pigeon', fuite: [7, 11, 15], heures: JOUR, broute: 0.75, veille: 0.1, voix: { nom: 'oiseau', espece: 'pigeons', chaque: 16, heures: JOUR, volume: 0.6 }, trace: 'patte' },
  herisson: { fait: creerHerisson, corps: 2, h: 0.16, milieux: { olivier: 0.3, steppe: 0.06 }, ville: [235, 9e9], groupe: [1, 1], etale: 6, pas: 0.22, course: 0.4, fuite: [2.6, 3.2, 4], serre: true, heures: NUIT, broute: 0.7 },
  tortue: { fait: creerTortue, corps: 2, h: 0.14, milieux: { olivier: 0.22, steppe: 0.12, montagne: 0.08 }, ville: [240, 9e9], groupe: [1, 1], etale: 4, pas: 0.07, course: 0.07, fuite: [2, 2.6, 3.4], serre: true, heures: [[8, 18.4]], broute: 0.7 },
  // ——— Montagne ———
  mouflon: { fait: creerMouflon, corps: 5, h: 1.0, milieux: { montagne: 0.3 }, ville: [420, 9e9], pente: 0.72, groupe: [3, 6], etale: 14, pas: 0.8, course: 10, fuite: [48, 62, 75], heures: FRAIS, broute: 0.65, veille: 0.35, trace: 'fendu' },
  sanglier: { fait: creerSanglier, corps: 4, h: 0.8, milieux: { montagne: 0.2, olivier: 0.05 }, ville: [420, 9e9], pente: 0.8, groupe: [2, 5], etale: 7, pas: 0.8, course: 9, fuite: [20, 30, 45], heures: [[16.5, 24], [0, 8.5]], broute: 0.85, veille: 0.08, boit: [[18.4, 19.8]], trace: 'fendu' },
  vautour: { fait: creerVautour, corps: 4, h: 0.85, milieux: { montagne: 0.12, steppe: 0.03 }, ville: [600, 9e9], groupe: [2, 5], etale: 4, pas: 0.4, course: 1.6, vol: 11, silhouette: 'vautour', fuite: [28, 38, 50], heures: [[8, 17.5]], broute: 0.35, veille: 0.3, trace: 'patte', curee: true },
  // ——— Eau ———
  flamant: { fait: creerFlamant, corps: 5, h: 1.5, milieux: { cote: 0.5, sebkha: 0.5, steppe: 0.4, olivier: 0.4 }, eau: [0.12, 0.45], groupe: [5, 13], etale: 16, pas: 0.5, course: 1.6, vol: 13, silhouette: 'flamant', fuite: [34, 45, 60], broute: 0.75, veille: 0.12, dort: [[22, 24], [0, 4.5]] },
  heron: { fait: creerHeron, corps: 2, h: 0.95, milieux: { cote: 0.4, sebkha: 0.4, steppe: 0.4, olivier: 0.4 }, eau: [0.03, 0.3], groupe: [1, 2], etale: 26, pas: 0.35, course: 1, vol: 9, silhouette: 'heron', fuite: [28, 38, 50], broute: 0.35, veille: 0.55, trace: 'patte' },
  aigrette: { fait: creerAigrette, corps: 4, h: 0.62, milieux: { cote: 0.6, sebkha: 0.6, steppe: 0.5, olivier: 0.5 }, eau: [0.02, 0.22], groupe: [2, 6], etale: 20, pas: 0.45, course: 1.4, vol: 9, silhouette: 'aigrette', fuite: [22, 30, 42], heures: JOUR, broute: 0.5, veille: 0.25, trace: 'patte' },
  echasse: { fait: creerEchasse, corps: 5, h: 0.38, milieux: { cote: 0.7, sebkha: 0.9, steppe: 0.5, olivier: 0.5 }, eau: [0.01, 0.14], groupe: [4, 10], etale: 12, pas: 0.55, course: 1.5, vol: 10, silhouette: 'echasse', fuite: [15, 22, 32], heures: JOUR, broute: 0.7, veille: 0.12, trace: 'patte' },
  // ——— Ville : le rat noir, la nuit, au pied des murs ———
  rat: { fait: creerRat, corps: 4, h: 0.08, milieux: { ville: 0.75 }, ville: [0, 225], groupe: [1, 3], etale: 5, pas: 0.7, course: 3.4, fuite: [5, 8, 9], heures: [[20.5, 24], [0, 5]], broute: 0.5, veille: 0.2, mur: true },
};
let n = 0; for (const [nom, E] of Object.entries(ESPECES)) { E.nom = nom; E.rang = n++; E.portee = Math.min(480, Math.max(70, E.h * 340)); }
export const LISTE = Object.values(ESPECES);

/** Le ciel : qui vole où, sans jamais se poser. n : combien · haut : altitude · rayon : place prise · mode : 'chasse' (virevolte), 'cercle' (plane), 'ronde' (vol serré) */
export const VOLIERS = {
  hirondelle: { silhouette: 'hirondelle', mode: 'chasse', n: [14, 24], haut: [2.5, 15], rayon: 34, vitesse: 11, heures: [[5.8, 19]], mois: FEV_SEPT },
  martinet: { silhouette: 'martinet', mode: 'chasse', n: [6, 10], haut: [18, 34], rayon: 60, vitesse: 17, heures: [[6.5, 19.2]], mois: [3, 4, 5, 6, 7, 8, 9, 10], voix: { espece: 'martinets', chaque: 19 } },
  pipistrelle: { silhouette: 'pipistrelle', mode: 'chasse', n: [6, 11], haut: [2.5, 9], rayon: 22, vitesse: 6.5, heures: [[18.7, 24], [0, 5.6]] },
  colombier: { silhouette: 'pigeon', mode: 'ronde', n: [12, 18], haut: [16, 24], rayon: 48, vitesse: 13, heures: [[6.4, 18.4]] },
  goeland: { silhouette: 'goeland', mode: 'cercle', n: [5, 9], haut: [7, 22], rayon: 42, vitesse: 8, heures: [[5.6, 19.3]], voix: { espece: 'mouettes', chaque: 15 } },
  vautour: { silhouette: 'vautour', mode: 'cercle', n: [2, 5], haut: [46, 95], rayon: 62, vitesse: 11, heures: [[9, 17.6]] },
  aigle: { silhouette: 'aigle', mode: 'cercle', n: [1, 2], haut: [40, 75], rayon: 85, vitesse: 13, heures: [[8, 17.8]], voix: { espece: 'rapace', chaque: 38 } },
  crecerelle: { silhouette: 'crecerelle', mode: 'guet', n: [1, 1], haut: [10, 16], rayon: 26, vitesse: 7, heures: [[7, 18.6]] },
};
/** Chance d'un volier par case de 420 m. */
export const CIEL = {
  ville: { hirondelle: 0.95, martinet: 0.7, colombier: 0.9, pipistrelle: 0.95 }, cote: { goeland: 0.8, hirondelle: 0.35 }, sebkha: { goeland: 0.4, hirondelle: 0.4 },
  olivier: { hirondelle: 0.5, crecerelle: 0.35, pipistrelle: 0.4 }, steppe: { crecerelle: 0.3, aigle: 0.05, hirondelle: 0.2 }, montagne: { vautour: 0.42, aigle: 0.16 }, dune: { vautour: 0.1, crecerelle: 0.12 },
};

export const dansHeures = (h, plages) => { if (!plages) return true; for (let i = 0; i < plages.length; i++) if (h >= plages[i][0] && h < plages[i][1]) return true; return false; };
/** L'aventure s'ouvre en septembre ; un voyage qui change de mois n'a qu'à renseigner temps.mois. */
export const enSaison = (E, mois) => !E.mois || E.mois.includes(mois);
