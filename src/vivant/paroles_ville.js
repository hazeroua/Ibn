/**
 * Ce qu'on dit de l'orage d'hier et de vous. Mêmes règles que recit/paroles.js : la plus précise gagne, puis se tait longtemps.
 * Faits lus ici : hier_orage (calendrier.js) ; etal_renverse, etal_repare, etal_releve, porte_aidee, duel_j1 à j3 (memoire.js). [F]
 */
import { PHRASES } from '../recit/paroles.js';

const f = (rue, fait, t, plus = {}) => ({ s: 'F', rue, si: { fait, ...plus }, t });
const MOTS = [
  // ---- Hier ----
  f(['femme', 'savant'], 'hier_orage', 'L’orage d’hier a lavé la rue. Ne t’inquiète pas, ça ne durera pas.'), f('marchand', 'hier_orage', 'Hier, sous l’auvent, nous étions douze. J’ai fait la connaissance de tous les coudes.'),
  // ---- Vous ----
  f(['marchand', 'femme'], 'etal_renverse', 'C’est lui, l’étal de fruits ? Il marche moins vite, quand il est à pied.'), f('gamin', 'etal_renverse', 'Les grenades ont roulé jusqu’ici ! J’en ai rendu une. Presque deux.'),
  f(['marchand', 'femme'], 'etal_repare', 'Il a remis une planche neuve à son étal. Il montre la planche à tout le monde.'), f(['marchand', 'savant'], 'etal_releve', 'Tu as ramassé ses fruits un par un ? Il dit que tu en as oublié trois. Il est content.'),
  f(['femme', 'savant'], 'porte_aidee', 'La vieille dame de la rue des Potiers laisse sa porte ouverte, maintenant. Elle dit que quelqu’un sait la tenir.'),
  f('gamin', 'balle_rendue', 'C’est toi qui as renvoyé la balle ! On t’a gardé une place. Loin derrière. Personne n’en veut.'), f(['femme', 'marchand'], 'balle_rendue', 'Depuis hier, les petits jouent devant chez moi. Il paraît que c’est grâce à toi. Merci. Enfin…'),
  f(['porteur', 'marchand'], 'porteur_bouscule', 'Depuis hier, je porte à gauche. Les chevaux passent à droite, j’ai vérifié.'), f('femme', 'porteur_bouscule', 'La jarre d’hier ? Elle fuyait déjà. Tu lui as rendu service, au fond. Tout au fond.'),
  f(['femme', 'savant'], 'chat_nourri', 'Le chat du mur a un coussin, maintenant. Moi, je dors sur une natte.'), f('gamin', 'chat_nourri', 'Le chat t’attend. Il fait semblant que non, mais il t’attend.'),
  f(['garde', 'porteur', 'marchand'], 'veilleur_aide', 'Le veilleur a sorti un second tabouret. Il ne dit pas pour qui. Il regarde la rue.'),
  // ---- Bou Saïd : l'histoire grossit ----
  f(['marchand', 'femme'], 'duel_j1', 'Tu étais là, hier ? Le petit a répondu à Bou Saïd. Trois fois !', { quand: 'libre' }), f(['porteur', 'marchand'], 'duel_j2', 'Cinq réponses, je te dis ! Et Bou Saïd est tombé de son tabouret.', { quand: 'libre' }), f(['gamin', 'femme', 'nomade'], 'duel_j3', 'Il l’a fait taire en vers. Debout sur un cheval. Le cheval aussi a répondu.', { quand: 'libre' }),
];
/** Ce que disent sur le moment ceux que l'on a gênés, ou aidés. */
export const PLAINTES = {
  renverse: ['Mes grenades ! Elles étaient rangées par taille !', 'Une matinée pour faire la pyramide. Une ! Et toi, un pas de cheval.', 'Ne bouge plus. Tu en as une sous le sabot.'],
  merci: ['Bon. Elles sont mieux rangées qu’avant. Ne le répète pas.', 'Tiens, prends-en une. Celle qui a roulé le plus loin.', 'On ne m’avait jamais renversé aussi poliment.'],
  bouscule: ['Ma jarre ! Bon. Elle était lourde, aussi.', 'Doucement ! J’ai deux jambes, lui quatre, et c’est moi qui m’écarte !'], veilleur: ['Du bois sec ! Assieds-toi, la nuit est longue et mes histoires aussi.'],
  porte: ['Tiens-la, tiens-la ! Voilà. Elle n’écoute que les gens têtus.'],
};
const POIDS = { fait: 4, heure: 2, quand: 1 }; let fait = false;
export function installerParoles() {
  if (fait) return; fait = true;
  for (const p of MOTS) { let h = 5381; for (let i = 0; i < p.t.length; i++) h = ((h * 33) ^ p.t.charCodeAt(i)) >>> 0; p.cle = h.toString(36); p.poids = 0; for (const c in p.si) p.poids += POIDS[c] ?? 0; PHRASES.push(p); }
}
