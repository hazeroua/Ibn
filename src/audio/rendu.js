/**
 * Table de fabrication : une phrase d'instrument, un claquement de mains ou un son du monde -> un signal.
 * Tourne dans le fil de calcul (`atelier_fil.js`) ou, à défaut, dans la page.
 */
import { rendreOud } from './instruments/cordes.js';
import { rendreSouffle } from './instruments/souffle.js';
import { mainsVraies, qanunVrai } from './instruments/vrais.js';
import { SONS, NAPPES } from './monde/table.js';

/** nom -> [{ hz, sr, s }] : enregistrements reçus de `echantillons.js` */
const vrais = new Map();
export function definirEchantillons(nom, liste) { if (liste?.length) vrais.set(nom, liste); else vrais.delete(nom); }

/** @param {'oud'|'luth'|'ney'|'gasba'|'qanun'} inst le qanun n'existe qu'en enregistrement ; sans lui, l'oud répond */
export function rendreLigne(sr, inst, notes, graine = 1) {
  if (!notes.length) return new Float32Array(1);
  if (inst === 'ney' || inst === 'gasba') return rendreSouffle(sr, notes, { type: inst, graine });
  if (inst === 'qanun' && vrais.has('qanun')) return qanunVrai(sr, notes, vrais.get('qanun'), graine);
  return rendreOud(sr, notes, { type: inst === 'luth' ? 'luth' : 'oud', graine });
}
/** Quelques paires de mains, dans une cour. Sans les enregistrements : rien. */
export function rendreMains(sr, variante) { const s = vrais.get('mains.seule'); return s ? mainsVraies(sr, s, vrais.get('mains.foule'), variante, 4, 0.014) : new Float32Array(1); }

/** @param {object} m commande : { genre, nom, sr, … } */
export function rendre(m) {
  if (m.genre === 'son') return SONS[m.nom].f(m.sr, m.variante, m.options || {});
  if (m.genre === 'nappe') return NAPPES[m.nom](m.sr);
  if (m.genre === 'mains') return rendreMains(m.sr, m.variante);
  return rendreLigne(m.sr, m.nom, m.notes, m.graine);
}
