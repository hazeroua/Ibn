/**
 * Les musiciens du soir : une peau, des cordes, un roseau, assis en rond autour d'une lampe. Un garçon tape des mains, un vieux pleure.
 * [H] le tambour de terre, la flûte et la cithare (qanun) sont nommés par Ibn Khaldoun ; [P] leur veillée ici ; [F] leurs mots.
 * Peau et cordes sont de vrais enregistrements ; le roseau est l'instrument du jeu. Aucune voix chantée : on n'en fabrique pas.
 * Rare, court, à l'endroit exact : une phrase, un silence. Tout se tait à l'appel.
 */
import { creerFeux } from '../../../coeur/rendu/flammes.js';
import { creerRegie, direDemain } from './regie.js';
import { creerMusique } from './sons.js';
import { fabriquer } from './objets_spectacles.js';
import { habiter } from '../../corps/variete.js';
import { tenirFlute } from './tenir_flute.js';
import './gestes_spectacles.js';

const POSTE = 6, HEURES = [19.7, 22.6];
const CORDES = { inst: 'qanun', tonique: 220, volume: 0.42 }, ROSEAU = { inst: 'ney', tonique: 220, volume: 0.3 };
const AIRS = {
  plainte: { mode: 'saba', unite: 0.8, texte: '0:1 1:.5 2:.5 3~:2 2:.5 1:.5 2^:1 0%:3' }, reponse: { mode: 'saba', unite: 0.8, texte: '3:.5 2:.5 1:1 2:.5 1:.5 0~:3' }, souffle: { mode: 'saba', unite: 0.9, texte: '4%:3 3:.5 2:.5 1:1 0%:4' },
  gai: { mode: 'dhil', unite: 0.34, texte: '0:1 2:.5 3:.5 4:1 3:.5 2:.5 3^:1 2:1 1:1 2:2' }, gai2: { mode: 'dhil', unite: 0.34, texte: '4:1 5:.5 4:.5 3:1 2:1 3:.5 2:.5 1:1 0~:3' }, gai3: { mode: 'dhil', unite: 0.34, texte: '7:1 6:.5 5:.5 4:1 5:.5 4:.5 3:1 2:1 0:3' },
  casse: { mode: 'rast', unite: 0.5, texte: '0:.5 2:.5 4:.5 7!:.3' },
};
const JOUER = [[0, 'cordes', 'tient', 'sp_cithare'], [0, 'peau', 'tient', 'sp_tambour'], [0, 'vieux', 'tient', null]];
const FINIR = (t) => [[t, 'regie', 'bat', 0], [t, 'cordes', 'tient', null], [t, 'peau', 'tient', null], [t, 'roseau', 'tient', null], [t, 'mains', 'tient', null]];

