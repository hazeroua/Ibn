/**
 * Les petits métiers et les petits jeux : le porteur d'eau, les échecs et leurs conseillers.
 * [H] les Tunisois préféraient à l'eau des citernes celle d'un puits hors les murs, un peu salée ; les échecs se jouent partout. [P] leur place ici.
 * [F] les gens et leurs mots.
 */
import { creerRegie, direDemain } from './regie.js';
import { fabriquer } from './objets_spectacles.js';
import { habiter } from '../../corps/variete.js';
import './gestes_spectacles.js';

const PI = Math.PI, POSTE = 6;
const dansMain = (m, H, x, y, z, rx, ry, rz) => { if (H && m.parent !== H.ancre('mainD')) { H.ancre('mainD').add(m); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); } };

direDemain([
  [['femme', 'marchand'], 'hier_eau', 'Tu as bu de l’eau du puits salé, hier ? Alors te voilà d’ici. On n’en guérit pas.'],
  [['marchand', 'savant'], 'hier_echecs', 'C’est toi qui as soufflé le coup du cavalier ? Il a perdu. Il te cherche. Gentiment.'], ['porteur', 'hier_echecs', 'Aux échecs, hier, ils étaient deux à jouer et neuf à avoir raison. Dix avec toi.'],
]);

// ——— Le porteur d'eau ———
function regieEau(ctx, SC, outils) {
  const R = creerRegie(ctx, SC), g = SC.acteurs.porteur, outre = fabriquer('outre'), tasse = fabriquer('tasse'), mienne = fabriquer('tasse'); let t = 0, dit = true, n = 0; for (const m of [outre, tasse, mienne]) m.visible = false;
  const APRES = ['C’est salé. …J’en veux encore.', 'On s’habitue. C’est ça qui est inquiétant.', 'Fraîche, un peu salée. Comme la mer, si la mer était polie.'];
  R.proposer({ id: 'sp_eau', texte: 'Boire une tasse', rayon: 2.4, ou: () => g, si: () => t <= 0 && g.etat === POSTE && !ctx.joueur.aCheval, faire: () => {
    R.retenir('hier_eau'); R.dire(g, ['La première est pour Dieu. La deuxième est pour moi.', 'Bois. Si tu fais la grimace, tu n’es pas d’ici.', 'Encore ? Alors tu es d’ici.'][n++ % 3]); t = 6; dit = false; R.son('puiser', g.x, g.z, { volume: 0.8, portee: 14 });
    const a = ctx.joueur.humain?.ancre?.('mainD'); if (a) { a.add(mienne); mienne.position.set(0, -0.01, 0.045); mienne.visible = true; } setTimeout(() => ctx.joueur.jouerGeste?.('sp_boire', { boucle: false }), 1300);
  } });
  return {
    ...R,
    maj(dt, la) {
      R.maj(dt, la); const H = g.corps?.humain; if (H && outre.parent !== H.os.torse) { H.os.torse.add(outre); outre.position.set(0.02, -0.1, -0.2); } outre.visible = !!H && g.etat !== 0; dansMain(tasse, H, 0, -0.01, 0.045, 0, 0, 0); tasse.visible = !!H && g.etat === POSTE;
      if (t > 0) { t -= dt; if (!dit && t < 1.6) { dit = true; const q = APRES[(n - 1) % 3]; ctx.joueur.humain?.parler?.(q); ctx.interface?.rumeur?.('Toi', q, 0, { murmure: true }); } if (t <= 0) mienne.visible = false; }
    },
    fait(verbe, a) { if (verbe === 'verse') R.son('puiser', g.x, g.z, { volume: 0.7, portee: 14 }); else if (verbe === 'tinte') { R.son('boucle', g.x, g.z, { volume: 3.4, hauteur: 0.8, portee: 20 }); } else if (verbe === 'tous') R.reagir(a); },
    liberer() { R.renvoyer(); for (const m of [outre, tasse, mienne]) m.removeFromParent(); },
  };
}
export const EAU = {
  id: 'eau', nom: 'Le porteur d’eau du puits salé', lieu: [28, 0.8], heures: [8, 9.3, 15.9, 18.2], portee: 70, repos: 10, rayon: 3.2, regie: regieEau,
  acteurs: {
    porteur: { en: [0, 0], angle: 0.4, voix: 'Le porteur d’eau', habit: 26, allure: 0.95, modele: habiter('porteur', 9611, { corps: 'voute', age: 0.68, tete: 'foulard' }) },
    dame: { en: [2.3, 1.6], angle: -2.2, voix: 'Une dame', habit: 11, modele: habiter('femme', 9623, { corps: 'ronde', tete: 'long', age: 0.6 }) },
  },
  accueil: [['porteur', 'saluer', 'Eau du puits d’hors les murs ! Un peu salée. Comme il faut.', 'Il a soif, le grand. La fontaine est là. La mienne est pour les connaisseurs.']],
  actes: [
    { pas: [[0, 'porteur', 'tient', 'heler'], [0.4, 'regie', 'tinte'], [0.9, 'regie', 'tinte'], [1.2, 'porteur', 'dit', 'L’eau ! L’eau du bon puits ! Salée juste ce qu’il faut !'], [6, 'porteur', 'tient', null], [6.2, 'porteur', 'va', 1.4, 0.9, 0.9], [8.6, 'porteur', 'face', 'dame'], [9, 'dame', 'dit', 'Celle de la citerne est gratuite.'], [11.6, 'porteur', 'dit', 'Celle de la citerne n’a pas de goût. Même les grenouilles s’ennuient.'], [15, 'regie', 'verse'], [15, 'porteur', 'fait', 'prendre'], [16.4, 'dame', 'fait', 'prendre'], [18.4, 'dame', 'dit', '…Une autre.'], [20.4, 'porteur', 'fait', 'rire'], [22, 'porteur', 'va', -1.8, -1.2, 0.9], [27, 'porteur', 'va', 0, 0, 0.9]] },
    { pas: [[0, 'porteur', 'va', -2, 1.2, 0.8], [4, 'regie', 'tinte'], [4.4, 'regie', 'tinte'], [4.6, 'porteur', 'tient', 'sp_eponger'], [6, 'porteur', 'dit', 'Trente ans que je porte ce puits sur le dos. Il ne diminue pas.'], [10, 'dame', 'va', -0.9, 0.9, 0.8], [12.6, 'dame', 'face', 'porteur'], [13, 'dame', 'dit', 'Et ton fils, il porte ?'], [15, 'porteur', 'tient', null], [15.4, 'porteur', 'dit', 'Lui, il étudie. Il m’a expliqué pourquoi j’ai mal.'], [19, 'dame', 'fait', 'rire'], [21, 'dame', 'va', 2.3, 1.6, 0.8], [23, 'porteur', 'va', 0, 0, 0.8]] },
    { pas: [[0, 'dame', 'va', 1, 0.4, 0.9], [2, 'dame', 'face', 'porteur'], [2, 'porteur', 'face', 'dame'], [2.6, 'dame', 'dit', 'Hier, elle était plus salée.'], [5, 'porteur', 'fait', 'reflechir'], [6.6, 'porteur', 'dit', 'Hier, mon âne a éternué. Juste au-dessus.'], [10, 'dame', 'tient', 'juger'], [12, 'dame', 'dit', 'Je ne veux pas savoir ce que ça veut dire.'], [15, 'porteur', 'fait', 'prier_non'], [17, 'dame', 'tient', null], [17.4, 'dame', 'va', 2.3, 1.6, 0.9], [20, 'regie', 'tinte'], [20.4, 'porteur', 'tient', 'heler'], [26, 'porteur', 'tient', null]] },
  ],
};

