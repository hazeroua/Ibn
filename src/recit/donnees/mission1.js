/**
 * Prologue et mission 1. Chaque étape est une donnée ; les types sont joués par etapes.js.
 * `trace` : ce que la rue retiendra de ce choix (condition `fait` des répliques).
 * `monde` décrit ce qui change dans le décor à partir de cette étape (cumulé lors d'une reprise).
 * `reprise` : où replacer le joueur si l'on recharge ici.
 */
export const MISSION1 = {
  id: 'm1', titre: 'Les toits de Tunis',
  etapes: [
    { id: 'm1_prologue', type: 'cinematique', scene: 'prologue', note: 'Damas, hiver 1401', reprise: 'maison_terrasse',
      monde: { barq: false, heure: 16, acteurs: { rachid: { ancre: 'terrasse_rachid' }, hamdan: { ancre: 'hamdan' }, garde: { ancre: 'garde_souk' } } } },

    { id: 'm1_terrasse', type: 'parler', mise: 'terrasse', pnj: 'rachid', objectif: 'Parler à Rachid', note: 'La terrasse familiale', reprise: 'maison_terrasse', musique: 'medina',
      aide: [['Z Q S D', 'marcher'], ['Souris', 'regarder'], ['E', 'parler']],
      dialogue: [
        { qui: 'rachid', texte: 'Le vieux Hamdan a reçu des figues de Djerba. Tu viens, ou tu lis ?', geste: 'montrer',
          choix: [
            { texte: 'Je viens.', suite: [{ qui: 'rachid', texte: 'Voilà. Quatre ans que je t’éduque, ça commence à payer.', geste: 'rire' }] },
            { texte: 'Je lis.', trace: 'lecture', suite: [{ qui: 'rachid', texte: 'Tu tiens ton livre à l’envers.' }, { qui: 'ibn', texte: '… C’est un exercice.' }] },
            { texte: 'On paie, cette fois ?', trace: 'courant', suite: [{ qui: 'rachid', texte: 'Bien sûr. Je paie en courant.', geste: 'rire' }] },
          ] },
        { qui: 'rachid', texte: 'Je parle, tu prends, on court. Et ne réfléchis pas au milieu.' },
      ], sac: { si: 'pain', texte: 'Attends. Il y a quoi, dans ton sac ?' } },

    { id: 'm1_suivre', type: 'suivre', pnj: 'rachid', chemin: ['maison_descente', 'maison_porte', 'rue_maison', 'souk_entree', 'souk_centre', 'etal_rachid'], rayon: 9,
      objectif: 'Suivre Rachid jusqu’au souk', note: 'Vers le souk', reprise: 'maison_terrasse', aide: [['Maj', 'courir'], ['Espace', 'sauter'], ['I', 'ouvrir le sac']],
      bavardages: [
        { qui: 'rachid', texte: 'Hamdan compte ses figues le soir. Mais il compte mal.' },
        { qui: 'ibn', texte: 'Et son garde ?' },
        { qui: 'rachid', texte: 'Lui ne compte pas. Lui court.' },
      ],
      attendre: ['Tu lis en marchant, ou quoi ?', 'Par ici, savant !', 'Les figues n’attendent pas !'] },

    { id: 'm1_distraction', type: 'dialogue', mise: 'etal', camera: 'hamdan', note: 'L’étal de Hamdan', reprise: 'etal_figues', monde: { acteurs: { rachid: { ancre: 'etal_rachid' } } },
      dialogue: [
        { qui: 'rachid', texte: 'Maître Hamdan ! Ma mère demande si tes melons sont aussi vieux que l’an dernier.', geste: 'saluer' },
        { qui: 'hamdan', texte: 'Vieux ? VIEUX ? Ces melons ont été cueillis ce matin par ma propre fille !', geste: 'parler' },
        { qui: 'rachid', texte: 'Celui-là a de la barbe, maître Hamdan.', geste: 'montrer' },
        { qui: 'hamdan', texte: 'Où ça, de la barbe ? Montre-moi ça !' },
      ] },

    { id: 'm1_figues', type: 'prendre', ancre: 'etal_figues', invite: 'Prendre les figues', geste: 'prendre', indice: 'figues', distrait: 'hamdan',
      objectif: 'Prendre les figues pendant que Hamdan a le dos tourné', note: 'L’étal de Hamdan', reprise: 'etal_figues' },

    { id: 'm1_cri', type: 'dialogue', mise: 'etal', camera: 'hamdan', note: 'L’étal de Hamdan', reprise: 'etal_figues', son: 'foule',
      dialogue: [
        { qui: 'hamdan', texte: 'Je le savais ! On m’avait prévenu ! Fils de juristes, et VOLEURS !', geste: 'montrer' },
        { qui: 'rachid', texte: 'Prévenu ? Par qui ? … Les toits ! Cours !', geste: 'montrer' },
      ] },

    { id: 'm1_poursuite', type: 'poursuite', guide: 'rachid', poursuivants: ['hamdan', 'garde'], parcours: 'parcours', musique: 'toits',
      objectif: 'Suivre Rachid par les toits', note: 'La poursuite', reprise: 'escalier_toits', aide: [['Maj', 'courir'], ['Espace', 'sauter']],
      piques: {
        attrape: ['Il t’a eu ! Dis-lui que c’est pour tes études !', 'Tu cours comme tu récites : trop lentement.', 'Le garde a deux genoux de bois et il te rattrape ?'],
        tombe: ['Le toit, c’était l’autre côté !', 'En bas, c’est la rue. Nous, c’est en haut.', 'Tu réfléchis au milieu du saut. Je le vois d’ici.', 'Même Hamdan a ri. Et Hamdan ne rit pas.'],
      },
      encouragements: ['Saute, ne calcule pas !', 'La planche tient ! Presque toujours !', 'Attention au linge de Lalla Mannoubia !', 'Qui nous a vendus ? Je veux un nom !', 'Encore un, et il abandonne !'],
      abandon: { qui: 'hamdan', texte: 'Je connais ton père, petit juge ! Je connais ton PÈRE !' } },

    { id: 'm1_serment', type: 'cinematique', scene: 'serment', note: 'Le toit du serment', reprise: 'toit_serment', monde: { heure: 18.35, acteurs: { hamdan: null, garde: null, rachid: { ancre: 'toit_rachid' } } } },
  ],
};