const ACTES = [
  // La plainte
  { pas: [
    ...JOUER.slice(0, 1), [0.4, 'regie', 'joue', 'cordes', 'plainte'], [6, 'regie', 'bat', 1], [6, 'peau', 'tient', 'sp_tambour'], [8.6, 'regie', 'joue', 'cordes', 'reponse'], [14.6, 'roseau', 'tient', 'sp_flute'], [15, 'regie', 'joue', 'roseau', 'souffle'], [18, 'vieux', 'tient', 'sp_pleurer'], [18, 'vieux', 'humeur', 'triste'], [21, 'mains', 'face', 'vieux'], [24, 'regie', 'joue', 'cordes', 'plainte'], ...FINIR(32),
    [34, 'mains', 'dit', 'Tu pleures, grand-père ? C’est ton pays ?'], [37, 'vieux', 'dit', 'C’est ma sœur.'], [39.4, 'mains', 'dit', 'Elle est morte ?'], [41.4, 'vieux', 'tient', null], [41.6, 'vieux', 'dit', 'Non. Elle a épousé le flûtiste.'], [44, 'roseau', 'fait', 'saluer'], [45, 'regie', 'tous', 'rire', 'joie'], [47, 'vieux', 'humeur', null], [52, 'regie', 'fin'],
  ] },
  // Celui qui tape à côté
  { pas: [
    ...JOUER, [0.2, 'regie', 'bat', 2], [1.6, 'regie', 'joue', 'cordes', 'gai'], [4, 'mains', 'tient', 'sp_mains'], [5.4, 'regie', 'joue', 'cordes', 'gai2'], [9.4, 'regie', 'joue', 'cordes', 'gai3'], [11, 'peau', 'face', 'mains'], [11, 'cordes', 'face', 'mains'], [13.4, 'regie', 'joue', 'cordes', 'gai'], ...FINIR(17), [17.6, 'peau', 'dit', 'Toi. Tes mains. Elles se connaissent ?'], [20.4, 'mains', 'dit', 'Je tape quand je suis content !'], [23, 'peau', 'dit', 'Sois content plus régulièrement.'], [25, 'regie', 'tous', 'rire', 'joie'],
    [28, 'cordes', 'face', 'peau'], ...JOUER.slice(0, 2).map(([, ...q]) => [28.4, ...q]), [28.6, 'regie', 'bat', 2], [29.4, 'regie', 'joue', 'cordes', 'gai2'], [30, 'mains', 'tient', 'sp_mains'], [33.4, 'regie', 'joue', 'cordes', 'gai3'], ...FINIR(37), [37.4, 'regie', 'tous', 'applaudir', 'joie'], [44, 'regie', 'fin'],
  ] },
  // La corde casse
  { pas: [
    ...JOUER.slice(0, 1), [0.4, 'cordes', 'dit', 'Celle-ci, je la tiens de mon maître. Écoutez bien.'], [4, 'regie', 'joue', 'cordes', 'gai'], [7.6, 'regie', 'joue', 'cordes', 'casse'], [8.7, 'regie', 'claque'], [8.8, 'cordes', 'tient', null], [8.8, 'cordes', 'fait', 'sp_recul'], [8.9, 'mains', 'fait', 'sp_recul'], [11, 'vieux', 'dit', 'C’était très beau.'], [13.4, 'cordes', 'dit', 'C’était la corde.'], [15.6, 'vieux', 'dit', 'Joue la même, demain.'], [17.6, 'regie', 'tous', 'rire', 'joie'],
    [19, 'roseau', 'tient', 'sp_flute'], [19.4, 'regie', 'joue', 'roseau', 'souffle'], [24, 'cordes', 'fait', 'recoudre'], ...FINIR(29), [31, 'regie', 'tous', 'applaudir'], [38, 'regie', 'fin'],
  ] },
];
const POUR_TOI = [
  ...JOUER, [0, 'peau', 'face', 'joueur'], [0.3, 'peau', 'dit', 'Pour toi, celle qui se joue debout. On la jouera assis.'], [2.4, 'regie', 'bat', 2], [3.6, 'regie', 'joue', 'cordes', 'gai3'], [5, 'mains', 'tient', 'sp_mains'], [7.4, 'regie', 'joue', 'cordes', 'gai'], [11.2, 'regie', 'joue', 'cordes', 'gai2'], [15.2, 'regie', 'joue', 'cordes', 'gai3'], ...FINIR(19), [19.4, 'regie', 'tous', 'applaudir', 'joie'], [21, 'vieux', 'dit', 'Il a payé, et il a l’air triste. C’est un savant.'], [27, 'regie', 'fin'],
];
/** Le cortège de la noce (vivant/calendrier.js) passe au nord : la peau reprend son pas, et le vieux se souvient. */
const NOCE = [
  ...FINIR(0), [0.4, 'mains', 'dit', 'La noce ! C’est la noce !'], ...['peau', 'cordes', 'roseau', 'mains', 'vieux'].map((n) => [0.8, n, 'face', 'cortege']), [2.6, 'peau', 'tient', 'sp_tambour'], [2.8, 'regie', 'bat', 2], [4, 'mains', 'tient', 'sp_mains'], [7, 'vieux', 'dit', 'Ma sœur avait deux lanternes de plus.'], [10.4, 'roseau', 'dit', 'Je sais. C’est moi qui les portais.'], [13, 'cordes', 'fait', 'rire'], [15, 'regie', 'tous', 'applaudir', 'joie'], ...FINIR(24), [26, 'regie', 'fin'],
];
direDemain([
  [['femme', 'marchand'], 'hier_musique', 'Tu étais là, hier soir, près de la lampe ? Le vieux a encore raconté sa sœur ?'], [['gamin', 'porteur'], 'hier_musique', 'Hier, ils ont joué pour toi. J’ai tapé des mains. C’était moi, le bruit bizarre.'],
]);

