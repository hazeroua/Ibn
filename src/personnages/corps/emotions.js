// Ce qui passe sur un visage quand il vit quelque chose. Lisible à cinq mètres : les sourcils, les joues, la bouche, et avec eux la tête et les épaules.
// sourire, colere (sourcils froncés), peine, sourcils (levés), plisser (paupières), levres (serrées), bouche (entrouverte)
// penche (tête sur le côté), tete (menton : + baissé, - levé), epaules (+ haussées), en radians
export const CLES = ['sourire', 'colere', 'peine', 'sourcils', 'plisser', 'levres', 'bouche', 'penche', 'tete', 'epaules'];
export const EMOTIONS = {
  calme: { sourire: 0.2, sourcils: 0.1 }, // sans ce rien, les bouches tombent et toute la ville boude
  effort: { colere: 0.8, sourcils: -0.3, plisser: 0.5, levres: 0.9, tete: 0.05, epaules: 0.05 },
  concentration: { colere: 0.4, plisser: 0.25, levres: 0.55, penche: 0.06 },
  ecoute: { sourcils: 0.5, sourire: 0.4, penche: 0.08 },
  amusement: { sourire: 0.95, plisser: 0.5, sourcils: 0.35, penche: -0.05, tete: -0.03 },
  rire: { sourire: 1.9, plisser: 1.15, sourcils: 0.4, bouche: 0.55, tete: -0.13, epaules: 0.07 },
  jubile: { sourire: 1.7, sourcils: 0.7, plisser: 0.75, bouche: 0.3, tete: -0.05, epaules: 0.06, penche: 0.07 },
  colere: { colere: 1.8, sourcils: -0.8, plisser: 0.55, levres: 0.85, tete: 0.08, epaules: 0.06 },
  agacement: { colere: 1.2, sourcils: -0.4, levres: 0.6, plisser: 0.25, penche: -0.05 },
  retenu: { sourire: 0.75, levres: 1, sourcils: 0.7, plisser: 0.7, tete: 0.09, epaules: 0.08 }, // il se mord les lèvres pour ne pas rire
  accable: { peine: 1.2, sourcils: 0.9, bouche: 0.15, tete: 0.02, penche: 0.12, epaules: -0.03 },
  tendresse: { sourire: 0.75, plisser: 0.3, sourcils: 0.45, penche: 0.11, tete: 0.03 },
  inquietude: { peine: 0.95, sourcils: 0.9, levres: 0.25, epaules: 0.05 },
  crainte: { peine: 1.1, sourcils: 1.3, plisser: -0.2, bouche: 0.2, tete: -0.06, epaules: 0.11 },
  surprise: { sourcils: 1.5, plisser: -0.2, bouche: 0.4, tete: -0.05, epaules: 0.05 },
  curiosite: { sourcils: 0.85, sourire: 0.3, penche: 0.07, tete: -0.02 },
  mefiance: { colere: 0.7, sourcils: -0.3, plisser: 0.45, levres: 0.35, penche: -0.06, tete: 0.04 },
  lassitude: { peine: 0.35, sourcils: 0.1, sourire: 0.05, epaules: -0.02 },
  recueil: { plisser: 0.1, levres: 0.12 },
};
/** Un geste vient avec son visage : on ne rit pas de la main seule. */
export const GESTES_EMUS = { rire: 'rire', applaudir: 'jubile', disputer: 'colere', chasser: 'colere', prier_non: 'agacement', peur: 'crainte', sp_recul: 'crainte', saluer: 'amusement', montrer: 'curiosite', gronder: 'colere', reflechir: 'concentration' };
