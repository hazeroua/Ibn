/**
 * Scène d'essai du sac [F] : devant la foule, Bou Saïd se vante, et Abd al-Rahman répond avec un objet.
 * À jouer avec `IBN.sac.demo()`. Modèle à suivre pour toute mission où l'on répond en montrant quelque chose.
 */
const RATES = {
  pain: 'Il nous propose à manger ! Voilà enfin un bon argument.', sardine: 'Une sardine ! Mes amis, la mer elle-même vient me contredire !', figue: 'Une figue ! Mange, petit. Ça occupe la bouche.',
  dirham: 'Il me paie ! Continue, c’est la meilleure critique qu’on m’ait faite.', cle: 'Une clé ? Alors rentre chez toi, tu as de quoi ouvrir.', lanterne: 'Une lanterne ! Il me cherche en plein jour !', de: 'Un dé ? Tu paries contre moi ? Tu as déjà perdu.',
};
const vif = (qui, texte, o = {}) => ({ qui, texte, vif: true, ...o });

export async function jouerDemo(ctx) {
  const m = ctx.recit.moteur, sac = ctx.sac, pnj = (id) => ctx.pnj.obtenir(id), a = m.ancres.ancre('conteur'), bou = pnj('bousaid') ?? m.acteurs.placer('bousaid', { ancre: 'conteur' }) ?? pnj('bousaid');
  if (!sac.possede('licol')) sac.ajouter('licol', 1, { discret: true });
  const foule = (humeur) => ctx.pnj.foule?.({ x: a.x, z: a.z }, humeur), auditeurs = (geste) => { for (let i = 1; i < 8; i++) setTimeout(() => pnj(`auditeur${i}`)?.humain.geste(geste), i * 90); };
  foule('attentive');
  await m.acteurs.converser([vif('bousaid', 'L’armée de Fès ne recule jamais ! Chaque homme à son rang, chaque bête à son piquet !', { geste: 'montrer' }), vif('ibn', 'Chaque bête ?'), vif('bousaid', 'Chaque bête ! Prouve-moi le contraire, petit !', { geste: 'rire', effet: () => auditeurs('rire') })], { autre: 'bousaid' });
  const id = await sac.repondre({
    qui: 'bousaid', texte: 'Prouve-moi le contraire, petit !', juste: 'licol',
    async rate(x) { auditeurs('rire'); foule('hilare'); await m.acteurs.converser([vif('bousaid', RATES[x] ?? 'C’est très joli. Et ça prouve que tu as un sac.', { geste: 'rire' })], { autre: 'bousaid' }); return 'Autre chose, dans ton grand sac ?'; },
  });
  if (!id) { foule(null); await m.acteurs.converser([vif('bousaid', 'Il referme son sac. L’armée de Fès aussi serait restée fermée.', { geste: 'rire' })], { autre: 'bousaid' }); return false; }
  await m.acteurs.converser([
    vif('ibn', 'Un licol. Coupé au couteau. Trouvé près de leur feu.'), vif('ibn', 'Celle-là a quitté son piquet sans demander.', { effet: () => { auditeurs('rire'); foule('hilare'); ctx.son?.jouer('foule', { volume: 0.8, distance: 3 }); } }),
    vif('bousaid', 'C’est… une très petite bête.', { geste: 'reflechir' }), vif('bousaid', 'Bon. Une bête. Mais elle a déserté avec panache !', { geste: 'montrer', effet: () => { auditeurs('applaudir'); foule('convaincue'); } }),
  ], { autre: 'bousaid' });
  sac.ranger(); setTimeout(() => foule(null), 6000); ctx.evenements.emettre('trace', 'demo_licol'); void bou; return true;
}
