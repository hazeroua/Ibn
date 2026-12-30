/**
 * Ce qu'on dit du jour, de la veille et de vous. Mêmes règles que recit/paroles.js : la plus précise gagne, puis se tait longtemps.
 * Faits lus ici : auj_x, hier_x (calendrier.js) ; etal_renverse, etal_repare, etal_releve, porte_aidee, duel_j1 à j3 (memoire.js). [F]
 */
import { PHRASES } from '../recit/paroles.js';

const f = (rue, fait, t, plus = {}) => ({ s: 'F', rue, si: { fait, ...plus }, t });
const MOTS = [
  // ---- Hier ----
  f(['femme', 'marchand'], 'hier_noce', 'Les tambours d’hier soir… J’ai dormi une heure. Mais quelle heure !'), f('gamin', 'hier_noce', 'Hier j’ai suivi la noce jusqu’au bout. Le bout, c’était chez ma tante.'),
  f('porteur', 'hier_navire', 'J’ai porté quarante jarres hier. Le bateau est reparti plus léger que mon dos.'), f('marchand', 'hier_navire', 'Tu as raté le navire ? Moi aussi. J’étais devant, mais j’ai hésité.'),
  f(['nomade', 'marchand'], 'hier_caravane', 'Les dattes d’hier, il n’en reste que les noyaux. Et le vendeur les reprend.'), f('gamin', 'hier_caravane', 'Un dromadaire m’a regardé hier. Longtemps. Je crois qu’il m’a jugé.'),
  f('femme', 'hier_grand_marche', 'Au marché d’hier, elle a acheté des oignons pour l’année. On va le savoir toute l’année.'), f('marchand', 'hier_grand_marche', 'Hier, j’ai tout vendu. Aujourd’hui, j’ai des remords et plus de marchandise.'),
  f(['porteur', 'marchand'], 'hier_charge_renversee', 'La charrette d’hier ? Trente personnes pour donner un avis. Une pour pousser. Moi.'), f('femme', 'hier_puits_sec', 'L’eau est revenue cette nuit. Les disputes de la file, elles, sont restées.'),
  f(['femme', 'savant'], 'hier_orage', 'L’orage d’hier a lavé la rue. Ne t’inquiète pas, ça ne durera pas.'), f('marchand', 'hier_orage', 'Hier, sous l’auvent, nous étions douze. J’ai fait la connaissance de tous les coudes.'),
  f('savant', 'hier_crieur', 'Le crieur s’est trompé de jour hier. Personne ne l’a repris : il crie bien.'), f('femme', 'hier_farine', 'On a suivi la farine jusqu’au four. Le boulanger dit que c’était la sienne. Forcément.'),
  f('femme', 'hier_trousseau', 'Sept coffres. J’ai compté. Sa belle-mère aussi, à voix haute.'), f(['marchand', 'savant'], 'hier_boutique_fermee', 'Il a rouvert ce matin. On lui a demandé pourquoi. Il a demandé pourquoi quoi.'),
  // ---- Aujourd'hui ----
  f(['marchand', 'femme'], 'auj_boutique_fermee', 'C’est fermé, là. Non, je ne sais pas. Et si je savais, je ferais la même tête.'), f(['femme', 'porteur'], 'auj_puits_sec', 'La fontaine tousse depuis l’aube. Ma jarre fait la queue pour moi.'),
  f(['porteur', 'marchand'], 'auj_charge_renversee', 'Au bout du souk, c’est bouché. Une roue. Et vingt experts en roues.'), f(['savant', 'marchand'], 'auj_mur', 'Ce mur penchait déjà du temps de mon père. Ils disent trois jours. Mon père disait trois jours.'),
  f(['femme', 'marchand'], 'auj_navire', 'De l’huile d’ailleurs ! La nôtre est meilleure. Je vais quand même sentir.', { heure: [7, 18] }), f(['nomade', 'gamin'], 'auj_caravane', 'Les bêtes sont couchées devant Bab Jedid. N’en réveille aucune, elles comptent les pas.', { heure: [6, 18] }),
  f(['femme', 'gamin'], 'auj_noce', 'C’est ce soir ! Après la dernière prière. Tu entendras avant de voir.', { heure: [8, 20] }), f('femme', 'auj_trousseau', 'Regarde sans regarder. Comme tout le monde.', { heure: [8.6, 15] }),
  f(['femme', 'gamin'], 'auj_lampes_seuils', 'Une lampe par seuil, ce soir. La mienne fume, mais elle a du mérite.', { heure: [17, 23] }), f(['marchand', 'femme'], 'auj_grand_marche', 'Jour de marché : tout est moins cher, sauf ce que tu veux.', { heure: [5, 14] }),
  f(['porteur', 'savant'], 'auj_ble', 'Trois témoins pour mesurer un sac. Au quatrième, on recommence.', { heure: [6, 13] }), f('marchand', 'auj_teinturiers', 'Ne passe pas dessous avec du blanc. Enfin, passe : c’est toi qui portes.', { heure: [6, 18] }), f('porteur', 'auj_farine', 'Je me demandais pourquoi le sac était si léger. Suis le blanc, tu comprendras.', { heure: [6, 12] }),
  // ---- Vous ----
  f(['marchand', 'femme'], 'etal_renverse', 'C’est lui, l’étal de fruits ? Il marche moins vite, quand il est à pied.'), f('gamin', 'etal_renverse', 'Les grenades ont roulé jusqu’ici ! J’en ai rendu une. Presque deux.'),
  f(['marchand', 'femme'], 'etal_repare', 'Il a remis une planche neuve à son étal. Il montre la planche à tout le monde.'), f(['marchand', 'savant'], 'etal_releve', 'Tu as ramassé ses fruits un par un ? Il dit que tu en as oublié trois. Il est content.'),
  f(['femme', 'savant'], 'porte_aidee', 'La vieille dame de la rue des Potiers laisse sa porte ouverte, maintenant. Elle dit que quelqu’un sait la tenir.'),
  f('gamin', 'balle_rendue', 'C’est toi qui as renvoyé la balle ! On t’a gardé une place. Loin derrière. Personne n’en veut.'), f(['femme', 'marchand'], 'balle_rendue', 'Depuis hier, les petits jouent devant chez moi. Il paraît que c’est grâce à toi. Merci. Enfin…'),
  f(['porteur', 'marchand'], 'porteur_bouscule', 'Depuis hier, je porte à gauche. Les chevaux passent à droite, j’ai vérifié.'), f('femme', 'porteur_bouscule', 'La jarre d’hier ? Elle fuyait déjà. Tu lui as rendu service, au fond. Tout au fond.'),
  f(['femme', 'savant'], 'chat_nourri', 'Le chat du mur a un coussin, maintenant. Moi, je dors sur une natte.'), f('gamin', 'chat_nourri', 'Le chat t’attend. Il fait semblant que non, mais il t’attend.'),
  f(['garde', 'porteur', 'marchand'], 'veilleur_aide', 'Le veilleur a sorti un second tabouret. Il ne dit pas pour qui. Il regarde la rue.'),
  f(['porteur', 'marchand', 'femme'], 'brique_posee', 'Tu vois la brique de travers ? C’est la tienne. Le maçon n’a pas voulu qu’on y touche.'),
  // ---- Bou Saïd : l'histoire grossit ----
  f(['marchand', 'femme'], 'duel_j1', 'Tu étais là, hier ? Le petit a répondu à Bou Saïd. Trois fois !', { quand: 'libre' }), f(['porteur', 'marchand'], 'duel_j2', 'Cinq réponses, je te dis ! Et Bou Saïd est tombé de son tabouret.', { quand: 'libre' }), f(['gamin', 'femme', 'nomade'], 'duel_j3', 'Il l’a fait taire en vers. Debout sur un cheval. Le cheval aussi a répondu.', { quand: 'libre' }),
];
/** Ce que disent sur le moment ceux que l'on a gênés, ou aidés. */
export const PLAINTES = {
  renverse: ['Mes grenades ! Elles étaient rangées par taille !', 'Une matinée pour faire la pyramide. Une ! Et toi, un pas de cheval.', 'Ne bouge plus. Tu en as une sous le sabot.'],
  merci: ['Bon. Elles sont mieux rangées qu’avant. Ne le répète pas.', 'Tiens, prends-en une. Celle qui a roulé le plus loin.', 'On ne m’avait jamais renversé aussi poliment.'],
  bouscule: ['Ma jarre ! Bon. Elle était lourde, aussi.', 'Doucement ! J’ai deux jambes, lui quatre, et c’est moi qui m’écarte !'], veilleur: ['Du bois sec ! Assieds-toi, la nuit est longue et mes histoires aussi.'], brique: ['Un peu de travers. Laisse. Comme ça, je saurai que c’est la tienne.'],
  porte: ['Tiens-la, tiens-la ! Voilà. Elle n’écoute que les gens têtus.'],
};
const POIDS = { fait: 4, heure: 2, quand: 1 }; let fait = false;
export function installerParoles() {
  if (fait) return; fait = true;
  for (const p of MOTS) { let h = 5381; for (let i = 0; i < p.t.length; i++) h = ((h * 33) ^ p.t.charCodeAt(i)) >>> 0; p.cle = h.toString(36); p.poids = 0; for (const c in p.si) p.poids += POIDS[c] ?? 0; PHRASES.push(p); }
}