function regie(ctx, SC, outils) {
  const R = creerRegie(ctx, SC), M = { cordes: creerMusique(ctx, 15), roseau: creerMusique(ctx, 15) }, v3 = { x: 0, y: 0, z: 0, etat: POSTE, assis: false, angle: 0 }, A = SC.acteurs; let rythme = 0, tb = 0, coup = 0, paye = -1, muet = true, noce = -1; A.joueur = v3;
  const tambour = fabriquer('darbouka'), cithare = fabriquer('cithare'), flute = fabriquer('flute', { l: 0.52 }); for (const m of [tambour, cithare, flute]) m.visible = false;
  // Motifs : [temps, coup, force] ; le premier est lent comme un cœur
  const MOTIFS = [null, { n: 2.4, c: [[0, 'cadre', 0.7], [1.2, 'sec', 0.4], [1.8, 'sec', 0.3]] }, { n: 1.36, c: [[0, 'grave', 1], [0.34, 'clair', 0.7], [0.68, 'grave', 0.7], [0.85, 'sec', 0.5], [1.02, 'clair', 0.8]] }];
  R.curieux([[-2.3, -1.9, { assis: true, gestes: [null, 'applaudir'] }], [2.2, -2, { tenue: 'femme', gestes: [null, 'reflechir'] }], [3.1, 0.6, { tenue: 'porteur', gestes: [null, 'applaudir'] }]]);
  R.proposer({ id: 'sp_musique', texte: 'Donner une pièce aux musiciens', rayon: 2.8, ou: () => SC, si: () => R.riche() && paye !== ctx.temps.jour && A.peau.etat === POSTE && !ctx.joueur.aCheval, faire: () => { if (!R.payer()) return; paye = ctx.temps.jour; R.retenir('hier_musique'); outils.jouer(POUR_TOI); } });
  const temps = { value: 0 }, flamme = creerFeux([{ type: 'huile', x: SC.x, y: outils.sol(SC.x, SC.z) + 0.385, z: SC.z - 0.153, taille: 1.3 }], temps, { particules: false }); flamme.visible = false; ctx.scene.add(flamme);
  const taire = () => { rythme = 0; M.cordes.taire(); M.roseau.taire(); };
  const tenir = (m, H, os, x, y, z, rx, ry, rz, oui) => { if (H && m.parent !== H.os[os]) { H.os[os].add(m); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); } m.visible = !!H && oui; };
  return {
    ...R,
    maj(dt, la) {
      const h = ctx.temps.heure; flamme.visible = h > 18 || h < 5.5; temps.value = (temps.value + dt) % 1000;
      R.maj(dt, la); const p = ctx.joueur.position; v3.x = p.x; v3.y = p.y; v3.z = p.z; const k = la && !ctx.priere?.enCours ? 1 : 0; if (!k && !muet) taire(); muet = !k;
      const tete = k ? ctx.vivant?.parties?.calendrier?.joues?.get('noce')?.gens?.[0]?.g : null; if (tete && noce !== ctx.temps.jour && Math.hypot(tete.x - SC.x, tete.z - SC.z) < 32) { noce = ctx.temps.jour; A.cortege = tete; outils.jouer(NOCE); }
      M.cordes.maj(dt, A.cordes.x, A.cordes.z, k); M.roseau.maj(dt, A.roseau.x, A.roseau.z, k);
      const P = A.peau.corps?.humain, C = A.cordes.corps?.humain, F = A.roseau.corps?.humain, ici = (g) => g.etat === POSTE;
      tenir(tambour, P, 'torse', 0.13, -0.17, 0.2, 1.25, 0.5, 0.1, ici(A.peau)); tenir(cithare, C, 'bassin', 0, 0.1, 0.27, 0.16, 0, 0, ici(A.cordes) && !!A.cordes.assis); tenirFlute(flute, F, A.roseau.tient === 'sp_flute');
      const m = MOTIFS[rythme]; if (m && k && SC.dj < 40) { tb += dt; if (tb >= m.n) { tb -= m.n; coup = 0; } while (coup < m.c.length && tb >= m.c[coup][0]) { const q = m.c[coup++]; R.son(q[1], A.peau.x, A.peau.z, { vrai: true, volume: q[2] * 0.55, portee: 16 }); } } else { tb = 0; coup = 0; }
    },
    fait(verbe, a, b) {
      if (verbe === 'joue') M[a].dire({ ...(a === 'cordes' ? CORDES : ROSEAU), ...AIRS[b] }); else if (verbe === 'bat') { rythme = a; tb = 0; coup = 0; } else if (verbe === 'claque') { R.son('boucle', A.cordes.x, A.cordes.z, { volume: 5, hauteur: 0.7, portee: 16 }); } else if (verbe === 'tous') R.reagir(a, b); else if (verbe === 'fin') taire();
    },
    ranger: taire,
    cacher() { R.cacher(); taire(); flamme.visible = false; tambour.visible = cithare.visible = flute.visible = false; },
    liberer() { R.renvoyer(); taire(); flamme.userData.liberer?.(); flamme.removeFromParent(); for (const m of [tambour, cithare, flute]) m.removeFromParent(); },
  };
}

