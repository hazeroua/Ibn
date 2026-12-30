/**
 * Le sac dans l'histoire (mode d'emploi : coeur/sac.js). On propose, on n'exige jamais : sans l'objet, ou sac refermé, l'histoire continue.
 *   étape : sac: { texte, si: 'figue', sauf: 'gourde' }    à la fin de la conversation, le sac s'ouvre ; ce qu'on tend est montré, puis donné si l'autre le veut
 *           donne: { objet: 'dirham', fait: 'piece_cavalier' }    ce qu'on vous met dans la main
 */
export async function apresConversation(m, e) {
  const { ctx } = m, S = ctx.sac, q = e.sac; if (!S) return;
  if (e.donne && !m.etat.faits[e.donne.fait]) { S.ajouter(e.donne.objet); m.paroles.noter(e.donne.fait); ctx.son?.jouer('prendre'); }
  if (!q || (q.si && !S.possede(q.si)) || (q.sauf && S.possede(q.sauf))) return;
  ctx.joueur.figer(true);
  try {
    const id = await S.choisir({ qui: e.pnj, texte: q.texte }); if (!id) return;
    const r = await S.montrer(id, e.pnj); await m.attendre(1.5);
    if (r?.veut) { await S.donner(id, e.pnj, r); await m.attendre(1.2); } S.ranger();
  } finally { ctx.joueur.figer(false); }
}
