/**
 * Hauteurs du grand relief, rangée par rangée. Sert deux fois : appelé par terrain.js, ou lancé dans un autre fil
 * (`?region=…` dans l'adresse dit alors dans quel pays l'on est). Mêmes fonctions, donc mêmes hauteurs au bit près.
 */
import { DEMI, hauteurAnalytique, poidsDunes } from '../coeur/relief.js';

/** Remplit `H` (rangées j0 à j1 exclue, n points de large, tous les `pas` mètres) à partir de l'indice 0. */
export function remplirRangees(H, j0, j1, n, pas) {
  const e = pas / 4;
  for (let j = j0, k = 0; j < j1; j++) {
    const z = j * pas - DEMI;
    for (let i = 0; i < n; i++, k++) {
      const x = i * pas - DEMI;
      // Dunes : quatre échantillons par point, pour des crêtes nettes mais sans dents de scie
      H[k] = x > 300 && z > 300 && poidsDunes(x, z) > 0
        ? (hauteurAnalytique(x - e, z - e) + hauteurAnalytique(x + e, z - e) + hauteurAnalytique(x - e, z + e) + hauteurAnalytique(x + e, z + e)) / 4
        : hauteurAnalytique(x, z);
    }
  }
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data: { j0, j1, n, pas } }) => {
  const H = new Float32Array((j1 - j0) * n); remplirRangees(H, j0, j1, n, pas); self.postMessage({ j0, H }, [H.buffer]);
};
