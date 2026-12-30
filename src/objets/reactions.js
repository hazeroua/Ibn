/**
 * Ce que répondent les gens quand on leur met un objet sous le nez. Tout est fiction [F], sauf mention.
 *
 *   R(qui, objet, texte, { si, geste, humeur, veut, contre, merci })
 * qui      un personnage (« hamdan »), une tenue (« gamin »), ou '*'            objet   un nom d'objet, ou '*'
 * si       { nuit, jour, phase, fait, pasFait } : tout doit être vrai           veut    il le prendrait volontiers : on peut le lui donner
 * contre   ce qu'il rend en échange { objet: nombre }                           merci   ce qu'il dit une fois servi
 * La plus précise gagne (personne, puis tenue, puis tout le monde) ; une phrase déjà dite passe après les neuves.
 */
const L = [], R = (qui, objet, texte, o = {}) => { for (const q of [].concat(qui)) L.push({ qui: q, objet, texte, ...o }); };

// ---- Les figues ----
R('rachid', 'figue', 'Neuf ? J’en avais compté dix. Ne me regarde pas.', { geste: 'rire', veut: true, merci: 'Huit. Tu vois, je sais compter.' });
R('hamdan', 'figue', 'Je connais cette figue. Je connais son arbre. Je connais aussi ta mère.', { humeur: 'colere', geste: 'montrer' });
R('enfant', 'figue', 'Le chat n’en veut pas. Moi, si.', { veut: true, contre: { sardine: 1 }, merci: 'Tiens, une sardine. Elle est pour lui, mais il n’est pas pressé.' });
R('gardienne', 'figue', 'Une figue de Djerba, au milieu de la steppe. Tu veux de l’eau, ou une épouse ?', { geste: 'rire', veut: true, contre: { gourde: 1 }, merci: 'Prends ma gourde. Prêtée. J’ai dit prêtée.' });
R('garde', 'figue', 'Hm. On m’a justement parlé d’un vol de figues.', { geste: 'reflechir', veut: true, merci: 'Quel vol ? Je n’ai rien vu. Elle est bonne.' });
R('gamin', 'figue', 'Donne donne donne donne.', { humeur: 'joie', veut: true, merci: 'T’es le meilleur ! Jusqu’à demain.' });
R('femme', 'figue', 'De Djerba ? Celles d’ici sont meilleures. Fais voir quand même.', { veut: true, merci: 'Bon. Celles d’ici sont presque meilleures.' });
R('porteur', 'figue', 'Quarante voyages, et pas une figue. Je dis ça comme ça.', { veut: true, merci: 'Le quarante et unième sera pour toi.' });
R('soldat', 'figue', 'Chez nous, à Fès, elles sont plus grosses. Tout est plus gros, à Fès.', { veut: true, merci: 'Plus grosses, oui. Mais moins bonnes. Ne le répète pas.' });
// ---- Le pain ----
R('boulangere', 'pain', 'C’est mon pouce, là ! Celui-là est à moi. Enfin, il est à toi.', { geste: 'montrer', humeur: 'joie' });
R('enfant', 'pain', 'Moitié pour moi, moitié pour le chat. Et l’autre moitié pour moi.', { veut: true, contre: { sardine: 1 }, merci: 'Voilà une sardine. Fais attention, elle regarde.' });
R('hamdan', 'pain', 'Du pain de ta mère ? Je n’ai rien mangé depuis ce matin. Depuis deux fois ce matin.', { veut: true, contre: { corde: 1 }, merci: 'Je te prête une corde. Treize coudées ! Bon, douze.' });
R('soldat', 'pain', 'Du pain frais… Tu sais depuis quand je mange le même biscuit ? Le même !', { humeur: 'triste', veut: true, merci: 'Tu ne m’as jamais vu pleurer. C’est le vent.' });
R('porteur', 'pain', 'Pose ça sur ma tête, il reste de la place.', { geste: 'rire', veut: true, merci: 'Je le mangerai en montant. Ça donnera un but.' });
R('nomade', 'pain', 'Chez moi, on ne montre pas du pain. On le partage.', { veut: true, merci: 'Maintenant, tu es mon invité. Même dans ta ville.' });
R('rachid', 'pain', 'Je l’avais senti. À travers le cuir. Je suis très malheureux d’avoir raison.', { veut: true, merci: 'La moitié pour toi. Laquelle ? Celle-ci. La petite.' });
// ---- La lanterne ----
R('garde', 'lanterne', 'Bien. Un honnête homme a une lampe. Un voleur aussi, mais il l’éteint.', { si: { nuit: true }, geste: 'saluer' });
R('*', 'lanterne', 'Range ça. Le soleil va se vexer.', { si: { jour: true }, geste: 'rire' });
R('gamin', 'lanterne', 'Tu peux faire un chien avec tes doigts ? Moi, je fais un chameau. Il a trois bosses.', { si: { nuit: true }, humeur: 'joie' });
R('femme', 'lanterne', 'Baisse-la un peu. Je suis belle, mais pas à cette heure-ci.', { si: { nuit: true }, geste: 'rire' });
R('*', 'lanterne', 'Ah, un visage ! J’en étais à parler aux murs.', { si: { nuit: true } });
// ---- La fiole d'huile ----
R(['boulangere', 'epices'], 'huile', 'De l’huile d’olive ? Celle-là, je la sens d’ici. Elle a pris le soleil, puis ton sac.', { geste: 'reflechir' });
R('barbier', 'huile', 'Pour la barbe, trois gouttes. Pour toi, on en reparle dans deux ans.', { geste: 'rire' });
R('*', 'huile', 'Garde-la pour ta lampe. Ou pour une salade. La salade est plus sûre.');
// ---- La corde ----
R('hamdan', 'corde', 'Treize coudées, je t’ai dit. Tu l’as raccourcie en marchant.', { geste: 'montrer' });
R('gardienne', 'corde', 'Ah ! Voilà enfin quelqu’un qui comprend les puits.', { humeur: 'joie' });
R('garde', 'corde', 'Une corde. La nuit. Près d’un mur. Continue, tu m’intéresses.', { si: { nuit: true }, geste: 'reflechir' });
R('gamin', 'corde', 'On attache qui ?', { humeur: 'joie' });
R('*', 'corde', 'Belle corde. C’est pour un âne, ou pour une idée ?');
// ---- Le calame ----
R('abd_salam', 'calame', 'Tu l’as encore taillé avec les dents.', { geste: 'reflechir' });
R('etudiant', 'calame', 'Prête-le-moi. Le mien écrit des fautes.', { geste: 'rire' });
R('crieur', 'calame', 'Écrire ? Moi, je crie. Ça sèche plus vite.', { geste: 'rire' });
R('*', 'calame', 'Tu écris ce que je dis ? Alors attends, je me redresse.', { geste: 'saluer' });
// ---- Le licol coupé ----
R('garde', 'licol', 'Coupé net. Une lame d’armée, ça. Où as-tu trouvé cette chose ?', { geste: 'reflechir' });
R('vieux', 'licol', 'Une mule blanche. Une sale bête. Je dis ça sans la connaître.', { geste: 'reflechir' });
R('abili', 'licol', 'Tu l’as donc gardé. Elle, elle a gardé l’autre moitié. Pour me le reprocher.', { geste: 'rire' });
R('soldat', 'licol', 'Rends… non. Je n’ai jamais vu ce licol. D’ailleurs, je ne vois pas de licol.', { humeur: 'peur', geste: 'prier_non' });
R('berger', 'licol', 'Celui qui a coupé ça a couru longtemps après sa bête. Ou devant elle.', { geste: 'rire' });
R('bousaid', 'licol', 'Un bout de cuir ? Dans mon histoire, c’est la bride d’un géant.', { geste: 'montrer' });
R('nomade', 'licol', 'On ne coupe pas le cuir. On défait le nœud. Sauf quand le nœud a peur.', { geste: 'reflechir' });
R('*', 'licol', 'Et le reste du cheval ?', { geste: 'rire' });
// ---- Le dé ----
R('soldat', 'de', 'Range ça ! Range ça tout de suite. Combien tu en veux ?', { humeur: 'peur', veut: true, contre: { dirham: 3 }, merci: 'Tu ne m’as pas vu. Et moi, je n’ai plus jamais perdu.' });
R('changeur', 'de', 'Trop lourd d’un côté. Comme certains clients.', { geste: 'reflechir' });
R('gamin', 'de', 'Six ! Encore six ! Je suis très fort !', { humeur: 'joie', geste: 'applaudir' });
R('rachid', 'de', 'Joue-moi quelque chose. N’importe quoi. Je prends le six.', { geste: 'rire' });
R('*', 'de', 'Il tombe toujours sur six, ton dé. Moi aussi, un jour, je suis bien tombé.');
// ---- La cendre ----
R('femme', 'cendre', 'Tu te promènes avec de la cendre ? Viens chez moi, j’en ai plein. Gratuite.', { geste: 'rire' });
R('garde', 'cendre', 'Encore tiède ? Non. Froide. Alors ils sont déjà loin. Ou déjà ici.', { geste: 'reflechir', humeur: 'peur' });
R('boulangere', 'cendre', 'Bois d’olivier, brûlé trop vite. Ce n’est pas un boulanger qui a fait ça.', { geste: 'reflechir' });
R('*', 'cendre', 'C’est… gentil. Mais j’ai déjà mangé.', { geste: 'prier_non' });
// ---- La gourde ----
R('gardienne', 'gourde', 'Prêtée. Tu te rappelles le mot ? Prêtée.', { geste: 'montrer' });
R('porteur', 'gourde', 'Une gourde ? La concurrence est rude, cette année.', { geste: 'rire' });
R('*', 'gourde', 'Elle est vide. Tu as marché, toi.');
// ---- La lettre ----
R('abd_salam', 'lettre', 'Je connais cette faute. Je l’ai corrigée cent fois. Pas chez toi, pour une fois.', { geste: 'reflechir' });
R('changeur', 'lettre', 'Pas de nom, pas de chiffre… Ce n’est pas une dette. C’est donc grave.', { geste: 'reflechir' });
R('etudiant', 'lettre', 'C’est d’une fille ? Non ? Alors ne me réveille plus pour rien.', { geste: 'rire' });
R('crieur', 'lettre', 'Je la crie ? Non ? Un petit bout ? Juste la faute ?', { humeur: 'joie' });
R('*', 'lettre', 'Je ne sais pas lire. Mais le cachet, lui, a été ouvert deux fois.', { geste: 'reflechir' });
// ---- Les dirhams ----
R('changeur', 'dirham', 'Rogné sur un bord. Laisse-moi deviner : le client d’avant ?', { geste: 'reflechir' });
R('gamin', 'dirham', 'C’est vrai qu’il y en a des ronds, ailleurs ? Ils roulent ? Et on court après ?', { humeur: 'joie', veut: true, merci: 'Je suis riche ! Qu’est-ce qu’on fait, quand on est riche ?' });
R('garde', 'dirham', 'Tu essaies de m’acheter ? Range ça. Il y a du monde.', { geste: 'prier_non' });
R('porteur', 'dirham', 'Pour ça, je te porte. Toi, le sac, et le cheval.', { geste: 'rire', veut: true, merci: 'Dieu te le rende. Moi, je ne rends rien.' });
R('matelot', 'dirham', 'Chez moi, à Gênes, l’argent est rond. Il s’en va plus vite.', { geste: 'rire' });
R('*', 'dirham', 'Oui. C’est de l’argent. J’en ai déjà vu, une fois.');
// ---- La clé ----
R('rachid', 'cle', 'Une clé ? Tu passes encore par la porte ? Quel âge as-tu ?', { geste: 'rire' });
R('garde', 'cle', 'Il y a de la cire dans les dents. Quelqu’un a la même que toi, petit.', { geste: 'reflechir', humeur: 'peur' });
R('*', 'cle', 'Si tu cherches la porte, commence par la clé. Ah. Tu l’as.', { geste: 'reflechir' });
// ---- Le chapelet : jamais de plaisanterie. Celui qui l'a perdu existe : un vieil homme, ou n'importe quel lettré ----
R('savant', 'chapelet', 'Il était à mon père. Je n’espérais plus.', { geste: 'saluer', veut: true, merci: 'Un grain n’est pas du même bois : c’est moi qui l’avais remplacé, enfant. Merci, mon fils.' });
R('*', 'chapelet', 'Quelqu’un doit le chercher. Demande aux anciens, devant la mosquée.', { geste: 'saluer' });
// ---- La pièce d'échecs ----
R('barbier', 'echec', 'Mon cavalier ! Trois mois que je joue avec un caillou !', { humeur: 'joie', geste: 'applaudir', veut: true, contre: { dirham: 2 }, merci: 'Et le caillou gagnait. C’est ça, le pire.' });
R('abili', 'echec', 'Il avance de travers, il saute les autres, et personne ne s’étonne. J’ai connu des vizirs comme ça.', { geste: 'rire' });
R('*', 'echec', 'Il est petit, ton bonhomme. Il a perdu sa guerre ?');
// ---- La sardine ----
R('enfant', 'sardine', 'C’est pour le chat, pas pour les gens ! Les gens, ça ne ronronne pas.', { geste: 'montrer' });
R('pecheur', 'sardine', 'Je la connais. On s’est quittés fâchés.', { geste: 'reflechir' });
R('epices', 'sardine', 'Avec du cumin, elle serait déjà une autre personne.', { geste: 'reflechir' });
R('femme', 'sardine', 'Recule. Encore. Voilà. Maintenant, parle.', { geste: 'prier_non' });
R('garde', 'sardine', 'Je la mets en prison ?', { geste: 'rire' });
R('*', 'sardine', 'Elle me regarde. Dis-lui d’arrêter.', { humeur: 'peur' });
// ---- N'importe quoi, à n'importe qui ----
R('bousaid', '*', 'Donne ! Ce soir, ce sera l’objet le plus célèbre de Tunis.', { geste: 'montrer' });
R('hamdan', '*', 'Je ne l’achète pas. Mais combien ?', { geste: 'reflechir' });
R('gamin', '*', 'C’est quoi ? C’est à qui ? Je peux ?');
R('garde', '*', 'Circule. Et garde tes affaires dans ton sac.', { geste: 'montrer' });
R('soldat', '*', 'Je suis en service. Reviens quand je m’ennuie. C’est-à-dire dans un instant.');
R('matelot', '*', 'Joli ! Je ne sais pas comment ça s’appelle. Dans aucune de mes langues.', { geste: 'rire' });
R('nomade', '*', 'Chez moi, on ne garde que ce qu’un chameau accepte de porter.');
R('*', '*', 'Hm. Et tu portes ça toute la journée ?', { geste: 'reflechir' });
R('*', '*', 'Mon beau-frère a le même. En moins bien. Tout, chez lui, est en moins bien.');

export const REACTIONS = L;

/** La plus juste pour cette personne ; `dites` : Set des phrases déjà entendues. */
export function reagir(objet, qui, tenue, monde, dites) {
  let m = null, note = -1;
  for (const r of L) {
    if ((r.objet !== '*' && r.objet !== objet) || (r.qui !== '*' && r.qui !== qui && r.qui !== tenue) || !vrai(r.si, monde)) continue;
    const n = (r.qui === qui ? 8 : r.qui === '*' ? 0 : 4) + (r.objet === '*' ? 0 : 3) + (r.si ? 1 : 0) - (dites.has(r.texte) ? 1.5 : 0) + Math.random() * 0.4; if (n > note) { note = n; m = r; }
  }
  return m;
}
function vrai(si, m) { if (!si) return true; return (si.nuit === undefined || m.nuit) && (si.jour === undefined || !m.nuit) && (si.phase === undefined || si.phase === m.phase) && (si.fait === undefined || !!m.faits[si.fait]) && (si.pasFait === undefined || !m.faits[si.pasFait]); }
