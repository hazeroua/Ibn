// Le déroulé d'une prière : une partition commune, que chacun suit derrière l'imam avec son petit retard et son propre élan.
// Suite des gestes : [H], rite malikite (Risala) ; durées raccourcies pour l'écran. À faire relire par un imam.
import { MOUVEMENTS } from './poses.js';
import { BANDE } from './foule_priere.js';

/** @param {number} unites nombre d'unités ; @returns partition { pas: [{ nom, a, duree, debout }], duree } ; `a` : seconde où l'imam commence */
export function composerOffice(unites) {
  const pas = []; let t = 0;
  const p = (nom, tenue) => { const d = MOUVEMENTS[nom].duree; pas.push({ nom, a: t, duree: d, debout: nom === 'incliner' || nom === 'takbir' }); t += d + tenue; };
  for (let u = 1; u <= unites; u++) {
    if (u === 1) p('takbir', 5.5); else pas[pas.length - 1].suite = t += u > 2 ? 2.5 : 5; // debout, la récitation ; plus brève après la deuxième unité
    p('incliner', 1.9); p('redresser', 1.1); p('descendre', 1.9); p('asseoir', 1); p('replonger', 1.9);
    if (u === unites) p('asseoir', 5); else if (u === 2) { p('asseoir', 3.4); p('lever', 0.6); } else p('relever', 0.4);
  }
  p('saluer', 0.5); p('rendre', 1.2);
  return { unites, pas, duree: t };
}

const bruit = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Numéro de dessin de f à la seconde t de l'office. f.pas avance tout seul ; f.rejoint : premier geste suivi par un retardataire. */
export function dessinOffice(office, f, t) {
  const P = office.pas; let k = f.pas;
  while (k + 1 < P.length && t >= P[k + 1].a + f.retard * (0.6 + 0.8 * bruit(f.ordre, k + 1))) k++;
  f.pas = k; if (k < f.rejoint) return BANDE.incliner.debut;
  const q = P[k], B = BANDE[q.nom], u = (t - q.a - f.retard * (0.6 + 0.8 * bruit(f.ordre, k))) * f.elan / q.duree;
  return B.debut + Math.min(1, Math.max(0, u)) * (B.nb - 1);
}
/** Le prochain geste qui part debout : c'est là qu'un retardataire rejoint les autres. */
export function prochainDebout(office, t) { const P = office.pas; for (let k = 0; k < P.length; k++) if (P[k].a > t && P[k].debout) return k; return P.length; }

/** Ceux qui prient dans leur boutique ou au bord d'un champ, avec un vrai corps : même partition, deux unités, chacun à son rythme. */
const SEUL = composerOffice(2);
export const horlogeSeul = { t: 0 };
export const DUREE_SEUL = SEUL.duree + 8;
export const gestePriereSeul = {
  duree: 1e6, boucle: true, tenu: true, libre: 0.5,
  poser(P, u, t, f, c) {
    const s = horlogeSeul.t - (c.decalage % 7); let k = 0; while (k + 1 < SEUL.pas.length && s >= SEUL.pas[k + 1].a) k++;
    const q = SEUL.pas[k], x = Math.min(1, Math.max(0, (s - q.a) / q.duree)); MOUVEMENTS[q.nom].poser(P, x, t, c); f.cligner = Math.max(f.cligner, 0.35);
  },
};
