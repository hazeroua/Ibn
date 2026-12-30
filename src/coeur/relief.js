/**
 * Relief de la région où l'on se trouve. Chaque région a le sien dans src/regions/<région>/relief.js, avec les mêmes
 * fonctions : lieux, pistes, hauteurs, biomes. Tous les modules du monde passent par ici et n'ont rien à savoir de plus.
 * Aucune dépendance à Three.js.
 */
import { REGION } from '../regions/region.js';
import * as ifriqiya from '../regions/ifriqiya/relief.js';
import * as route from '../regions/route/relief.js';
import * as fes from '../regions/fes/relief.js';

const R = { ifriqiya, route, fes }[REGION];

export const DEMI = R.DEMI, LIEUX = R.LIEUX, PISTES = R.PISTES;
/** Hors d'Ifriqiya : part du petit relief de campagne gardée en un point (0 dans les rues). Nul en Ifriqiya. */
export const calme = R.calme ?? null;
/** Hors d'Ifriqiya aussi : part des débris déjà balayés (rues, cours), et terres que personne ne laboure. */
export const balaye = R.balaye ?? null, friche = R.friche ?? null;
export const {
  interieur, distanceLac, poidsDunes, poidsMassifs, profilDjebel, distanceSebkha, hauteurAnalytique, hauteurHorizon, poidsOliviers, biome,
} = R;
