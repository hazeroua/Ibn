/**
 * Les intrigues : nées de ce qu'on a vu ou entendu, dénouées en vivant une scène.
 * etat.questions[id] = { ne: temps de jeu à la naissance, fin: null | temps où il a compris }
 */
import { INTRIGUES as QUESTIONS } from './donnees/intrigues.js';

const PAR_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q])), OUVERTES = 5;

/** @param {object} m moteur du récit */
export function creerQuestions(m) {
  const { ctx } = m; let tic = 3, repos = 0;
  const liste = () => m.etat.questions;

  /** Les plus récentes d'abord. */
  const ouvertes = () => Object.keys(liste()).filter((id) => PAR_ID[id] && liste()[id].fin === null).sort((a, b) => liste()[b].ne - liste()[a].ne || liste()[b].rang - liste()[a].rang).slice(0, OUVERTES).map((id) => PAR_ID[id]);

  function naitre(q, muet) {
    liste()[q.id] = { ne: Math.round(m.etat.temps), rang: Object.keys(liste()).length, fin: null };
    if (!muet) { ctx.interface.encre(q.texte); ctx.son?.jouer('plume', { volume: 0.5 }); repos = 60; }
    m.sauver();
  }
  function repondre(id) {
    const e = liste()[id]; if (!e || e.fin !== null) return;
    e.fin = Math.round(m.etat.temps); m.sauver();
  }

  return {
    ouvertes, repondre, get derniere() { return ouvertes()[0] || null; },
    denouees: () => QUESTIONS.filter((q) => liste()[q.id] && liste()[q.id].fin !== null),
    /** Saut d'étape, vieille sauvegarde : met le Carnet à jour sans rien annoncer. */
    rattraper() { for (const q of QUESTIONS) { if (!liste()[q.id] && m.paroles.vrai(q.si) && !(q.fin && m.paroles.vrai(q.fin))) naitre(q, true); else if (liste()[q.id]?.fin === null && q.fin && m.paroles.vrai(q.fin)) liste()[q.id].fin = Math.round(m.etat.temps); } },
    /** @param {boolean} calme on se promène, rien d'autre à l'écran */
    maj(dt, calme) {
      if (repos > 0) repos -= dt;
      if (!calme || (tic -= dt) > 0) return; tic = 1.5;
      for (const q of QUESTIONS) if (q.fin && liste()[q.id]?.fin === null && m.paroles.vrai(q.fin)) { repondre(q.id); return; }
      if (repos <= 0) for (const q of QUESTIONS) if (!liste()[q.id] && m.paroles.vrai(q.si)) { if (q.fin && m.paroles.vrai(q.fin)) continue; naitre(q); return; }
    },
  };
}
