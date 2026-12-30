/**
 * L'histoire et la prière. Aucune étape n'en coupe une : on attend qu'elle finisse, en ville, libre de ses gestes.
 * Ceux de l'histoire y vont comme tout le monde, puis reviennent à leur place. Sans `ctx.priere`, rien de tout cela n'existe.
 */
const VILLE = 260, PORTES = [{ x: 15.4, z: -4 }, { x: 15.4, z: -15.5 }];
/** Ceux de la place que l'appel fait partir, et leur délai en secondes. */
const Y_VONT = { abd_salam: 3, auditeur5: 6, etudiant: 7, auditeur1: 9, bousaid: 12, auditeur3: 14, auditeur7: 16 };
/** Types d'étapes, ou réglages, qui bousculeraient la ville. */
const brusque = (e) => !!e.carton || !!e.placer || e.monde?.heure !== undefined || ['cinematique', 'duel', 'lecon'].includes(e.type);

/** @param {object} m moteur du récit */
export function creerPriereRecit(m) {
  const { ctx } = m, absents = new Map(); let fin = -1e9;
  const enCours = () => !!ctx.priere?.enCours && Math.hypot(ctx.joueur.position.x, ctx.joueur.position.z) < VILLE;

  ctx.evenements.on('priere', (e) => {
    if (e.etape === 'fin') { fin = m.etat.temps; for (const a of absents.values()) { a.retour = 5 + a.delai * 0.8; } return; }
    if (e.etape !== 'appel') return;
    for (const id in Y_VONT) { const p = ctx.pnj.obtenir(id); if (!p?.actif || p.estAssis || absents.has(id) || Math.hypot(p.position.x - 33, p.position.z) > 60) continue; const c = m.abri.oublier(id) || { x: p.position.x, y: p.position.y, z: p.position.z, angle: p.angle }; absents.set(id, { p, x: c.x, y: c.y, z: c.z, angle: c.angle, delai: Y_VONT[id], retour: null, etat: 'ici', porte: PORTES[absents.size % 2] }); }
  });

  function suivre(id, a, dt) {
    const { p } = a; if (ctx.pnj.obtenir(id) !== p) { absents.delete(id); return; }
    if (a.etat === 'ici') { if (a.retour !== null) { absents.delete(id); return; } if ((a.delai -= dt) < 0) { a.delai = Y_VONT[id]; a.etat = 'va'; p.geste(null); p.allerA(a.porte.x, a.porte.z, { vitesse: 1.45, delai: 45 }).then((ok) => { if (absents.get(id) !== a) return; if (ok) { a.etat = 'parti'; p.visible = false; } else a.etat = 'debout'; }); } return; }
    if (a.retour === null || a.etat === 'va' || (a.retour -= dt) > 0 || a.etat === 'revient') return;
    if (a.etat === 'parti') { p.teleporter(a.porte.x, a.porte.z, Math.PI / 2); p.visible = true; }
    a.etat = 'revient'; p.allerA(a.x, a.z, { vitesse: 1.3, delai: 60 }).then((ok) => { if (absents.get(id) !== a) return; absents.delete(id); if (!ok) p.teleporter(a.x, a.z, a.angle, a.y); p.rester(a.angle); if (p.gesteRecit) p.geste(p.gesteRecit, { boucle: true }); });
  }

  return {
    enCours, get office() { return enCours() && ctx.priere.moment === 'office'; }, get appel() { return enCours() && ctx.priere.moment === 'appel'; },
    /** 'avant' : dans la minute ; 'appel' : maintenant ; 'apres' : on en sort à peine. */
    quand(v) {
      const p = ctx.priere; if (!p) return false; if (v === 'appel') return p.moment === 'appel'; if (v === 'apres') return p.moment === 'retour' || (!p.enCours && m.etat.temps - fin < 100);
      return !p.enCours && !!p.prochaine && ((p.prochaine.heure - ctx.temps.heure + 24) % 24) * 60 < 50;
    },
    absent: (id) => { const a = absents.get(id); return !!a && a.etat !== 'ici'; },
    /** On replace quelqu'un pour l'histoire : sa place est désormais celle-là. Entré prier, il était caché : on le rend visible. */
    oublier(id) { const a = absents.get(id); if (a?.etat === 'parti') a.p.visible = true; return absents.delete(id); },
    /** Avant une étape qui bousculerait la ville : on laisse la prière s'achever. @param {()=>boolean} valable */
    async laisserFinir(e, valable) {
      if (!brusque(e) || !enCours()) return;
      ctx.interface.objectif('Attendre la fin de la prière', { mission: m.titre(e), detail: 'Y aller, regarder, ou se promener.' });
      while (enCours() && valable()) await m.attendre(0.4);
    },
    maj(dt) { if (m.acteurs.enConversation) return; for (const [id, a] of absents) suivre(id, a, dt); },              // on finit sa phrase, puis on y va
  };
}
