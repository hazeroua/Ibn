/**
 * Le temps qu'il fait et le jour qu'on vit, par ceux de l'histoire. Chaque phrase n'est dite qu'une seule fois dans une partie (`unique`). [F]
 * `meteo` : états de vivant/meteo.js · `fait: 'auj_x'` et `'hier_x'` : événements de vivant/calendrier.js.
 */
const f = (qui, si, t) => ({ s: 'F', qui, si, t, unique: true }), EAU = ['orage', 'pluie'], pense = (si, t) => ({ s: 'F', pensee: true, si, t, unique: true });

export const CIEL = [
  f('abd_salam', { meteo: EAU }, 'Il pleut. Le cours continue.'),
  f('abd_salam', { meteo: 'sirocco' }, 'Ferme la bouche. Tu manges du désert.'),
  f('abd_salam', { meteo: 'menace' }, 'Regarde ce ciel. Même lui est en avance.'),
  f('abd_salam', { fait: 'auj_noce' }, 'Une noce, ce soir. Demain, dix absents.'),

  f('bousaid', { meteo: EAU }, 'Trois cent mille gouttes ! Comptez-les, si vous ne me croyez pas !'),
  f('bousaid', { meteo: 'sirocco' }, 'Ce vent a renversé une tour ! … Une petite. … Un panier.'),
  f('bousaid', { fait: 'hier_orage' }, 'La foudre est tombée à un pas de moi, hier. Un pas de géant.'),
  f('bousaid', { fait: 'auj_grand_marche' }, 'Jour de marché ! Même mon ombre a du public.'),

  f('hamdan', { meteo: EAU }, 'La pluie lave mes figues. Je les vends plus cher. Elles sont lavées !'),
  f('hamdan', { meteo: 'sirocco' }, 'Des figues au sable. C’est nouveau. Tu veux goûter ?'),
  f('hamdan', { fait: 'auj_grand_marche' }, 'Il y a du monde. Garde tes mains là où je les vois, toi.'),

  f('rachid', { meteo: EAU }, 'Le dernier trempé est un melon ! … Non, on l’est déjà tous les deux.'),
  f('rachid', { meteo: 'sirocco' }, 'J’ai du sable là où je ne savais pas que j’avais un endroit.'),
  f('rachid', { fait: 'auj_navire' }, 'Un navire au port ! On dit qu’il y a un singe. C’est moi qui le dis.'),

  f('etudiant', { meteo: EAU }, 'J’ai mis mes notes sous mon turban. Je suis plus savant que jamais.'),
  f('etudiant', { meteo: 'brume' }, 'On n’y voit rien. J’ai salué une colonne. Elle n’a pas répondu.'),
  f('etudiant', { fait: 'hier_noce' }, 'La noce a fini tard. Ne parle pas trop fort. Ne parle pas, même.'),

  f('porteur', { meteo: EAU }, 'De l’eau gratuite, partout. C’est la ruine.'),
  f('porteur', { meteo: 'sirocco' }, 'Par ce vent, tout le monde a soif. Moi le premier.'),
  f('porteur', { fait: 'auj_puits_sec' }, 'Le puits tousse, ce matin. Je dois monter jusqu’à l’autre. Mon âne ne le sait pas encore.'),

  f('boulangere', { meteo: EAU }, 'Entre sous l’auvent. Tu gouttes sur le pain.'),
  f('boulangere', { fait: 'auj_farine' }, 'Un sac percé. Tout le quartier marche dans mon bénéfice.'),
  f('potier', { meteo: EAU }, 'Mes pots sèchent depuis trois jours. Dis au ciel d’attendre.'),
  f('potier', { meteo: 'sirocco' }, 'Bon vent pour l’argile. Mauvais pour le potier.'),
  f('changeur', { meteo: EAU }, 'L’or ne craint pas l’eau. Moi, si.'),
  f('changeur', { fait: 'auj_navire' }, 'Des pièces de Gênes, plein les poches. Il y en a même de vraies.'),
  f('crieur', { meteo: EAU }, 'Avis à tous ! Il pleut ! … Voilà. Celle-là, personne ne la conteste.'),
  f('crieur', { fait: 'auj_mur' }, 'Avis ! Un mur menace de tomber ! Il menace depuis neuf ans !'),
  f('barbier', { meteo: EAU }, 'Cheveux mouillés, moitié prix. La pluie a fait l’autre moitié.'),
  f('barbier', { meteo: 'sirocco' }, 'Je rase au sable, aujourd’hui. C’est le même prix.'),

  f('garde', { meteo: EAU }, 'Je garde le souk. Personne ne garde le garde.'),
  f('garde', { fait: 'auj_grand_marche' }, 'Cent paniers, deux yeux. Fais-moi plaisir : ne cours pas.'),
  f('soldat1', { meteo: EAU }, 'Quarante jours de soif, et maintenant, ça !'),
  f('soldat1', { meteo: 'sirocco' }, 'Tiens. Le désert m’a suivi.'),
  f('soldat2', { meteo: EAU }, 'Mon camarade connaît une blague sur la pluie. Va-t’en vite.'),
  f('soldat2', { meteo: 'sirocco' }, 'Avec ce sable dans la bouche, mon camarade se tait enfin.'),
  f('soldat3', { meteo: 'sirocco' }, 'Je garde la porte. Enfin, je crois que c’est la porte.'),
  f('soldat3', { meteo: EAU }, 'J’ai demandé un toit pour la sentinelle. On m’a donné un casque.'),

  f('abili', { fait: 'abili', meteo: EAU }, 'Le livre est sous mon manteau. La mule est sous le ciel. Elle m’en veut.'),
  f('abili', { fait: 'abili', meteo: 'sirocco' }, 'Le vent tourne mes pages. Il lit plus vite que moi.'),
  f('abili', { fait: ['abili', 'auj_noce'] }, 'On m’a invité à la noce. La mule aussi. Elle a dit oui la première.'),

  f('gardienne', { meteo: EAU }, 'Pour une fois qu’il se remplit tout seul, on ne va pas se plaindre.'),
  f('gardienne', { meteo: 'sirocco' }, 'Couvre le seau. Je ne vends pas de la boue.'),
  f('chef', { meteo: EAU }, 'Une tente, c’est solide. C’est l’invité qui fuit.'),
  f('chef', { meteo: 'sirocco' }, 'Ce vent-là a un nom. Ma mère lui en donne d’autres.'),
  f('berger', { meteo: 'sirocco' }, 'Par ce vent, je compte mes moutons à l’oreille.'),
  f('berger', { meteo: EAU }, 'Un mouton mouillé pèse deux moutons. Va les porter, après.'),
  f('pecheur', { meteo: 'brume' }, 'Aujourd’hui, le poisson ne me voit pas. Moi non plus, je ne le vois pas.'),
  f('pecheur', { meteo: EAU }, 'Il pleut sur le lac. Les poissons s’en moquent. Je les envie.'),

  pense({ meteo: 'orage' }, 'Quand j’ai compté jusqu’à trois, ça tonne. Il se rapproche !'),
  pense({ meteo: 'apres' }, 'Ça sent la terre mouillée. Et l’âne mouillé.'),
];
