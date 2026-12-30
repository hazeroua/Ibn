/**
 * Le montreur de singe : le singe « dit l'avenir » en choisissant une noix, une fève ou un caillou ; son maître traduit, et s'arrange.
 * [P] le métier et sa place ici ; [F] les gens et leurs mots. On rit de la prédiction, jamais de ceux qui prient.
 * Une pièce, et il s'occupe du joueur. Trop près, il crie. Un cheval, et il se cache la tête.
 * De temps en temps, sans prévenir, il vole le beignet du gamin et va le manger sur l'épaule de son maître.
 */
import { Vector3 } from 'three';
import { creerSinge } from './singe.js';
import { creerRegie, direDemain } from './regie.js';
import { fabriquer } from './objets_spectacles.js';
import { habiter } from '../../corps/variete.js';
import './gestes_spectacles.js';

const N = Math.PI, POSTE = 6, HAUT = 0.312, SORTS = { noix: 0.09, feve: 0, caillou: -0.09 };

const ACTES = [
  // Le caillou
  { pas: [
    [0, 'client', 'va', -0.35, -1.15, 0.9], [2.4, 'client', 'face', 'bete'], [2.6, 'client', 'dit', 'Mon bateau. Il rentre quand ?'], [4.6, 'maitre', 'face', 'bete'], [5, 'maitre', 'dit', 'Il réfléchit. Ne le regarde pas dans les yeux, il se trompe.'], [6, 'regie', 'singe', 'gratte', 2.4], [9, 'regie', 'montre', 'caillou', 3], [10, 'petit', 'dit', 'Le caillou !'], [11.6, 'maitre', 'dit', 'Le caillou. Très bon. Un bateau solide.'],
    [14.4, 'client', 'dit', 'Hier, le caillou, c’était « il a coulé ».'], [17.4, 'maitre', 'face', 'client'], [17.8, 'maitre', 'dit', 'Hier, tu n’avais pas payé.'], [20, 'petit', 'fait', 'rire'], [20.2, 'regie', 'tous', 'rire', 'joie'], [21, 'client', 'tient', 'juger'], [24, 'client', 'tient', null], [24.4, 'client', 'fait', 'prendre'], [25.4, 'regie', 'singe', 'tend', 2.2], [28, 'client', 'va', -1.9, -1.5, 0.9], [31, 'regie', 'fin'],
  ] },
  // Il ne veut pas voir ça
  { pas: [
    [0, 'client', 'va', 0.1, -1.2, 0.8], [2, 'client', 'face', 'maitre'], [2.4, 'client', 'dit', 'Plus bas. Est-ce que ma femme sait, pour le tapis ?'], [5.6, 'maitre', 'dit', 'POUR LE TAPIS ?'], [6.4, 'client', 'fait', 'prier_non'], [6.8, 'client', 'dit', 'Plus bas !'], [8.4, 'maitre', 'face', 'bete'], [9.4, 'regie', 'singe', 'yeux', 5], [11, 'maitre', 'dit', 'Oh. Il ne veut pas voir ça.'],
    [13.4, 'client', 'dit', 'Voir quoi ?'], [15, 'petit', 'fait', 'montrer'], [15.4, 'petit', 'dit', 'Elle est derrière toi.'], [17, 'client', 'fait', 'peur'], [17.6, 'client', 'face', 0], [18.6, 'regie', 'tous', 'rire', 'joie'], [19, 'petit', 'fait', 'rire'], [21, 'client', 'dit', 'Il n’y a personne !'], [23, 'petit', 'dit', 'Pas encore.'], [25, 'client', 'va', -1.9, -1.5, 1.6], [30, 'regie', 'fin'],
  ] },
  // Un de moins
  { pas: [
    [0, 'petit', 'va', 0, -1.05, 1.1], [1.8, 'petit', 'face', 'bete'], [2.2, 'petit', 'dit', 'Le sultan de Fès, il a combien de cavaliers ?'], [5, 'maitre', 'dit', 'Une noix, cent mille. Compte bien.'], [7, 'regie', 'montre', 'noix', 2], [9, 'petit', 'dit', 'Cent mille !'], [10.4, 'regie', 'prend', 'noix'], [10.4, 'regie', 'singe', 'croque', 6], [12.6, 'petit', 'dit', '…Il l’a mangée.'], [14.8, 'maitre', 'tient', 'juger'], [15.2, 'maitre', 'dit', 'Alors, plus personne. Tu peux rassurer ta mère.'],
    [18.6, 'client', 'dit', 'C’est la première bonne nouvelle de la semaine.'], [20, 'regie', 'tous', 'applaudir', 'joie'], [21.4, 'maitre', 'tient', null], [22, 'petit', 'va', 1.7, -1.4, 1], [24, 'regie', 'rend'], [28, 'regie', 'fin'],
  ] },
];
/** Une pièce : il s'occupe de toi. Chaque fois, autre chose. */
const POUR_TOI = [
  [[0, 'regie', 'singe', 'tend', 2], [0.4, 'maitre', 'dit', 'Une pièce ! Donne-la-lui. Pas à moi : je suis son employé.'], [2.4, 'regie', 'singe', 'croque', 2.4], [5, 'maitre', 'dit', 'Elle est bonne. Il vérifie. Il a connu des gens.'], [7.6, 'regie', 'montre', 'caillou', 2.4], [9, 'maitre', 'dit', 'Tu vas voyager.'], [10.8, 'regie', 'moi', 'Loin ?'], [12, 'regie', 'singe', 'yeux', 3.4], [13.4, 'maitre', 'dit', 'Il préfère ne pas te dire.'], [16, 'regie', 'tous', 'rire', 'joie'], [19, 'regie', 'fin']],
  [[0, 'regie', 'singe', 'tend', 2], [2.2, 'regie', 'montre', 'feve', 2.6], [3.4, 'maitre', 'dit', 'La fève ! C’est rare. Un jour, tu écriras quelque chose.'], [6.6, 'regie', 'moi', 'Quoi ?'], [7.6, 'regie', 'singe', 'gratte', 2.6], [9.6, 'maitre', 'dit', 'Il ne sait pas lire.'], [11.4, 'regie', 'tous', 'rire', 'joie'], [15, 'regie', 'fin']],
  [[0, 'regie', 'singe', 'tend', 2], [2.4, 'maitre', 'dit', 'Demande-lui quelque chose. Dans ta tête. Il entend.'], [5, 'regie', 'moi', 'Hmm…'], [6, 'regie', 'singe', 'gratte', 2.4], [8.6, 'regie', 'singe', 'tete', 2.6], [9.4, 'maitre', 'dit', 'Tu te poses trop de questions. Il a mal à la tête, maintenant.'], [12.4, 'regie', 'tous', 'rire', 'joie'], [13, 'petit', 'dit', 'Moi il m’a dit pareil !'], [16, 'regie', 'fin']],
];
/** Le vol : personne ne l'annonce. Le gamin a son beignet en main depuis un moment. */
const VOLS = [
  [[0, 'petit', 'va', 0.42, -1.02, 1], [1.6, 'petit', 'face', 'bete'], [2, 'petit', 'dit', 'Il ne regarde même pas mon beignet. Il est bien élevé.'], [5.2, 'regie', 'vole'], [5.6, 'petit', 'fait', 'sp_recul'], [6, 'petit', 'dit', 'MON BEIGNET !'], [6.4, 'regie', 'recule', 0.7], [6.8, 'petit', 'face', 'maitre'], [7.4, 'regie', 'tous', 'rire', 'joie'], [8.6, 'maitre', 'dit', 'Tu vois ? Ce matin, il m’a prédit un beignet.'], [9.4, 'regie', 'recule', 0], [12, 'petit', 'fait', 'montrer'], [12.4, 'petit', 'dit', 'Dis-lui de le rendre !'], [14.6, 'maitre', 'fait', 'prier_non'], [15, 'maitre', 'dit', 'Dis-le-lui, toi. Moi, il me tient par le turban.'], [19, 'regie', 'descend'], [20.4, 'client', 'fait', 'rire'], [21, 'petit', 'tient', 'juger'], [21.4, 'petit', 'dit', 'Il en a laissé. …Non. C’est le trou.'], [25, 'petit', 'tient', null], [25.4, 'petit', 'va', 1.7, -1.4, 1], [28, 'regie', 'fin']],
  [[0, 'petit', 'va', 0.42, -1.02, 1], [1.8, 'petit', 'face', 'bete'], [2.2, 'petit', 'dit', 'Dis, singe. Est-ce que je vais manger tout mon beignet ?'], [5, 'maitre', 'dit', 'Il réfléchit…'], [6.6, 'regie', 'vole'], [7, 'petit', 'fait', 'sp_recul'], [7.4, 'client', 'fait', 'peur'], [8.2, 'maitre', 'dit', 'Non.'], [9.4, 'regie', 'tous', 'rire', 'joie'], [10, 'petit', 'face', 'maitre'], [11, 'petit', 'dit', 'Il triche ! Il triche, ton singe !'], [13.6, 'maitre', 'dit', 'Il n’a jamais eu aussi raison de sa vie.'], [17.4, 'regie', 'descend'], [18.6, 'regie', 'tous', 'applaudir', 'joie'], [21, 'petit', 'va', 1.7, -1.4, 1], [24, 'regie', 'fin']],
];
const TROP_PRES = [[0, 'regie', 'singe', 'crie', 1.8], [0.2, 'regie', 'recule', 0.9], [0.8, 'maitre', 'dit', 'Recule un peu ! Il prédit. Mais il mord aussi.'], [2.4, 'petit', 'fait', 'rire'], [4.4, 'maitre', 'dit', 'Et ça, il ne le prédit jamais.'], [5, 'regie', 'recule', 0], [9, 'regie', 'fin']];

