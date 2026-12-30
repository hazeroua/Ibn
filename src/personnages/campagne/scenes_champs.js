// Les petites scènes de la campagne. Gens et mots inventés [F], travaux et gestes vraisemblables [P].
import { MODELES as M } from '../ville/habitants.js';

const PI = Math.PI, O = -PI / 2, E = PI / 2, N = PI, JOUR = [6, 19];
/** Rive du lac à cette latitude : on avance vers l'est jusqu'à avoir les pieds dans l'eau. */
export const riveDuLac = (H, z) => { let x = 380; while (x < 520 && H(x, z) > 0.28) x += 0.5; return x; };

/** `accueil` : première rencontre · `revoir` : ce qu'on lui dit quand il revient un autre jour, dans l'ordre · `attarde` : s'il était resté un moment. */
export const SCENES_CHAMPS = [
  {
    id: 'moisson', nom: 'Les moissonneurs et celui qui surveille l’ombre', lieu: [-96, 392], heures: JOUR, pente: true, portee: 150,
    acteurs: { a: { habit: M.ouvrier, en: [0, 0], angle: O, tient: 'faucher', voix: 'Un moissonneur' }, b: { habit: M.ouvrier2, en: [0.4, 2.2], angle: O, tient: 'faucher', voix: 'Un moissonneur' }, c: { habit: M.ouvrier, en: [0.1, 4.4], angle: O, tient: 'faucher', voix: 'Un moissonneur' }, glaneuse: { habit: 12, en: [3.6, 1.6], angle: O, tient: 'porter', voix: 'La glaneuse' }, chef: { habit: M.vieux, en: [7.4, 5.6], angle: -2, assis: true, tient: 'somnoler', voix: 'L’oncle' } },
    decor: [['foin', 5.2, -0.6, { k: 0.45, h: 0.7 }], ['foin', 6.3, 0.9, { k: 0.42, h: 0.65 }], ['foin', 4.9, 3.4, { k: 0.5, h: 0.72 }], ['foin', 7.3, 2.6, { k: 0.4, h: 0.6 }], ['brins', 2.4, 1.8, { k: 2.4, n: 160, l: 0.22, couleur: 0xa08a4a }], ['cruche_haute', 8, 5, {}], ['natte', 7.4, 5.6, { l: 1.6, p: 1.1 }], ['pain', 7.9, 6.1, {}], ...Array.from({ length: 46 }, (_, i) => ['touffe', -1.2 - (i % 8) * 0.62 - 0.2 * Math.sin(i * 7), -1.4 + Math.floor(i / 8) * 1.3 + 0.4 * Math.sin(i * 3), { k: 0.24, h: 0.85, n: 34, couleur: 0xa8904c }])],
    accueil: [['chef', 'montrer', 'Je garde l’ombre. Si je me lève, elle part.', 'Pas dans le blé, ton cheval ! Enfin… une bouchée.']],
    revoir: [['chef', 'montrer', 'Toi, je te connais. Assieds-toi : à deux, on garde mieux l’ombre.', 'Encore ce cheval ! Il a dit aux autres que mon blé était bon ?'], ['glaneuse', 'saluer', 'Te revoilà ! L’oncle a parlé de toi. En dormant.']],
    actes: [
      { pas: [[0, 'a', 'tient', 'faucher'], [8, 'b', 'dit', 'Et l’oncle, il fauche quand ?'], [10, 'b', 'tient', null], [10.2, 'b', 'face', 'chef'], [10.6, 'b', 'fait', 'montrer'], [13, 'c', 'tient', null], [13.2, 'c', 'fait', 'rire'], [14, 'glaneuse', 'va', 6.2, 4.6, 0.9], [18, 'glaneuse', 'face', 'chef'], [18.4, 'glaneuse', 'tient', null], [18.8, 'glaneuse', 'fait', 'prendre'], [19.8, 'chef', 'tient', null], [19.8, 'chef', 'fait', 'peur'], [20.2, 'chef', 'dit', 'Je comptais les gerbes !'], [22.6, 'glaneuse', 'dit', 'Et il y en a combien ?'], [24.8, 'chef', 'fait', 'reflechir'], [27, 'chef', 'dit', 'J’en étais à… c’est malin, je recommence.'], [29, 'a', 'fait', 'rire'], [29.4, 'b', 'fait', 'rire'], [31, 'b', 'face', O], [32, 'b', 'tient', 'faucher'], [32, 'c', 'tient', 'faucher'], [34, 'chef', 'tient', 'somnoler'], [34, 'glaneuse', 'tient', 'porter'], [35, 'glaneuse', 'va', 3.6, 1.6, 0.9], [40, 'glaneuse', 'face', O]] },
    ],
  },
  {
    id: 'puits', nom: 'Les femmes au Vieux Puits', lieu: [-420, 647], heures: [6, 11.8, 15.6, 19.2], portee: 150,
    acteurs: { tireuse: { habit: 8, en: [-1.7, 1.6], angle: 2.3, tient: 'puiser', voix: 'Une paysanne' }, bavarde: { habit: 10, en: [-3, 2.8], angle: 2.1, voix: 'Sa cousine' }, petite: { habit: M.fillette, en: [-3.9, 1.2], angle: 1.6, voix: 'La petite' } },
    decor: [['cruche_haute', -2.6, 1.9, { y: 0.08 }], ['cruche_haute', -3.2, 1.7, { y: 0.08 }], ['seau', -2.2, 2.7, { plein: 'eau', y: 0.08 }]],
    objets: { cruche: { fait: 'cruche_haute', en: [-3.6, 2], y: 0.08 } },
    accueil: [['bavarde', 'saluer', 'Bois, mais raconte : que dit-on en ville ?', 'Fais boire la bête d’abord. Elle, elle dit merci.']],
    revoir: [['bavarde', 'saluer', 'Te revoilà ! On a raconté ta visite à tout le village. On l’a un peu arrangée.', 'Ton cheval nous a manqué. Toi aussi, un peu.'], ['petite', 'montrer', 'C’est lui ! C’est celui de l’histoire !']],
    actes: [
      { pas: [[0, 'bavarde', 'face', 'tireuse'], [0.4, 'bavarde', 'fait', 'parler'], [0.8, 'bavarde', 'dit', 'Il m’a dit que j’étais belle comme la lune.'], [5, 'tireuse', 'dit', 'Et toi ?'], [7, 'bavarde', 'dit', 'Je lui ai dit : la lune ne fait pas la vaisselle.'], [9.4, 'tireuse', 'tient', null], [9.6, 'tireuse', 'fait', 'rire'], [10, 'petite', 'va', -3.7, 1.6, 0.7], [12, 'petite', 'face', 'cruche'], [12.4, 'petite', 'fait', 'prendre'], [13.6, 'cruche', 'suit', 'petite', 0, 1.24, 0], [13.6, 'petite', 'tient', 'porter_tete'], [15, 'petite', 'dit', 'Regardez ! Sans les mains !'], [16, 'petite', 'va', -4.6, 3, 0.7], [18, 'petite', 'tient', null], [18.4, 'cruche', 'glisse', -4.2, 0.08, 3.4, 0.5, 0.2], [18.6, 'petite', 'fait', 'peur'], [19.4, 'bavarde', 'dit', 'Avec les mains, ma fille. Avec les mains.'], [20, 'bavarde', 'fait', 'prier_non'], [22, 'tireuse', 'fait', 'rire'], [25, 'tireuse', 'tient', 'puiser'], [26, 'petite', 'fait', 'prendre'], [27, 'cruche', 'pose', -3.6, 0.08, 2], [28, 'petite', 'va', -3.9, 1.2, 0.8]] },
    ],
  },
  {
    id: 'filet', nom: 'Les pêcheurs et la grosse prise', lieu: (H) => [riveDuLac(H, 84) - 1, 84], heures: [5.4, 11.6, 15, 19.4], pente: true, portee: 170,
    acteurs: { a: { habit: M.ouvrier, en: [-1.4, -2.2], angle: E, tient: 'tirer', voix: 'Un pêcheur' }, b: { habit: M.ouvrier2, en: [-3, -2.3], angle: E, tient: 'tirer', voix: 'Un pêcheur' }, c: { habit: 4, en: [-1.3, 2.2], angle: E, tient: 'tirer', voix: 'Un pêcheur' }, d: { habit: M.grand, en: [-2.9, 2.4], angle: E, tient: 'tirer', voix: 'Le mousse' }, patron: { habit: 5, en: [-0.6, 0], angle: E, voix: 'Le patron' } },
    decor: [['couffin', -4.6, 0.4, {}], ['couffin', -5.2, -0.4, { couche: true }], ['corde_lovee', -4.4, -1.4, {}], ['poisson', -4.6, 0.4, { y: 0.22, rz: 1.4 }]],
    objets: { filet: { fait: 'filet', en: [5.4, 0], y: 0.02 }, prise: { fait: 'babouche_mouillee', cache: true } },
    accueil: [['patron', 'montrer', 'Reste, on va sortir un poisson grand comme toi !', 'Un cheval ! Attelez-le au filet ! Je plaisante. À moitié.']],
    revoir: [['patron', 'saluer', 'Depuis toi, on n’a sorti que des babouches. Va-t’en ! Non, reste !', 'Le cheval est revenu ! Cette fois, je l’attelle.'], ['d', 'saluer', 'On t’avait gardé un poisson. Enfin… le chat l’a gardé.']],
    actes: [
      { pas: [[0, 'patron', 'dit', 'Ho… hisse ! Ho… hisse !'], [0.4, 'filet', 'glisse', 1.9, 0.02, 0, 20, 0], [2, 'patron', 'fait', 'applaudir'], [7, 'd', 'dit', 'Il est lourd ! C’est un gros !'], [10, 'patron', 'dit', 'Je le sens ! C’est un monstre !'], [10.4, 'patron', 'fait', 'montrer'], [20, 'a', 'tient', null], [20, 'b', 'tient', null], [20.2, 'c', 'tient', null], [20.4, 'd', 'tient', null], [20.6, 'patron', 'va', 0.4, 0, 0.9], [21, 'a', 'va', -0.4, -1.5, 1], [21.4, 'd', 'va', -0.6, 1.4, 1.2], [22.4, 'patron', 'fait', 'prendre'], [23.4, 'prise', 'suit', 'patron', -0.1, 1.12, 0.32], [23.4, 'prise', 'montre', true], [24, 'patron', 'fait', 'reflechir'], [25, 'a', 'dit', 'C’est… une babouche.'], [27, 'd', 'dit', 'Et ici, il y a la deuxième !'], [28.4, 'c', 'fait', 'rire'], [28.6, 'b', 'fait', 'rire'], [29, 'd', 'fait', 'rire'], [30, 'patron', 'dit', 'Bon. Au moins, elles sont à ma taille.'], [31, 'patron', 'fait', 'saluer'], [34, 'prise', 'montre', false], [35, 'filet', 'glisse', 5.4, 0.02, 0, 9, 0], [36, 'a', 'va', -1.4, -2.2, 1], [36, 'd', 'va', -2.9, 2.4, 1], [36, 'patron', 'va', -0.6, 0, 0.9], [40, 'a', 'face', E], [40, 'd', 'face', E], [40, 'patron', 'face', E], [44, 'a', 'tient', 'tirer'], [44, 'b', 'tient', 'tirer'], [44, 'c', 'tient', 'tirer'], [44, 'd', 'tient', 'tirer']] },
    ],
  },
  {
    id: 'muret', nom: 'Les chèvres sur le mur', lieu: [-346, 304], heures: JOUR, pente: true, portee: 150,
    acteurs: { petit: { habit: M.enfant, en: [0.6, -2.4], angle: 0, voix: 'Le petit chevrier' }, grand: { habit: M.grand, en: [-3.4, -3.2], angle: 0.8, tient: 'baton', voix: 'Son frère' } },
    betes: { blanche: { fait: 'creerChevre', o: { graine: 2, couleur: '#c0b397' }, en: [0.4, 0], a: E, broute: false }, brune: { fait: 'creerChevre', o: { graine: 3 }, en: [2.6, 0], a: O }, noire: { fait: 'creerChevre', o: { graine: 1 }, en: [-2.6, -1.4], a: 0.5, broute: true } },
    accueil: [['petit', 'montrer', 'Elle est montée toute seule. Elle descendra toute seule. L’an prochain.']],
    revoir: [['petit', 'montrer', 'Elle est descendue ! Et elle est remontée. Tu as raté les deux.'], ['grand', 'saluer', 'Il t’attendait. Il croit que c’est toi qui la fais descendre.']],
    actes: [
      { pas: [[0, 'petit', 'face', 'blanche'], [0.6, 'petit', 'fait', 'prier_non'], [1, 'petit', 'dit', 'Descends. S’il te plaît. Descends.'], [4, 'blanche', 'va', 1.4, 0, 0.35], [7, 'petit', 'fait', 'chasser'], [9, 'grand', 'dit', 'Dis-lui que c’est interdit de rester.'], [9.4, 'grand', 'face', 'petit'], [12, 'petit', 'dit', 'Je t’interdis de rester !'], [12.4, 'petit', 'fait', 'montrer'], [14, 'blanche', 'va', 0.4, 0, 0.35], [15, 'petit', 'fait', 'applaudir'], [16.4, 'grand', 'dit', 'Maintenant, interdis-lui de descendre.'], [18.6, 'petit', 'dit', 'Je t’interdis de descendre !'], [20.4, 'blanche', 'va', 0.6, -1.5, 1.6], [21.4, 'petit', 'fait', 'peur'], [22, 'grand', 'fait', 'rire'], [24, 'petit', 'fait', 'rire'], [30, 'blanche', 'broute', true], [38, 'blanche', 'va', 0.4, 0, 1.4], [39, 'petit', 'dit', 'Oh non.'], [41, 'blanche', 'face', E]] },
    ],
  },
  {
    id: 'tetu', nom: 'L’âne qui a décidé de ne plus avancer', lieu: [300, -112], heures: JOUR, pente: true, portee: 150,
    acteurs: { maitre: { habit: 2, en: [0.15, 1.9], angle: N, tient: 'tirer', voix: 'Le maître de l’âne' }, femme: { habit: 11, en: [1.7, -0.7], angle: O, tient: 'juger', voix: 'Sa femme' } },
    betes: { ane: { fait: 'creerAne', o: { graine: 5, charge: true }, en: [0, -0.4], a: 0 } },
    accueil: [['femme', 'saluer', 'Ils discutent. Je crois que l’âne gagne.', 'Fais-lui honte avec ton cheval, il est très orgueilleux.']],
    revoir: [['femme', 'saluer', 'Tu vois ? Même endroit. On pense bâtir une maison autour.', 'Ton cheval est revenu ! L’âne fait semblant de ne pas le voir.'], ['maitre', 'saluer', 'Il a avancé de trois pas ! Trois ! Demande à ma femme.']],
    actes: [
      { pas: [[0, 'maitre', 'dit', 'Allez ! Avance ! On voit déjà la ville !'], [5, 'maitre', 'tient', null], [5.4, 'maitre', 'fait', 'parler'], [6, 'maitre', 'dit', 'Je t’en prie. Devant les gens.'], [9, 'femme', 'dit', 'Dis-lui que c’est lui qui a raison.'], [11.4, 'maitre', 'fait', 'prier_non'], [13.6, 'maitre', 'dit', '… C’est toi qui as raison.'], [16, 'ane', 'va', 0, 0.9, 0.9], [16.6, 'maitre', 'va', 0.3, 3.2, 1], [18, 'femme', 'tient', null], [18, 'femme', 'fait', 'applaudir'], [19.4, 'femme', 'dit', 'Ça marche aussi avec toi, d’habitude.'], [22, 'maitre', 'face', 'femme'], [24, 'maitre', 'fait', 'rire'], [28, 'ane', 'va', 0, -0.4, 0.5], [30, 'ane', 'face', 0], [31, 'maitre', 'va', 0.15, 1.9, 0.9], [33, 'maitre', 'face', 'ane'], [34, 'maitre', 'tient', 'tirer'], [34, 'femme', 'tient', 'juger']] },
    ],
  },
  {
    id: 'halte', nom: 'La halte des trois voyageurs', lieu: [349, 449], heures: [7, 20], pente: true, portee: 150,
    acteurs: { gros: { habit: 6, en: [0, -1], angle: 0, assis: true, voix: 'Le gros mangeur' }, sec: { habit: 1, en: [-0.95, 0.5], angle: 2.1, assis: true, voix: 'Le maigre' }, vieux: { habit: M.vieux, en: [0.95, 0.5], angle: -2.1, assis: true, voix: 'Le vieux' } },
    decor: [['natte', 0, 0, { l: 1.4, p: 1.1 }], ['pain', 0.1, 0.05, { y: 0.02, entame: true }], ['ecuelle', -0.25, -0.1, { plein: 'olives', y: 0.02 }], ['fruits', 0.3, -0.2, { quoi: 'grenade', n: 3, y: 0.02 }], ['cruche_haute', 0.6, -0.8, {}], ['ballot', -1.9, -0.6, {}], ['sac', -1.8, 0.2, { couche: true }]],
    accueil: [['vieux', 'saluer', 'Assieds-toi vite, il reste du pain. Regarde-le : dépêche-toi.', 'Descends manger. Le cheval ? Il a de l’herbe, lui.']],
    revoir: [['vieux', 'saluer', 'Notre quatrième ! On t’avait gardé une part. Il en reste la moitié.', 'Notre cavalier ! Descends, on t’avait gardé une part. Enfin, une moitié.'], ['sec', 'montrer', 'On partage en quatre, maintenant. Lui, il compte toujours jusqu’à deux.']],
    actes: [
      { pas: [[0, 'gros', 'fait', 'prendre'], [2, 'sec', 'fait', 'parler'], [2.4, 'sec', 'dit', 'On partage en trois. En trois parts égales.'], [6, 'gros', 'fait', 'prendre'], [7, 'vieux', 'dit', 'Lui, il compte jusqu’à deux.'], [9, 'sec', 'fait', 'rire'], [10, 'gros', 'fait', 'prier_non'], [10.6, 'gros', 'dit', 'Je goûte pour vous. Et si c’était mauvais ?'], [14, 'vieux', 'fait', 'prendre'], [16, 'gros', 'dit', 'C’est bon. Très dangereux, mais bon.'], [18, 'sec', 'fait', 'rire'], [18.4, 'vieux', 'fait', 'rire'], [24, 'gros', 'fait', 'prendre'], [30, 'vieux', 'fait', 'parler'], [36, 'sec', 'fait', 'reflechir']] },
    ],
  },
  {
    id: 'potier', nom: 'Le potier et son fils', lieu: [13.4, 188.6], heures: [7, 12.2, 15.4, 18.6], pente: true, portee: 120,
    acteurs: { pere: { habit: 7, en: [0, 0], angle: -1.6, voix: 'Le potier' }, fils: { habit: M.grand, en: [1.6, 1.4], angle: -2.2, tient: 'porter_tete', voix: 'Le fils du potier' } },
    objets: { pot: { fait: 'cruche_haute' } },
    accueil: [['pere', 'saluer', 'Celle-là est penchée exprès. C’est pour verser plus vite.']],
    revoir: [['pere', 'saluer', 'Toi ! La jarre penchée, je l’ai vendue. Le client penche aussi la tête.'], ['fils', 'saluer', 'Je n’ai rien cassé depuis ta visite ! Enfin… depuis ce matin.']],
    actes: [
      { pas: [[0, 'fils', 'tient', 'porter_tete'], [0, 'pot', 'suit', 'fils', 0, 1.36, 0], [1, 'fils', 'va', -1.4, 1.6, 0.8], [3, 'pere', 'face', 'fils'], [3.6, 'pere', 'dit', 'Doucement. C’est la seule qui tienne debout.'], [7, 'fils', 'va', -2.4, -0.8, 0.8], [10.6, 'fils', 'face', 'pere'], [11, 'fils', 'dit', 'Je suis très prudent, regarde !'], [12.4, 'fils', 'tient', null], [12.6, 'pot', 'glisse', -2, 0.02, -0.6, 0.45, 0.1], [12.8, 'fils', 'fait', 'peur'], [13.2, 'pere', 'fait', 'peur'], [15, 'fils', 'dit', 'Elle est entière !'], [16.4, 'pere', 'dit', 'Voilà. C’est ça, la qualité.'], [17, 'pere', 'fait', 'saluer'], [20, 'fils', 'fait', 'rire'], [24, 'fils', 'fait', 'prendre'], [24.8, 'pot', 'suit', 'fils', 0, 1.36, 0], [24.8, 'fils', 'tient', 'porter_tete'], [26, 'fils', 'va', 1.6, 1.4, 0.8]] },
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
    revoir: [['petite', 'montrer', 'C’est lui ! C’était pour lui, le coussin !', 'C’est lui ! Et il a ramené son cheval !'], ['ancien', 'saluer', 'Assieds-toi. Tu connais ta place.', 'Ton cheval a retrouvé le chemin tout seul, avoue.']],
    attarde: ['ancien', 'saluer', 'L’autre soir, tu es resté jusqu’au bout. Le lion aussi t’a trouvé poli.', 'L’autre soir, tu es parti sans ton coussin. Il t’attend.'],
    actes: [
      { heures: [19.8, 23.6], pas: [[0, 'ancien', 'fait', 'parler'], [0.4, 'ancien', 'dit', 'Cette nuit-là, le lion était grand comme une tente.'], [0.6, 'petit', 'face', 'ancien'], [5, 'petit', 'dit', 'Hier, il était grand comme un chameau.'], [9, 'ancien', 'fait', 'montrer'], [9.4, 'ancien', 'dit', 'Il a mangé, depuis.'], [10.6, 'petite', 'fait', 'rire'], [11, 'mere', 'fait', 'rire'], [14, 'mere', 'dit', 'Demandez-lui qui courait devant.'], [14.4, 'petite', 'face', 'ancien'], [18, 'ancien', 'fait', 'prier_non'], [18.4, 'ancien', 'dit', 'Je ne courais pas. Je lui montrais le chemin.'], [20, 'guet', 'fait', 'rire'], [21, 'petit', 'fait', 'rire'], [27, 'petit', 'face', -2.43], [27, 'petite', 'face', -2.05]] },
      { heures: [19.8, 23.6], pas: [[0, 'petite', 'fait', 'montrer'], [0.4, 'petite', 'dit', 'Pourquoi on laisse toujours ces deux coussins ?'], [5, 'ancien', 'fait', 'parler'], [5.4, 'ancien', 'dit', 'Pour ceux qui ne sont pas encore arrivés.'], [10, 'petit', 'dit', 'Et s’ils n’arrivent pas ?'], [13, 'guet', 'face', 0], [14, 'mere', 'fait', 'prendre'], [14.6, 'mere', 'dit', 'On laisse le feu. Ils arrivent.'], [19, 'guet', 'face', -0.66], [22, 'ancien', 'fait', 'reflechir']] },
      { heures: [9, 17.2], pas: [[0, 'mere', 'fait', 'prendre'], [1, 'mere', 'dit', 'Quand le lait tourne, c’est que quelqu’un a menti.'], [5.4, 'petit', 'fait', 'peur'], [6, 'petit', 'dit', 'Il a tourné.'], [9, 'ancien', 'dit', 'C’est la chaleur.'], [11, 'mere', 'face', 'ancien'], [12, 'mere', 'fait', 'prier_non'], [12.4, 'mere', 'dit', 'C’est ton lion.'], [14, 'petite', 'fait', 'rire'], [14.6, 'guet', 'fait', 'rire'], [20, 'mere', 'face', O]] },
      { heures: [9, 17.2], pas: [[0, 'petit', 'face', 'ancien'], [0.4, 'petit', 'dit', 'C’est loin, la mer ?'], [4, 'ancien', 'fait', 'montrer'], [4.4, 'ancien', 'dit', 'Deux jours. Un pour y aller, un pour en revenir déçu.'], [9, 'petite', 'dit', 'Moi, je l’ai vue. Elle bouge tout le temps.'], [13, 'ancien', 'dit', 'Voilà. Et après, on dit que c’est nous.'], [15, 'mere', 'fait', 'rire'], [22, 'petit', 'face', -2.43]] },
    ],
  },
];
