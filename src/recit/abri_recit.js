/**
 * L'orage et les gens de l'histoire : ils courent sous l'abri le plus proche (les places de vivant/abris.js), y attendent, et reviennent.
 * On peut leur parler là-dessous : la pluie n'arrête jamais l'histoire. Bou Saïd, lui, ne quitte pas son estrade. Sans `ctx.meteo`, rien.
 */
const CRAIGNENT = ['abd_salam', 'etudiant', 'porteur', 'soldat1', 'soldat2', 'auditeur1', 'auditeur2', 'auditeur3', 'auditeur4', 'auditeur5', 'auditeur6', 'auditeur7'];
const loin = (p, x, z) => Math.hypot(p.x - x, p.z - z);

/** @param {object} m moteur du récit */
export function creerAbriRecit(m) {
  const { ctx } = m, fiches = new Map(); let tic = 0;
  function place(p) { let mieux = null, dm = 55; for (const q of ctx.vivant?.parties?.abris?.places ?? []) { if (q.pris) continue; const d = loin(p, q.x, q.z); if (d < dm) { dm = d; mieux = q; } } return mieux; }
  const lacher = (id) => { const f = fiches.get(id); if (f) { if (f.ou.pris === f) f.ou.pris = null; fiches.delete(id); } return f; };
  const fini = (f) => { f.p.rester(f.angle); if (f.p.gesteRecit) f.p.geste(f.p.gesteRecit, { boucle: true }); };

  return {
    /** Est-il sous un abri, ou en chemin ? */
    la: (id) => fiches.has(id),
    /** On replace quelqu'un, ou il part prier : rend l'endroit où il se tenait avant la pluie. */
    oublier: lacher,
    maj(dt) {
      if ((tic -= dt) > 0) return; tic = 0.5; const eau = ctx.meteo?.pluie ?? 0;
      if (!eau && !fiches.size) return; if (m.acteurs.enConversation || m.cinematiques.active) return;
      if (eau > 0.3 && !ctx.priere?.enCours && m.courante()?.type !== 'duel') for (const id of CRAIGNENT) {
        const p = ctx.pnj.obtenir(id); if (fiches.has(id) || !p?.actif || p.endormi || p.estAssis || m.priere.absent(id)) continue; const ou = place(p.position); if (!ou) continue;
        const f = { p, ou, x: p.position.x, y: p.position.y, z: p.position.z, angle: p.angle, t: Math.random() * 2, essais: 0, sec: 0, etat: 'va' }; ou.pris = f; fiches.set(id, f);
      }
      for (const [id, f] of fiches) {
        if (ctx.pnj.obtenir(id) !== f.p) { lacher(id); continue; }
        if (eau < 0.1) f.sec += 0.5; else f.sec = 0;
        if (f.etat !== 'revient' && f.sec > 3 + (f.x % 7 + 7) % 7) { f.etat = 'revient'; f.essais = 0; f.t = 0; }
        const bx = f.etat === 'revient' ? f.x : f.ou.x, bz = f.etat === 'revient' ? f.z : f.ou.z;
        if (loin(f.p.position, bx, bz) < 0.9) { if (f.etat === 'va') { f.etat = 'abri'; f.p.rester(f.ou.angle); f.p.geste(null); } else if (f.etat === 'revient') { fini(f); lacher(id); } continue; }
        // Une conversation a pu l'arrêter en route : on relance ; coincé pour de bon, il y est déjà
        if (f.etat === 'abri' || (f.t -= 0.5) > 0) continue; f.t = 6;
        if (++f.essais > 5) { if (f.etat === 'revient') { f.p.teleporter(f.x, f.z, f.angle, f.y); fini(f); lacher(id); } else f.etat = 'abri'; continue; }
        f.p.geste(null); f.p.allerA(bx, bz, { vitesse: f.etat === 'va' ? 2.7 : 1.4, delai: 30, arret: 0.3 });
      }
    },
  };
}