direDemain([
  [['femme', 'marchand'], 'hier_singe', 'Alors, le singe ? À moi, il a promis un gendre. J’ai eu une fuite d’eau.'], [['gamin', 'porteur'], 'hier_singe', 'Le singe a gardé ta pièce, hier. Il l’a mise avec les autres. Il en a plus que mon père.'], ['gamin', 'hier_singe_pres', 'Il t’a crié dessus, hier, le singe ! À moi aussi. Ça veut dire qu’il nous aime bien.'],
]);

function regie(ctx, SC, outils) {
  const R = creerRegie(ctx, SC), g = SC.acteurs.maitre, y = outils.sol(SC.x, SC.z), singe = creerSinge(), caisse = fabriquer('caisse_garnie'), noix = fabriquer('noix'), beignet = fabriquer('beignet'), bx = SC.x, bz = SC.z + 0.35;
  const corde = fabriquer('corde', { x: 0.7, y: 0.12, z: 0.05, sol: -HAUT - 0.33 }), tout = [singe.groupe, caisse, corde, noix], bete = { x: bx, y, z: bz, etat: POSTE, assis: true, angle: N }; SC.acteurs.bete = bete;
  // Le singe et ses sorts : posés sur la caisse, tournés comme lui vers le public
  caisse.position.set(bx, y, bz - 0.12); singe.groupe.position.set(bx, y + HAUT - 0.004, bz); singe.groupe.rotation.y = N; corde.position.set(bx + 0.04, y + HAUT + 0.33, bz + 0.02); noix.position.set(bx - SORTS.noix, y + HAUT, bz - 0.285); beignet.visible = false; beignet.scale.setScalar(0.58);
  for (const m of tout) { m.visible = false; ctx.scene.add(m); }
  R.curieux([[-1.2, -2.7], [0.5, -2.9, { tenue: 'femme' }], [2.6, -2.1, { tenue: 'porteur' }]]);
  // Où il est, d'où il part, où il arrive. Un bond, c'est un arc, le corps tendu vers l'endroit
  const petit = SC.acteurs.petit, de = new Vector3(), vers = new Vector3(), main = new Vector3(), bond = { t: 1, duree: 1, haut: 0, puis: null }; let place = 'caisse', cap = N, arme = false, prochain = 45 + Math.random() * 60, numero = 0;
  const but = (o) => { // le point d'arrivée bouge avec les gens : relu à chaque image
    if (place === 'caisse') { o.set(bx, y + HAUT - 0.004, bz); return N; } const H = (place === 'main' ? petit : g).corps?.humain; if (!H) { place = 'caisse'; return but(o); }
    if (place === 'main') { H.ancre('mainD').getWorldPosition(o); o.y -= 0.28; const dx = bx - o.x, dz = bz - o.z, l = Math.hypot(dx, dz) || 1, k = Math.min(0.36, l) / l; o.x += dx * k; o.z += dz * k; return Math.atan2(-dx, -dz); } // à bout de bras, jamais dans le gamin
    H.os.brasG.getWorldPosition(o); H.os.tete.getWorldPosition(main); o.x += (main.x - o.x) * 0.2 + Math.sin(g.angle) * 0.012; o.z += (main.z - o.z) * 0.2 + Math.cos(g.angle) * 0.012; o.y += 0.022; return g.angle - 0.4; // tourné vers la tête, les pieds sur la poitrine
  };
  const bondir = (ou, duree, haut, puis = null) => { de.copy(singe.groupe.position); place = ou; bond.t = 0; bond.duree = duree; bond.haut = haut; bond.puis = puis; singe.faire('bond', duree + 0.05); };
  const attraper = () => { const m = singe.os.mainG; m.add(beignet); beignet.position.set(-0.006, -0.03, 0.03); beignet.rotation.set(1.2, 0, 0.3); beignet.visible = true; arme = false; bondir('epaule', 0.46, 0.34, () => { singe.faire('epaule', 60); R.son('etoffe', g.x, g.z, { volume: 1.6, portee: 14 }); }); };
  const poserSinge = (dt) => {
    const a = but(vers), G = singe.groupe; if (bond.t >= 1) { if (place !== 'caisse') { G.position.copy(vers); G.rotation.set(0, a, 0); cap = a; } return; }
    bond.t = Math.min(1, bond.t + dt / bond.duree); const u = bond.t, e = Math.atan2(Math.sin(a - cap), Math.cos(a - cap)); G.position.lerpVectors(de, vers, u); G.position.y += bond.haut * 4 * u * (1 - u); G.rotation.set(0.55 * (1 - 2 * u) * Math.min(1, u * 6), cap + e * Math.min(1, u * 1.6), 0, 'YXZ');
    if (u >= 1) { cap = a; G.rotation.set(0, a, 0); const f = bond.puis; bond.puis = null; f?.(); }
  };
  const descendre = () => { if (place === 'caisse') return; beignet.visible = false; bondir('caisse', 0.5, 0.2, () => { singe.faire('gratte', 1.6); R.son('valider', bx, bz, { volume: 0.7, hauteur: 0.8, portee: 9 }); }); };
  let paye = -1, tour = 0, pres = 0, barq = 0, vise = null;
  R.proposer({ id: 'sp_singe', texte: 'Demander l’avenir au singe', rayon: 2.6, ou: () => SC, si: () => R.riche() && paye !== ctx.temps.jour && g.etat === POSTE && !ctx.joueur.aCheval && SC.dj > 1.05, faire: () => { if (!R.payer()) return; paye = ctx.temps.jour; R.retenir('hier_singe'); vise = null; outils.jouer(POUR_TOI[tour++ % POUR_TOI.length]); } });
  const remettre = () => { noix.visible = singe.groupe.visible; vise = null; R.reculer(0); descendre(); };
  return {
    ...R, singe, get place() { return place; }, /** Pour les essais : le vol, tout de suite. */ voler() { arme = true; prochain = 0; },
    maj(dt, la) {
      R.maj(dt, la); if (la) R.ecarter(dt, 1.9); const vis = la || (singe.groupe.visible && outils.vu(bx, y, bz)); if (singe.groupe.visible !== vis) for (const m of tout) m.visible = vis; if (!vis) { beignet.visible = false; return; }
      const vif = R.voir(dt, outils.vu), pas = Math.min(dt, 0.05); if (!la) descendre(); poserSinge(pas); corde.visible = place === 'caisse' && bond.t >= 1;
      // Le beignet attend dans la main du gamin ; le vol arrive entre deux histoires, jamais au milieu d'une phrase
      if (la && SC.dj < 20 && !arme && place === 'caisse') { if ((prochain -= dt) < 9) arme = true; } else if (arme) prochain -= dt;
      const P = petit.corps?.humain; if (arme && P && beignet.parent !== P.ancre('mainD')) { P.ancre('mainD').add(beignet); beignet.position.set(0, -0.01, 0.045); beignet.rotation.set(0.4, 0, 0.5); } if (arme || place === 'caisse') beignet.visible = arme && !!P && petit.etat === POSTE;
      if (arme && la && prochain <= 0 && SC.etat === 2 && P && g.corps && !ctx.recit?.occupe) { prochain = 150 + Math.random() * 180; outils.jouer(VOLS[numero++ % VOLS.length]); }
      const j = ctx.joueur, q = vise ?? j.position; if (vif) { const s = singe.groupe; singe.regler(SC.d); singe.regarder(Math.atan2(q.x - s.position.x, q.z - s.position.z) - s.rotation.y, vise ? 0 : -Math.min(0.45, 0.9 / Math.max(1, SC.dj))); singe.maj(pas); } else singe.pelage(false);
      if (!la) return;
      pres -= dt; barq -= dt; if (!j.aCheval && SC.dj < 0.95 && pres < 0) { pres = 60; R.retenir('hier_singe_pres'); outils.jouer(TROP_PRES); }
      const m = ctx.cheval; if (m?.visible && barq < 0 && Math.hypot(m.position.x - bx, m.position.z - bz) < 4.5) { barq = 40; if (place === 'caisse') singe.faire('tete', 4); R.dire(g, 'Un cheval ! Celui-là, il ne l’avait pas prédit.'); }
    },
    fait(verbe, a, b) {
      switch (verbe) {
        case 'singe': singe.faire(a, b); return;
        case 'montre': singe.faire('montre', b, SORTS[a]); R.son('valider', bx, bz, { volume: 0.7, hauteur: 1.3, portee: 9 }); return;
        case 'prend': noix.visible = false; return;
        case 'rend': noix.visible = true; return;
        case 'vole': if (petit.corps && g.corps) { R.son('etoffe', bx, bz, { volume: 2, hauteur: 1.4, portee: 14 }); bondir('main', 0.24, 0.1, attraper); } return;
        case 'descend': descendre(); return;
        case 'recule': R.reculer(a); return;
        case 'moi': ctx.joueur.humain?.parler?.(a); ctx.interface?.rumeur?.('Toi', a, 0, { murmure: true }); return;
        case 'tous': R.reagir(a, b); return;
        case 'fin': remettre(); return;
      }
    },
    ranger: remettre,
    cacher() { R.cacher(); vise = null; place = 'caisse'; bond.t = 1; bond.puis = null; cap = but(singe.groupe.position); singe.groupe.rotation.set(0, N, 0); beignet.visible = arme = false; singe.pelage(false); for (const m of tout) m.visible = false; },
    liberer() { R.renvoyer(); for (const m of tout) m.removeFromParent(); beignet.removeFromParent(); },
  };
}

export const SINGE = {
  id: 'singe', nom: 'Le singe qui dit l’avenir', lieu: [43, 12], heures: [9.4, 12, 13.4, 15.2], portee: 70, repos: 9, rayon: 3.6, regie,
  acteurs: {
    maitre: { en: [0.85, 0.45], angle: N + 0.35, assis: true, voix: 'Le montreur de singe', habit: 26, modele: habiter('homme', 9811, { corps: 'rond', coupe: 'longue', tete: 'turban', age: 0.52 }) },
    client: { en: [-1.9, -1.5], angle: 0.8, voix: 'Un marchand inquiet', habit: 5, modele: habiter('homme', 9824, { corps: 'grand', coupe: 'manteau', tete: 'linge', age: 0.44 }) },
    petit: { en: [1.7, -1.4], angle: -0.8, voix: 'Un gamin', habit: 21, allure: 1.3, modele: habiter('enfant', 9838, { coupe: 'longue' }) },
  },
  accueil: [['maitre', 'saluer', 'Il savait que tu viendrais. Il me l’a dit après.', 'Pas le cheval ! Il ne lit pas dans les chevaux.']],
  actes: ACTES,
};
