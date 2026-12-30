/**
 * Ce que main.js charge pour chaque région : [chemin vu de src/coeur, nom de la fabrique].
 * Pour ajouter une région : une entrée dans region.js, une ici, et src/regions/<id>/ avec relief.js et ville.js.
 */
import { REGION } from './region.js';

const TOUS = {
  ifriqiya: {
    ville: ['../monde/tunis.js', 'creerTunis'], lieux: ['../monde/lieux.js', 'creerLieux'],
    recit: ['../recit/recit.js', 'creerRecit'], priere: ['../personnages/priere/priere.js', 'creerPriere'], sauvegarde: 'monde',
  },
  route: { ville: ['../regions/route/route.js', 'creerRoute'], lieux: null, recit: ['../regions/balade.js', 'creerBalade'], priere: null, sauvegarde: 'monde_route' },
  fes: { ville: ['../regions/fes/ville.js', 'creerFes'], lieux: null, recit: ['../regions/balade.js', 'creerBalade'], priere: ['../regions/fes/priere.js', 'creerPriereFes'], sauvegarde: 'monde_fes' },
};
export const MODULES = TOUS[REGION];

/** Mots de l'écran de chargement. */
export const MOTS = {
  ifriqiya: { ville: 'On bâtit Tunis, maison par maison…', lieux: 'On relève les arches de l’aqueduc…' },
  route: { ville: 'On balaie la cour du caravansérail…', lieux: 'On compte les dromadaires. Il en manque un…' },
  fes: { ville: 'On empile Fès dans son creux…', lieux: 'On lâche l’eau sur les moulins…' },
}[REGION];

/** Sous-titre de l'écran de chargement : index.html annonce Tunis, les autres régions le corrigent dès la lecture du code. */
const SOUS = { route: 'Sur la route de Fès', fes: 'Fès, 1354' }[REGION];
if (SOUS && typeof document !== 'undefined') { const p = document.querySelector('#chargement .sous'); if (p) p.textContent = SOUS; }
