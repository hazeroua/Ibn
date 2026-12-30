/**
 * La promenade : ce qui tient lieu de récit dans une région sans mission. Même visage que recit/recit.js pour les autres
 * modules (etat, reperes, occupe, moteur.interactions), mais rien à accomplir : des gens, des choses à regarder, des mots.
 *
 * La région décrit ses rencontres dans `ctx.tunis.balade` :
 *   { titre, sous, murmures: [{ t, si? }], arrivee(m), maj(m, dt) }   m : { ctx, interactions, dire, parler, coffre, souvenir }
 */
import { creerInteractions } from '../recit/rencontres.js';
import { REGION, REGIONS, adresse } from './region.js';

/** L'interface pose elle-même les guillemets. */
const nu = (t) => t.replace(/^«\s*/, '').replace(/\s*»$/, '');
/** Qui parle : h un homme, f une femme, e un enfant (numéros d'habit de personnages/ville). */
const voix = (habit) => (habit >= 8 && habit <= 13 ? 'f' : habit === 16 || (habit >= 20 && habit <= 22) ? 'e' : 'h');

export function creerBalade(ctx) {
  const interactions = creerInteractions(ctx), carte = ctx.tunis?.balade ?? {}, reperes = [], repereBarq = { type: 'cheval', x: 0, z: 0, portee: 700 };
  const garde = ctx.sauvegarde.lire('voyage_souvenirs') ?? {}, etat = { libre: true, observations: [], etape: null, faits: garde, temps: 0 };
  const recents = []; let demarre = false, conversation = false, tMurmure = 11;
  reperes.push(repereBarq);

  const m = {
    ctx, interactions, etat,
    /** Ce dont on se souviendra ailleurs : lu et écrit d'une région à l'autre. */
    souvenir(cle, valeur) { if (valeur !== undefined) { garde[cle] = valeur; ctx.sauvegarde.ecrire('voyage_souvenirs', garde); } return garde[cle]; },
    /** Une phrase au passage, sans arrêter le jeu. */
    dire(qui, texte, humain) { const t = nu(texte); ctx.interface.rumeur(qui, t); humain?.parler?.(t, 1 + t.length * 0.05); },
    /** Une vraie conversation, avec des choix. Celui qui parle se tourne vers nous ; rend la valeur du dernier choix. */
    async parler(pnj, lignes) {
      conversation = true; const j = ctx.joueur; j.figer?.(true);
      const p = pnj?.position; if (p) { pnj.tournerVers?.(j.position); if (!j.aCheval) j.regarderVers?.(p); }
      const bouche = (l) => { if (!pnj?.humain) return; if (l.qui === 'ibn') { pnj.humain.parler(false); return; } pnj.humain.geste?.(l.geste ?? 'parler'); pnj.humain.parler(l.texte, 0.6 + l.texte.length * 0.052); };
      try { return await ctx.interface.dialogue(lignes, { surLigne: bouche }); } finally { pnj?.humain?.parler(false); j.figer?.(false); conversation = false; }
    },
  };

  function murmurer(dt) {
    if ((tMurmure -= dt) > 0 || !carte.murmures?.length || ctx.priere?.enCours) return;
    const g = carte.gens?.voisin(7); if (!g || g.tient === 'priere') { tMurmure = 1; return; }
    const M = carte.murmures, v = voix(g.habit), n = M.length; let i = Math.floor(Math.random() * n), k = 0;
    for (; k < n; k++, i = (i + 1) % n) if (!recents.includes(i) && (M[i].par ?? 'hf').includes(v) && (!M[i].si || M[i].si(m))) break;
    if (k === n) { recents.shift(); tMurmure = 3; return; }
    const q = M[i], t = nu(q.t); recents.push(i); if (recents.length > n * 0.6) recents.shift(); tMurmure = 19 + Math.random() * 18;
    g.pause = 3.5; g.corps.humain.parler?.(t, 1 + t.length * 0.05); ctx.interface.rumeur(g.nom ?? q.qui ?? (v === 'e' ? 'Un gamin' : v === 'f' ? 'Une passante' : 'Un passant'), t, 0, { murmure: true });
  }

  const api = {
    get demarre() { return demarre; }, etat, reperes, active: false, courante: null,
    get occupe() { return conversation || interactions.occupe; },
    moteur: { interactions, sauver() {} }, m,
    async demarrer() {
      if (demarre) return; demarre = true;
      ctx.interface?.hudVisible?.(true); await carte.arrivee?.(m);
      if (carte.titre) await ctx.interface?.carton?.(carte.titre, { sous: carte.sous ?? '', duree: 3.2 });
    },
    maj(dt) {
      etat.temps += dt; const b = ctx.cheval?.position; if (b) { repereBarq.x = b.x; repereBarq.z = b.z; }
      const occupe = conversation || !!ctx.sceneActive || !!ctx.voyage?.enRoute; if (ctx.interface) interactions.maj(dt, occupe);
      carte.maj?.(m, dt); if (!occupe && ctx.interface && !ctx.interface.ouvert) murmurer(dt);
    },
  };
  // « Revenir au titre » ramène à la partie : elle vit en Ifriqiya
  ctx.evenements.on('retour_titre', () => { ctx.sauvegarde.ecrire('region', { id: 'ifriqiya', depuis: REGION, neuf: false }); location.assign(adresse('ifriqiya')); });
  document.title = `Ibn — ${REGIONS[REGION].nom}`;
  return api;
}
