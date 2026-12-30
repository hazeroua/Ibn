/**
 * Ce que disent les passants anonymes, attrapé au vol.
 * Conditions : voir paroles.js. Statut : H historique, P plausible, F fiction.
 * `rue` : marchand, porteur, femme, savant, gamin, nomade, ou '*' pour n'importe qui.
 */
const mot = (s) => (rue, si, t) => ({ s, rue, si, t });
const H = mot('H'), P = mot('P'), F = mot('F');

export const RUE = [
  // ---- N'importe quand : la vie ----
  P('femme', {}, 'Le blé a encore pris un dirham. Mon mari, lui, n’a rien pris.'),
  P('porteur', {}, 'Laisse passer ! C’est lourd, et c’est même pas à moi.'),
  P('marchand', {}, 'Je te le laisse à ce prix parce que j’ai mal au dos.'),
  P('femme', {}, 'Il ronfle, le voisin. À travers deux murs. Sa femme dort chez sa mère.'),
  P('savant', {}, 'J’avais une question en sortant de chez moi. Je l’ai perdue vers le souk.'),
  P('gamin', {}, 'Le premier arrivé au puits ! Non, attends, j’ai une pierre dans ma babouche.'),
  P('nomade', {}, 'Dix ans que je viens, et je me perds toujours au même coin.'),
  P(['marchand', 'porteur'], {}, 'Mes pieds sont plus vieux que moi.'),
  P('femme', {}, 'Elle m’a rendu mon plat. Vide. Chez nous, on ne rend pas un plat vide.'),
  P('savant', {}, 'Il parle bien. C’est dommage qu’il parle longtemps.'),
  P('porteur', {}, 'Ma mule est tombée amoureuse de l’âne du potier. Je livre en retard.'),
  H('marchand', {}, 'Un dirham, c’est carré. Le sien est rond, et il voudrait que je dise merci.'),

  // ---- L'heure ----
  P('femme', { heure: [5, 8] }, 'Mon pain est au four du quartier. Si le tien a brûlé, ce n’est pas le mien.'),
  P(['porteur', 'marchand'], { heure: [5, 8] }, 'Ne me parle pas avant que le soleil ait passé le mur.'),
  P('*', { heure: [12, 15] }, 'Même les chats ont trouvé de l’ombre. Et moi, je marche.'),
  P('marchand', { heure: [12, 15] }, 'À cette heure-ci, celui qui achète est fou. Celui qui vend aussi.'),
  P('femme', { heure: [17, 19.5] }, 'Rentre, le soir tombe. Ta soupe aussi, si je lâche la marmite.'),
  P('porteur', { heure: [17, 19.5] }, 'Encore une course, et je m’assieds jusqu’à demain.'),
  P('*', { heure: [20, 5] }, 'Qui va là ? Ah, c’est toi. Marche plus fort, la nuit. On a peur, nous.'),
  P('marchand', { heure: [20, 5] }, 'Les portes de la ville sont fermées. Mes comptes, non.'),

  // ---- À cheval en pleine rue ----
  P('femme', { cheval: true }, 'Descends de là ! J’étends mon linge à cette hauteur, moi !'),
  P('marchand', { cheval: true }, 'Ton cheval vient de goûter ma marchandise. Je l’ai vu mâcher.'),
  P('gamin', { cheval: true }, 'Il mord ? Il a l’air de mordre. Je peux le toucher ?'),
  P('porteur', { cheval: true }, 'À cheval, dans une rue large comme mon bras. Bravo.'),

  // ---- Avant la rumeur : le vieux sultan est mort, ses fils se disputent ----
  H('marchand', { quand: 'avant' }, 'Le vieux sultan était à peine enterré que ses fils comptaient déjà les portes du palais.'),
  H('savant', { quand: 'avant' }, 'Trois princes, un seul trône. Ne prends pas cet air, je n’ai rien dit.'),
  P('femme', { quand: 'avant' }, 'Le fils Khaldoun ? Un ange. Toujours le nez dans un livre.'),
  F('marchand', { quand: 'avant' }, 'Des figues de Djerba, à ce prix-là ? Il les a portées sur son dos ?'),
  F('porteur', { quand: 'avant' }, 'De mon temps, les jeunes marchaient dans la rue. Pas dessus.'),

  // ---- La rumeur : trois cent mille cavaliers ----
  F('femme', { quand: 'panique' }, 'Prends les tapis, laisse ta mère ! … Non, l’inverse !'),
  F('marchand', { quand: 'panique' }, 'Trois cent mille ! Mon cousin les a vus. Enfin, son cousin.'),
  P('marchand', { quand: 'panique' }, 'Ce matin, le sac de blé valait un âne. Ce soir, il faudra ajouter la selle.'),
  F('femme', { quand: 'panique' }, 'J’ai enterré les bijoux. Je ne sais déjà plus où.'),
  F('porteur', { quand: 'panique' }, 'J’ai porté douze coffres depuis l’aube. Tous vers la même cachette.'),
  F('gamin', { quand: 'panique' }, 'Moi, je n’ai pas peur. C’est mon frère qui tremble. Regarde, il est derrière moi.'),
  P('savant', { quand: 'panique' }, 'Je peux laisser la maison. Mais les livres, comment on porte les livres ?'),
  F('nomade', { quand: 'panique' }, 'Les gens d’ici ferment leur porte à cause d’une histoire. Nous, on aurait déjà plié la tente.'),
  F('femme', { quand: 'panique', heure: [17, 24] }, 'Je dors habillée, ce soir. On ne fuit pas en chemise.'),
  P('*', { quand: 'panique', sansPreuve: 'feux' }, 'Tais-toi un peu. Tu n’entends pas des chevaux ?'),

  // ---- Il revient avec ce qu'il a vu ----
  F('porteur', { quand: 'panique', dernier: 'campement_armee' }, 'Tu as de la cendre plein les manches. Il y a le feu quelque part ?'),
  F('femme', { quand: 'panique', dernier: 'puits' }, 'Tu reviens du Vieux Puits ? Mbarka crie toujours aussi fort ?'),
  F('marchand', { quand: 'panique', dernier: 'nomades' }, 'Il sent la fumée et le lait de chamelle. Et sa mère qui le croit à la Zitouna !'),
  F('gamin', { quand: 'panique', preuve: 'feux' }, 'C’est lui ! Il est sorti voir l’armée ! Il est revenu entier, on dirait.'),

  // ---- Le soir des tambours ----
  F('femme', { quand: 'soir' }, 'Il avait dit qu’on pouvait rester. Alors, qu’est-ce que j’entends, là ?'),
  F('marchand', { quand: 'soir' }, 'Rentrez les étals ! Les melons d’abord !'),
  F('gamin', { quand: 'soir' }, 'On dirait mon cœur, mais dehors.'),

  // ---- Après : la ville a changé de sultan ----
  H('marchand', { quand: 'libre' }, 'Un sultan de Fès dans le palais de Tunis. Mon père aurait avalé son turban.'),
  P('porteur', { quand: 'libre' }, 'Les soldats paient leurs melons. Pour l’instant.'),
  F('femme', { quand: 'libre' }, 'J’ai retrouvé mes bijoux. Dans le jardin d’à côté.'),
  P('marchand', { quand: 'libre' }, 'Un sultan part, un sultan arrive. Le prix de l’huile, lui, reste.'),
  P('femme', { quand: 'libre' }, 'Il y en a un qui loge chez ma sœur. Il plie sa couverture. Ça m’inquiète.'),
  H('savant', { quand: 'libre' }, 'Il est venu avec ses savants autant qu’avec ses archers. La Zitouna manque de coussins.'),
  F('gamin', { quand: 'libre' }, 'Un soldat m’a laissé porter son bouclier. Cent pas. Je les ai comptés.'),
  F('porteur', { quand: 'libre', preuve: 'feux' }, 'C’est le garçon qui a compté les feux. Demande-lui combien de marches jusqu’en haut, tiens.'),
  F('femme', { quand: 'libre', preuve: 'feux' }, 'Six cents, qu’il disait. Et le lendemain, on ne voyait plus la plaine. Va lui faire confiance.'),
  F('marchand', { quand: 'libre', idee: 'possible' }, 'Mon fils me demande maintenant si c’est possible. À chaque phrase. C’est ta faute.'),
  F('femme', { quand: 'libre', fait: 'duel_net' }, 'C’est lui ! C’est lui qui a fait taire Bou Saïd ! Moi, en vingt ans, je n’ai pas réussi.'),
  F('gamin', { quand: 'libre', fait: 'duel_rire' }, '« Un lion n’a pas besoin de feu, il a une crinière ! » … Pardon. Mais c’était drôle.'),
  F('porteur', { apres: 'm2_barq', quand: 'panique' }, 'Regarde, à l’ouest. Ça poudroie depuis trois jours. Et toi, tu te promènes.'),
  P('*', { quand: 'libre', heure: [20, 5] }, 'La garde de nuit parle avec l’accent de Fès. On s’habitue. On marche plus vite.'),

  // ---- Le vieil homme à la mule ----
  F('femme', { demande: 'mule' }, 'Il lit en marchant. Enfin, c’est la mule qui marche.'),
  F('gamin', { demande: 'mule' }, 'La mule du vieux, elle n’avance que si on lui tourne le dos. J’ai essayé !'),
  F('porteur', { demande: 'mule' }, 'Une mule en travers de la rue Haute. J’ai dit pardon. À la mule.'),
  F('marchand', { demande: 'mule' }, 'Il est venu avec l’armée, celui-là ? Il n’a même pas de couteau. Il a un livre.'),
  { ...F('*', { histoire: true, quand: 'libre', pasFait: 'mule' }, 'Un vieux de l’armée cherche le garçon qui comptait, sur le rempart. C’est toi, non ? Il est sur une mule.'), note: 'mule_rumeur' },

  // ---- Autour de la prière : des affaires qu'on laisse, et qu'on reprend ----
  P('porteur', { priere: 'avant' }, 'Je pose l’outre ici. Je reviens après la prière.'),
  P('marchand', { priere: 'avant' }, 'Je couvre l’étal, et j’y vais. Reviens tout à l’heure.'),
  P('savant', { priere: 'avant' }, 'Marchons, c’est bientôt l’heure. On finira de parler en chemin.'),
  P('femme', { priere: 'appel' }, 'C’est l’heure. Baisse le feu, on y va.'),
  P('gamin', { priere: 'appel' }, 'Attends-moi, papa ! J’arrive !'),
  P('savant', { priere: 'apres' }, 'Que Dieu accepte. … Tu rentres ? Viens, on fait la route ensemble.'),
  P('marchand', { priere: 'apres' }, 'Alors, où en étions-nous ? Ah, oui. Le prix.'),
  P('femme', { priere: 'apres' }, 'Il y avait du monde. J’ai revu ma cousine, on ne s’était pas parlé depuis l’hiver.'),
  P('porteur', { priere: 'apres' }, 'L’outre n’a pas bougé. Personne n’y touche, à cette heure-là.'),

  // ---- D'où tu viens se voit ----
  P('femme', { dernier: 'oliveraie' }, 'Tu as une feuille d’olivier dans le turban. Tu dors dans les arbres, maintenant ?'),
  P(['porteur', 'marchand'], { dernier: 'sebkha' }, 'Du sel jusqu’aux genoux. Tu as essayé de marcher sur le lac ?'),
  P('*', { dernier: 'lac' }, 'Tu sens la vase, mon fils. Je dis ça pour ton bien.'),
  P('savant', { dernier: 'carthage' }, 'De la poussière de marbre sur les manches. Tu étais chez les anciens.'),
  P('gamin', { dernier: 'montagne' }, 'Tu es monté tout en haut du djebel ? On voit ma maison, de là-haut ?'),
  P('femme', { dernier: 'village' }, 'Tu viens de l’Ariana ? Mon oncle a toujours ses roses et son mauvais caractère ?'),
  P('nomade', { dernier: 'oasis' }, 'Tu as du sable du sud dans la barbe. Enfin, là où tu auras une barbe.'),
  P('nomade', { dernier: 'nomades' }, 'Tu as mangé chez les Mhalhal, toi. Tu marches comme quelqu’un qu’on a resservi trois fois.'),
  P('*', { dernier: 'marabout' }, 'Tu as de la chaux blanche sur l’épaule. Tu t’es appuyé où tu ne devais pas.'),

  // ---- Ce qu'on raconte de toi ----
  F('femme', { apres: 'm1_serment', fait: 'chute' }, 'C’est bien toi qui es tombé dans la cour de Lalla Mannoubia ? Son jasmin ne s’en remet pas.'),
  F('gamin', { apres: 'm1_serment', fait: 'capture' }, 'Le garde t’a rattrapé ! Le garde ! Même mon grand-père le sème !'),
  F('gamin', { apres: 'm1_serment', preuve: 'figues' }, 'Tu me montres, pour les toits ? Je sais déjà monter. C’est redescendre.'),
  F('porteur', { apres: 'm1_serment', preuve: 'figues' }, 'Il paraît que des pigeons ont pris les figues de Hamdan. Des pigeons en babouches.'),
];

/** Nom donné à une voix de la rue, selon sa tenue. */
export const VOIX = { marchand: 'Un marchand', porteur: 'Un porteur', femme: 'Une passante', savant: 'Un lettré', gamin: 'Un gamin', nomade: 'Un homme du Sud', etudiant: 'Un étudiant', garde: 'Un garde' };
