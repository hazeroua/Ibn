/**
 * Le duel devant la foule : trois mensonges de Bou Saïd, trois choses vues à lui sortir du sac. On ne perd jamais, on fait rire.
 * Pas ramassé, ou sac refermé : on répond avec des mots, comme n'importe qui.
 */
import * as THREE from 'three';
import { DUEL, OBJETS_PREUVES, PREUVES, RIEN } from './donnees/duel.js';

/** La partie a été quittée pendant qu'il fouillait dans son sac. */
const PARTI = Symbol('parti');
const PUBLIC = ['auditeur1', 'auditeur2', 'auditeur3', 'auditeur4', 'auditeur5', 'auditeur6', 'auditeur7'];

/** @param {object} m moteur du récit @param {object} e étape @param {Function} fini */
export function jouerDuel(m, e, fini) {
  const { ctx } = m, pnj = (id) => ctx.pnj.obtenir(id), p = pnj('bousaid') || m.acteurs.placer('bousaid', { ancre: 'conteur' }); let ratees = 0, ordre = 0;

  /** Toute la foule réagit, chacun avec un peu de retard. */
  function reagir(geste, part = 1) { PUBLIC.forEach((id, i) => { if (i / PUBLIC.length < part) setTimeout(() => pnj(id)?.humain?.geste?.(geste), 60 + i * 110); }); }
  const vif = (l) => ({ ...l, vif: true }), foule = (h) => m.badauds.reagir(h);

  const preuveDe = (id) => (id === 'dirham' && !m.etat.faits.piece_cavalier ? null : OBJETS_PREUVES[id] ?? null);
  const dire = (l) => m.acteurs.converser(l.map(vif), { autre: 'bousaid' });
  const parMots = (i, essai) => m.acteurs.converser([defi(i, essai)], { autre: 'bousaid' });
  const mensonge = (i) => ({ qui: 'bousaid', texte: DUEL.manches[i].mensonge, geste: 'montrer', effet: () => { reagir('peur', 0.6); foule('inquiete'); } });

  /** Une manche : il ment, on cherche dans le sac. */
  async function manche(i) {
    const M = DUEL.manches[i], S = ctx.sac, bons = S ? Object.keys(OBJETS_PREUVES).filter((id) => preuveDe(id) === M.juste && S.possede(id)) : []; let essai = 0;
    if (!bons.length) { await parMots(i, 0); return; }
    await dire([mensonge(i)]); if (!m.valide(e)) return; ctx.joueur.figer(true);
    const id = await S.repondre({
      qui: 'bousaid', texte: M.mensonge, juste: bons,
      async rate(x) {
        if (!m.valide(e)) throw PARTI; const c = preuveDe(x); ratees++; essai++; const rire = DUEL.rires[(ratees - 1) % DUEL.rires.length];
        await montrerDePres(1.25); if (!m.valide(e)) throw PARTI;
        await dire([...(c ? [{ qui: 'ibn', texte: PREUVES[c], geste: 'montrer_objet' }] : []), { qui: 'bousaid', texte: c ? M.rate[c] : RIEN[x] ?? RIEN.autre, geste: 'rire', effet: () => { reagir('rire'); foule('hilare'); ctx.son?.jouer('foule', { volume: 0.55, hauteur: 1.25, distance: 4 }); } }, { ...rire, geste: 'rire', effet: () => reagir('rire') }, { qui: 'rachid', texte: M.souffle[Math.min(essai, M.souffle.length - 1)] }]);
        if (!m.valide(e)) throw PARTI; ctx.joueur.figer(true); return DUEL.relances[(ratees - 1) % DUEL.relances.length];
      },
    }).catch((x) => { if (x !== PARTI) throw x; return null; });
    if (!m.valide(e)) { ctx.joueur.figer(false); return; }
    if (id) { await montrerDePres(1.7); if (!m.valide(e)) return; await dire([{ qui: 'ibn', texte: PREUVES[M.juste], geste: 'montrer_objet' }, ...gagner(i)]); S.ranger(); } else { S.ranger(); await parMots(i, 1); }
  }

  /** La même question avec des mots : les trois preuves, jamais dans le même ordre. */
  function defi(i, essai) {
    const M = DUEL.manches[i], cles = Object.keys(PREUVES), t = (ordre += 1 + ((performance.now() | 0) % 2)) % 3, l = [...cles.slice(t), ...cles.slice(0, t)];
    return {
      qui: 'bousaid', texte: essai ? DUEL.relances[Math.max(0, ratees - 1) % DUEL.relances.length] : M.mensonge, geste: essai ? 'rire' : 'montrer', effet: essai ? null : () => { reagir('peur', 0.6); foule('inquiete'); },
      // Rachid souffle : tout de suite après une erreur, sinon quand on hésite
      souffle: { qui: 'rachid', texte: M.souffle[Math.min(essai, M.souffle.length - 1)], apres: essai ? 0.6 : 5 },
      choix: l.map((c) => ({ texte: PREUVES[c], suite: () => (c === M.juste ? gagner(i) : perdre(i, c, essai)) })),
    };
  }
  function perdre(i, c, essai) {
    ratees++;
    const rire = DUEL.rires[(ratees - 1) % DUEL.rires.length];
    return [vif({ qui: 'bousaid', texte: DUEL.manches[i].rate[c], geste: 'rire', effet: () => { reagir('rire'); foule('hilare'); ctx.son?.jouer('foule', { volume: 0.55, hauteur: 1.25, distance: 4 }); } }), vif({ ...rire, geste: 'rire', effet: () => reagir('rire') }), defi(i, essai + 1)];
  }
  function gagner(i) {
    const [premier, ...reste] = DUEL.manches[i].foule;
    return [vif({ ...premier, effet: () => { reagir('montrer', 0.8); foule(i === 1 ? 'hilare' : 'convaincue'); ctx.son?.jouer('foule', { volume: 1, distance: 3 }); } }), ...reste.map(vif)];
  }

  /** Sous le noir : à pied, face à Bou Saïd ; Barq attend à l'anneau, pas au milieu du public. */
  function approcher() {
    const j = ctx.joueur, a = p.angle || 0, b = m.ancres.ancre('barq_attache');
    if (j.aCheval) j.descendre();
    if (ctx.cheval && Math.hypot(ctx.cheval.position.x - p.position.x, ctx.cheval.position.z - p.position.z) < 14) ctx.cheval.teleporter(b.x, b.z, b.angle);
    j.teleporter(p.position.x + Math.sin(a) * 2, p.position.z + Math.cos(a) * 2, a + Math.PI, p.position.y);
  }
  /** Avant la première réplique : ce que voit Bou Saïd, toute la place tournée vers lui. */
  let large = -1;
  function filmer(dt) { const c = ctx.camera; large += dt; c.position.set(39.5 - large * 0.12, 14.9 - large * 0.06, 12.5 - large * 0.22); c.up.set(0, 1, 0); c.lookAt(38, 12.6, 1); if (c.fov !== 50) { c.fov = 50; c.updateProjectionMatrix(); } }

  /** L'objet vient de sortir du sac : un plan court sur la main, la foule derrière, sans un mot. */
  const main = new THREE.Vector3(), vise = new THREE.Vector3(); let pres = -1;
  async function montrerDePres(duree) {
    const c = ctx.camera, fov = c.fov; ctx.joueur.figer(true); ctx.cameraJeu?.prendre(); m.badauds.degager(ctx.joueur.position, p.position); p.humain?.geste?.('reflechir'); ctx.interface.discret?.(true); pres = 0; await m.attendre(duree); pres = -1; c.fov = fov; c.updateProjectionMatrix();
    if (!m.valide(e)) { ctx.cameraJeu?.reprendre(); ctx.interface.discret?.(false); ctx.joueur.figer(false); }
  }
  function filmerMain(dt) {
    const c = ctx.camera, j = ctx.joueur; j.humain.ancre('mainD').getWorldPosition(main);
    if (!pres) vise.copy(main); else vise.lerp(main, 1 - Math.exp(-dt * 7)); pres += dt;
    const x = p.position.x - j.position.x, z = p.position.z - j.position.z, d = Math.hypot(x, z) || 1, av = (0.66 - pres * 0.03) / d, co = 0.24 / d;
    c.position.set(vise.x + x * av - z * co, vise.y + 0.03, vise.z + z * av + x * co); c.up.set(0, 1, 0); c.lookAt(vise.x, vise.y + 0.1, vise.z); if (c.fov !== 46) { c.fov = 46; c.updateProjectionMatrix(); }
  }

  const retirer = m.interactions.ajouter({
    id: `etape_${e.id}`, pnj: 'bousaid', rayon: 5, priorite: 5, texte: e.invite, si: () => !m.priere.absent('bousaid'),
    async faire() {
      await ctx.interface.fondu(1, 0.3, '#080605'); if (!m.valide(e)) return; approcher(); m.badauds.remplir(); m.badauds.degager(ctx.joueur.position, p.position); await m.attendre(0.25);
      foule('attentive'); ctx.joueur.figer(true); ctx.cameraJeu?.prendre(); large = 0; filmer(0); ctx.interface.fondu(0, 0.5); await m.attendre(2.6); large = -1; if (!m.valide(e)) { ctx.cameraJeu?.reprendre(); ctx.joueur.figer(false); return; }
      pnj('rachid')?.tournerVers?.(p.position); await dire(DUEL.entree);
      for (let i = 0; i < DUEL.manches.length; i++) { if (!m.valide(e)) return; await manche(i); }
      if (!m.valide(e)) return;
      await m.acteurs.converser(DUEL.sortie.map((l, k) => (k === 3 ? { ...l, effet: () => { reagir('applaudir'); foule('convaincue'); ctx.son?.jouer('foule', { volume: 1, distance: 3 }); } } : l)), { autre: 'bousaid' });
      if (!m.valide(e)) return;
      if (!m.etat.idees.includes(e.idee)) m.etat.idees.push(e.idee);
      m.paroles.noter(ratees ? 'duel_rire' : 'duel_net'); m.paroles.rencontre('bousaid'); ctx.son?.jouer('idee'); fini();
    },
  });
  let parti = false;
  return {
    maj(dt) { if (large >= 0) filmer(dt); if (pres >= 0) filmerMain(dt); const x = m.priere.absent('bousaid'); if (x !== parti) { parti = x; ctx.interface.detailObjectif(x ? 'À la prière. De retour juste après.' : e.detail || ''); } },
    reperes: () => [{ x: p.position.x, z: p.position.z, type: 'objectif' }], sortir: retirer,
    essai: { faire() { const a = p.angle || 0; ctx.joueur.teleporter(p.position.x + Math.sin(a) * 2, p.position.z + Math.cos(a) * 2, a + Math.PI, p.position.y); }, get ratees() { return ratees; }, get pres() { return pres; } },
  };
}
