/**
 * De petites choses par terre, qu'Abd al-Rahman remarque une seule fois en passant. Tout est fiction [F].
 * `ancre` : le point que DÉCORS donne à l'objet (ANCRES_LIEUX ou ANCRES). `lieu` : à défaut, on le dit en marchant dans ce lieu.
 */
const LISTE = [
  { id: 'cheval_de_bois', ancre: 'cheval_de_bois', rayon: 3.2, t: 'Un cheval de bois. Quelqu’un va pleurer, ce soir.' },
  { id: 'biv_repas', ancre: 'bivouac_repas', lieu: 'campement_armee', rayon: 3.5, t: 'Dix bols autour du feu. Et un onzième, tout petit.' },
  { id: 'biv_licol', ancre: 'bivouac_licol', lieu: 'campement_armee', rayon: 3.5, t: 'Un licol coupé au couteau. Quelqu’un était pressé de partir.' },
  { id: 'biv_de', ancre: 'bivouac_de', lieu: 'campement_armee', rayon: 3, t: 'Un dé, dans la cendre. Il tombe toujours sur six.' },
  { id: 'biv_marmite', ancre: 'bivouac_marmite', lieu: 'campement_armee', rayon: 3.5, t: 'Une marmite encore pleine. Même Rachid ne la finirait pas.' },
];

/** @param {object} m moteur du récit */
export function creerTrouvailles(m) {
  const { ctx } = m; let tic = 0, repos = 0;
  const fait = (o) => m.etat.faits[`vu_${o.id}`];
  function dire(o) { m.etat.faits[`vu_${o.id}`] = 1; repos = 9; ctx.interface.rumeur('ibn', o.t); m.sauver(); }
  return {
    LISTE,
    maj(dt, calme) {
      if (repos > 0) repos -= dt; if (!calme || (tic -= dt) > 0) return; tic = 0.4; if (repos > 0 || ctx.joueur.aCheval) return;
      const p = ctx.joueur.position;
      for (const o of LISTE) {
        if (fait(o)) continue;
        if (m.ancres.existe(o.ancre)) { const a = m.ancres.ancre(o.ancre); if (Math.hypot(p.x - a.x, p.z - a.z) < o.rayon && Math.abs(p.y - a.y) < 2.5) { dire(o); return; } continue; }
        // L'objet n'est pas encore posé : la remarque vient au fil de la marche, au milieu des foyers
        if (!o.lieu) continue; const l = m.ancres.lieu(o.lieu); if (Math.hypot(p.x - l.x, p.z - l.z) < 62 && Math.hypot(ctx.joueur.vitesse.x, ctx.joueur.vitesse.z) > 0.5) { dire(o); repos = 16; return; }
      }
    },
  };
}