export const MUSICIENS_PLACE = {
  id: 'musiciens', nom: 'Les musiciens du soir', lieu: [40, 20.4], heures: HEURES, portee: 70, repos: 16, rayon: 4, regie, reste: true,
  acteurs: {
    peau: { en: [-0.75, 0.75], angle: 2.6, assis: true, voix: 'Le joueur de tambour', habit: 28, modele: habiter('homme', 9311, { corps: 'rond', coupe: 'longue', tete: 'calotte', age: 0.6 }) },
    cordes: { en: [0.5, 0.85], angle: -2.6, assis: true, voix: 'Le joueur de cithare', habit: 28, modele: habiter('homme', 9324, { corps: 'sec', coupe: 'riche', tete: 'turban', age: 0.5 }) },
    roseau: { en: [1.3, -0.7], angle: -1.2, assis: true, voix: 'Le flûtiste', habit: 26, modele: habiter('homme', 9337, { corps: 'grand', coupe: 'burnous', tete: 'nu', age: 0.34 }) },
    mains: { en: [-1.3, -0.4], angle: 1.3, assis: true, voix: 'Un garçon', habit: 21, modele: habiter('ado', 9341, {}) },
    vieux: { en: [1.8, 0.45], angle: -1.75, assis: true, voix: 'Un vieux', habit: 28, modele: habiter('vieux', 9358, { corps: 'voute', coupe: 'capuche' }) },
  },
  decor: [['natte', 0, 0.75, { l: 2.6, p: 1.5, a: 0 }], ['sp_lampe', 0, -0.3, {}]],
  accueil: [['mains', 'saluer', 'Assieds-toi ! Il reste de la natte. Un peu.', 'Ton cheval aime la musique ? Alors qu’il se taise.']],
  actes: ACTES,
};