// ——— Les échecs, à l'heure de la sieste ———
function regieEchecs(ctx, SC, outils) {
  const R = creerRegie(ctx, SC); let souffle = -1;
  const COUP = [[0, 'blanc', 'face', 'noir'], [0.4, 'blanc', 'fait', 'prendre'], [1.2, 'regie', 'pose'], [1.6, 'noir', 'fait', 'reflechir'], [3.4, 'noir', 'fait', 'prendre'], [4.2, 'regie', 'pose'], [5, 'noir', 'dit', 'Merci, petit. Je prends la tour.'], [7.4, 'blanc', 'fait', 'peur'], [8, 'blanc', 'dit', 'Qui a dit « le cavalier » ? QUI a dit « le cavalier » ?'], [11, 'conseil1', 'fait', 'montrer'], [11.4, 'conseil1', 'dit', 'C’est lui. Je l’avais bien dit, moi : le fou.'], [15, 'conseil2', 'fait', 'rire']];
  R.proposer({ id: 'sp_echecs', texte: 'Souffler un coup : « Le cavalier… »', rayon: 2.2, ou: () => SC, si: () => souffle !== ctx.temps.jour && SC.acteurs.blanc.etat === POSTE && !ctx.joueur.aCheval, faire: () => { souffle = ctx.temps.jour; R.retenir('hier_echecs'); ctx.joueur.jouerGeste?.('montrer'); ctx.joueur.humain?.parler?.('Le cavalier'); outils.jouer(COUP); } });
  return { ...R, fait(verbe, a) { if (verbe === 'pose') R.son('valider', SC.x, SC.z, { volume: 1.6, portee: 9 }); else if (verbe === 'tous') R.reagir(a); }, liberer() { R.renvoyer(); } };
}
export const ECHECS = {
  id: 'echecs', nom: 'Les échecs et leurs conseillers', lieu: [23.2, 17.6], heures: [12.8, 15.2], portee: 60, repos: 14, rayon: 3, regie: regieEchecs,
  acteurs: {
    blanc: { en: [-0.62, 0], angle: PI / 2, assis: true, voix: 'Le joueur aux blancs', habit: 5, modele: habiter('homme', 9711, { corps: 'large', coupe: 'manteau', tete: 'calotte', age: 0.55 }) },
    noir: { en: [0.62, 0], angle: -PI / 2, assis: true, voix: 'Le joueur aux noirs', habit: 28, modele: habiter('vieux', 9726, { corps: 'sec', coupe: 'longue', tete: 'linge' }) },
    conseil1: { en: [-0.3, -1.25], angle: 0.2, tient: 'pencher', voix: 'Un conseiller', habit: 2, modele: habiter('homme', 9731, { corps: 'grand', coupe: 'longue', tete: 'bonnet', age: 0.4 }) },
    conseil2: { en: [0.55, 1.2], angle: PI + 0.3, tient: 'juger', voix: 'L’autre conseiller', habit: 3, modele: habiter('homme', 9748, { corps: 'rond', coupe: 'saroual', tete: 'degarni', age: 0.62 }) },
  },
  decor: [['natte', 0, 0, { l: 1.9, p: 1.3, a: 0 }], ['sp_echiquier', 0, 0, { a: 0, y: 0.02 }], ['cruche_haute', 0.9, 0.75, {}]],
  accueil: [['conseil1', 'saluer', 'Chut. Il réfléchit. Enfin, il transpire.', 'Ton cheval, il joue ? Il jouerait mieux.']],
  actes: [
    { pas: [[0, 'blanc', 'fait', 'reflechir'], [3, 'conseil1', 'dit', 'La tour.'], [5, 'conseil2', 'dit', 'Surtout pas la tour.'], [7.4, 'blanc', 'fait', 'prendre'], [8.2, 'regie', 'pose'], [9, 'conseil1', 'dit', 'J’avais dit la tour.'], [11.6, 'noir', 'fait', 'prendre'], [12.4, 'regie', 'pose'], [13, 'noir', 'dit', 'Merci pour la tour.'], [15.4, 'conseil2', 'fait', 'rire'], [17, 'blanc', 'face', 'conseil1'], [17.4, 'blanc', 'dit', 'Toi, tu ne joues plus.'], [19.6, 'conseil1', 'dit', 'Mais je ne joue pas !'], [22, 'blanc', 'dit', 'Et tu perds quand même.'], [26, 'blanc', 'face', PI / 2]] },
    { pas: [[0, 'noir', 'tient', 'somnoler'], [4, 'blanc', 'fait', 'prendre'], [4.8, 'regie', 'pose'], [6, 'blanc', 'dit', 'Échec.'], [10, 'blanc', 'dit', 'Échec, j’ai dit.'], [13, 'conseil2', 'dit', 'Il dort.'], [15, 'blanc', 'fait', 'prendre'], [15.6, 'regie', 'pose'], [16.4, 'conseil1', 'dit', 'Tu as joué deux fois !'], [18.4, 'blanc', 'dit', 'Lui aussi, il pouvait.'], [21, 'noir', 'tient', null], [21.4, 'noir', 'fait', 'prendre'], [22.2, 'regie', 'pose'], [22.8, 'noir', 'dit', 'Mat.'], [24.6, 'conseil2', 'fait', 'rire'], [25, 'blanc', 'fait', 'peur'], [27, 'noir', 'tient', 'somnoler'], [36, 'noir', 'tient', null]] },
    { pas: [[0, 'conseil1', 'tient', 'disputer'], [0.4, 'conseil1', 'dit', 'Le roi à gauche, c’est de la lâcheté !'], [3.4, 'conseil2', 'tient', 'disputer'], [3.8, 'conseil2', 'dit', 'Le roi à gauche, c’est de la sagesse !'], [7.4, 'conseil1', 'dit', 'Mon oncle a perdu comme ça !'], [10, 'conseil2', 'dit', 'Ton oncle perdait à tout !'], [13, 'noir', 'face', 'blanc'], [13.4, 'noir', 'dit', 'Tu avais bougé ton roi, toi ?'], [16, 'blanc', 'dit', 'Non. C’est encore à toi de jouer.'], [18.4, 'noir', 'dit', 'Laisse. Écoute-les. C’est mieux que la partie.'], [22, 'conseil1', 'tient', 'pencher'], [22, 'conseil2', 'tient', 'juger'], [23, 'blanc', 'fait', 'rire']] },
  ],
};
