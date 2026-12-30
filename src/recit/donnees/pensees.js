/** Ce qui passe par la tête d'Abd al-Rahman quand il s'assied. Conditions : voir paroles.js. */
const mot = (s) => (si, t) => ({ s, pensee: true, si, t });
const P = mot('P'), F = mot('F');

export const PENSEES = [
  F({}, 'Rachid dirait que je dors. Je ne dors pas. Je regarde très lentement.'),
  F({}, 'Une fourmi. Deux fourmis. Elles ont l’air de savoir où elles vont, elles.'),
  F({}, 'J’ai un caillou dans la babouche depuis ce matin. On s’attache.'),
  F({}, 'J’ai faim. C’est sûrement parce que je n’ai pas mangé.'),
  P({ heure: [5, 8] }, 'Tout est encore bleu. Même Hamdan dort.'),
  P({ heure: [17.2, 19.5] }, 'Encore un peu. Juste jusqu’à ce que le soleil touche le bord.'),
  P({ heure: [20, 5] }, 'Une étoile qui tombe. J’ai fait un vœu. Il y avait des figues dedans.'),
  F({ quand: 'avant' }, 'Rachid ne tient pas assis. Il dit que ça lui donne des idées.'),
  F({ quand: 'panique' }, 'Ils courent tous, et personne ne sait vers où.'),
  F({ histoire: true, quand: 'libre' }, 'J’ai battu Bou Saïd, et ils sont là quand même. Il va me le rappeler toute ma vie.'),
  F({ demande: 'nuit' }, 'Rachid bâille toute la journée. Il fait quoi, la nuit ?'),
  P({ ici: 'lac' }, 'Il y en a un qui dort sur une patte. L’autre patte doit s’ennuyer.'),
  P({ ici: 'carthage' }, 'Une ville entière, et plus une seule porte à claquer.'),
  P({ ici: 'sebkha' }, 'Le lac recule quand j’avance. Assis, je le garde.'),
  P({ ici: 'oliveraie' }, 'On entend ronfler. Ce n’est pas moi, cette fois.'),
  P({ ici: 'puits' }, 'La poulie grince toujours sur la même note. Mbarka doit l’entendre dans ses rêves.'),
  P({ ici: 'montagne' }, 'Tunis est toute petite. Et dedans, il y a Hamdan qui crie.'),
  F({ histoire: true, ici: 'campement_armee' }, 'Six cents hommes ont dormi ici. Pas un n’a rangé.'),
  P({ ici: 'oasis' }, 'On entend l’eau avant de la voir.'),
  F({ ici: 'nomades' }, 'Personne ne m’a demandé ce que je faisais là. On m’a apporté du lait.'),
  P({ ici: 'marabout' }, 'Il fait frais contre le mur. On resterait bien.'),
  P({ ici: 'village' }, 'L’âne tourne depuis ce matin. Il doit croire qu’il voyage.'),
];
