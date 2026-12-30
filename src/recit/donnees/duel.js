/**
 * Le duel devant la foule [F]. Trois manches : Bou Saïd ment, on lui sort ce qu'on a vu.
 * `juste` : la bonne preuve · `rate` : ce que Bou Saïd fait des mauvaises · `foule` : la foule bascule · `souffle` : Rachid aide.
 */
export const PREUVES = {
  eau: 'Le Vieux Puits abreuve quatre cents chevaux. Après, il est vide.',
  feux: 'J’ai compté leurs feux. Soixante. Dix hommes par feu.',
  hommes: 'Un des leurs est tombé de cheval. Personne ne s’est arrêté.',
};

/** L'objet qui dit la même chose que la preuve. La pièce ne compte que si c'est celle du cavalier. */
export const OBJETS_PREUVES = { gourde: 'eau', cendre: 'feux', de: 'feux', licol: 'hommes', dirham: 'hommes' };
/** Ce que Bou Saïd fait d'un objet qui ne prouve rien. */
export const RIEN = {
  pain: 'Il nous propose à manger ! Voilà enfin un bon argument.', sardine: 'Une sardine ! Mes amis, la mer elle-même vient me contredire !', figue: 'Une figue ! Mange, petit. Ça occupe la bouche.',
  dirham: 'Il me paie ! Continue, c’est la meilleure critique qu’on m’ait faite.', cle: 'Une clé ? Alors rentre chez toi, tu as de quoi ouvrir.', lanterne: 'Une lanterne ! Il me cherche en plein jour !',
  autre: 'C’est très joli. Et ça prouve que tu as un sac.',
};

export const DUEL = {
  entree: [
    { qui: 'bousaid', texte: 'Quatre cent mille, bonnes gens ! Il en est arrivé cent mille pendant la sieste !', geste: 'parler' },
    { qui: 'ibn', texte: 'Bou Saïd ! Tu les as vus ?' },
    { qui: 'bousaid', texte: 'Tiens, le petit savant. Approche, qu’on rigole.', geste: 'rire' },
    { qui: 'rachid', texte: 'Vas-y. Je suis juste derrière toi. Enfin, un peu plus loin.' },
  ],
  manches: [
    { juste: 'eau', mensonge: 'Leurs chevaux ont si soif qu’ils ont bu une rivière ! Hier, c’était une rivière. Ce matin, c’est un chemin !',
      souffle: ['Psst. Ça mouille.', 'LE PUITS ! Le PUITS, savant !'],
      rate: { feux: 'Des feux ? Je te parle de soif, il me répond qu’il a chaud !', hommes: 'Il est tombé ? Évidemment : il avait trop bu !' },
      foule: [{ qui: 'auditeur2', texte: 'Le puits de Mbarka ? C’est ma cousine ! Elle s’en serait plainte pendant un an !', geste: 'montrer' }, { qui: 'bousaid', texte: '… Ils boivent chacun leur tour.' }] },
    { juste: 'feux', mensonge: 'Et la nuit, malheureux, la nuit ! Cinq cent mille hommes couchés dans la plaine ! On y voit comme à midi !',
      souffle: ['Psst. Ça brûle.', 'Les feux ! Tu m’as cassé les oreilles avec tes FEUX !'],
      rate: { eau: 'De l’eau ? La nuit ? Ta mère sait que tu bois avant de dormir ?', hommes: 'Personne ne s’est arrêté ? Mais il faisait noir, petit !' },
      foule: [{ qui: 'auditeur4', texte: 'Soixante fois dix… six cents. SIX CENTS !', geste: 'rire' }, { qui: 'auditeur1', texte: 'J’ai vendu ma mule pour six cents bonshommes ?', geste: 'peur' }] },
    { juste: 'hommes', mensonge: 'Six cents, peut-être… mais des LIONS ! Un million de lions ! Tous frères ! Prêts à mourir l’un pour l’autre !',
      souffle: ['Psst. Le cheikh. Celui dont la mère gifle les gens.', 'Le type TOMBÉ DE CHEVAL ! Des frères, tu parles !'],
      rate: { eau: 'Un lion, ça boit très peu ! Tout le monde sait ça !', feux: 'Un lion n’a pas besoin de feu ! Il a une crinière !' },
      foule: [{ qui: 'auditeur3', texte: 'Des frères, ça ? Même mon beau-frère se serait arrêté !', geste: 'rire' }, { qui: 'auditeur2', texte: 'Et moi qui ai enterré mes casseroles !', geste: 'rire' }] },
  ],
  /** La foule, quand on se trompe. */
  rires: [
    { qui: 'auditeur2', texte: 'Ha ! Ha ! Il l’a eu, le petit !' },
    { qui: 'auditeur4', texte: 'Il est tout rouge ! Regardez-le !' },
    { qui: 'auditeur3', texte: 'Encore ! C’est mieux que le mariage de ma sœur !' },
  ],
  /** Après un éclat de rire, il en rajoute avant de laisser réessayer. */
  relances: ['Alors ? On t’écoute, petit savant !', 'Plus fort ! Ma tante est sourde, et elle s’ennuie !', 'Encore une ! Il va finir par en trouver une bonne !'],
  sortie: [
    { qui: 'bousaid', texte: '… Bon. Disons qu’ils sont beaucoup.' },
    { qui: 'auditeur2', texte: 'Alors on fait quoi, nous ?' },
    { qui: 'ibn', texte: 'Avant de courir, demandez-vous si c’est possible.', geste: 'parler' },
    { qui: 'auditeur1', texte: 'Range les matelas, Khadija ! On reste !', geste: 'montrer' },
    { qui: 'bousaid', texte: 'Tu m’as cassé mon histoire, petit. Elle marchait bien.' },
    { qui: 'rachid', texte: 'Mets-moi dans la prochaine. Avec un sabre.', geste: 'rire' },
  ],
};
