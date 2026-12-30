/**
 * Ce que disent ceux de Tunis qui ont un nom ou un métier.
 * Conditions : voir paroles.js. Statut : H historique, P plausible, F fiction.
 */
const D = (qui, ...textes) => textes.map((t) => (typeof t === 'string' ? { qui, texte: t } : t));
const moi = (texte) => ({ qui: 'ibn', texte });
const mot = (s) => (qui, si, t, suite) => ({ s, qui, si, ...(Array.isArray(t) ? { d: t } : { t }), ...(suite ? { suite } : {}) });
const H = mot('H'), P = mot('P'), F = mot('F');

export const VILLE = [
  // ---- Salem, porteur d'eau ----
  F('porteur', {}, D('porteur', 'Eau fraîche ! Une gorgée pour la soif, deux pour le plaisir !', moi('Combien de voyages par jour, Salem ?'), 'Quarante. Mon âne en compte cinquante, mais il exagère.'), 1),
  F('porteur', {}, 'Tu sais ce qui est lourd, dans l’eau ? Rien. C’est la rue qui monte.', 2),
  P('porteur', {}, 'Bois, bois. Tu me paieras quand tu seras juge.'),
  P('porteur', { heure: [12, 15] }, 'Midi. L’outre pèse plus lourd, et moi, je pèse moins.'),
  F('porteur', { quand: 'panique' }, 'Tout le monde remplit ses jarres. J’ai jamais eu autant d’amis.'),
  F('porteur', { preuve: 'eau' }, D('porteur', 'Tu as fait parler Mbarka ? Moi, en dix ans, elle m’a dit trois mots.', moi('Lesquels ?'), '« Et la corde ? »')),
  P('porteur', { dernier: 'aqueduc' }, 'Tu as vu les grandes arches ? De l’eau qui venait toute seule de la montagne. Et mon grand-père trouvait ça normal.'),
  F('porteur', { absent: 20 }, 'Te voilà ! J’ai cru que tu avais trouvé un autre porteur d’eau.'),

  // ---- Lalla Zohra, épices ----
  F('epices', {}, [{ qui: 'epices', texte: 'Ferme les yeux. Qu’est-ce que tu sens ?', choix: [
    { texte: 'Du safran.', suite: D('epices', 'Du curcuma. Mais tu mens avec élégance, tu feras un bon client.') },
    { texte: 'L’argent.', suite: D('epices', 'Ha ! Celui-là, je l’embauche.') },
    { texte: 'J’ai le nez bouché.', suite: D('epices', 'Alors prends du poivre. Deux pièces, et tu pleureras de bonheur.') },
  ] }], 1),
  P('epices', {}, D('epices', 'Ce poivre a voyagé deux ans pour venir jusqu’à toi. Sois poli avec lui.', moi('Deux ans ? Par où ?'), 'Si je le savais, je serais riche. Je sais seulement à qui je l’achète.'), 2),
  P('epices', {}, 'Celui-là a goûté à tout, trois fois, et il est parti en me souhaitant bonne chance.'),
  F('epices', { quand: 'panique' }, 'La cannelle calme les peurs. Je n’en ai jamais autant vendu que cette semaine.'),
  P('epices', { quand: 'libre' }, 'Les soldats de Fès mettent du cumin partout. Partout. J’ai doublé ma commande.'),
  P('epices', { dernier: 'oasis' }, 'Tu reviens du Sud, ça se sent. Datte et chameau. Le chameau surtout.'),
  { ...F('epices', { observe: 'village', pasFait: 'rose' }, D('epices', 'Une rose de l’Ariana ? Pour moi ?', moi('Elle allait se perdre.'), 'Comme c’est gentil. Rachid m’a apporté la même hier. Où est-ce que vous les volez ?')), note: 'rose' },

  // ---- Nour et son chat ----
  F('enfant', {}, D('enfant', 'Mon chat s’appelle Sultan.', moi('Pourquoi Sultan ?'), 'Il dort toute la journée et tout le monde lui apporte à manger.'), 1),
  F('enfant', {}, 'Sultan a attrapé une souris ! Enfin, elle était déjà morte. Mais il l’a beaucoup surveillée.', 2),
  F('enfant', {}, D('enfant', 'Tu sais lire ? Lis-moi ce que pense Sultan.', moi('Il pense que tu poses trop de questions.'), 'Non. Il pense à une sardine.'), 3),
  F('enfant', {}, 'Quand je serai grand, je serai chat.'),
  { ...F('enfant', { demande: 'hamdan', apres: 'm2_barq' }, D('enfant', moi('Nour. Quelqu’un a prévenu Hamdan, pour les figues.'), 'Ce n’est pas moi ! … C’est Sultan.', moi('Ton chat a parlé à Hamdan ?'), 'Il a miaulé. Moi, j’ai seulement traduit.', moi('Contre quoi ?'), 'Une sardine. Pour lui ! … J’ai mangé la moitié.')), repond: 'hamdan', note: 'nour' },
  F('enfant', { fait: 'nour' }, 'Sultan s’excuse. Il dit qu’il recommencera.'),
  F('enfant', { quand: 'panique' }, D('enfant', 'L’armée, elle mange les chats ?', moi('Non.'), 'Tu as demandé, ou tu dis ça ?')),
  F('enfant', { quand: 'libre' }, D('enfant', 'Il y a deux sultans maintenant. Le mien était là avant.')),
  F('enfant', { cheval: true }, 'Sultan dit que ton cheval est trop grand pour rien.'),
  F('enfant', { heure: [20, 5] }, 'Je ne dors pas parce que Sultan ne dort pas. Lui, il a le droit.'),

  // ---- Le barbier ----
  F('barbier', {}, 'Assieds-toi ! Ah, non. Il n’y a rien à raser. Reviens dans deux ans.', 1),
  P('barbier', {}, 'Je connais tous les secrets de la ville. On ne ment pas à un homme qui tient un rasoir.'),
  F('barbier', {}, 'Le garde du souk ? Il pleure quand on lui coupe les cheveux.'),
  F('barbier', { quand: 'panique' }, 'Ils se font tous raser avant de fuir. Je ne comprends pas, mais je rase.'),
  P('barbier', { quand: 'avant' }, 'J’ai rasé des gens des trois princes, cette semaine. Je n’ai pas parlé. C’est la première fois.'),
  P('barbier', { quand: 'libre' }, 'Ceux de Fès veulent la barbe plus courte. Tu verras que demain, ce sera la mode.'),
  F('barbier', { fait: 'chute' }, 'Montre ce genou. C’est un genou qui a rencontré une rue, ça.'),

  // ---- La boulangère ----
  P('boulangere', {}, 'Le meunier dit que c’est la faute du blé. Le paysan dit que c’est la faute du ciel. Et moi, on me dit que le pain est cher.', 1),
  P('boulangere', {}, 'Ne touche pas, c’est chaud. Ne touche pas, c’est vendu. Ne touche pas, je te connais.'),
  F('boulangere', {}, 'Ta mère prend toujours deux pains ronds. Et toi, tu en manges un en route.'),
  P('boulangere', { heure: [5, 9] }, 'Debout avant moi ? Tiens, prends le tordu. Personne ne l’achètera.'),
  { ...P('boulangere', { observe: 'oliveraie', pasFait: 'olives' }, D('boulangere', moi('Tiens. Des olives.'), 'Volées ?', moi('Trouvées.'), 'C’est ce que disent les voleurs. Donne. Demain, il y aura un pain rond pour toi.')), note: 'olives' },
  F('boulangere', { quand: 'panique' }, 'Ils en veulent dix d’un coup. Demain, ils pourront bâtir un mur avec.'),
  P('boulangere', { quand: 'libre' }, 'Le blé, c’est toujours le même champ. Mais il faut nourrir deux villes, maintenant.'),
  P('boulangere', { dernier: 'village' }, 'Tu viens de l’Ariana ? Dis-moi que le blé est haut. Mens, s’il le faut.'),
  F('boulangere', { preuve: 'figues', apres: 'm1_serment' }, 'Des figues avec mon pain, c’est très bon. Il paraît. Ne rougis pas comme ça.'),

  // ---- Le potier ----
  P('potier', {}, 'Celui-là penche. Je le vends plus cher : je dis que c’est l’artiste.', 1),
  P('potier', {}, 'La terre se souvient de mes doigts. Mes enfants, moins.'),
  F('potier', { quand: 'panique' }, 'Douze cruches ce matin. Ils ont peur de manquer d’eau. Moi, je commence à manquer de terre.'),
  P('potier', { dernier: 'village' }, 'Tu as vu la roue de l’Ariana ? Les godets, c’est moi. Quand elle grince, ce n’est pas moi.'),
  P('potier', { dernier: 'carthage' }, 'Là-bas, tu marches sur des pots cassés plus vieux que tout. Le mien aussi, un jour. Fais attention où tu mets les pieds.'),
  F('potier', { quand: 'libre' }, 'Un capitaine m’a commandé cent bols. Cent. Il compte rester, celui-là.'),

  // ---- La tisserande ----
  P('tisserande', {}, 'Ne marche pas sur le fil. … Tu marches sur le fil.', 1),
  P('tisserande', {}, 'Ce motif, je le tiens de ma mère, qui le tenait de la sienne. Personne ne sait ce qu’il veut dire. On continue.'),
  F('tisserande', { apres: 'm1_serment', preuve: 'figues' }, 'Ta manche est décousue. Encore les toits ? Donne.'),
  F('tisserande', { quand: 'panique' }, 'Une femme m’a rapporté son tapis. Elle a peur qu’on le lui vole. Et chez moi, on ne vole pas, peut-être ?'),
  P('tisserande', { dernier: 'nomades' }, 'Ils tissent leurs tentes, là-bas ? À combien de mains ? … Je demandais comme ça.'),
  P('tisserande', { heure: [17, 20] }, 'La lumière s’en va. Encore trois rangs, et je ne verrai plus mes doigts.'),
  P('tisserande', { quand: 'libre' }, 'On me demande des étendards. J’ai dit que je ne faisais que des tapis. J’ai trois bouches à la maison. Je fais des étendards.'),

  // ---- L'étudiant. Il ne parle des feux qu'une fois les feux comptés. ----
  F('etudiant', {}, 'J’ai appris le traité par cœur. Maintenant, il faudrait que quelqu’un m’explique de quoi il parle.', 1),
  F('etudiant', {}, 'Ibn Abd al-Salam m’a demandé ce que je pensais, moi. J’en ai eu la fièvre.'),
  F('etudiant', { quand: 'panique', sansPreuve: 'feux' }, 'Tu sors de la ville ? Maintenant ? Le cours est dans une heure !'),
  F('etudiant', { apres: 'm2_preuves', preuve: 'feux' }, 'On dit que tu as compté des feux, dehors. Le maître va nous interroger là-dessus ?'),
  F('etudiant', { quand: 'libre', idee: 'possible' }, 'Est-ce possible, ce que tu dis ? … Pardon. C’est une nouvelle habitude.'),
  P('etudiant', { heure: [20, 5] }, 'J’ai trois pages à copier et la moitié d’une lampe.'),
  F('etudiant', { cheval: true }, 'C’est le cheval du maître ? Il m’a mordu un cahier, celui-là. Le meilleur.'),

  // ---- Le changeur ----
  H('changeur', {}, 'De l’or du Mali, de l’argent de Gênes, du cuivre d’ici. Et tous les visages deviennent honnêtes devant la balance.', 1),
  P('changeur', {}, 'Tu veux savoir si un royaume va bien ? Mords sa monnaie.'),
  F('changeur', { quand: 'panique' }, 'Une rumeur le matin, et le blé double à midi. Je n’ai rien fait. J’ai seulement ouvert la boutique.'),
  P('changeur', { quand: 'libre' }, 'Bientôt un autre nom sur les pièces. Le même poids, si Dieu veut.'),
  F('changeur', { preuve: 'eau' }, 'Quatre cents chevaux par jour ? Tu comptes bien. Le jour où la justice t’ennuie, viens me voir.'),

  // ---- Le matelot génois ----
  P('matelot', {}, 'Genova, tu connais ? Beaucoup d’escaliers. Et ma mère en haut, qui attend.', 1),
  F('matelot', {}, D('matelot', 'Chez moi, on dit : Tunis, belle ville, mauvais vent. Chez toi, on dit quoi de Genova ?', moi('Beaux bateaux, mauvais payeurs.'), 'Ha ! Juste.'), 2),
  P('matelot', {}, 'Laine, cire, cuir. J’en charge, j’en charge. Et on me demande si j’ai vu la ville.'),
  F('matelot', { quand: 'panique' }, 'Le patron veut lever l’ancre avant l’armée. Moi, j’ai laissé ma chemise au lavage.'),
  // À VÉRIFIER : la maladie est à Caffa et Constantinople en 1347, à Tunis en 1348. Qu'un bruit coure déjà au port est une supposition.
  { ...P('matelot', { quand: 'libre' }, 'Un bateau est resté au large, là-bas. Personne n’a voulu prendre sa corde. On ne m’a pas dit pourquoi.'), aVerifier: true, note: 'bateau' },
  { ...F('matelot', { observe: 'lac', pasFait: 'plume' }, D('matelot', moi('Tiens. Pour ta sœur.'), 'Une plume ? Rose ? … Ha ! Cette fois, elle va me croire !')), note: 'plume' },
  P('matelot', { dernier: 'lac' }, 'Vos oiseaux roses, je les ai dessinés pour ma sœur. Elle dira que je bois.'),

  // ---- Le crieur ----
  F('crieur', {}, 'Avis à tous ! Le hammam est ouvert ! Avis à tous ! On a retrouvé une babouche ! Avis à… oh, bonjour.', 1),
  F('crieur', {}, 'Je ne dis jamais de mensonges. Je les répète, c’est différent.'),
  F('crieur', { quand: 'panique' }, 'Avis à tous ! Pas de panique ! … C’est moi qu’on paie pour crier ça. Tu te rends compte ?'),
  F('crieur', { quand: 'libre' }, 'Avis à tous ! Même avis qu’hier, au nom d’un autre !'),
  F('crieur', { apres: 'm1_serment', preuve: 'figues' }, 'Avis à tous ! On cherche deux garçons et une poignée de figues ! … Bonjour, toi.'),
  F('crieur', { cheval: true }, 'Place ! Place au cavalier ! … Je m’entraîne. Je n’en ai jamais, des cavaliers.'),

  // ---- Hamdan ----
  F('hamdan', { histoire: true }, D('hamdan', 'Toi. Je sais que tu sais que je sais.', moi('Bonjour, maître Hamdan.'), 'Trois figues. Et je n’oublie rien.'), 1),
  F('hamdan', {}, 'Regarde avec les yeux. Avec les YEUX.'),
  { ...F('hamdan', { histoire: true, observe: 'oasis', pasFait: 'quitte' }, D('hamdan', moi('Maître Hamdan. Des dattes de l’oasis.'), 'Combien ?', moi('Cadeau.'), '… C’est un piège.', moi('On est quittes ?'), 'On est quittes. Ne souris pas comme ça, j’ai l’impression d’avoir perdu.')), note: 'quitte' },
  F('hamdan', { fait: 'quitte' }, 'Tiens. Une figue. Gratuite. Mange-la ici, que je voie ça.'),
  F('hamdan', { quand: 'panique' }, 'Trois cent mille cavaliers, et c’est encore toi que je surveille.'),
  F('hamdan', { quand: 'libre' }, 'Un soldat m’a payé une figue. Payé ! J’ai failli l’embrasser.'),
  F('hamdan', { fait: 'courant', apres: 'm2_matin' }, '« Je paie en courant. » Oui, on me l’a répété. Tout se répète, ici.'),
  F('hamdan', { heure: [18, 20] }, 'C’est l’heure où je compte. Éloigne-toi, ça m’aide.'),

  // ---- Le garde du souk ----
  F('garde', {}, 'Circule. Et doucement. J’ai encore mal aux genoux.', 1),
  F('garde', { histoire: true }, D('garde', 'Je ne t’ai pas vu sur un toit, l’autre jour ?', moi('J’ai le vertige.'), 'Mmh.')),
  F('garde', { fait: 'capture' }, 'Je t’ai eu, une fois. Une fois ! Ma femme a fait du couscous.'),
  F('garde', { fait: 'quitte' }, 'Hamdan ne me paie plus pour te surveiller. Fais une bêtise, sois gentil.'),
  F('garde', { quand: 'panique' }, 'Si l’armée arrive, je garde quoi, moi ? Les melons ?'),
  P('garde', { quand: 'libre' }, 'Un chef de Fès m’a demandé qui je servais. J’ai dit : le souk. Il a trouvé ça juste.'),
  P('garde', { cheval: true }, 'Au pas, dans le souk. Au pas ! Et ne me fais pas courir.'),

  // ---- Bou Saïd, le conteur ----
  F('bousaid', { quand: 'panique' }, 'Trois cent cinquante mille, maintenant. Ils ont grossi à Kairouan.'),
  F('bousaid', { quand: 'panique' }, 'La suite est payante, petit. C’est là qu’il y a les éclairs.'),
  F('bousaid', { histoire: true, quand: 'libre' }, 'Je prépare une nouvelle histoire. Il y a un garçon qui compte tout. Il est très agaçant.'),
  P('bousaid', { quand: 'libre' }, 'Un bon mensonge doit contenir un chameau. Les gens vérifient rarement les chameaux.'),
  F('bousaid', { quand: 'libre', fait: 'duel_net' }, 'Trois fois de suite. Devant ma tante ! J’ai dû changer de place.'),
  F('bousaid', { quand: 'libre', fait: 'duel_rire' }, 'On a bien ri, l’autre jour. Reviens samedi : tu dis n’importe quoi, et on partage.'),
  { ...F('bousaid', { quand: 'libre', pasFait: 'bateau' }, D('bousaid', 'Quel bateau ?', moi('Je n’ai pas parlé d’un bateau.'), 'Très bien. Parce que je n’en ai pas vu. Au large. Hier soir.')), aVerifier: true, note: 'bateau' },
  { ...F('bousaid', { demande: 'bateau', fait: 'lampe' }, D('bousaid', moi('J’ai trouvé une lampe, à Carthage. Elle sentait la cannelle. Comme toi.'), '… Mon frère est à bord. Neuf jours qu’ils attendent, et on ne les laisse pas descendre.', moi('Pourquoi ?'), 'Personne ne veut me le dire. À moi, à qui on dit tout.', moi('Et la lampe ?'), 'C’est pour qu’il sache que je suis là. N’en fais pas une histoire. Celle-là, je n’ai pas envie de la raconter.')), aVerifier: true, repond: 'bateau', note: 'frere' },
  F('bousaid', { histoire: true, quand: 'libre', dernier: 'campement_armee' }, D('bousaid', 'Tu y es retourné ? Au camp ?', moi('Il n’y a plus que des pierres.'), 'Alors raconte-moi les pierres. Je m’occupe du reste.')),
  F('bousaid', { quand: 'libre', dernier: 'montagne' }, 'Tu es monté au djebel ? À quelle hauteur ? Non, ne dis rien. Dans mon histoire, tu touches la lune.'),

  // ---- Ibn Abd al-Salam : trois mots, et un rire qu'on ne voit que dans ses yeux ----
  F('abd_salam', { apres: 'm2_barq', avant: 'm2_retour' }, 'Tu es encore là.'),
  F('abd_salam', { apres: 'm2_barq', avant: 'm2_retour' }, 'L’eau. Les feux. Les hommes. Tu veux que je l’écrive ?'),
  F('abd_salam', { apres: 'm2_convaincre', avant: 'm2_tambours' }, 'Pas moi. Lui.'),
  F('abd_salam', { quand: 'libre' }, 'En avance ? C’est suspect.'),
  F('abd_salam', { histoire: true, quand: 'libre' }, 'Quatorze. … Non. Rien.'),
  F('abd_salam', { histoire: true, quand: 'libre' }, D('abd_salam', 'Le melon ?', moi('Personne n’en a jeté.'), 'Dommage.')),
  F('abd_salam', { quand: 'libre', fait: 'duel_rire' }, D('abd_salam', 'On a ri. Jusqu’ici.', moi('Vous aussi ?'), 'Je juge. Je ne ris pas.', moi('Vos yeux, si.'), 'Ils seront punis.')),
  F('abd_salam', { quand: 'libre', fait: 'duel_net' }, D('abd_salam', 'Trois sur trois.', moi('Vous êtes fier de moi ?'), 'Tu étais en retard.')),
  F('abd_salam', { quand: 'libre', fait: 'crottins' }, D('abd_salam', 'Les crottins ?', moi('Quels crottins ?'), 'Je les attends toujours.')),
  F('abd_salam', { quand: 'libre', dernier: 'sebkha' }, 'Du sel aux genoux. Explique. … Non.'),
  F('abd_salam', { quand: 'libre', absent: 20 }, 'Ta place était vide. Elle écoutait mieux.'),
  F('abd_salam', { quand: 'libre', demande: 'mule' }, D('abd_salam', moi('Un vieil homme est arrivé, derrière l’armée. Sur une mule.'), 'Il lisait ?', moi('Oui ! Vous le connaissez ?'), 'Je cache mes élèves.')),
  F('abd_salam', { quand: 'libre', fait: 'abili' }, D('abd_salam', 'Tu l’as trouvé.', moi('Il est très drôle.'), 'Oui. C’est tout le problème.')),

  // ---- Al-Abili, une fois qu'il a dit son nom ----
  F('abili', { fait: 'abili' }, 'Le sultan veut me voir. Si je ne reviens pas, prends mes livres. Pas le vert. Ne touche pas au vert.'),
  F('abili', { fait: 'abili' }, 'On m’a demandé si tu étais mon élève. J’ai répondu que ça dépendait des jours.'),
  F('abili', { fait: 'abili' }, 'Chut. Elle fait semblant de brouter. Elle écoute.'),
  F('abili', { fait: 'abili' }, D('abili', 'Combien de marches, jusqu’au rempart ?', moi('Quarante-deux.'), 'Tu les as comptées ?', moi('… Non.'), 'Moi non plus. Ça sonnait bien.')),
  F('abili', { fait: 'abili', dernier: 'sebkha' }, 'Tu as salué un lac qui n’existe pas ? Moi, j’y ai pêché. J’avais très chaud.'),
  F('abili', { fait: 'abili', dernier: 'carthage' }, 'Tu reviens de Carthage, et tu n’as pas la tête de quelqu’un qui a vu des cailloux. Qui as-tu croisé ?'),
  F('abili', { fait: 'abili', absent: 20 }, 'Tu as disparu si longtemps que j’ai failli te donner raison sur un point. Je ne sais plus lequel.'),

  // ---- Où est passé le vieil homme à la mule ? De proche en proche, jusqu'à la rue Haute ----
  F('hamdan', { demande: 'mule' }, 'La mule ? Elle a mangé un melon. Il a payé sans compter. SANS COMPTER ! Ils sont partis vers la boulangère.'),
  F('boulangere', { demande: 'mule' }, 'Deux pains, elle m’a mangés. Lui, il lisait. Demande au potier, elle regardait ses cruches de loin.'),
  F('potier', { demande: 'mule' }, 'Elle a choisi la rue Haute. C’est elle qui choisit, si j’ai bien compris. Suis les crottins.'),
  F('changeur', { demande: 'mule' }, 'Un vieux monsieur m’a vendu une pièce fausse, en me disant qu’elle était fausse. Je l’ai achetée. Il allait chez le potier.'),
  F('etudiant', { demande: 'mule' }, 'Il m’a demandé ce que je savais. J’ai répondu : tout. Je l’entends rire depuis ce matin, du côté de la rue Haute.'),
  F('crieur', { demande: 'mule' }, 'Avis à tous ! Un vieux monsieur a perdu sa mule ! … Non, pardon. C’est elle qui l’a perdu.'),
  F('bousaid', { demande: 'mule' }, 'Un vieux, sur une mule ? Il a écouté toute mon histoire. À la fin, il m’a rendu la monnaie.'),
  F('rachid', { demande: 'mule' }, D('rachid', 'Quelle mule ?', moi('Celle du rempart ! Tu étais à côté de moi !'), 'Il y avait trente mille hommes, et toi, tu as regardé une mule.')),

  // ---- L'armée est là ----
  P('soldat1', { quand: 'libre' }, 'On m’a dit : Tunis, c’est plein de lions. J’ai vu un chat.'),
  P('soldat1', { quand: 'libre' }, 'Garde la place, on m’a dit. Je la garde. Elle ne bouge pas beaucoup.'),
  P('soldat2', { quand: 'libre' }, 'Quarante jours de marche, et mon camarade raconte toujours la même blague. Avec un âne.'),
  F('soldat2', { quand: 'libre', preuve: 'hommes' }, 'Un gars de chez nous s’est fait gifler par une vieille dame, dans le Sud. Il dit qu’elle avait raison.'),
  P('soldat3', { quand: 'libre' }, 'Tu sors ? Tu rentres ? Décide-toi, je dois regarder dans un sens.'),
  F('soldat3', { quand: 'libre', cheval: true }, 'Beau cheval. Il me regarde comme mon sergent.'),

  // ---- Rachid, sur le rempart ----
  F('rachid', { histoire: true, quand: 'libre' }, D('rachid', 'Tu m’en veux ? Pour ce que j’ai dit, là-haut ?', moi('De ce côté-là, tu disais.'), 'J’ai dit ça comme ça.', moi('Tu ne dis jamais rien comme ça.')), 1),
  F('rachid', { histoire: true, quand: 'libre' }, '« C’est le vent. » J’ai dit ça, moi ? Non. C’était toi.', 2),
  F('rachid', { quand: 'libre' }, 'Quand je serai général, tu pourras compter mes chevaux. Je te ferai un prix.'),
  F('rachid', { histoire: true, quand: 'libre', dernier: 'nomades' }, D('rachid', 'Le cheikh, il t’a pris au sérieux, toi ?', moi('Il m’a donné du lait.'), 'C’est bien ce que je pensais.')),
  { ...F('rachid', { quand: 'libre', observe: 'nomades', pasFait: 'noeud' }, D('rachid', 'Donne ton nœud. Je le défais en trois secondes.', moi('…'), 'Il est cassé, ton nœud.')), note: 'noeud' },
  F('rachid', { quand: 'libre', observe: 'aqueduc' }, 'Tu as rampé dans l’aqueduc SANS MOI ?'),
  F('rachid', { fait: 'secret_rachid', heure: [6, 20] }, D('rachid', 'J’ai mal aux bras.', moi('Tu as fait quoi ?'), 'Rien. J’ai dormi. Tu ne m’as pas vu.')),
  F('rachid', { fait: 'secret_rachid', heure: [20.3, 4.8] }, 'Regarde ! Je la tiens d’une main ! … Ne regarde plus.'),

  // ---- Idriss, l'inconnu du puits, une fois au travail ----
  F('idriss', { fait: 'idriss' }, 'Elle m’a donné un seau, une soupe et un surnom. Je ne répéterai pas le surnom.', 1),
  F('idriss', { fait: 'idriss' }, 'Trois cents seaux par jour. À l’armée, au moins, on attendait.'),
  F('idriss', { fait: 'idriss' }, 'Si un soldat passe, je suis son neveu. Je m’appelle Mouloud. Elle a choisi Mouloud.'),
  F('rachid', { quand: 'libre', heure: [17, 20] }, D('rachid', 'C’est l’heure des figues.', moi('Hamdan nous attend.'), 'Hamdan nous attend toujours. C’est ça qui est beau.')),
  F('rachid', { quand: 'libre', absent: 15 }, 'Je t’ai vu passer, en bas, sur ton cheval. Tu n’as pas levé la tête.'),
  F('rachid', { quand: 'libre', fait: 'lecture' }, 'Tu lis toujours ton livre à l’envers ? Il paraît que ça finit mieux.'),
];

