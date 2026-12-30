// Il pleut : ceux qui portent un burnous relèvent leur capuchon, et ne le rabattent qu'une fois l'averse passée et la laine moins lourde.
// Le corps au capuchon relevé se modèle par petites étapes, une seule à la fois pour toute la ville ; l'échange se fait hors de notre vue ou de loin.
import { uMeteo } from '../../vivant/uniformes.js';

let dernier = 0; // l'atelier est commun : une étape toutes les 25 ms au plus

/** La même tenue, capuchon relevé ; null si l'habit n'en a pas. */
export function enCapuchon(t) {
  return t.burnous?.capuche === 'basse' && !t.heros ? { ...t, burnous: { ...t.burnous, capuche: 'haute' }, coiffe: null } : null;
}

/** @param {(t: object, detail: number) => Generator} batir fabrique par étapes d'une géométrie (humain.js) */
export function creerCapuchon(t, batir, hasard) {
  const abri = enCapuchon(t); if (!abri) return null;
  const releve = [null, null, null], baisse = [null, null, null], envie = 0.08 + 0.2 * hasard; let mis = false, etapes = null, rang = 0;
  return {
    /** Vrai si la personne a été dessinée depuis le dernier `maj`. */
    vu: false,
    get mis() { return mis; },
    maj(maille, detail, eau) {
      const pluie = uMeteo.uMeteo.value.y > 0.05, veut = mis ? pluie || eau > 0.35 : pluie && eau > envie, vue = this.vu; this.vu = false;
      if (!detail) return;
      if (veut && !(releve[1] && releve[2])) {
        const h = performance.now(); if (h - dernier < 25) return; dernier = h;
        if (!etapes) { rang = releve[1] ? 2 : 1; etapes = batir(abri, rang); }
        const r = etapes.next(); if (r.done) { releve[rang] = r.value; etapes = null; } return;
      }
      if (veut !== mis && (!vue || detail < 2)) mis = veut;
      const g = maille.geometry, base = g.userData.debout ?? g;
      if (mis) { if (base !== releve[detail]) { baisse[detail] = base; maille.geometry = releve[detail]; } } else if (base === releve[detail] && baisse[detail]) maille.geometry = baisse[detail];
    },
  };
}
