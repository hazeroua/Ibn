/**
 * Mission 2 : la leçon, l'envoi, l'enquête, le duel, l'armée. Puis la balade libre.
 * `pendant` : ce qui change en ville pendant qu'on parle · `suspendre` : l'heure attend, le temps d'une course.
 * [H] Ibn Abd al-Salam, maître de droit, puis al-Abili, arrivé avec l'armée en 1347 ; [F] leurs mots et leur caractère.
 */
export const MISSION2 = {
  id: 'm2', titre: 'Trois cent mille cavaliers',
  etapes: [
    { id: 'm2_matin', type: 'aller', jours: 3, ancre: 'lecon_place', rayon: 6.5, via: 'zitouna_porte', carton: { titre: 'Trois jours plus tard', sous: 'Et la leçon a commencé sans toi.' },
      objectif: 'En retard ! Courir à la Zitouna', detail: 'Le cercle d’Ibn Abd al-Salam', note: 'Trois jours plus tard', reprise: 'maison_porte', placer: true, musique: 'medina',
      crieur: { qui: 'bousaid', textes: ['Approchez, bonnes gens ! Trois cent mille cavaliers ! TROIS CENT MILLE !', 'Toi, le petit en retard ! Ils arrivent, et toi, tu cours à l’école ?'] },
      monde: { heure: 7.7, lecon: true, barq: 'barq_attache', acteurs: { rachid: null, hamdan: { ancre: 'hamdan' }, garde: { ancre: 'garde_souk' }, bousaid: { ancre: 'conteur', geste: 'parler' }, auditeur1: { ancre: 'auditeur1', tenue: 'marchand', geste: 'peur' }, auditeur2: { ancre: 'auditeur2', tenue: 'femme' }, auditeur3: { ancre: 'auditeur3', tenue: 'porteur', geste: 'porter' }, auditeur4: { ancre: 'auditeur4', tenue: 'gamin' }, auditeur5: { ancre: 'auditeur5', tenue: 'savant' }, auditeur6: { ancre: 'auditeur6', tenue: 'femme' }, auditeur7: { ancre: 'auditeur7', tenue: 'marchand' } } } },

    { id: 'm2_lecon', type: 'lecon', objectif: 'Se glisser à sa place, sans bruit', invite: 'S’asseoir, l’air de rien', note: 'La leçon', reprise: 'zitouna_porte' },

    { id: 'm2_conteur', type: 'parler', pendant: { lecon: false, acteurs: { abd_salam: { ancre: 'abd_salam' } } }, pnj: 'bousaid', objectif: 'Écouter le conteur', invite: 'Écouter Bou Saïd', note: 'Place de la Zitouna', reprise: 'zitouna_place',
      dialogue: [
        { qui: 'bousaid', texte: 'Le sultan de Fès arrive avec trois cent mille cavaliers !', geste: 'montrer' },
        { qui: 'bousaid', texte: 'Regardez-les, là-bas, sur leurs chevaux de bois ! En voilà quatre. Il n’en manque presque plus.', geste: 'montrer' },
        { qui: 'bousaid', texte: 'Leur poussière cache le soleil ! Quand leurs chevaux boivent, la rivière s’arrête !', geste: 'parler' },
        { qui: 'auditeur1', texte: 'Trois cent mille ! Et moi qui n’ai qu’une porte !', geste: 'peur' },
        { qui: 'bousaid', texte: 'Pleurez vos maisons, bonnes gens ! Et n’oubliez pas le conteur, qui pleurera avec vous pour une pièce.', geste: 'saluer' },
      ], indices: ['peur'] },

    { id: 'm2_envoi', type: 'parler', pnj: 'abd_salam', objectif: 'Retourner voir Ibn Abd al-Salam', detail: 'Il est sorti, au fond de la place.', note: 'Place de la Zitouna', reprise: 'zitouna_place', indices: ['rumeur'],
      dialogue: [
        { qui: 'abd_salam', texte: 'Alors ?' },
        { qui: 'ibn', texte: 'Trois cent mille cavaliers, maître ! Quand leurs chevaux boivent, la rivière s’arrête !', geste: 'parler' },
        { qui: 'abd_salam', texte: 'Tu les as vus ?' },
        { qui: 'ibn', texte: 'Tout le monde le dit !' },
        { qui: 'abd_salam', texte: 'Tout le monde disait que tu savais lire.' },
        { qui: 'ibn', texte: '…', choix: [
          { texte: 'Vous n’avez pas peur, vous ?', suite: [{ qui: 'abd_salam', texte: 'Demain. Aujourd’hui, j’ai cours.' }] },
          { texte: 'Vous voulez que j’aille compter leurs crottins ?', trace: 'crottins', suite: [{ qui: 'abd_salam', texte: 'Aussi.' }] },
          { texte: 'Et si c’est vrai ?', suite: [{ qui: 'abd_salam', texte: 'Tu courras. Tu sais faire.' }] },
        ] },
        { qui: 'abd_salam', texte: 'Ta punition. Va compter.', geste: 'montrer' },
        { qui: 'ibn', texte: 'Compter quoi ?' },
        { qui: 'abd_salam', texte: 'L’eau, au Vieux Puits. Les feux, à leur bivouac. Les hommes, chez les Awlad Mhalhal.' },
        { qui: 'abd_salam', texte: 'Prends Barq. Il mord.' },
        { qui: 'ibn', texte: 'Il mord qui ?' },
        { qui: 'abd_salam', texte: 'Les retardataires.' },
        { qui: 'ibn', texte: 'Maître… vous riez, là ?' },
        { qui: 'abd_salam', texte: 'Non.' },
      ] },

    { id: 'm2_barq', type: 'monter', objectif: 'Aller chercher Barq', apres: 'Monter sur Barq', note: 'Barq, le jeune étalon', reprise: 'zitouna_place', aide: [['F', 'monter, descendre'], ['H', 'siffler Barq'], ['Maj', 'galoper']],
      premier: [{ qui: 'ibn', texte: 'Doucement, Barq. On va compter des chevaux. Toi, tu es le premier.' }] },

    { id: 'm2_porte', type: 'aller', ancre: 'bab_jedid', rayon: 11, suspendre: true, objectif: 'Sortir de Tunis par Bab Jedid', detail: 'La porte du sud. Suis l’étoile, en haut.', note: 'Bab Jedid', reprise: 'barq_attache' },

    { id: 'm2_revelation', type: 'cinematique', scene: 'revelation', note: 'Hors les murs', reprise: 'bab_jedid', reglesApres: 'monte' },

    { id: 'm2_preuves', type: 'preuves', objectif: 'Rassembler trois preuves', detail: 'Dans l’ordre que tu veux', note: 'Trois preuves', reprise: 'bab_jedid',
      aide: [['M', 'carte'], ['Tab', 'Carnet'], ['C', 'observer (maintenir)']],
      monde: { acteurs: { gardienne: { ancre: 'gardienne_puits', geste: 'puiser' }, chef: { ancre: 'chef_nomades' } } },
      preuves: [
        { id: 'eau', nom: 'L’eau, au Vieux Puits', type: 'parler', mise: 'puits', pnj: 'gardienne', indice: 'eau', invite: 'Parler à la gardienne du puits',
          dialogue: [
            { qui: 'gardienne', texte: 'Si tu viens boire, tire toi-même. Si tu viens parler, tire aussi.', geste: 'montrer' },
            { qui: 'ibn', texte: 'Je viens compter. L’armée du sultan a bu ici ?' },
            { qui: 'gardienne', texte: 'Elle a bu. Pas un merci. Il y en a un qui a craché dans le seau.' },
            { qui: 'ibn', texte: 'Combien de chevaux ?', choix: [
              { texte: 'Trois cent mille, à ce qu’on dit.', suite: [{ qui: 'gardienne', texte: 'Trois cent mille ! Mon puits serait un trou sec, et moi au fond, avec un seau.', geste: 'rire' }] },
              { texte: 'Vous les avez comptés ?', suite: [{ qui: 'gardienne', texte: 'Mes bras les ont comptés. Touche. Non, ne touche pas.' }] },
            ] },
            { qui: 'gardienne', texte: 'Quatre cents chevaux. Après, moi je n’ai plus de bras, et lui n’a plus d’eau.' },
          ], sac: { si: 'figue', sauf: 'gourde', texte: 'Et moi, qui me donne à manger ? Fais voir ce sac.' } },
        { id: 'feux', nom: 'Les feux, au bivouac abandonné', type: 'compter', lieu: 'campement_armee', total: 60, indice: 'feux', invite: 'Observer les foyers',
          textes: ['Des cercles de pierres. Un par feu.', 'Dix par feu. Le onzième a froid, et il se plaint.', 'Encore ceux-là…'],
          dialogue: [
            { qui: 'ibn', texte: 'Soixante foyers. Dix hommes par feu.', geste: 'reflechir', choix: [
              { texte: 'Six cents hommes.', suite: [{ qui: 'ibn', texte: 'Six cents. Bou Saïd va me détester.' }] },
              { texte: 'Six mille hommes.', suite: [{ qui: 'ibn', texte: 'Non… soixante fois dix. Six cents. Heureusement que le maître n’est pas là.' }] },
              { texte: 'Beaucoup d’hommes.', suite: [{ qui: 'ibn', texte: 'Rachid dirait « beaucoup ». Rachid s’arrête à dix. Moi, je trouve six cents.' }] },
            ] },
            { qui: 'ibn', texte: 'Tiens. Une babouche. Une seule. Il est parti à cloche-pied ?' },
            { qui: 'ibn', texte: 'Et ce licol, là-bas, coupé au couteau. Lui, je l’emporte. Sinon, personne ne me croira.' },
          ] },
        { id: 'hommes', nom: 'Les hommes, chez les Awlad Mhalhal', type: 'parler', mise: 'cheikh', pnj: 'chef', indice: 'hommes', invite: 'Parler au cheikh',
          dialogue: [
            { qui: 'chef', texte: 'Un garçon de la ville, sur un cheval de la campagne. Lequel des deux s’est perdu ?', geste: 'saluer' },
            { qui: 'ibn', texte: 'Je cherche des gens qui ont vu l’armée du sultan.' },
            { qui: 'chef', texte: 'Assieds-toi. Ici, on boit d’abord et on demande ensuite.', geste: 'montrer' },
            { qui: 'chef', texte: 'Ils sont passés là. Un cavalier est tombé, juste devant ma tente. Boum. Les autres ont fait le tour.' },
            { qui: 'ibn', texte: 'Personne ne s’est arrêté ?' },
            { qui: 'chef', texte: 'Personne. C’est ma mère qui l’a relevé. Il a demandé combien il nous devait. Elle l’a giflé.' },
            { qui: 'ibn', texte: '…', choix: [
              { texte: 'Elle frappe fort ?', suite: [{ qui: 'chef', texte: 'Il a retrouvé la ville tout seul.', geste: 'rire' }] },
              { texte: 'Et il a payé ?', suite: [{ qui: 'chef', texte: 'Il a laissé une pièce en partant. Elle cherche encore à qui la jeter.', geste: 'rire' }] },
            ] },
            { qui: 'chef', texte: 'Ici, si tu tombes, il y en a dix qui te relèvent, et vingt qui se moquent. Bois.' },
            { qui: 'chef', texte: 'Et tiens. La pièce de ce cavalier. Ma mère ne veut plus la voir.', geste: 'donner_objet' },
          ], donne: { objet: 'dirham', fait: 'piece_cavalier' } },
      ] },

    { id: 'm2_retour', type: 'parler', pnj: 'abd_salam', objectif: 'Rapporter les preuves à Ibn Abd al-Salam', note: 'Retour à Tunis', reprise: 'bab_jedid', monde: { acteurs: { rachid: { ancre: 'duel_rachid', geste: 'attente_ceinture' } } },
      dialogue: [
        { qui: 'abd_salam', texte: 'Combien ?' },
        { qui: 'ibn', texte: 'Pas trois cent mille ! J’ai vu le puits, j’ai compté les feux, et il y a une dame qui gifle les soldats !', geste: 'parler' },
        { qui: 'abd_salam', texte: 'Des témoins ?' },
        { qui: 'ibn', texte: 'Le puits, soixante feux, un cheikh… et sa mère.' },
        { qui: 'abd_salam', texte: 'Je garde la mère.' },
        { qui: 'abd_salam', texte: 'Va le dire au conteur. Il en est à quatre cent mille.', geste: 'montrer' },
        { qui: 'ibn', texte: 'Devant tout le monde ? Et s’ils me jettent des melons ?' },
        { qui: 'abd_salam', texte: 'Rapporte-m’en un.' },
      ] },

    { id: 'm2_convaincre', type: 'duel', idee: 'possible', objectif: 'Faire taire Bou Saïd', invite: 'Interrompre Bou Saïd', note: 'Devant la foule', reprise: 'zitouna_place' },

    { id: 'm2_tambours', type: 'aller', ancre: 'rempart_ouest', rayon: 5, via: ['rempart_carrefour', 'rempart_rue', 'rempart_escalier'], suspendre: true, son: 'tambours', musique: 'tension', objectif: 'Monter au rempart ouest', detail: 'L’escalier est au pied du mur. Des tambours, au loin…', note: 'Les tambours', reprise: 'kasbah_porte',
      monde: { heure: 17.6, acteurs: { rachid: { ancre: 'rempart_rachid' }, auditeur1: null, auditeur2: null, auditeur3: null, auditeur4: null, auditeur5: null, auditeur6: null, auditeur7: null } },
      annonce: [{ qui: 'passant', texte: 'Vous entendez ? Des tambours. À l’ouest !' }, { qui: 'abd_salam', texte: 'Khaldoun. Au rempart. Recompte.' }] },

    { id: 'm2_armee', type: 'cinematique', scene: 'armee', note_fait: 'mule', note: 'L’armée du sultan', reprise: 'rempart_ouest' },
    { id: 'm2_tente', type: 'cinematique', scene: 'tente', note: 'La tente de Tamerlan', reprise: 'zitouna_place',
      apres: { carton: { titre: 'Fin du premier chapitre', sous: 'Ce soir-là, Rachid n’est pas rentré chez lui.' } } },

    { id: 'libre', type: 'libre', jours: 1, note: 'Balade libre', reprise: 'zitouna_place', placer: true, titre: 'Balade libre',
      monde: { heure: 9, barq: 'barq_attache', acteurs: { rachid: { ancre: 'rempart_rachid' }, gardienne: { ancre: 'gardienne_puits', geste: 'puiser' }, chef: { ancre: 'chef_nomades' }, bousaid: { ancre: 'conteur', geste: 'parler' }, abd_salam: { ancre: 'abd_salam' }, soldat1: { ancre: 'soldat1' }, soldat2: { ancre: 'soldat2', geste: 'parler' }, soldat3: { ancre: 'soldat3' }, hamdan: { ancre: 'hamdan' }, garde: { ancre: 'garde_souk' } } } },
  ],
};
