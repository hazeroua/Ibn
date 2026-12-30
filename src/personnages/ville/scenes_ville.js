// Les petites scènes de la ville : chacun reste à sa place, on parle, on rit, et cela recommence. Gens et mots inventés [F], métiers et gestes vraisemblables [P].
// Verbes : voir scenes.js. Chaque variante a son début, son milieu et sa fin.
import { MODELES as M } from './habitants.js';
import { SPECTACLES } from './spectacles/spectacles.js';

const PI = Math.PI, O = -PI / 2, E = PI / 2;
export const SCENES_VILLE = [
  ...SPECTACLES,
  {
    id: 'ecrivain', nom: 'L’écrivain public', lieu: [18.6, 9.4], heures: [8, 12.4, 15.4, 18.3],
    acteurs: { scribe: { habit: M.scribe, en: [0, 0], angle: E, assis: true, tient: 'ecrire', voix: 'L’écrivain public' }, cliente: { habit: 12, en: [1.5, 0.2], angle: O, voix: 'La cliente' }, suivant: { habit: 6, en: [2, 1.6], angle: -2.2, tient: 'juger', voix: 'Le suivant' } },
    decor: [['natte', 0.15, 0, { a: 1.5, l: 1.7, p: 1.2 }], ['ecritoire', 0.35, -0.6, { a: 1.6 }], ['pile_livres', -0.3, -0.65, { n: 3 }], ['planche_ecrire', 0.42, 0, { y: 0.24, a: E }], ['rouleaux', -0.35, 0.65, { n: 5 }], ['coussin', -0.1, 0, { a: 0.2 }]],
    accueil: [['scribe', 'saluer', 'Un confrère ! Tu écris pour qui, toi ?', 'Pas de cheval sur les lettres, merci.']],
    actes: [
      { pas: [
        [0, 'cliente', 'face', 'scribe'], [0.4, 'cliente', 'fait', 'parler'], [0.8, 'cliente', 'dit', 'Écris : « Mon fils, ta mère va bien. »'], [5, 'scribe', 'fait', 'parler'], [6, 'cliente', 'dit', 'Elle va bien, mais elle est très malade.'], [6, 'cliente', 'fait', 'saluer'], [9.4, 'scribe', 'tient', null], [9.8, 'scribe', 'fait', 'prier_non'], [10.2, 'scribe', 'dit', 'Il faut choisir, tante. C’est payé à la ligne.'], [13, 'suivant', 'fait', 'rire'], [14, 'cliente', 'fait', 'reflechir'], [17, 'cliente', 'dit', '« Reviens manger. » Voilà. Écris ça.'], [17.4, 'cliente', 'fait', 'montrer'], [19, 'scribe', 'tient', 'ecrire'], [25, 'scribe', 'tient', null], [25.4, 'scribe', 'fait', 'prendre'], [26.4, 'cliente', 'fait', 'prendre'], [28, 'cliente', 'fait', 'saluer'], [30, 'scribe', 'tient', 'ecrire'],
      ] },
    ],
  },
  {
    id: 'forgeron', nom: 'Le forgeron et son apprenti', lieu: [-92.4, -98], heures: [6.4, 12.5, 15, 18.6],
    acteurs: { maitre: { habit: M.ouvrier, en: [0, -0.62], angle: 0, tient: 'marteler', voix: 'Le forgeron' }, apprenti: { habit: M.grand, en: [-1.5, 0.3], angle: 1.6, voix: 'L’apprenti' }, client: { habit: 2, en: [1.35, -0.4], angle: -1.4, tient: 'juger', voix: 'Le client' } },
    decor: [['enclume', 0, 0, { a: 0 }], ['fer_rouge', 0, 0, { y: 0.55, a: E }], ['charbon', -1.4, -0.7, { k: 0.35 }], ['seau', 0.8, -0.4, { plein: 'eau' }], ['couffin', -2, -0.2, { plein: 'charbon' }], ['roue', -2.4, -0.7, { rz: 1.2, y: 0.4 }]],
    accueil: [['maitre', 'saluer', 'Recule un peu : ici, même le sol est chaud.', 'Montre ses pieds, à ton cheval. Hm. Reviens dans un mois.']],
    actes: [
      { pas: [[0, 'maitre', 'tient', 'marteler'], [9, 'client', 'fait', 'parler'], [9.4, 'client', 'dit', 'Mon grand-père avait la même hache. Il a changé trois fois le manche.'], [13, 'maitre', 'tient', null], [13.4, 'maitre', 'fait', 'parler'], [13.8, 'maitre', 'dit', 'Et moi, deux fois le fer. La même hache, oui.'], [17, 'apprenti', 'fait', 'rire'], [20, 'maitre', 'tient', 'marteler']] },
    ],
  },
  {
    id: 'barbier', nom: 'Le barbier bavard', lieu: [32.35, 34.6], heures: [7.4, 12.4, 15.6, 18.5],
    acteurs: { client: { habit: 4, en: [-0.05, 0], angle: O, assis: 0.36, voix: 'Le client' }, barbier: { habit: 1, en: [-0.62, 0.42], angle: 2.2, tient: 'raser', voix: 'Le barbier' }, suivant: { habit: 0, en: [-1.1, -1.1], angle: 0.9, voix: 'Le suivant' } },
    accueil: [['barbier', 'saluer', 'Toi, reviens dans deux ans. Tu n’as rien à raser.', 'Le cheval aussi ? La crinière, c’est plus cher.']],
    actes: [
      { pas: [[0, 'client', 'ressent', 'crainte'], [0, 'barbier', 'ressent', 'amusement'], [0, 'barbier', 'face', 'client'], [1, 'barbier', 'dit', 'Et là, je lui dis : jamais avec un rasoir !'], [5, 'barbier', 'tient', null], [5.2, 'barbier', 'face', 'suivant'], [5.6, 'barbier', 'tient', 'disputer'], [7, 'client', 'fait', 'prier_non'], [7.6, 'client', 'dit', 'Hm hm ! Mm mm !'], [9.4, 'suivant', 'fait', 'montrer'], [9.8, 'suivant', 'dit', 'Ton client essaie de parler.'], [11.6, 'barbier', 'tient', null], [12, 'barbier', 'face', 'client'], [12.4, 'barbier', 'dit', 'Non, non. Il est d’accord.'], [14, 'suivant', 'fait', 'rire'], [14.6, 'barbier', 'tient', 'raser'], [20, 'barbier', 'tient', null], [20.4, 'barbier', 'fait', 'applaudir'], [21, 'barbier', 'dit', 'Dix ans de moins ! Regarde !'], [23, 'client', 'fait', 'reflechir'], [26.4, 'client', 'dit', 'Et l’autre côté ?'], [28, 'suivant', 'fait', 'rire'], [28.4, 'barbier', 'fait', 'saluer'], [31, 'barbier', 'tient', 'raser']] },
      { pas: [[0, 'client', 'ressent', 'inquietude'], [0, 'barbier', 'tient', 'raser'], [3, 'suivant', 'dit', 'Il coupe bien ?'], [3, 'suivant', 'fait', 'parler'], [6, 'client', 'fait', 'saluer'], [6.4, 'client', 'dit', 'Il coupe. Surtout la parole.'], [8.4, 'suivant', 'fait', 'rire'], [9, 'barbier', 'tient', null], [9.2, 'barbier', 'fait', 'prier_non'], [12, 'barbier', 'tient', 'raser']] },
    ],
  },
];
