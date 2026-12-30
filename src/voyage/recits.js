/**
 * Ce qui s'est passé en chemin, quand on laisse passer la route [F]. Une seule phrase par trajet, jamais deux fois la
 * même avant d'avoir fait le tour.
 *   h : moments où elle a un sens (aube, jour, soir, nuit) ; sans h, toujours
 *   r : terrain traversé (cote, sable, mont, plaine, arbres) ; l : seulement les longs trajets ; monde : entre deux régions
 */
export const RECITS = [
  // ───── Drôles
  { id: 'chevre', t: 'Une chèvre t’a suivi pendant une heure. Elle avait l’air de savoir où tu allais mieux que toi.', h: ['jour', 'aube'] },
  { id: 'chapeau', t: 'Barq a mangé le chapeau d’un paysan. Tu as payé le chapeau. Barq n’a pas aimé le chapeau.', h: ['jour'] },
  { id: 'raccourci', t: 'Tu as pris un raccourci. On ne parlera plus jamais du raccourci.', l: true },
  { id: 'compte', t: 'Tu as compté les oliviers jusqu’à quatre cent douze. Puis tu as éternué.', r: ['arbres', 'plaine'], h: ['jour'] },
  { id: 'vieux_ane', t: 'Un vieux sur un âne t’a doublé. Deux fois. Tu n’as toujours pas compris comment.', h: ['jour', 'soir'] },
  { id: 'chanson', t: 'Tu as chanté tout le long. Barq a gardé les oreilles couchées tout le long.' },
  { id: 'direction', t: 'Trois personnes t’ont indiqué le chemin. Quatre directions.', h: ['jour'] },
  { id: 'dattes', t: 'Tu as fini les dattes avant la première borne. Il restait onze bornes.', h: ['jour', 'aube'], l: true },
  { id: 'babouche', t: 'Tu as perdu une babouche dans un gué, et passé une heure à courir après. C’est Barq qui l’a trouvée. En marchant dessus.' },
  { id: 'poules', t: 'La route était bloquée par des poules. Leur propriétaire discutait le droit de passage. Les poules aussi.', h: ['jour'] },
  { id: 'sieste', t: 'Tu t’es endormi en selle. Barq en a profité pour choisir la route. Il a meilleur goût que toi.', h: ['jour'], l: true },
  { id: 'mouche', t: 'Une seule mouche. Tout le trajet. La même.', h: ['jour'] },
  { id: 'poete', t: 'Un poète a fait la route avec toi. À la fin, tu as fait semblant de tourner à gauche.', h: ['jour', 'soir'], l: true },
  { id: 'figuier', t: 'Tu voulais juste une figue. Le figuier appartenait à quelqu’un. Ce quelqu’un court vite.', h: ['jour'], r: ['arbres', 'plaine'] },
  { id: 'mouettes', t: 'Les mouettes t’ont pris ton pain. Pas demandé : pris.', r: ['cote'], h: ['jour', 'aube'] },
  { id: 'sable_oreilles', t: 'Le vent s’est levé. Tu as maintenant du sable dans des endroits dont on ne parle pas.', r: ['sable'] },
  { id: 'echo', t: 'Tu as crié ton nom dans la montagne. Elle l’a répété de travers.', r: ['mont'], h: ['jour', 'soir'] },
  { id: 'prix', t: 'Un marchand t’a vendu un remède contre la soif. C’était de l’eau. Il avait raison.', h: ['jour'], r: ['sable', 'plaine'] },

  // ───── Inquiétantes
  { id: 'feu', t: 'Un feu brûlait encore au bord de la piste. Trois couvertures. Personne autour.', h: ['nuit', 'aube', 'soir'] },
  { id: 'cavaliers', t: 'Six cavaliers t’ont regardé passer depuis une crête. Ils n’ont pas bougé. Toi, tu as galopé.', h: ['jour', 'soir'] },
  { id: 'puits_ferme', t: 'Le puits était fermé par une pierre neuve. Dans le village d’à côté, on t’a dit de ne pas demander.', h: ['jour', 'aube'], r: ['plaine', 'sable'] },
  { id: 'pas', t: 'Des pas, derrière. Quand tu t’arrêtais, ils s’arrêtaient. Au matin, il n’y avait que tes traces.', h: ['nuit'] },
  { id: 'porte', t: 'Une maison, la porte ouverte, le pain encore tiède sur la table. Tu as appelé longtemps.', h: ['jour', 'soir'], r: ['plaine', 'arbres'] },
  { id: 'corbeaux', t: 'Barq a refusé de prendre le petit bois. Tu as vu les corbeaux après.', r: ['arbres', 'mont'] },
  { id: 'cloche', t: 'Une clochette, toute la nuit, jamais plus près, jamais plus loin.', h: ['nuit'] },
  { id: 'mule_seule', t: 'Une mule toute seule marchait vers la ville, avec sa charge et une lettre. Tu n’as pas ouvert la lettre. Tu y penses encore.', h: ['aube', 'jour'], l: true },
  { id: 'brume', t: 'La brume est tombée d’un coup. Tu as parlé à Barq pour être deux. Quelqu’un a répondu au loin : à un autre cheval, sûrement.', h: ['aube', 'nuit'], r: ['cote', 'plaine', 'mont'] },
  { id: 'soldats', t: 'Des soldats t’ont demandé d’où tu venais, puis où tu allais, puis encore d’où tu venais.', h: ['jour', 'soir'], l: true },
  { id: 'loup', t: 'Deux yeux au bord du chemin. Puis quatre. Puis tu as arrêté de compter.', h: ['nuit'], r: ['mont', 'arbres', 'plaine'] },
  { id: 'trace', t: 'La piste s’est effacée d’un coup, comme si quelqu’un l’avait balayée. Tu as continué au soleil.', r: ['sable'], h: ['jour'] },

  // ───── Belles
  { id: 'lune', t: 'La lune était si forte que Barq avait une ombre. Vous n’avez rien dit, ni lui ni toi.', h: ['nuit'] },
  { id: 'berger', t: 'Un berger a partagé son lait sans te demander ton nom. Tu lui as demandé le sien. Il a ri.', h: ['aube', 'soir'] },
  { id: 'pluie', t: 'Il a plu dix minutes. Ça a sauvé la journée de tout le monde, sauf des gens qui faisaient sécher leur linge.', h: ['jour'] },
  { id: 'grue', t: 'Des centaines d’oiseaux sont passés au-dessus de toi, tous vers le sud. Toi, tu as failli les suivre.', h: ['aube', 'soir'] },
  { id: 'enfant', t: 'Une petite fille t’a crié : « Tu vas où ? » Tu as répondu. Elle a dit : « Pourquoi ? » Tu y réfléchis encore.', h: ['jour'] },
  { id: 'etoile', t: 'Tu as suivi une étoile. C’était une lanterne. Le vieil homme qui la tenait suivait une étoile, lui aussi.', h: ['nuit'] },

  // ───── Entre deux pays
  { id: 'm_langues', monde: true, t: 'À chaque ville, on se moque de ton accent. À la quatrième, tu te moques du leur.' },
  { id: 'm_chaussures', monde: true, t: 'Vingt-sept jours. Deux paires de babouches. Une seule bonne nuit.' },
  { id: 'm_lettre', monde: true, t: 'Au caravansérail, un homme t’a donné une lettre pour « le premier voyageur honnête ». Tu l’as gardée trois jours avant d’oser l’ouvrir. Elle disait merci.' },
  { id: 'm_fumee', monde: true, t: 'Le septième jour, la caravane a fait un détour sans rien dire. De loin, on voyait la fumée d’un village. Personne n’a chanté ce soir-là.' },
  { id: 'm_neige', monde: true, t: 'De la neige, au loin, sur la montagne. Barq l’a regardée longtemps, comme on regarde un menteur.' },
];

