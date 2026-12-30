import { HISTOIRE } from '../../regions/region.js';

/**
 * Al-Abili, en deux rencontres. [H] il arrive à Tunis avec l'armée du sultan, en 1347 ; [F] la mule, son caractère et ses mots.
 * Tant qu'il n'a pas dit son nom, l'écran l'appelle « Le vieil homme à la mule » (qui: 'vieux').
 */
const CHOIX = [
  { texte: 'Et elle, elle s’appelle comment ?', suite: [{ qui: 'vieux', texte: 'Elle refuse de le dire.' }, { qui: 'vieux', texte: 'Moi, c’est al-Abili.' }] },
  { texte: 'Vous êtes avec l’armée ?', suite: [{ qui: 'vieux', texte: 'Derrière. C’est là qu’on lit le mieux.' }, { qui: 'vieux', texte: 'Al-Abili. C’est mon nom.' }] },
  { texte: 'Qu’est-ce que vous lisez ?', suite: [{ qui: 'vieux', texte: 'La fin. La mule a mangé le début.' }, { qui: 'vieux', texte: 'Al-Abili. C’est mon nom, pas le titre.' }] },
];
const SUITE = [
  { qui: 'ibn', texte: 'Vous ne m’avez toujours pas dit votre nom.' },
  { qui: 'vieux', texte: 'Tu ne me l’as pas demandé.' },
  { qui: 'ibn', texte: 'Si ! Du haut du rempart !' },
  { qui: 'vieux', texte: 'Ah. Je croyais que tu parlais à la mule.', geste: 'rire', choix: CHOIX },
  { histoire: true, qui: 'abili', texte: 'On m’a parlé d’un garçon qui a fait taire un conteur, avec un puits.' },
  { histoire: true, qui: 'ibn', texte: 'C’était moi !' },
  { histoire: true, qui: 'abili', texte: 'Dommage. J’aimais bien le conteur.' },
  { qui: 'abili', texte: 'Reviens me voir. Si tu me trouves. Ça dépend d’elle.' },
];
export const TROUVE = [
  { qui: 'ibn', texte: 'Trente mille et un !' },
  { qui: 'vieux', texte: 'Et la mule ?' },
  { qui: 'ibn', texte: '… Trente mille et deux.' },
  { qui: 'vieux', texte: 'Voilà. Elle boudait.' },
  ...SUITE,
];
/** Vieille sauvegarde : il n'a jamais vu passer la mule sous le rempart. */
export const TROUVE_SANS = [
  { histoire: true, qui: 'vieux', texte: 'C’est toi, là-haut, qui comptais au lieu de crier ? Combien ?' },
  { histoire: true, qui: 'ibn', texte: 'Trente mille.' },
  { histoire: true, qui: 'vieux', texte: 'Tu en as oublié un.' },
  { histoire: true, qui: 'ibn', texte: 'Qui ?' },
  { histoire: true, qui: 'vieux', texte: 'Moi.' },
  { qui: 'ibn', texte: 'Et vous êtes qui ?', choix: CHOIX },
  ...SUITE.slice(4),
].filter((l) => HISTOIRE || !l.histoire);