/** Qui se tient où, et comment on l'aborde. `bavard` : il parle sans arrêter le jeu. */
export const RENCONTRES = [
  { id: 'porteur', ancre: 'porteur_eau', geste: 'porter', invite: 'Parler au porteur d’eau' },
  { id: 'epices', ancre: 'marchande_epices', invite: 'Parler à la marchande d’épices' },
  { id: 'enfant', ancre: 'enfant_chat', invite: 'Parler à Nour' },
  { id: 'berger', ancre: 'berger', geste: 'reflechir', invite: 'Parler au berger' },
  { id: 'pecheur', ancre: 'pecheur_lac', invite: 'Parler au pêcheur' },
  { id: 'guide', ancre: 'guide_caravane', caravane: true, invite: 'Parler au guide de la caravane' },
  { id: 'barbier', ancre: 'bavard1', bavard: true, invite: 'Saluer le barbier' },
  { id: 'boulangere', ancre: 'bavard2', bavard: true, invite: 'Saluer la boulangère' },
  { id: 'potier', ancre: 'bavard3', bavard: true, invite: 'Saluer le potier' },
  { id: 'tisserande', ancre: 'bavard4', bavard: true, invite: 'Saluer la tisserande' },
  { id: 'etudiant', ancre: 'bavard5', bavard: true, invite: 'Saluer l’étudiant' },
  { id: 'changeur', ancre: 'bavard6', bavard: true, invite: 'Saluer le changeur' },
  { id: 'matelot', ancre: 'bavard7', bavard: true, invite: 'Saluer le matelot' },
  { id: 'crieur', ancre: 'bavard8', bavard: true, invite: 'Saluer le crieur' },
];
/** Personnages de l'histoire, une fois leur rôle joué. `des` : étape à partir de laquelle on peut les saluer. */
export const RETROUVAILLES = [
  { id: 'abd_salam', invite: 'Parler à Ibn Abd al-Salam', des: 'm2_barq' }, { id: 'abili', invite: 'Parler à al-Abili', des: 'libre', fait: 'abili' }, { id: 'bousaid', invite: 'Parler à Bou Saïd', des: 'm2_envoi' },
  { id: 'soldat1', invite: 'Parler au soldat', des: 'libre', bavard: true }, { id: 'soldat2', invite: 'Parler au soldat', des: 'libre', bavard: true }, { id: 'soldat3', invite: 'Parler à la sentinelle', des: 'libre', bavard: true }, { id: 'rachid', invite: 'Parler à Rachid', des: 'libre' },
  { id: 'gardienne', invite: 'Parler à la gardienne du puits', des: 'm2_preuves' }, { id: 'chef', invite: 'Parler au cheikh', des: 'm2_preuves' },
  { id: 'hamdan', invite: 'Saluer Hamdan', des: 'm2_barq' }, { id: 'garde', invite: 'Saluer le garde', des: 'm2_barq' }, { id: 'idriss', invite: 'Saluer « Mouloud »', des: 'libre' },
];