export const moment = (h) => (h < 5 || h >= 19.6 ? 'nuit' : h < 8 ? 'aube' : h < 16.8 ? 'jour' : 'soir');

/**
 * Choisit une phrase qui colle à l'heure et à la route, en évitant celles déjà lues.
 * @param {{heure:number, terrains:Set<string>, long:boolean, monde?:boolean}} c
 * @param {string[]} lues identifiants déjà lus ; la liste repart quand tout a été lu
 */
export function choisirRecit(c, lues, hasard = Math.random) {
  const m = moment(c.heure), va = (p) => (c.monde ? !!p.monde : !p.monde && (!p.h || p.h.includes(m)) && (!p.r || p.r.some((r) => c.terrains.has(r))) && (!p.l || c.long));
  const bonnes = RECITS.filter(va); let l = bonnes.filter((p) => !lues.includes(p.id));
  if (!l.length) { for (const p of bonnes) { const i = lues.indexOf(p.id); if (i >= 0) lues.splice(i, 1); } l = bonnes; }
  // Une phrase faite pour ce terrain ou cette heure passe avant une phrase passe-partout
  const poids = l.map((p) => 1 + (p.r ? 1.6 : 0) + (p.h?.length === 1 ? 0.8 : 0)); let t = hasard() * poids.reduce((a, b) => a + b, 0);
  const p = l.find((_, i) => (t -= poids[i]) <= 0) ?? l[l.length - 1];
  lues.push(p.id); return p;
}
