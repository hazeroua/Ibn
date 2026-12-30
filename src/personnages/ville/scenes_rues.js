// Les petites scènes du souk, des rues et de la nuit. Gens et mots inventés [F], métiers et gestes vraisemblables [P].
import { MODELES as M } from './habitants.js';

const PI = Math.PI, O = -PI / 2, E = PI / 2, N = PI;
export const SCENES_RUES = [
  {
    id: 'forgeron', nom: 'Le forgeron et l’apprenti trop curieux', lieu: [-92.4, -98], heures: [6.4, 12.5, 15, 18.6],
    acteurs: { maitre: { habit: M.ouvrier, en: [0, -0.62], angle: 0, tient: 'marteler', voix: 'Le forgeron' }, apprenti: { habit: M.grand, en: [-1.5, 0.3], angle: 1.6, voix: 'L’apprenti' }, client: { habit: 2, en: [1.35, -0.4], angle: -1.4, tient: 'juger', voix: 'Le client' } },
    decor: [['enclume', 0, 0, { a: 0 }], ['charbon', -1.4, -0.7, { k: 0.35 }], ['seau', 0.8, -0.4, { plein: 'eau' }], ['couffin', -2, -0.2, { plein: 'charbon' }], ['roue', -2.4, -0.7, { rz: 1.2, y: 0.4 }]],
    objets: { fer: { fait: 'fer_rouge', y: 0.55, a: E } },
    accueil: [['maitre', 'saluer', 'Recule un peu : ici, même le sol est chaud.', 'Montre ses pieds, à ton cheval. Hm. Reviens dans un mois.']],
    actes: [
      { pas: [[0, 'maitre', 'tient', 'marteler'], [5, 'client', 'dit', 'C’est bientôt prêt ?'], [7, 'maitre', 'tient', null], [7.2, 'maitre', 'fait', 'prier_non'], [7.6, 'maitre', 'dit', 'Ça l’était. Puis tu as demandé.'], [10, 'maitre', 'tient', 'marteler'], [13, 'apprenti', 'va', -0.6, 0.55, 0.7], [15, 'apprenti', 'face', 'fer'], [15.6, 'apprenti', 'dit', 'C’est chaud, ça ?'], [16.4, 'apprenti', 'fait', 'prendre'], [17.1, 'apprenti', 'fait', 'peur'], [17.4, 'apprenti', 'dit', 'C’est chaud !'], [17.6, 'maitre', 'tient', null], [18, 'apprenti', 'va', 0.75, 0.2, 2.8], [18.8, 'client', 'fait', 'rire'], [19.2, 'apprenti', 'face', 2.6], [19.4, 'apprenti', 'fait', 'prendre'], [20, 'maitre', 'fait', 'rire'], [20.9, 'apprenti', 'va', 1.1, 0.5, 1], [21.2, 'maitre', 'aupres', 'apprenti', 'main_sur_epaule'], [22.4, 'maitre', 'dit', 'Première leçon : apprise.'], [22.8, 'maitre', 'ressent', 'tendresse'], [21.8, 'apprenti', 'ressent', 'retenu'], [22.8, 'maitre', 'avec', 'apprenti', 'main_sur_epaule'], [27, 'apprenti', 'ressent', null], [27.2, 'apprenti', 'va', -1.5, 0.3, 1], [27.4, 'maitre', 'ressent', null], [27.6, 'maitre', 'face', 0], [28.4, 'maitre', 'tient', 'marteler'], [30, 'apprenti', 'face', 'maitre']] },
      { pas: [[0, 'apprenti', 'fait', 'prendre'], [2, 'apprenti', 'va', -1.2, -0.3, 0.8], [4, 'apprenti', 'fait', 'prendre'], [9, 'client', 'fait', 'parler'], [9.4, 'client', 'dit', 'Mon grand-père avait la même hache. Il a changé trois fois le manche.'], [13, 'maitre', 'tient', null], [13.4, 'maitre', 'fait', 'parler'], [13.8, 'maitre', 'dit', 'Et moi, deux fois le fer. La même hache, oui.'], [17, 'apprenti', 'fait', 'rire'], [20, 'maitre', 'tient', 'marteler'], [22, 'apprenti', 'va', -1.5, 0.3, 0.8]] },
    ],
  },
  {
    id: 'linge', nom: 'Le drap qui se sauve', lieu: [64, -3.3], heures: [7, 11.9, 15.4, 18.4], portee: 80,
    acteurs: { mere: { habit: 9, en: [-0.9, 0.62], angle: N, voix: 'La lavandière' }, voisine: { habit: 11, en: [1.9, 2.2], angle: -2.2, voix: 'La voisine' }, gamin: { habit: M.enfant, en: [3.2, 0.6], angle: O, voix: 'Le fantôme' } },
    decor: [['corde_linge', 0, 0, { a: 0, l: 4.2 }], ['drap', -1.5, 0, { y: 1.93, a: 0, l: 0.9, h: 1, couleur: 0x7c5a4a }], ['couffin', -0.4, 0.85, { plein: 'laine', k: 0.28 }], ['baquet', -1.9, 0.9, {}]],
    objets: { d1: { fait: 'drap', en: [-0.45, 0], y: 1.9, cache: true }, d2: { fait: 'drap', en: [0.95, 0], y: 1.9, cache: true, o: { couleur: 0x8a7f6c } }, fantome: { fait: 'fantome', cache: true } },
    accueil: [['mere', 'saluer', 'Baisse la tête, c’est mouillé.', 'Pas de cheval dans mon linge propre !']],
    actes: [
      { heures: [7, 11.9], pas: [[0, 'mere', 'va', -0.5, 0.55, 0.8], [0.8, 'mere', 'face', N], [1, 'mere', 'tient', 'etendre'], [3.4, 'd1', 'deplie', 0.7], [5.4, 'mere', 'va', 0.9, 0.55, 0.8], [7, 'mere', 'face', N], [7, 'mere', 'tient', 'etendre'], [9.6, 'd2', 'deplie', 0.7], [11.4, 'mere', 'tient', null], [12, 'mere', 'face', 'voisine'], [12.4, 'voisine', 'dit', 'Il va pleuvoir.'], [12.6, 'voisine', 'fait', 'montrer'], [15, 'mere', 'dit', 'Tu dis ça tous les jours !'], [15.2, 'mere', 'fait', 'prier_non'], [17.4, 'voisine', 'dit', 'Et un jour, j’aurai raison.'], [18, 'gamin', 'va', 1.4, -0.35, 0.8],
        [21, 'd2', 'montre', false], [21, 'fantome', 'suit', 'gamin', 0, 0, 0], [21, 'fantome', 'montre', true], [21.4, 'gamin', 'va', 4.6, 1.2, 2.6], [21.8, 'gamin', 'dit', 'Hououou ! Je suis un fantôme propre !'], [22.4, 'voisine', 'fait', 'peur'], [23, 'mere', 'fait', 'chasser'], [23.4, 'mere', 'dit', 'Mon drap ! Attends un peu, fantôme !'], [23.8, 'mere', 'va', 3.8, 1.4, 2.6], [24.6, 'gamin', 'va', 0.6, 2.1, 2.7], [25.6, 'mere', 'va', 1.6, 1.9, 2.6], [26.8, 'gamin', 'va', -3, 1.6, 2.7], [27.4, 'mere', 'va', -2, 1.7, 2.7], [28.4, 'voisine', 'fait', 'rire'], [29.6, 'fantome', 'montre', false], [29.6, 'gamin', 'face', 'mere'], [29.6, 'mere', 'face', 'gamin'], [29.8, 'mere', 'fait', 'prendre'], [30.4, 'gamin', 'fait', 'rire'], [32, 'mere', 'dit', 'Tu laveras le prochain. Avec tes mains de fantôme.'], [35, 'mere', 'va', 0.9, 0.55, 1], [35.4, 'gamin', 'va', 3.2, 0.6, 1.2], [38, 'mere', 'face', N], [38, 'mere', 'tient', 'etendre'], [40.4, 'd2', 'deplie', 0.7], [42, 'mere', 'tient', null], [43, 'mere', 'face', 'voisine'], [44, 'mere', 'fait', 'parler'], [56, 'mere', 'face', N], [56, 'mere', 'tient', 'etendre'], [58.4, 'd2', 'montre', false], [60, 'mere', 'va', -0.5, 0.55, 0.8], [61.4, 'mere', 'face', N], [61.6, 'mere', 'tient', 'etendre'], [64, 'd1', 'montre', false], [65, 'mere', 'tient', null]] },
      { heures: [15.4, 18.4], pas: [[0, 'd1', 'montre', true], [0, 'd2', 'montre', true], [1, 'voisine', 'fait', 'montrer'], [1.4, 'voisine', 'dit', 'Rentre ton linge, je te dis !'], [4, 'mere', 'va', 0.9, 0.55, 0.9], [6, 'mere', 'face', N], [6, 'mere', 'tient', 'etendre'], [8.2, 'd2', 'montre', false], [10, 'mere', 'va', -0.5, 0.55, 0.9], [12, 'mere', 'face', N], [12, 'mere', 'tient', 'etendre'], [14.2, 'd1', 'montre', false], [15, 'mere', 'tient', null], [16, 'mere', 'face', 'voisine'], [16.4, 'mere', 'dit', 'Voilà. Pas une goutte. Contente ?'], [19, 'voisine', 'fait', 'rire'], [22, 'gamin', 'fait', 'rire'], [40, 'mere', 'va', -0.9, 0.62, 0.8]] },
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
  {
    id: 'drapier', nom: 'Le drapier, la cliente et le bout de tissu', lieu: [30.6, 61.6], heures: [8, 12.5, 15.4, 18.2],
    acteurs: { drapier: { habit: 7, en: [1.2, 0.1], angle: O, voix: 'Le drapier' }, cliente: { habit: 10, en: [-0.1, 0.4], angle: E, voix: 'La cliente' }, mari: { habit: 3, en: [-1.3, -0.5], angle: E, tient: 'juger', voix: 'Le mari' } },
    objets: { coupon: { fait: 'drap', en: [0.6, 0.2], y: 1.3, a: E, cache: true, o: { l: 0.9, h: 1.1, couleur: 0x6a2a20 } } },
    accueil: [['mari', 'prier_non', 'Ne reste pas là, elle va te demander ton avis.']],
    actes: [
      { pas: [[0, 'drapier', 'fait', 'prendre'], [1, 'coupon', 'suit', 'drapier', 0, 1.36, 0.42], [1, 'coupon', 'deplie', 0.8], [1.2, 'drapier', 'tient', 'etaler'], [2, 'drapier', 'dit', 'Touche ! C’est de la laine de prince !'], [3.4, 'cliente', 'fait', 'prendre'], [5.4, 'cliente', 'dit', 'Le prince avait un mouton malade.'], [7.4, 'mari', 'tient', null], [7.6, 'mari', 'fait', 'rire'], [9, 'cliente', 'face', 'mari'], [9.4, 'cliente', 'dit', 'Et toi, tu en penses quoi ?'], [11, 'mari', 'fait', 'peur'], [12.6, 'mari', 'dit', 'Moi ? Rien. Jamais.'], [15, 'cliente', 'face', 'drapier'], [15.4, 'cliente', 'tient', 'disputer'], [16.4, 'cliente', 'dit', 'Trois dirhams, et tu recouds le bord.'], [20, 'drapier', 'dit', 'Trois ! Mes enfants te remercient de les affamer !'], [22.4, 'cliente', 'tient', null], [22.8, 'cliente', 'fait', 'prier_non'], [25, 'coupon', 'montre', false], [25, 'drapier', 'tient', null], [25.4, 'drapier', 'fait', 'saluer'], [25.8, 'drapier', 'dit', 'Trois. Mais je pleure.'], [27.6, 'mari', 'va', 0, -0.5, 1], [28.9, 'mari', 'aupres', 'drapier', 'serrer_main'], [30.4, 'mari', 'ressent', 'amusement'], [30.4, 'mari', 'avec', 'drapier', 'serrer_main', 0.5], [33.6, 'mari', 'va', -1.3, -0.5, 1], [33.8, 'drapier', 'face', O], [34, 'mari', 'ressent', null], [36, 'mari', 'face', E], [36.6, 'mari', 'tient', 'juger']] },
    ],
  },
  {
    id: 'veilleurs', nom: 'Le veilleur qui ne dormait pas', lieu: [28.4, 19.9], heures: [19.8, 5],
    acteurs: { dormeur: { habit: 19, en: [0, 0], angle: N, tient: 'somnoler', voix: 'Le veilleur' }, chef: { habit: 5, en: [5.6, -2.6], angle: O, tient: 'eclairer', voix: 'Le chef des veilleurs' } },
    accueil: [['dormeur', 'peur', 'Qui va là ! Ah, c’est toi. Je… comptais les étoiles.']],
    actes: [
      { pas: [[0, 'dormeur', 'tient', 'somnoler'], [6, 'chef', 'va', 1.4, -1.6, 0.9], [12, 'chef', 'face', 'dormeur'], [14, 'chef', 'dit', 'Tout est calme ?'], [15.6, 'dormeur', 'tient', null], [15.6, 'dormeur', 'fait', 'peur'], [16.4, 'dormeur', 'dit', 'Calme ! Très calme ! Je surveillais avec les oreilles !'], [19, 'chef', 'dit', 'Elles ronflaient, tes oreilles.'], [22, 'dormeur', 'fait', 'saluer'], [25, 'chef', 'va', 5.6, -2.6, 0.9], [30, 'dormeur', 'face', N], [36, 'dormeur', 'tient', 'somnoler'], [60, 'chef', 'face', O]] },
    ],
  },
  {
    id: 'pain', nom: 'Le plateau de pain et le chien', lieu: [-49, 4], heures: [5.8, 9.6, 16.4, 19], portee: 80,
    acteurs: { mitron: { habit: M.grand, en: [0.6, 6.4], angle: N, voix: 'Le petit du four' }, tante: { habit: 13, en: [-0.9, -4.4], angle: 0.2, voix: 'Une voisine' } },
    objets: { plateau: { fait: 'plateau_pain', en: [0.6, 6.4], y: 1.56 } }, betes: { chien: { fait: 'creerChien', o: { graine: 3 }, en: [-1, 8.6], a: N } },
    accueil: [['mitron', 'prier_non', 'Je ne peux pas te saluer, j’ai les pains !', 'Ne le fais pas éternuer, pitié !']],
    actes: [
      { pas: [[0, 'mitron', 'tient', 'porter_tete'], [0, 'plateau', 'suit', 'mitron', 0, 1.5, 0], [1.4, 'mitron', 'va', 0.5, 2, 1.1], [2, 'chien', 'va', 0.2, 3.6, 1.2], [5, 'mitron', 'dit', 'Non. Non, non. Assis. Pas bouger.'], [6, 'mitron', 'va', -0.7, -1, 1.5], [6.6, 'chien', 'va', -0.4, 0.7, 1.7], [8, 'mitron', 'va', 0.7, -3, 1.9], [8.4, 'chien', 'va', 0.6, -1.4, 2], [9.4, 'tante', 'fait', 'chasser'], [9.6, 'tante', 'dit', 'Donne-lui un bout, il te suivra moins !'], [11, 'mitron', 'face', 'chien'], [12, 'mitron', 'dit', 'C’est comme ça qu’ils sont devenus trois !'], [14, 'tante', 'fait', 'rire'], [15, 'chien', 'face', N], [17, 'mitron', 'va', 0.6, 2, 1.1], [18, 'chien', 'va', -0.8, 4, 1.1], [22, 'mitron', 'va', 0.6, 6.4, 1.1], [24, 'chien', 'va', -1, 8.6, 1], [28, 'mitron', 'face', N]] },
    ],
  },
];
