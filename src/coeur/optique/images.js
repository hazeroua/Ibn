/**
 * Les grandes images calculées au chargement et jamais relues : une fois dans la carte graphique, leur copie en mémoire vive s'en va.
 *
 *   await rendreImages(renderer)     quand la partie est lancée
 *
 * N'y mettre qu'une image définitive : pas celles que l'on repeint (nappe du sol, lumière des rues, foule).
 */
import { rendreImage } from './memoire.js';
import { uniformesMatieres, matieresPretes } from '../matieres.js';
import { uniformesScans, scansPrets } from '../../monde/decors/scans.js';
import { RIDES, reliefsPrets } from '../../personnages/corps/reliefs.js';
import { uniformesEtoffes, etoffesPretes } from '../../personnages/corps/etoffes.js';

export async function rendreImages(renderer) {
  await Promise.all([matieresPretes, scansPrets, reliefsPrets, etoffesPretes]);
  for (const t of [uniformesMatieres.matCouleurs.value, uniformesMatieres.matReliefs.value, uniformesScans.objCouleurs.value, uniformesScans.objReliefs.value, RIDES, uniformesEtoffes.tissages.value]) rendreImage(t, renderer);
}
