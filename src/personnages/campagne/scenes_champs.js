// Les petites scènes de la campagne. Gens et mots inventés [F], travaux et gestes vraisemblables [P].
import { MODELES as M } from '../ville/habitants.js';

const PI = Math.PI, O = -PI / 2, E = PI / 2, N = PI, JOUR = [6, 19];
/** Rive du lac à cette latitude : on avance vers l'est jusqu'à avoir les pieds dans l'eau. */
const riveDuLac = (H, z) => { let x = 380; while (x < 520 && H(x, z) > 0.28) x += 0.5; return x; };

/** Chacun reste à sa place ; `accueil` : ce qu'on dit au joueur qui s'arrête. */
export const SCENES_CHAMPS = [
  {
    id: 'moisson', nom: 'Les moissonneurs et celui qui surveille l’ombre', lieu: [-96, 392], heures: JOUR, pente: true, portee: 150,
    acteurs: { a: { habit: M.ouvrier, en: [0, 0], angle: O, tient: 'faucher', voix: 'Un moissonneur' }, b: { habit: M.ouvrier2, en: [0.4, 2.2], angle: O, tient: 'faucher', voix: 'Un moissonneur' }, c: { habit: M.ouvrier, en: [0.1, 4.4], angle: O, tient: 'faucher', voix: 'Un moissonneur' }, glaneuse: { habit: 12, en: [3.6, 1.6], angle: O, tient: 'porter', voix: 'La glaneuse' }, chef: { habit: M.vieux, en: [7.4, 5.6], angle: -2, assis: true, tient: 'somnoler', voix: 'L’oncle' } },
    decor: [['foin', 5.2, -0.6, { k: 0.45, h: 0.7 }], ['foin', 6.3, 0.9, { k: 0.42, h: 0.65 }], ['foin', 4.9, 3.4, { k: 0.5, h: 0.72 }], ['foin', 7.3, 2.6, { k: 0.4, h: 0.6 }], ['brins', 2.4, 1.8, { k: 2.4, n: 160, l: 0.22, couleur: 0xa08a4a }], ['cruche_haute', 8, 5, {}], ['natte', 7.4, 5.6, { l: 1.6, p: 1.1 }], ['pain', 7.9, 6.1, {}], ...Array.from({ length: 46 }, (_, i) => ['touffe', -1.2 - (i % 8) * 0.62 - 0.2 * Math.sin(i * 7), -1.4 + Math.floor(i / 8) * 1.3 + 0.4 * Math.sin(i * 3), { k: 0.24, h: 0.85, n: 34, couleur: 0xa8904c }])],
    accueil: [['chef', 'montrer', 'Je garde l’ombre. Si je me lève, elle part.', 'Pas dans le blé, ton cheval ! Enfin… une bouchée.']],
  },
  {
    id: 'puits', nom: 'Les femmes au Vieux Puits', lieu: [-420, 647], heures: [6, 11.8, 15.6, 19.2], portee: 150,
    acteurs: { tireuse: { habit: 8, en: [-1.7, 1.6], angle: 2.3, tient: 'puiser', voix: 'Une paysanne' }, bavarde: { habit: 10, en: [-3, 2.8], angle: 2.1, voix: 'Sa cousine' }, petite: { habit: M.fillette, en: [-3.9, 1.2], angle: 1.6, voix: 'La petite' } },
    decor: [['cruche_haute', -2.6, 1.9, { y: 0.08 }], ['cruche_haute', -3.2, 1.7, { y: 0.08 }], ['seau', -2.2, 2.7, { plein: 'eau', y: 0.08 }]],
    accueil: [['bavarde', 'saluer', 'Bois, mais raconte : que dit-on en ville ?', 'Fais boire la bête d’abord. Elle, elle dit merci.']],
    actes: [
      { pas: [[0, 'bavarde', 'face', 'tireuse'], [0.4, 'bavarde', 'fait', 'parler'], [0.8, 'bavarde', 'dit', 'Il m’a dit que j’étais belle comme la lune.'], [5, 'tireuse', 'dit', 'Et toi ?'], [7, 'bavarde', 'dit', 'Je lui ai dit : la lune ne fait pas la vaisselle.'], [9.4, 'tireuse', 'tient', null], [9.6, 'tireuse', 'fait', 'rire'], [22, 'tireuse', 'fait', 'rire'], [25, 'tireuse', 'tient', 'puiser']] },
    ],
  },
  {
    id: 'filet', nom: 'Les pêcheurs et leur filet', lieu: (H) => [riveDuLac(H, 84) - 1, 84], heures: [5.4, 11.6, 15, 19.4], pente: true, portee: 170,
    acteurs: { a: { habit: M.ouvrier, en: [-1.4, -2.2], angle: E, tient: 'tirer', voix: 'Un pêcheur' }, b: { habit: M.ouvrier2, en: [-3, -2.3], angle: E, tient: 'tirer', voix: 'Un pêcheur' }, c: { habit: 4, en: [-1.3, 2.2], angle: E, tient: 'tirer', voix: 'Un pêcheur' }, d: { habit: M.grand, en: [-2.9, 2.4], angle: E, tient: 'tirer', voix: 'Le mousse' }, patron: { habit: 5, en: [-0.6, 0], angle: E, voix: 'Le patron' } },
    decor: [['couffin', -4.6, 0.4, {}], ['couffin', -5.2, -0.4, { couche: true }], ['corde_lovee', -4.4, -1.4, {}], ['poisson', -4.6, 0.4, { y: 0.22, rz: 1.4 }]],
    objets: [['filet', 5.4, 0, 0.02]],
    accueil: [['patron', 'montrer', 'Reste, on va sortir un poisson grand comme toi !', 'Un cheval ! Attelez-le au filet ! Je plaisante. À moitié.']],
  },
  {
    id: 'halte', nom: 'La halte des trois voyageurs', lieu: [349, 449], heures: [7, 20], pente: true, portee: 150,
    acteurs: { gros: { habit: 6, en: [0, -1], angle: 0, assis: true, voix: 'Le gros mangeur' }, sec: { habit: 1, en: [-0.95, 0.5], angle: 2.1, assis: true, voix: 'Le maigre' }, vieux: { habit: M.vieux, en: [0.95, 0.5], angle: -2.1, assis: true, voix: 'Le vieux' } },
    decor: [['natte', 0, 0, { l: 1.4, p: 1.1 }], ['pain', 0.1, 0.05, { y: 0.02, entame: true }], ['ecuelle', -0.25, -0.1, { plein: 'olives', y: 0.02 }], ['fruits', 0.3, -0.2, { quoi: 'grenade', n: 3, y: 0.02 }], ['cruche_haute', 0.6, -0.8, {}], ['ballot', -1.9, -0.6, {}], ['sac', -1.8, 0.2, { couche: true }]],
    accueil: [['vieux', 'saluer', 'Assieds-toi vite, il reste du pain. Regarde-le : dépêche-toi.', 'Descends manger. Le cheval ? Il a de l’herbe, lui.']],
    actes: [
      { pas: [[0, 'gros', 'fait', 'prendre'], [2, 'sec', 'fait', 'parler'], [2.4, 'sec', 'dit', 'On partage en trois. En trois parts égales.'], [6, 'gros', 'fait', 'prendre'], [7, 'vieux', 'dit', 'Lui, il compte jusqu’à deux.'], [9, 'sec', 'fait', 'rire'], [10, 'gros', 'fait', 'prier_non'], [10.6, 'gros', 'dit', 'Je goûte pour vous. Et si c’était mauvais ?'], [14, 'vieux', 'fait', 'prendre'], [16, 'gros', 'dit', 'C’est bon. Très dangereux, mais bon.'], [18, 'sec', 'fait', 'rire'], [18.4, 'vieux', 'fait', 'rire'], [24, 'gros', 'fait', 'prendre'], [30, 'vieux', 'fait', 'parler'], [36, 'sec', 'fait', 'reflechir']] },
    ],
  },
  {
    // Deux coussins restent vides : ceux de l'invité. L'hospitalité est [P], les gens et leurs mots [F]. Personne n'est assis aux heures de prière.
    id: 'veillee', nom: 'Le feu des nomades et les coussins vides', lieu: [640, 944], heures: [9, 12, 13.6, 17.2, 19.8, 23.6], pente: true, portee: 170, rayon: 6.5, rentre: [0, -13],
    acteurs: {
      ancien: { habit: M.vieux, en: [-3.1, 0], angle: E, assis: true, voix: 'L’ancien' }, mere: { habit: 10, en: [3.1, -0.1], angle: O, assis: true, voix: 'Sa fille' },
      petit: { habit: M.enfant, en: [1.9, 2.2], angle: -2.43, assis: true, voix: 'Le petit' }, petite: { habit: M.fillette, en: [2.7, 1.4], angle: -2.05, assis: true, voix: 'La petite' }, guet: { habit: 18, en: [2.1, -2.7], angle: -0.66, tient: 'baton', voix: 'Celui qui garde' },
    },
    decor: [['marmite', 1.7, -0.7, {}], ['buches', -1.5, -2, { n: 9, a: 0.4 }], ['ecuelle', 2.5, -0.5, { plein: 'olives' }], ['ecuelle', -2.5, 0.5, {}], ['pain', -2.6, -0.4, { entame: true }], ['cruche_haute', 3.2, -1, {}], ['couffin', 3.7, 1.4, {}]],
    accueil: [['ancien', 'saluer', 'Ces deux coussins sont à toi. Ton nom, tu le diras plus tard.', 'Descends ! La fumée ne mord pas. Et ton cheval est invité aussi.']],
    actes: [
      { heures: [19.8, 23.6], pas: [[0, 'ancien', 'fait', 'parler'], [0.4, 'ancien', 'dit', 'Cette nuit-là, le lion était grand comme une tente.'], [0.6, 'petit', 'face', 'ancien'], [5, 'petit', 'dit', 'Hier, il était grand comme un chameau.'], [9, 'ancien', 'fait', 'montrer'], [9.4, 'ancien', 'dit', 'Il a mangé, depuis.'], [10.6, 'petite', 'fait', 'rire'], [11, 'mere', 'fait', 'rire'], [14, 'mere', 'dit', 'Demandez-lui qui courait devant.'], [14.4, 'petite', 'face', 'ancien'], [18, 'ancien', 'fait', 'prier_non'], [18.4, 'ancien', 'dit', 'Je ne courais pas. Je lui montrais le chemin.'], [20, 'guet', 'fait', 'rire'], [21, 'petit', 'fait', 'rire'], [27, 'petit', 'face', -2.43], [27, 'petite', 'face', -2.05]] },
      { heures: [19.8, 23.6], pas: [[0, 'petite', 'fait', 'montrer'], [0.4, 'petite', 'dit', 'Pourquoi on laisse toujours ces deux coussins ?'], [5, 'ancien', 'fait', 'parler'], [5.4, 'ancien', 'dit', 'Pour ceux qui ne sont pas encore arrivés.'], [10, 'petit', 'dit', 'Et s’ils n’arrivent pas ?'], [13, 'guet', 'face', 0], [14, 'mere', 'fait', 'prendre'], [14.6, 'mere', 'dit', 'On laisse le feu. Ils arrivent.'], [19, 'guet', 'face', -0.66], [22, 'ancien', 'fait', 'reflechir']] },
      { heures: [9, 17.2], pas: [[0, 'mere', 'fait', 'prendre'], [1, 'mere', 'dit', 'Quand le lait tourne, c’est que quelqu’un a menti.'], [5.4, 'petit', 'fait', 'peur'], [6, 'petit', 'dit', 'Il a tourné.'], [9, 'ancien', 'dit', 'C’est la chaleur.'], [11, 'mere', 'face', 'ancien'], [12, 'mere', 'fait', 'prier_non'], [12.4, 'mere', 'dit', 'C’est ton lion.'], [14, 'petite', 'fait', 'rire'], [14.6, 'guet', 'fait', 'rire'], [20, 'mere', 'face', O]] },
      { heures: [9, 17.2], pas: [[0, 'petit', 'face', 'ancien'], [0.4, 'petit', 'dit', 'C’est loin, la mer ?'], [4, 'ancien', 'fait', 'montrer'], [4.4, 'ancien', 'dit', 'Deux jours. Un pour y aller, un pour en revenir déçu.'], [9, 'petite', 'dit', 'Moi, je l’ai vue. Elle bouge tout le temps.'], [13, 'ancien', 'dit', 'Voilà. Et après, on dit que c’est nous.'], [15, 'mere', 'fait', 'rire'], [22, 'petit', 'face', -2.43]] },
    ],
  },
];
