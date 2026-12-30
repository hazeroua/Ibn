/**
 * Une ville qui vit sans nous : le temps qu'il fait et ses traces. Chargé en dernier, il emprunte aux autres modules.
 *   ctx.meteo (meteo.js) · ctx.jour (calendrier.js)
 * Événements émis : meteo, eclair, journee, portes.
 * Essais : ?meteo=orage · ?jour=3 · ?evenement=noce
 */
import { creerMeteo } from './meteo.js';
import { creerPluie } from './pluie.js';
import { creerSonOrage } from './orage_son.js';
import { creerAbris } from './abris.js';
import { uMeteo } from './uniformes.js';
import { creerEndroits } from './endroits.js';
import { creerFigurants } from './figurants.js';
import { creerCalendrier } from './calendrier.js';
import { creerTraces } from './traces.js';
import { creerJournee } from './journee.js';
import { creerMemoire } from './memoire.js';
import { creerFumeesVille } from './fumees.js';
import { creerPorteDeNuit } from './porte_nuit.js';
import { creerActes } from './actes.js';
import { creerSignes } from './signes.js';
import { creerObjetsVifs } from './objets_vifs/objets_vifs.js';

export function creerVivant(ctx) {
  const q = new URLSearchParams(location.search), meteo = (ctx.meteo = creerMeteo(ctx)); if (q.has('meteo')) meteo.forcer(q.get('meteo'), { net: true });
  const abris = creerAbris(ctx), parties = [['météo', meteo], ['pluie', creerPluie(ctx)], ['son de l’orage', creerSonOrage(ctx)], ['abris', abris], ['fumées', creerFumeesVille(ctx)]], casse = new Set();
  if (ctx.pnj.foule?.vie) {
    const endroits = creerEndroits(ctx), figurants = creerFigurants(ctx, abris), traces = creerTraces(ctx), outils = { endroits, figurants, abris, traces };
    parties.unshift(['calendrier', creerCalendrier(ctx, outils)]); parties.push(['figurants', figurants], ['journée', creerJournee(ctx, outils)], ['mémoire', creerMemoire(ctx, outils)], ['porte de nuit', creerPorteDeNuit(ctx, outils)]); parties.push(['actes', creerActes(ctx, { ...outils, porte: parties.at(-1)[1] })], ['signes', creerSignes(ctx)], ['traces', traces]);
    try { parties.push(['objets vifs', creerObjetsVifs(ctx, outils)]); } catch (e) { console.error('Objets vifs :', e); }
  }
  let heure = ctx.temps.heure, jour = ctx.temps.jour;
  return {
    parties: Object.fromEntries(parties), get eauQuiCoule() { return uMeteo.uMeteo.value.w; },
    maj(dt) {
      const H = ctx.temps.heure, d = Math.abs(H - heure), J = ctx.temps.jour, saute = (d > 0.2 && d < 23.8) || (J !== jour && d < 0.2); heure = H; jour = J; if (saute) document.querySelector('.rumeur')?.classList.add('cache'); // l'heure a sauté : ce qui se disait est loin
      for (let i = 0; i < parties.length; i++) { const [nom, p] = parties[i]; if (casse.has(nom)) continue; try { p.maj(dt); } catch (e) { casse.add(nom); console.error(`vivant, ${nom} :`, e); } }
    },
  };
}
