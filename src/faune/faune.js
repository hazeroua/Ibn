/**
 * La faune, d'un seul tenant. Le tableau des espèces est dans especes.js ; ici, on assemble.
 *
 *   ctx.faune.compter()                  bêtes éveillées en ce moment
 *   ctx.faune.inviter('gazelle', x, z, n)  fait venir un groupe pour une scène
 *   évènements : 'faune_fuite' { espece, x, z, vol } · 'chien_nourri' · 'barq_peur' · 'lion_rugit' · 'lion_vu'
 */
import { creerSilhouettes } from './silhouettes.js';
import { creerLointains } from './loin.js';
import { creerTraces } from './traces.js';
import { creerPeuplement } from './peuplement.js';
import { creerCielVivant } from './ciel_vivant.js';
import { creerInsectes } from './insectes.js';
import { creerCompagnon } from './compagnon.js';
import { creerVipere } from './vipere.js';
import { creerLionDuDjebel } from './lion.js';
import { ESPECES, LISTE } from './especes.js';

export function creerFaune(ctx) {
  const debut = performance.now();
  const silhouettes = creerSilhouettes(ctx.scene), lointains = creerLointains(ctx.scene, LISTE), traces = creerTraces(ctx), peuplement = creerPeuplement(ctx, { silhouettes, lointains, traces });
  const ciel = creerCielVivant(ctx, silhouettes, peuplement), insectes = creerInsectes(ctx, peuplement), compagnon = creerCompagnon(ctx, peuplement), vipere = creerVipere(ctx), lion = creerLionDuDjebel(ctx, peuplement, traces);
  // Chacun son tour : une erreur chez l'un n'éteint pas les autres
  const parties = [['peuplement', peuplement], ['ciel', ciel], ['insectes', insectes], ['traces', traces], ['compagnon', compagnon], ['vipere', vipere], ['lion', lion]], dits = new Set();
  return {
    peuplement, ciel, insectes, traces, compagnon, vipere, lion, silhouettes, lointains, ESPECES, actif: true, duree: Math.round(performance.now() - debut),
    compter: () => peuplement.compter(), inviter: (nom, x, z, n) => peuplement.inviter(ESPECES[nom], x, z, n),
    maj(dt) {
      if (!this.actif || !ctx.joueur) return; silhouettes.debut(); lointains.debut();
      for (let i = 0; i < parties.length; i++) try { parties[i][1].maj(dt); } catch (e) { if (!dits.has(parties[i][0] + e.message)) { dits.add(parties[i][0] + e.message); console.error(`Faune, ${parties[i][0]} :`, e); } }
      silhouettes.fin(); lointains.fin();
    },
  };
}
