/**
 * Étalonnages : un réglage d'image par lieu et par heure. Toutes les valeurs se fondent de l'une à l'autre.
 *   exposition   multiplie celle du renderer
 *   contraste    pente autour du gris moyen · noir : écrase le bas de la courbe
 *   saturation   1 = neutre · ombres, lumieres : teintes (1, 1, 1 = neutre)
 *   eclat        débordement lumineux autour des sources · seuil : à partir de quelle lumière
 *   occlusion    force des creux · grain, vignette : discrets
 *   regard       l'œil s'adapte : 0 = jamais (cinématiques, réglées à la main), 1 = entièrement ; il ramène la lumière
 *                moyenne de l'image vers `cible`, sans jamais assombrir sous `regardMin` ni éclaircir au-delà de `regardMax`
 */
const FIXE = { regard: 0, cible: 0.18, regardMin: 1, regardMax: 1 };
export const AMBIANCES = {
  tente: { ...FIXE, exposition: 1, contraste: 1.12, noir: 0.012, saturation: 0.86, ombres: [0.9, 0.97, 1.12], lumieres: [1.03, 1, 0.95], eclat: 0.055, seuil: 1.2, occlusion: 0.9, grain: 0.026, vignette: 0.34 },
  nuit: { ...FIXE, exposition: 1, contraste: 1.1, noir: 0.008, saturation: 0.8, ombres: [0.88, 0.97, 1.16], lumieres: [1.02, 1, 0.97], eclat: 0.06, seuil: 1, occlusion: 0.8, grain: 0.026, vignette: 0.3 },
  // Monde ouvert
  nuit_monde: { regard: 0.55, cible: 0.105, regardMin: 0.6, regardMax: 3.8, exposition: 1, contraste: 1.1, noir: 0.007, saturation: 0.8, ombres: [0.88, 0.97, 1.14], lumieres: [1.03, 1, 0.95], eclat: 0.07, seuil: 1, occlusion: 0.85, grain: 0.024, vignette: 0.28 },
  dore: { regard: 0.72, cible: 0.16, regardMin: 0.55, regardMax: 2.4, exposition: 1, contraste: 1.17, noir: 0.007, saturation: 0.93, ombres: [0.92, 0.97, 1.1], lumieres: [1.05, 1, 0.92], eclat: 0.05, seuil: 1.6, occlusion: 0.95, grain: 0.016, vignette: 0.22 },
  jour: { regard: 0.65, cible: 0.19, regardMin: 0.45, regardMax: 2.4, exposition: 1, contraste: 1.18, noir: 0.007, saturation: 0.94, ombres: [0.94, 0.98, 1.08], lumieres: [1.02, 1, 0.97], eclat: 0.035, seuil: 2, occlusion: 0.95, grain: 0.013, vignette: 0.18 },
  orage: { regard: 0.42, cible: 0.12, regardMin: 0.6, regardMax: 2.2, exposition: 1, contraste: 1.12, noir: 0.005, saturation: 0.84, ombres: [0.92, 0.98, 1.08], lumieres: [0.99, 1, 1.0], eclat: 0.05, seuil: 1.4, occlusion: 0.85, grain: 0.018, vignette: 0.24 },
  souk: { regard: 0.78, cible: 0.115, regardMin: 0.6, regardMax: 3.2, exposition: 1, contraste: 1.12, noir: 0.008, saturation: 0.9, ombres: [0.94, 0.98, 1.06], lumieres: [1.04, 1, 0.94], eclat: 0.06, seuil: 1.4, occlusion: 0.9, grain: 0.018, vignette: 0.26 },
  mosquee: { regard: 0.82, cible: 0.15, regardMin: 0.6, regardMax: 6, exposition: 1, contraste: 1.17, noir: 0.007, saturation: 0.94, ombres: [0.95, 0.98, 1.05], lumieres: [1.03, 1, 0.95], eclat: 0.06, seuil: 1.6, occlusion: 0.95, grain: 0.014, vignette: 0.2 }, // salles de prière : pénombre fraîche, où l'on voit pourtant chaque visage
};

const SIMPLES = ['exposition', 'contraste', 'noir', 'saturation', 'eclat', 'seuil', 'occlusion', 'grain', 'vignette', 'regard', 'cible', 'regardMin', 'regardMax'];

/** Fondu entre ambiances, sans allocation. `etat` se lit directement par le rendu. */
export function creerEtalonnage(depart = 'jour') {
  const copie = (a) => ({ ...a, ombres: [...a.ombres], lumieres: [...a.lumieres] });
  const etat = copie(AMBIANCES[depart]), origine = copie(etat);
  let but = AMBIANCES[depart], nom = depart, t = 1, duree = 1;
  const meler = (u) => {
    for (const k of SIMPLES) etat[k] = origine[k] + (but[k] - origine[k]) * u;
    for (let i = 0; i < 3; i++) { etat.ombres[i] = origine.ombres[i] + (but.ombres[i] - origine.ombres[i]) * u; etat.lumieres[i] = origine.lumieres[i] + (but.lumieres[i] - origine.lumieres[i]) * u; }
  };
  return {
    etat,
    get nom() { return nom; },
    aller(vers, secondes = 1.5) {
      if (vers === nom) return;
      if (!AMBIANCES[vers]) { console.warn(`Ambiance inconnue « ${vers} »`); return; }
      for (const k of SIMPLES) origine[k] = etat[k];
      for (let i = 0; i < 3; i++) { origine.ombres[i] = etat.ombres[i]; origine.lumieres[i] = etat.lumieres[i]; }
      but = AMBIANCES[vers]; nom = vers; duree = Math.max(0.001, secondes); t = secondes > 0 ? 0 : 1;
      if (t === 1) meler(1);
    },
    maj(dt) { if (t < 1) { t = Math.min(1, t + dt / duree); meler(t * t * (3 - 2 * t)); } },
  };
}
