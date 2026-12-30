/** Tous les sons du monde : qui les fabrique, combien d'exemplaires, à quel niveau. */
import { NOMS_SOLS, pas, sabot, gravier, reception, eclabousser } from './sols.js';
import * as B from './betes.js';
import * as C from './choses.js';

const sol = (o) => (NOMS_SOLS.includes(o.sol) ? o.sol : SOL_DE[o.sol] || 'terre'), vif = (o) => ({ sol: sol(o), course: !!o.course });

/** Biome ou nom libre -> sol connu. */
export const SOL_DE = { ville: 'pierre', olivier: 'terre', steppe: 'herbe', cote: 'sable', sebkha: 'sel', montagne: 'pierre', dune: 'sable', dalle: 'pierre', toit: 'terrasse', paille: 'herbe', planche: 'bois', piste: 'terre' };

/** nom -> { f(sr, exemplaire, options), n exemplaires, gain, varie : jeu de hauteur, cle(o) : options qui changent le son } */
export const SONS = {
  pas: { f: pas, n: 8, gain: 0.46, varie: 0.05, cle: (o) => ({ ...vif(o), chausse: o.chausse || 'cuir' }) },
  sabot: { f: sabot, n: 12, gain: 0.62, varie: 0.035, cle: vif },
  gravier: { f: gravier, n: 6, gain: 0.13, varie: 0.12 }, atterrissage: { f: reception, n: 4, gain: 0.42, varie: 0.05, cle: (o) => ({ sol: sol(o) }) },
  eau: { f: eclabousser, n: 5, gain: 0.3, varie: 0.1 }, puiser: { f: (sr, v) => eclabousser(sr, v + 9, { verse: true }), n: 2, gain: 0.32, varie: 0.04 },
  expirer: { f: B.expirer, n: 6, gain: 0.24, varie: 0.06, cle: (o) => ({ long: !!o.long }) }, ebrouer: { f: B.ebrouer, n: 4, gain: 0.32, varie: 0.06 }, hennir: { f: B.hennir, n: 3, gain: 0.34, varie: 0.04 }, brouter: { f: B.brouter, n: 4, gain: 0.16, varie: 0.06 },
  cuir: { f: C.cuir, n: 8, gain: 0.12, varie: 0.1 }, boucle: { f: C.boucle, n: 6, gain: 0.045, varie: 0.06 },
  tissu: { f: (sr, v) => C.etoffe(sr, v, {}), n: 6, gain: 0.1, varie: 0.1 }, etoffe: { f: (sr, v) => C.etoffe(sr, v, { ample: true }), n: 6, gain: 0.16, varie: 0.1 }, haleine: { f: C.haleine, n: 8, gain: 0.11, varie: 0.03 },
  saut: { f: (sr, v) => C.etoffe(sr, v + 40, { ample: true }), n: 3, gain: 0.16, varie: 0.06 }, prendre: { f: C.prendre, n: 3, gain: 0.3, varie: 0.06 }, siffler: { f: C.sifflet, n: 1, gain: 0.3, varie: 0.02 },
  oiseau: { f: B.oiseau, n: 5, gain: 0.3, varie: 0.03, cle: (o) => ({ espece: o.espece }) }, envol: { f: B.envol, n: 3, gain: 0.25, varie: 0.08 },
  chien: { f: B.aboyer, n: 5, gain: 0.4, varie: 0.03 }, ane: { f: B.braire, n: 2, gain: 0.4, varie: 0.05 }, chevre: { f: B.beler, n: 6, gain: 0.3, varie: 0.05 }, dromadaire: { f: B.blaterer, n: 3, gain: 0.4, varie: 0.05 }, coq: { f: B.coq, n: 2, gain: 0.35, varie: 0.03 }, poules: { f: B.poules, n: 3, gain: 0.25, varie: 0.05 }, chacal: { f: B.chacal, n: 2, gain: 0.35, varie: 0.04 }, troupeau: { f: B.troupeau, n: 4, gain: 0.25, varie: 0.02 },
  sauterelle: { f: B.sauterelle, n: 6, gain: 0.1, varie: 0.06 }, mouche: { f: B.mouche, n: 4, gain: 0.07, varie: 0.08 }, grenouille: { f: B.grenouille, n: 6, gain: 0.25, varie: 0.06 },
  appel: { f: C.appel, n: 5, gain: 0.34, varie: 0.04 }, cri: { f: C.cri, n: 5, gain: 0.4, varie: 0.03 }, foule: { f: C.foule, n: 3, gain: 0.4, varie: 0.04 },
  marteau: { f: C.marteau, n: 12, gain: 0.3, varie: 0.02 }, boutique: { f: C.boutique, n: 12, gain: 0.25, varie: 0.08 }, balai: { f: C.balai, n: 5, gain: 0.13, varie: 0.06 }, tambours: { f: C.tambours, n: 3, gain: 0.75, varie: 0.02 },
  // Carnet et interface : du bois, du papier
  plume: { f: C.plume, n: 4, gain: 0.3, varie: 0.05 }, page: { f: C.page, n: 3, gain: 0.3, varie: 0.06 }, survol: { f: C.toucher, n: 1, gain: 0.08, varie: 0.03 }, valider: { f: C.toucher, n: 1, gain: 0.2, varie: 0.03 }, annuler: { f: (sr, v) => C.toucher(sr, v, { grave: true }), n: 1, gain: 0.2, varie: 0.02 }, dialogue: { f: C.toucher, n: 1, gain: 0.1, varie: 0.06 },
  objectif: { f: (sr, v) => C.corde(sr, v, { hz: 294 }), n: 1, gain: 0.2, varie: 0 }, erreur: { f: (sr, v) => C.corde(sr, v, { hz: 175 }), n: 1, gain: 0.3, varie: 0.01 },
};
/** Matières longues, dont on ne lit que des morceaux. */
export const NAPPES = {
  murmure: C.murmure, clapotis: C.clapotis, ruisseau: C.ruisseau, feu: (sr) => C.feu(sr, 0, {}), braises: (sr) => C.feu(sr, 0, { braises: true }), neige: C.neige, ecume: C.ecume, grillons: B.grillons, cigales: B.cigales,
};
export const SR_SON = 32000, SR_NAPPE = 24000;

/** Les autres modules emploient parfois un synonyme. */
export const ALIAS = {
  sabots: 'sabot', galop: 'sabot', atterrir: 'atterrissage', reception: 'atterrissage', hennissement: 'hennir', sifflet: 'siffler', sifflement: 'siffler', clic: 'valider', interface: 'valider', ouvrir: 'page', fermer: 'page',
  eclaboussure: 'eau', plouf: 'eau', ramasser: 'prendre', ebrouement: 'ebrouer', observation: 'plume', decouverte: 'plume', tambour: 'tambours', dum: 'tambours', cloche: 'troupeau', clochette: 'troupeau', forge: 'marteau',
};
