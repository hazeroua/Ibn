// Les petites scènes de la place de la Zitouna. Gens et mots inventés [F], métiers et gestes vraisemblables [P].
// Verbes : voir scenes.js. Chaque variante a son début, son milieu et sa fin ; `heures` la réserve à un moment du jour.
import { MODELES as M } from './habitants.js';
import { SPECTACLES } from './spectacles/spectacles.js';

const PI = Math.PI, O = -PI / 2, E = PI / 2, S = 0, N = PI;
export const SCENES_PLACE = [
  ...SPECTACLES,
  {
    id: 'ane', nom: 'Le prix de l’âne', lieu: [49.6, -9.6], heures: [7, 12.5, 15.5, 18.4],
    acteurs: { vendeur: { habit: 5, en: [-0.7, 0.7], angle: E, voix: 'Le vendeur d’âne' }, acheteur: { habit: 2, en: [0.8, 0.8], angle: O, voix: 'L’acheteur' }, badaud: { habit: M.vieux, en: [-1.9, 1.5], angle: 2.3, tient: 'juger', voix: 'Un vieux' } },
    betes: { ane: { fait: 'creerAne', o: { graine: 7, charge: false }, en: [0, -0.6], a: E } },
    accueil: [['badaud', 'saluer', 'Assieds-toi. C’est long, mais c’est mieux que le conteur.', 'Lui, il a payé son cheval. On ne l’entend pas crier.']],
    actes: [
      { pas: [
        [0, 'vendeur', 'face', 'acheteur'], [0, 'acheteur', 'face', 'ane'], [0.6, 'acheteur', 'fait', 'reflechir'], [2, 'vendeur', 'dit', 'Dix ans qu’il me porte. Jamais un mot de travers.'], [2, 'vendeur', 'fait', 'parler'], [6, 'acheteur', 'va', 1.7, -0.6, 0.8], [7.6, 'acheteur', 'face', 'ane'], [8, 'acheteur', 'fait', 'prendre'], [9.4, 'acheteur', 'dit', 'Il lui manque deux dents.'], [11, 'vendeur', 'fait', 'prier_non'], [11.4, 'vendeur', 'dit', 'Il les a données aux pauvres.'], [13.4, 'badaud', 'fait', 'rire'],
        [14.6, 'acheteur', 'va', 0.8, 0.8, 0.9], [16.4, 'acheteur', 'ressent', 'agacement'], [16.4, 'vendeur', 'ressent', 'colere'], [15.5, 'acheteur', 'aupres', 'vendeur', 'se_disputer'], [16.6, 'acheteur', 'avec', 'vendeur', 'se_disputer'], [17, 'acheteur', 'dit', 'Quatre dirhams. Avec la corde.'], [19.6, 'vendeur', 'dit', 'Quatre ? Pour quatre, je te vends la corde !'], [20.4, 'badaud', 'tient', null], [20.4, 'badaud', 'va', -1.35, 1.35, 1.1], [21.4, 'badaud', 'face', 'acheteur'], [21.6, 'badaud', 'tient', 'bras_ouverts'], [22.9, 'acheteur', 'va', 1.85, -0.25, 1.2], [24.4, 'acheteur', 'face', 'ane'], [23, 'acheteur', 'ressent', null], [23, 'vendeur', 'ressent', null], [25.4, 'badaud', 'tient', null], [27.6, 'badaud', 'va', -1.9, 1.5, 0.8], [30, 'badaud', 'face', 'ane'], [34, 'badaud', 'tient', 'juger'], [23, 'ane', 'va', 0.45, -0.55, 0.7], [24, 'ane', 'broute', true], [25, 'acheteur', 'tient', null], [25, 'acheteur', 'fait', 'peur'], [25.6, 'acheteur', 'dit', 'Il mange ma ceinture !'], [26.6, 'vendeur', 'tient', null], [27, 'vendeur', 'fait', 'saluer'], [27.4, 'vendeur', 'dit', 'Tu vois ? Il t’a choisi.'], [29, 'badaud', 'fait', 'rire'], [29.4, 'ane', 'va', 0, -0.6, 0.6], [31, 'ane', 'face', E], [31.6, 'acheteur', 'fait', 'rire'], [34, 'acheteur', 'fait', 'prier_non'], [36, 'acheteur', 'va', 0.8, 0.8, 0.9], [38, 'acheteur', 'face', 'vendeur'],
      ] },
      { pas: [
        [0, 'acheteur', 'face', 'vendeur'], [0, 'vendeur', 'face', 'acheteur'], [0.5, 'acheteur', 'tient', 'disputer'], [1, 'acheteur', 'dit', 'Hier il en valait six, ton âne !'], [4, 'vendeur', 'fait', 'parler'], [4.4, 'vendeur', 'dit', 'Hier il était plus jeune.'], [8, 'acheteur', 'tient', null], [8.4, 'acheteur', 'va', 3.2, 2, 1.3], [8.8, 'acheteur', 'dit', 'C’est bon, je m’en vais !'], [11, 'vendeur', 'fait', 'saluer'], [12, 'badaud', 'dit', 'Il revient toujours. Compte jusqu’à trois.'], [12, 'badaud', 'fait', 'montrer'], [15.4, 'acheteur', 'va', 0.8, 0.8, 1.4], [17.6, 'acheteur', 'face', 'vendeur'], [18, 'acheteur', 'dit', 'Sept. C’est mon dernier mot d’aujourd’hui.'], [18, 'acheteur', 'fait', 'montrer'], [19.4, 'vendeur', 'aupres', 'acheteur', 'serrer_main'], [21, 'vendeur', 'ressent', 'amusement'], [21, 'vendeur', 'avec', 'acheteur', 'serrer_main', 0.7], [22, 'badaud', 'fait', 'rire'], [25, 'vendeur', 'ressent', null], [25, 'vendeur', 'fait', 'saluer'],
      ] },
    ],
  },
  {
    id: 'dormeur', nom: 'Le vieux qui « surveille » la place', lieu: [47, 15.5], heures: [9, 12.8, 13.4, 18.6],
    acteurs: { vieux: { habit: M.vieux, en: [1.3, 0.1], angle: 1.5, assis: 0.5, tient: 'somnoler', voix: 'Le vieux' }, gamin: { habit: M.enfant, en: [3.9, -0.7], angle: -1.4, voix: 'Un gamin' }, soeur: { habit: M.fillette, en: [4.4, 0.6], angle: -1.6, voix: 'Une gamine' } },
    accueil: [['vieux', 'saluer', 'Je ne dors pas. J’écoute les gens les yeux fermés.', 'Je l’ai entendu venir, ton cheval. Je ne dormais pas.']],
    actes: [
      { pas: [
        [0, 'gamin', 'face', 'vieux'], [1.4, 'gamin', 'fait', 'prier_non'], [2.6, 'gamin', 'va', 2.7, -0.2, 0.6], [5.6, 'soeur', 'va', 3.4, 0.5, 0.6], [6.6, 'gamin', 'va', 2, 0.05, 0.45], [8.6, 'gamin', 'face', 'vieux'], [9, 'gamin', 'fait', 'prendre'], [10, 'vieux', 'tient', null], [10, 'vieux', 'fait', 'chasser'], [10.2, 'vieux', 'dit', 'Au voleur ! Aux mouches ! Au voleur de mouches !'], [10.4, 'gamin', 'va', 4.7, -1.5, 3.4], [10.5, 'soeur', 'va', 5, 0.9, 3.2], [12.6, 'soeur', 'fait', 'rire'], [12.8, 'gamin', 'face', 'vieux'], [13, 'gamin', 'fait', 'rire'], [14, 'vieux', 'fait', 'montrer'], [14.4, 'vieux', 'dit', 'Je connais ton grand-père ! Il faisait pareil !'], [17.4, 'gamin', 'fait', 'saluer'], [19, 'vieux', 'fait', 'rire'], [22, 'vieux', 'tient', 'somnoler'], [23, 'gamin', 'va', 3.9, -0.7, 1.2], [23, 'soeur', 'va', 4.4, 0.6, 1.2],
      ] },
      { heures: [12.8, 15.5], pas: [[0, 'gamin', 'va', 2, -1, 1], [2, 'soeur', 'va', 2.4, 0.9, 1], [4, 'gamin', 'face', -1.9], [4, 'gamin', 'tient', 'somnoler'], [5, 'soeur', 'face', 'vieux'], [6, 'soeur', 'fait', 'rire'], [9, 'soeur', 'dit', 'Même les mouches font la sieste.'], [24, 'gamin', 'tient', null], [25, 'gamin', 'va', 3.9, -0.7, 1.1], [25, 'soeur', 'va', 4.4, 0.6, 1.1]] },
    ],
  },
  {
    id: 'chat', nom: 'Le marchand de poisson et le chat', lieu: [24.4, -7.4], heures: [6.4, 12, 16, 18.5],
    acteurs: { marchand: { habit: 3, en: [0, 0], angle: E, voix: 'Le marchand de poisson' }, cliente: { habit: 9, en: [1.7, 0.4], angle: O, voix: 'La cliente' }, voisin: { habit: M.ouvrier2, en: [1.2, 1.9], angle: -2.3, voix: 'Un porteur' } },
    decor: [['natte', 0.75, 0, { a: 1.5, l: 1.5, p: 0.8 }], ['couffin', 0.7, 0.75, {}], ['couffin', 0.75, -0.7, { k: 0.2 }], ['poisson', 0.75, -0.2, { y: 0.04, a: 0.4, rz: 1.5 }], ['poisson', 0.62, 0.05, { y: 0.04, a: 0.5, rz: 1.5 }], ['poisson', 0.9, 0.3, { y: 0.04, a: 0.3, rz: 1.5 }], ['poisson', 0.7, 0.76, { y: 0.24, a: 1.4, rz: 1.4 }], ['seau', -0.6, 0.8, { plein: 'eau' }]],
    objets: { proie: { fait: 'poisson', en: [0.95, 0.1], y: 0.05, rz: 1.5 } }, betes: { chat: { fait: 'creerChat', o: { graine: 11 }, en: [-2.2, -2.6], a: 0.6 } },
    accueil: [['marchand', 'montrer', 'Frais ! Il nageait ce matin. Enfin, hier matin.', 'Tiens ton cheval, il renifle mes sardines !']],
    actes: [
      { pas: [
        [0, 'marchand', 'face', 'cliente'], [0.4, 'cliente', 'fait', 'montrer'], [1.6, 'cliente', 'dit', 'Celui-là me regarde de travers.'], [2, 'chat', 'va', -0.6, -1.7, 0.4], [4, 'marchand', 'fait', 'parler'], [4.4, 'marchand', 'dit', 'C’est qu’il t’a reconnue !'], [6, 'chat', 'va', 0.7, -1.1, 0.35], [8.4, 'voisin', 'fait', 'montrer'], [9.4, 'chat', 'va', 0.95, -0.15, 1.3], [10.2, 'proie', 'suit', 'chat', 0, 0.2, 0.27], [10.4, 'chat', 'va', 2.6, -3.2, 3.6], [10.7, 'marchand', 'fait', 'chasser'], [10.9, 'marchand', 'dit', 'Mon rouget ! Reviens ici, moustachu !'], [11.2, 'marchand', 'va', 1.9, -2.2, 2.9], [12, 'cliente', 'fait', 'rire'], [12.2, 'chat', 'va', -1.8, -4.2, 4], [12.8, 'marchand', 'va', -1, -3.4, 3], [13.4, 'voisin', 'fait', 'rire'], [14.6, 'marchand', 'fait', 'chasser'], [14.8, 'chat', 'va', -5, -4, 4.2], [16.8, 'chat', 'montre', true], [17, 'marchand', 'va', 0, 0, 1.1], [19.8, 'marchand', 'face', 'cliente'], [20.4, 'marchand', 'dit', 'Lui au moins, il ne discute pas le prix.'], [20.4, 'marchand', 'fait', 'prier_non'], [23, 'cliente', 'fait', 'prendre'], [25, 'cliente', 'fait', 'saluer'],
        [32, 'proie', 'montre', false], [32.2, 'proie', 'pose', 0.95, 0.05, 0.1], [36, 'chat', 'va', -2.2, -2.6, 0.7], [44, 'marchand', 'fait', 'prendre'], [44.8, 'proie', 'montre', true],
      ] },
      { pas: [[0, 'cliente', 'face', 'marchand'], [0.6, 'marchand', 'fait', 'montrer'], [2, 'chat', 'va', -0.3, -1.2, 0.4], [4, 'cliente', 'fait', 'reflechir'], [6, 'marchand', 'face', 'chat'], [6.6, 'marchand', 'fait', 'prier_non'], [6.8, 'marchand', 'dit', 'Toi, je te vois. Recule. Encore.'], [8, 'chat', 'va', -1.5, -2.1, 0.5], [10, 'marchand', 'face', 'cliente'], [11, 'chat', 'va', -0.2, -1.1, 0.4], [13, 'marchand', 'face', 'chat'], [13.4, 'marchand', 'fait', 'chasser'], [13.8, 'chat', 'va', -2.4, -2.8, 2.4], [15, 'cliente', 'dit', 'Tu passes ta journée à lui parler. Marie-toi !'], [15.4, 'voisin', 'fait', 'rire'], [18, 'marchand', 'face', 'cliente'], [18.4, 'marchand', 'fait', 'rire']] },
    ],
  },
  {
    id: 'ecrivain', nom: 'L’écrivain public', lieu: [18.6, 9.4], heures: [8, 12.4, 15.4, 18.3],
    acteurs: { scribe: { habit: M.scribe, en: [0, 0], angle: E, assis: true, tient: 'ecrire', voix: 'L’écrivain public' }, cliente: { habit: 12, en: [1.5, 0.2], angle: O, voix: 'La cliente' }, suivant: { habit: 6, en: [2, 1.6], angle: -2.2, tient: 'juger', voix: 'Le suivant' } },
    decor: [['natte', 0.15, 0, { a: 1.5, l: 1.7, p: 1.2 }], ['ecritoire', 0.35, -0.6, { a: 1.6 }], ['pile_livres', -0.3, -0.65, { n: 3 }], ['planche_ecrire', 0.42, 0, { y: 0.24, a: E }], ['rouleaux', -0.35, 0.65, { n: 5 }], ['coussin', -0.1, 0, { a: 0.2 }]],
    accueil: [['scribe', 'saluer', 'Un confrère ! Tu écris pour qui, toi ?', 'Pas de cheval sur les lettres, merci.']],
    actes: [
      { pas: [
        [0, 'cliente', 'face', 'scribe'], [0.4, 'cliente', 'fait', 'parler'], [0.8, 'cliente', 'dit', 'Écris : « Mon fils, ta mère va bien. »'], [5, 'scribe', 'fait', 'parler'], [6, 'cliente', 'dit', 'Elle va bien, mais elle est très malade.'], [6, 'cliente', 'fait', 'saluer'], [9.4, 'scribe', 'tient', null], [9.8, 'scribe', 'fait', 'prier_non'], [10.2, 'scribe', 'dit', 'Il faut choisir, tante. C’est payé à la ligne.'], [13, 'suivant', 'fait', 'rire'], [14, 'cliente', 'fait', 'reflechir'], [17, 'cliente', 'dit', '« Reviens manger. » Voilà. Écris ça.'], [17.4, 'cliente', 'fait', 'montrer'], [19, 'scribe', 'tient', 'ecrire'], [25, 'scribe', 'tient', null], [25.4, 'scribe', 'fait', 'prendre'], [26.4, 'cliente', 'fait', 'prendre'], [28, 'cliente', 'fait', 'saluer'], [30, 'scribe', 'tient', 'ecrire'],
      ] },
      { pas: [
        [0, 'cliente', 'va', 2.6, -1.4, 1], [0.4, 'suivant', 'va', 1.45, 0.3, 1], [2, 'cliente', 'face', 'suivant'], [2, 'suivant', 'tient', null], [2.4, 'suivant', 'face', 'scribe'], [3, 'suivant', 'fait', 'parler'], [3.2, 'suivant', 'dit', 'C’est pour une demande en mariage. Fais court et beau.'], [8, 'scribe', 'tient', null], [8.4, 'scribe', 'fait', 'parler'], [8.8, 'scribe', 'dit', 'Comment s’appelle-t-elle ?'], [11.6, 'suivant', 'fait', 'reflechir'], [14.4, 'suivant', 'dit', 'Ah. Je savais que j’oubliais quelque chose.'], [16.6, 'cliente', 'fait', 'rire'], [17, 'scribe', 'fait', 'rire'], [20, 'suivant', 'fait', 'prier_non'], [22, 'suivant', 'va', 2, 1.6, 1], [22, 'cliente', 'va', 1.5, 0.2, 1], [23, 'scribe', 'tient', 'ecrire'], [24, 'suivant', 'tient', 'juger'], [24, 'cliente', 'face', 'scribe'],
      ] },
    ],
  },
  {
    id: 'etudiants', nom: 'Les étudiants et l’imitation du maître', lieu: [20.4, -10.6], heures: [9, 12.6, 15.8, 19.4],
    acteurs: { mime: { habit: M.etudiant, en: [0, 0], angle: 0.5, voix: 'Un étudiant' }, a: { habit: M.etudiant2, en: [0.9, 1.5], angle: -2.6, voix: 'Un étudiant' }, b: { habit: M.etudiant3, en: [-0.5, 1.7], angle: 2.9, voix: 'Un étudiant' }, maitre: { habit: 17, en: [-3.6, -4.6], angle: 0.4, voix: 'Le maître' } },
    accueil: [['a', 'saluer', 'Abd al-Rahman ! Viens, il fait le maître, c’est tout lui !', 'Descends de là, prince des chevaux !']],
    actes: [
      { pas: [
        [0, 'a', 'face', 'mime'], [0, 'b', 'face', 'mime'], [0.6, 'mime', 'tient', 'juger'], [1.4, 'mime', 'dit', 'Vous dormez, là-bas, ou vous réfléchissez ?'], [3, 'a', 'fait', 'rire'], [4, 'mime', 'tient', null], [4.2, 'mime', 'fait', 'montrer'], [5, 'mime', 'dit', 'Moi, à votre âge, j’étais déjà vieux !'], [6.6, 'b', 'fait', 'rire'], [6.8, 'a', 'fait', 'rire'], [7, 'maitre', 'va', -0.9, -1.3, 1], [10, 'mime', 'tient', 'disputer'], [11, 'b', 'fait', 'prier_non'], [11.6, 'a', 'fait', 'prier_non'], [12, 'maitre', 'face', 'mime'], [12.4, 'maitre', 'tient', 'juger'], [14, 'mime', 'tient', null], [14.4, 'mime', 'dit', 'Quoi ? Il est derrière moi, c’est ça ?'], [16.4, 'mime', 'face', 'maitre'], [17, 'mime', 'fait', 'peur'], [19.6, 'maitre', 'dit', 'Pas mal. Mais je suis plus drôle.'], [20, 'maitre', 'tient', null], [20.4, 'maitre', 'fait', 'parler'], [23, 'a', 'fait', 'rire'], [23.2, 'b', 'fait', 'rire'], [23.4, 'mime', 'fait', 'embrasser_epaule'], [26, 'maitre', 'va', -3.6, -4.6, 0.9], [27.4, 'a', 'va', 0.5, 0.95, 0.9], [28, 'mime', 'face', 'a'], [28.2, 'mime', 'fait', 'rire'], [29, 'a', 'aupres', 'mime', 'main_sur_epaule'], [30.6, 'a', 'ressent', 'amusement'], [30.6, 'a', 'avec', 'mime', 'main_sur_epaule'], [35, 'a', 'ressent', null], [35, 'a', 'va', 0.9, 1.5, 0.9], [36.6, 'a', 'face', 'mime'],
      ] },
      { pas: [[0, 'a', 'face', 'mime'], [0, 'mime', 'face', 'a'], [0, 'b', 'face', 'mime'], [0.4, 'a', 'fait', 'parler'], [0.8, 'a', 'dit', 'Qui a mangé mon pain pendant la leçon ?'], [4, 'mime', 'fait', 'prier_non'], [5, 'b', 'fait', 'prier_non'], [7, 'a', 'face', 'b'], [7.4, 'b', 'dit', 'Peut-être un chat. Un chat cultivé.'], [9.4, 'mime', 'fait', 'rire'], [10, 'a', 'tient', 'disputer'], [13.6, 'b', 'fait', 'saluer'], [14, 'b', 'dit', 'Il était très bon. Le pain. D’après le chat.'], [15.4, 'a', 'tient', null], [16, 'a', 'fait', 'rire'], [16.4, 'mime', 'fait', 'rire'], [20, 'a', 'face', -2.6]] },
    ],
  },
  {
    id: 'pigeons', nom: 'La dame aux pigeons', lieu: [38.4, -11.4], heures: [6.6, 11.8, 16, 18.6],
    acteurs: { dame: { habit: 10, en: [0, 0], angle: 0.3, voix: 'La dame aux pigeons' }, petit: { habit: M.enfant, en: [5.4, 2.6], angle: O, voix: 'Un petit' } },
    decor: [['couffin', -0.45, 0.1, { plein: 'ble', k: 0.18, h: 0.18 }], ['brins', 0.6, 1.6, { k: 0.9, n: 40, l: 0.03, couleur: 0xa08c58 }]],
    volee: { points: [[0.2, 1.2, 0.4], [0.7, 1.5, 3], [1.1, 1.2, 5], [0.5, 2.1, 1], [1.3, 2, 2.4], [-0.3, 1.8, 4], [0.1, 2.4, 5.4], [1.6, 1.5, 0.8], [-0.7, 1.4, 1.9]] }, effraie: 'petit',
    accueil: [['dame', 'saluer', 'Marche doucement, ils mangent.', 'Oh non. Un cheval. Adieu, mes petits !']],
    actes: [
      { pas: [[0, 'dame', 'fait', 'prendre'], [2, 'dame', 'fait', 'prendre'], [4, 'dame', 'dit', 'Le gris d’abord. Il est poli, lui.'], [6, 'petit', 'face', 'dame'], [7, 'petit', 'va', 3, 1.9, 0.6], [9, 'dame', 'fait', 'prier_non'], [9.4, 'dame', 'dit', 'Toi… je te vois. N’y pense même pas.'], [12, 'petit', 'va', 0.5, 1.7, 3.4], [13, 'dame', 'fait', 'chasser'], [13.4, 'petit', 'va', -3, 2.6, 3.4], [15.6, 'petit', 'face', 'dame'], [16, 'petit', 'fait', 'rire'], [17, 'dame', 'dit', 'Et il est fier ! Viens ici que je t’apprenne à voler !'], [17, 'dame', 'fait', 'montrer'], [20, 'petit', 'va', -0.9, 0.7, 1], [23, 'petit', 'fait', 'prendre'], [23.4, 'dame', 'face', 'petit'], [24, 'dame', 'dit', 'Tiens. Lance doucement. Comme ça, ils reviennent.'], [26, 'petit', 'face', 0.6], [26.4, 'petit', 'fait', 'prendre'], [30, 'petit', 'fait', 'prendre'], [36, 'petit', 'va', 5.4, 2.6, 1.1], [38, 'dame', 'face', 0.3]] },
    ],
  },
  {
    id: 'chevre', nom: 'La chèvre qui mange la leçon', lieu: [19.2, 3], heures: [8.4, 12.6, 15.6, 18],
    acteurs: { eleve: { habit: M.etudiant2, en: [0, 0], angle: E, voix: 'L’élève' }, ami: { habit: M.etudiant, en: [-0.6, 2.1], angle: 2.4, voix: 'Son ami' }, maitresse: { habit: 13, en: [3.4, 2.6], angle: O, voix: 'La propriétaire de la chèvre' } },
    objets: { page: { fait: 'feuillet', en: [0.6, 0.1], y: 0.02 } }, betes: { chevre: { fait: 'creerChevre', o: { graine: 6 }, en: [2.7, 1.5], a: -2 } },
    accueil: [['eleve', 'montrer', 'Elle a mangé trois pages. Elle en sait plus que moi, maintenant.']],
    actes: [
      { pas: [[0, 'eleve', 'fait', 'reflechir'], [1, 'chevre', 'va', 1.1, 0.35, 0.7], [4, 'chevre', 'broute', true], [6, 'page', 'suit', 'chevre', 0, 0.5, 0.52], [6.2, 'ami', 'fait', 'montrer'], [6.4, 'ami', 'dit', 'Ta leçon ! Elle mange ta leçon !'], [7, 'eleve', 'fait', 'peur'], [7.4, 'chevre', 'va', 3.4, -1.8, 2.6], [8, 'eleve', 'va', 2.8, -1.4, 2.6], [9.6, 'chevre', 'va', 0.6, -2.6, 2.8], [10, 'eleve', 'va', 1.3, -2.4, 2.8], [11.4, 'chevre', 'va', -1.4, -0.6, 2.8], [11.8, 'eleve', 'va', -0.8, -0.9, 2.8], [13, 'ami', 'fait', 'rire'], [13.2, 'chevre', 'va', 2.6, 1.4, 2.6], [13.6, 'eleve', 'va', 1.4, 0.8, 2.6], [15.4, 'eleve', 'fait', 'chasser'], [15.6, 'eleve', 'dit', 'Rends-moi au moins la dernière ligne !'], [17, 'page', 'montre', false], [17.4, 'maitresse', 'face', 'eleve'], [17.8, 'maitresse', 'dit', 'Elle a bon goût. D’habitude, elle recrache.'], [18, 'maitresse', 'fait', 'saluer'], [20.4, 'ami', 'fait', 'rire'], [22, 'eleve', 'fait', 'prier_non'], [24.6, 'eleve', 'ressent', 'accable'], [25, 'eleve', 'va', 0, 0, 1], [26, 'ami', 'va', 0.2, 1.3, 0.9], [27.2, 'ami', 'aupres', 'eleve', 'reconforter'], [28, 'ami', 'ressent', 'tendresse'], [28.8, 'ami', 'avec', 'eleve', 'reconforter'], [34, 'eleve', 'ressent', null], [34.4, 'ami', 'va', -0.6, 2.1, 0.9], [34.6, 'ami', 'ressent', null], [35, 'eleve', 'face', E], [36.4, 'eleve', 'fait', 'prendre'], [37, 'page', 'pose', 0.6, 0.02, 0.1], [37.2, 'page', 'montre', true]] },
    ],
  },
  {
    id: 'macons', nom: 'Les maçons et la brique de trop', lieu: [49, -18.6], heures: [6.6, 12.4, 15.2, 18],
    acteurs: { lanceur: { habit: M.ouvrier2, en: [-1.9, 0.4], angle: E, voix: 'Le lanceur de briques' }, poseur: { habit: M.ouvrier, en: [0.9, 0], angle: O, voix: 'Le maçon' }, patron: { habit: 5, en: [-0.5, 2.5], angle: N, tient: 'juger', voix: 'Le patron' } },
    decor: [['brique', -2.3, -0.3, { n: 10 }], ['brique', 1.7, -0.3, { n: 8, a: 0 }], ['baquet', 1.4, 0.8, { plein: false }], ['gravats', -1.2, -0.7, { k: 0.4, n: 8 }], ['planche', 0.2, -0.8, { a: E }]],
    objets: { b1: { fait: 'brique_seule', cache: true }, b2: { fait: 'brique_seule', cache: true } },
    accueil: [['patron', 'saluer', 'Le mur sera fini vendredi. Lequel ? Un vendredi.']],
    actes: [
      { pas: [[0, 'lanceur', 'fait', 'prendre'], [1, 'b1', 'pose', -1.6, 1.1, 0.4], [1, 'b1', 'montre', true], [1.1, 'b1', 'glisse', 0.6, 1.15, 0, 0.7, 0.8], [1.4, 'poseur', 'fait', 'prendre'], [2.2, 'b1', 'glisse', 1.6, 0.4, -0.3, 0.5, 0], [3.4, 'lanceur', 'fait', 'prendre'], [4.4, 'b2', 'pose', -1.6, 1.1, 0.4], [4.4, 'b2', 'montre', true], [4.5, 'b2', 'glisse', 0.6, 1.15, 0, 0.7, 0.8], [4.8, 'poseur', 'fait', 'prendre'], [5.6, 'b2', 'glisse', 1.6, 0.47, -0.3, 0.5, 0], [6.6, 'patron', 'dit', 'Plus vite ! Le mur ne va pas monter tout seul !'], [7, 'lanceur', 'fait', 'prendre'], [7.6, 'poseur', 'face', 'patron'], [8, 'poseur', 'fait', 'parler'], [8, 'b1', 'pose', -1.6, 1.1, 0.4], [8.1, 'b1', 'glisse', 0.8, 0.95, 0.1, 0.7, 0.7], [8.8, 'b1', 'glisse', 0.7, 0.04, 0.5, 0.35, 0], [8.8, 'poseur', 'fait', 'peur'], [9.2, 'poseur', 'dit', 'Je regardais ailleurs !'], [10.4, 'lanceur', 'dit', 'La brique aussi !'], [11, 'lanceur', 'fait', 'rire'], [13, 'patron', 'tient', null], [13, 'patron', 'fait', 'chasser'], [15.4, 'patron', 'tient', 'juger'], [16, 'poseur', 'face', O], [16.4, 'poseur', 'fait', 'prendre'], [17.2, 'b1', 'montre', false], [22, 'b2', 'montre', false]] },
      { heures: [6.6, 12.4], pas: [[0, 'poseur', 'tient', 'marteler'], [6, 'lanceur', 'va', -0.4, 0.8, 0.9], [8, 'lanceur', 'face', 'poseur'], [8.4, 'lanceur', 'dit', 'Il est droit, ton mur ?'], [10, 'poseur', 'tient', null], [10.4, 'poseur', 'fait', 'reflechir'], [13.4, 'poseur', 'dit', 'Penche la tête. Voilà. Là, il est droit.'], [16, 'lanceur', 'fait', 'rire'], [19, 'lanceur', 'va', -1.9, 0.4, 0.9], [21, 'poseur', 'tient', 'marteler'], [27, 'poseur', 'tient', null]] },
    ],
  },
];
