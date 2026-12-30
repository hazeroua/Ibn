/**
 * La route de l'ouest, de Tunis à Fès, resserrée en une étape : la steppe blonde, un gué, le caravansérail au milieu,
 * la trouée de Taza entre deux murailles de roche, puis le pays vert qui descend vers Fès.
 */
import { bruit, fbm, cretes, lisse, melanger, borner } from '../../coeur/hasard.js';
import { creerChamp, creerLigne, lieuxAbsents, PISTE_ABSENTE } from '../trace.js';

export const DEMI = 2000;

/** La route : [x, z, altitude], d'est en ouest. Elle passe devant le caravansérail, à l'origine. */
const TRACE = [
  [1960, -430, 46], [1600, -500, 50], [1330, -360, 55], [1120, -120, 60], [900, 40, 66], [680, -30, 82], [480, -190, 98], [290, -180, 112],
  [130, -60, 122], [0, 45, 126], [-150, 70, 130], [-330, -30, 146], [-500, -190, 168], [-690, -230, 184], [-860, -110, 172], [-1010, 70, 146],
  [-1200, 130, 118], [-1420, 20, 96], [-1650, -60, 82], [-1960, -40, 74],
];
export const ROUTE = creerLigne(TRACE, 12);

export const LIEUX = lieuxAbsents({
  depart: { id: 'depart', nom: 'La steppe', x: 1840, z: -455, rayon: 40, y: 0 },
  gue: { id: 'gue', nom: 'Le gué sec', x: 975, z: 0, rayon: 40, y: 0 },
  caravanserail: { id: 'caravanserail', nom: 'Le caravansérail', x: 0, z: 0, rayon: 70, y: 126 },
  trouee: { id: 'trouee', nom: 'La trouée de Taza', x: -640, z: -225, rayon: 60, y: 0 },
  balcon: { id: 'balcon', nom: 'Le balcon', x: -1010, z: 70, rayon: 40, y: 0 },
  arrivee: { id: 'arrivee', nom: 'Les collines de Fès', x: -1860, z: -46, rayon: 60, y: 0 },
});
export const PISTES = [{ id: 'route', largeur: 3.4, points: ROUTE.points.map(({ x, z }) => ({ x, z })) }, PISTE_ABSENTE];

export const distanceLac = () => 600;
export const distanceSebkha = () => 9;
export const profilDjebel = () => 0;
export const interieur = () => 3000;

/** Un peu de sable poussé par le vent, loin au sud-est, pour que la steppe ait un bord. */
export const poidsDunes = (x, z) => lisse(1050, 1500, x * 0.7 + z * 0.75 + 80 * bruit(x / 240, z / 240)) * lisse(520, 860, z);

/** Deux murailles : elles montent dès qu'on quitte la route, et se serrent à la trouée. */
function massifs(x, z) {
  const d = ROUTE.pres(x, z).d, couloir = melanger(210, 34, lisse(-120, -480, x) * lisse(-1130, -880, x));
  const long = lisse(260, -260, x + 90 * bruit(z / 260, 5)) * lisse(-1420, -1010, x + 90 * bruit(z / 240, 45));
  return long * lisse(couloir, couloir + 210, d + 26 * bruit(x / 75, z / 75 + 8)) + (1 - long) * 0.9 * lisse(1150, 2100, d + 150 * bruit(x / 330, z / 330));
}

export const poidsMassifs = creerChamp(massifs, 14);
const ecart = creerChamp((x, z) => ROUTE.pres(x, z).d, 14); // distance à la route

/** Les grandes formes ; les petites ondulations viennent après, point par point. */
function formes(x, z) {
  const r = ROUTE.pres(x, z), d = r.d, ouest = lisse(-850, -1350, x);
  // À l'est, de longues ondulations ; à l'ouest, un versant qui descend vers le nord
  const onde = 9 * fbm(x / 340, z / 340, 2) + 3 * bruit(x / 105 + 7, z / 105);
  let h = r.y + onde * lisse(4, 150, d) + ouest * lisse(20, 700, d) * r.cote * -30;
  const pd = poidsDunes(x, z);
  if (pd > 0) h += pd * (6 + 9 * cretes(x / 150 + z / 320, z / 260, 2));
  const pm = massifs(x, z);
  if (pm > 0) h += pm * (60 + 250 * cretes(x / 420 + 2, z / 420, 3)) + Math.sqrt(pm) * 15 * bruit(x / 62, z / 62);
  return h;
}

const grand = creerChamp(formes, 10);
export function hauteurAnalytique(x, z) {
  let h = grand(x, z) + 0.6 * bruit(x / 28, z / 28) * lisse(4, 60, ecart(x, z));
  const d = Math.hypot(x, z);
  if (d < 96) h = melanger(126, h, lisse(46, 96, d)); // l'aire du caravansérail
  return h;
}
export function hauteurHorizon(x, z) {
  let h = hauteurAnalytique(x, z);
  const loin = Math.max(Math.abs(x), Math.abs(z)) - DEMI;
  if (loin <= 0) return h;
  const c = lisse(200, 3200, loin) * lisse(500, 2600, Math.abs(z));
  return h + c * (150 + 520 * cretes(x / 3900 + 5, z / 2800 + 8, 2) + 90 * fbm(x / 1300, z / 1300 + 7, 2));
}

/** Rien avant le col ; de l'autre côté, les premiers vergers de Fès. */
export const poidsOliviers = (x, z) => borner(lisse(-1080, -1380, x) * (0.75 + 0.6 * bruit(x / 130 + 11, z / 130)), 0, 1) * lisse(620, 380, ecart(x, z));

export function biome(x, z) {
  if (poidsDunes(x, z) > 0.45) return 'dune';
  if (poidsMassifs(x, z) > 0.14) return 'montagne';
  return poidsOliviers(x, z) > 0.4 ? 'olivier' : 'steppe';
}

export const calme = (x, z) => lisse(27, 36, Math.hypot(x, z));

/** On balaie la cour du caravansérail ; devant, la terre est aux bêtes, pas à la charrue. */
export const balaye = (x, z) => 0.55 * lisse(26, 18, Math.hypot(x, z));
export const friche = (x, z) => x * x + z * z < 135 * 135;

for (const l of Object.values(LIEUX)) if (!l.y) l.y = Math.round(hauteurAnalytique(l.x, l.z) * 10) / 10;
