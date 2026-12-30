/**
 * L'atelier : confie la fabrication des sons à un fil séparé.
 * Le moteur audio n'a plus qu'à lire des signaux tout prêts.
 */
import { rendre, definirEchantillons } from './rendu.js';

/** @param {number} sr fréquence d'échantillonnage des phrases musicales */
export function creerAtelier(sr) {
  const enCours = new Map(); let fil = null, id = 0, ms = 0, rendus = 0;

  /** Sans fil de calcul : on travaille dans la page, une commande à la fois. */
  function surPlace(m, tenir) {
    setTimeout(() => {
      const t = performance.now(); let s;
      try { s = rendre(m); } catch (e) { console.error('Atelier :', m.nom, e); s = new Float32Array(1); }
      ms += performance.now() - t; rendus++; enCours.delete(m.id); tenir(s);
    }, 0);
  }
  try {
    fil = new Worker(new URL('./atelier_fil.js', import.meta.url), { type: 'module' });
    fil.onmessage = ({ data }) => { const c = enCours.get(data.id); if (!c) return; enCours.delete(data.id); if (data.voies) data.s.voies = data.voies; ms += data.ms; rendus++; c.tenir(data.s); };
    fil.onerror = (e) => { console.warn('Son : fil de calcul indisponible, on continue sans lui.', e.message || ''); fil = null; for (const c of [...enCours.values()]) surPlace(c.m, c.tenir); };
  } catch { fil = null; }

  function commander(m) {
    m.id = ++id; m.sr ??= sr;
    return new Promise((tenir) => { enCours.set(m.id, { m, tenir }); if (fil) fil.postMessage(m); else surPlace(m, tenir); });
  }
  return {
    /** Une phrase d'instrument. @returns {Promise<Float32Array>} */
    ligne: (nom, notes, graine) => commander({ genre: 'ligne', nom, notes, graine }),
    mains: (variante) => commander({ genre: 'mains', variante }),
    son: (nom, variante, options, cadence) => commander({ genre: 'son', nom, variante, options, sr: cadence }),
    nappe: (nom, cadence) => commander({ genre: 'nappe', nom, sr: cadence }),
    /** Vrais enregistrements pour un instrument. */
    vrais(nom, liste) { definirEchantillons(nom, liste); fil?.postMessage({ genre: 'vrais', nom, liste }); },
    /** Attend que toutes les commandes soient honorées (rendu hors ligne, essais). */
    async attendre() { while (enCours.size) await new Promise((r) => setTimeout(r, 1)); },
    get mesure() { return { ms, rendus, attente: enCours.size, fil: !!fil }; },
    fermer() { fil?.terminate(); fil = null; },
  };
}
