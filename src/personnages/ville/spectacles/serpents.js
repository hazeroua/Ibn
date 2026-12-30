/**
 * Le montreur de serpents : un panier, une flûte de roseau, un cercle qui recule à chaque fois, un gamin qui s'approche trop.
 * [P] pour le métier à Tunis en 1347 (attesté à Fès par Léon l'Africain, plus tard) ; [F] pour les gens et leurs mots.
 * Le joueur trop près dérange le serpent ; Barq en a peur ; une pièce, et le serpent salue.
 */
import { Vector3 } from 'three';
import { creerSerpent } from './cobra.js';
import { creerRegie, direDemain } from './regie.js';
import { creerMusique } from './sons.js';
import { fabriquer } from './objets_spectacles.js';
import { habiter } from '../../corps/variete.js';
import { tenirFlute } from './tenir_flute.js';
import './gestes_spectacles.js';

const N = Math.PI, POSTE = 6, HEURES = [9.3, 11.9, 15.6, 17.5];
/** Le panier est devant le montreur ; tout se compte depuis lui. */
const AIR = { inst: 'gasba', tonique: 196, mode: 'asbain', unite: 0.52 };
const BOUT = new Vector3();
const AIRS = ['0:1 1:.5 2:.5 1^:1 0%:2', '2:.5 1:.5 2:.5 3:.5 2~:2 1:1 0%:2', '4%:2 3:.5 2:.5 1^:1 2:.5 1:.5 0%:3'];

const ACTES = [
  // La danse, et le gamin
  { pas: [
    [0, 'montreur', 'face', N], [0.4, 'montreur', 'dit', 'Approchez. Pas trop. Un peu moins.'], [3, 'montreur', 'fait', 'prendre'], [3.8, 'regie', 'ouvrir'], [4, 'regie', 'recule', 0.8], [5, 'montreur', 'tient', 'sp_flute'], [5.2, 'regie', 'air', 0], [6.4, 'regie', 'leve', 0.55], [9.6, 'regie', 'air', 1], [10, 'regie', 'leve', 1], [10.4, 'regie', 'recule', 1.3],
    [13, 'petit', 'va', 0.5, -1.1, 0.7], [15, 'petit', 'face', 'panier'], [15.2, 'regie', 'vers', 'petit'], [15.6, 'regie', 'coiffe', 1], [15.8, 'vieux', 'dit', 'Le petit ! Le petit !'], [16.4, 'regie', 'souffle'], [16.5, 'petit', 'fait', 'sp_recul'], [16.6, 'regie', 'recule', 1.9], [17.6, 'montreur', 'tient', null], [18, 'montreur', 'dit', 'Ne bouge plus. Il te compte les doigts.'], [21.4, 'petit', 'dit', 'Il y en a dix.'], [23, 'montreur', 'dit', 'Il sait. Il vérifie s’ils sont tous à toi.'], [25.4, 'regie', 'tous', 'rire', 'joie'],
    [26.4, 'montreur', 'tient', 'sp_flute'], [26.6, 'regie', 'air', 2], [27, 'regie', 'vers', 'montreur'], [27.4, 'petit', 'va', 1.7, -2.3, 2.2], [28.6, 'regie', 'leve', 0], [28.6, 'regie', 'coiffe', 0], [31.4, 'montreur', 'tient', null], [31.6, 'regie', 'fermer'], [32, 'regie', 'tous', 'applaudir', 'joie'], [33, 'montreur', 'tient', 'sp_quete'], [33.4, 'montreur', 'dit', 'Une pièce pour lui. Moi, j’ai déjà mangé. Lui, non.'], [38, 'montreur', 'tient', null], [39, 'regie', 'fin'],
  ] },
  // Le panier vide
  { pas: [
    [0, 'montreur', 'face', N], [0.4, 'montreur', 'dit', 'Dans ce panier dort le plus grand serpent d’Ifriqiya.'], [3.4, 'regie', 'recule', 0.8], [4, 'montreur', 'tient', 'sp_flute'], [4.2, 'regie', 'air', 1], [8.6, 'montreur', 'tient', null], [9, 'montreur', 'fait', 'prendre'], [9.7, 'regie', 'ouvrir'], [11, 'montreur', 'fait', 'pencher'], [12.4, 'montreur', 'dit', 'Il était là ce matin.'], [13.6, 'regie', 'recule', 2.2], [13.8, 'vieux', 'fait', 'peur'], [14.4, 'vieux', 'dit', 'Comment ça, ce matin ?'], [15.4, 'regie', 'tous', 'pencher', 'peur'], [17, 'regie', 'cou'], [18, 'montreur', 'fait', 'reflechir'],
    [19, 'petit', 'va', 0.9, -1.3, 1], [21, 'petit', 'face', 'montreur'], [21.4, 'petit', 'fait', 'montrer'], [22, 'petit', 'dit', 'Il est sur toi.'], [24.4, 'montreur', 'dit', 'Où ça, sur moi ?'], [26.6, 'regie', 'tous', 'rire', 'joie'], [27, 'petit', 'dit', 'Il lit par-dessus ton épaule.'], [30, 'montreur', 'dit', 'Ah. Lui. Non, celui-là, c’est ma femme qui me l’a donné. Il tient chaud.'], [34, 'regie', 'tous', 'applaudir', 'joie'], [35, 'petit', 'va', 1.7, -2.3, 1.2], [36, 'montreur', 'tient', 'sp_quete'], [40, 'montreur', 'tient', null], [41, 'regie', 'fermer'], [42, 'regie', 'fin'],
  ] },
  // Le serpent qui n'aime pas la musique
  { pas: [
    [0, 'montreur', 'face', N], [0.5, 'montreur', 'fait', 'prendre'], [1.2, 'regie', 'ouvrir'], [1.6, 'regie', 'recule', 0.7], [2.4, 'montreur', 'tient', 'sp_flute'], [2.6, 'regie', 'air', 0], [7, 'regie', 'air', 1], [9.6, 'petit', 'dit', 'Il dort.'], [11.4, 'montreur', 'tient', null], [11.8, 'montreur', 'dit', 'Il écoute couché. C’est un connaisseur.'], [14.4, 'montreur', 'tient', 'sp_flute'], [14.6, 'regie', 'air', 2], [20, 'montreur', 'tient', null], [20.4, 'montreur', 'dit', 'Très bien. Je ne joue plus.'],
    [22.2, 'regie', 'leve', 1], [22.6, 'regie', 'recule', 1.6], [23.6, 'regie', 'coiffe', 0.7], [24.6, 'vieux', 'dit', 'Il n’aime pas ta musique.'], [27, 'montreur', 'face', 'vieux'], [27.4, 'montreur', 'dit', 'C’est lui qui te l’a dit ?'], [29.6, 'vieux', 'dit', 'Non. C’est nous tous.'], [31, 'regie', 'tous', 'rire', 'joie'], [33, 'montreur', 'face', N], [33.4, 'montreur', 'tient', 'sp_flute'], [33.6, 'regie', 'air', 0], [34, 'regie', 'coiffe', 0], [34.2, 'regie', 'leve', 0], [37, 'montreur', 'tient', null], [37.4, 'montreur', 'dit', 'Vous voyez ? Une note, et il se recouche. Je m’en sers aussi pour mon neveu.'], [40, 'regie', 'fermer'], [41, 'regie', 'fin'],
  ] },
];
/** Le joueur s'est penché sur le panier. */
const TROP_PRES = [
  [0, 'regie', 'ouvrir'], [0.1, 'regie', 'vers', 'joueur'], [0.2, 'regie', 'leve', 1], [0.4, 'regie', 'coiffe', 1], [0.6, 'regie', 'souffle'], [0.7, 'regie', 'recule', 2.2], [1, 'vieux', 'dit', 'Reviens ! Reviens, malheureux !'], [2, 'montreur', 'face', 'joueur'], [3.4, 'montreur', 'dit', 'Toi. Recule. Et souris-lui, il lit sur les visages.'], [7.4, 'montreur', 'tient', 'sp_flute'], [7.6, 'regie', 'air', 2], [8.6, 'regie', 'coiffe', 0], [9.4, 'regie', 'leve', 0], [12, 'montreur', 'tient', null], [12.4, 'montreur', 'dit', 'La prochaine fois, c’est lui qui te demandera une pièce.'], [15, 'regie', 'fermer'], [16, 'regie', 'fin'],
];
const SALUT = [
  [0, 'montreur', 'face', 'joueur'], [0.3, 'montreur', 'dit', 'Dieu te garde. Attends, il veut te remercier lui-même.'], [2.4, 'regie', 'ouvrir'], [3, 'montreur', 'tient', 'sp_flute'], [3.2, 'regie', 'air', 0], [3.6, 'regie', 'vers', 'joueur'], [4, 'regie', 'leve', 0.9], [6.4, 'regie', 'leve', 0.35], [8, 'regie', 'leve', 0.9], [8.6, 'petit', 'dit', 'Il t’a dit bonjour ! Moi, il ne me dit jamais bonjour.'], [11, 'regie', 'leve', 0], [11.4, 'montreur', 'tient', null], [12.4, 'regie', 'fermer'], [13, 'regie', 'tous', 'applaudir', 'joie'], [15, 'regie', 'fin'],
];

direDemain([
  [['femme', 'porteur'], 'hier_serpent_pres', 'C’est toi qui as mis le nez dans le panier ? Tu l’as encore, ton nez ? Bon.'], ['gamin', 'hier_serpent_pres', 'Il t’a regardé dans les yeux, hier ! Qu’est-ce qu’il a dit ?'],
  [['gamin', 'marchand'], 'hier_serpent_piece', 'Le serpent t’a salué. Mon cousin, il paie depuis trois ans, et rien.'], [['porteur', 'marchand'], 'hier_serpent_barq', 'Ton cheval, hier, devant le panier… Il a fait trois pas en arrière. Moi, dix.'],
]);

function regie(ctx, SC, outils) {
  const R = creerRegie(ctx, SC), M = creerMusique(ctx), v3 = { x: 0, y: 0, z: 0, etat: POSTE, assis: false, angle: 0 }, serpent = creerSerpent(3), panier = fabriquer('panier'), couvercle = fabriquer('couvercle'), flute = fabriquer('flute'), o = { leve: 0, coiffe: 0, vers: 0, suit: 0 }, y = outils.sol(SC.x, SC.z);
  const g = SC.acteurs.montreur; let ouvert = 0, veut = 0, cible = null, auCou = false, pres = 0, barq = 0, paye = -1, calme = 0;
  panier.position.set(SC.x, y, SC.z); couvercle.position.set(SC.x, y + 0.27, SC.z); serpent.maille.position.set(SC.x, y, SC.z); for (const m of [panier, couvercle, serpent.maille]) { m.visible = false; ctx.scene.add(m); } SC.acteurs.joueur = v3; SC.objets.panier ??= { x: SC.x, z: SC.z, m: panier };
  R.curieux([[-2.3, -2.1], [-0.6, -3, { tenue: 'femme' }], [2.6, -1.4, { tenue: 'gamin' }], [3, 0.1, { peur: 1.3 }]]);
  R.proposer({ id: 'sp_serpent', texte: 'Donner une pièce au montreur', rayon: 2.6, ou: () => SC, si: () => R.riche() && paye !== ctx.temps.jour && g.etat === POSTE && !ctx.joueur.aCheval && SC.dj > 1.15, faire: () => { if (!R.payer()) return; paye = ctx.temps.jour; R.retenir('hier_serpent_piece'); outils.jouer(SALUT); } });
  const remettre = () => { veut = 0; o.leve = o.coiffe = 0; cible = null; auCou = false; M.taire(); R.reculer(0); };

  return {
    ...R, serpent,
    maj(dt, la) {
      R.maj(dt, la); if (la) R.ecarter(dt, 2.3); const vif = R.voir(dt, outils.vu), j = ctx.joueur, p = j.position; v3.x = p.x; v3.y = p.y; v3.z = p.z; const vis = la || (panier.visible && outils.vu(SC.x, y, SC.z));
      if (panier.visible !== vis) panier.visible = couvercle.visible = vis; if (!la) { if (!calme) remettre(); calme = 1; } else calme = 0;
      M.maj(dt, SC.x, SC.z, la && !ctx.priere?.enCours ? 1 : 0);
      if (vis) { ouvert += (veut - ouvert) * Math.min(1, dt * 5); couvercle.position.set(SC.x + 0.36 * ouvert, y + 0.27 * (1 - ouvert) + 0.17 * Math.sin(ouvert * Math.PI) + 0.1 * ouvert, SC.z + 0.1 * ouvert); couvercle.rotation.z = -1.1 * ouvert; }
      // Le serpent : dans son panier, ou au cou du montreur
      const H = g.corps?.humain; tenirFlute(flute, H, g.tient === 'sp_flute');
      const visible = vis && (auCou ? !!H : ouvert > 0.3 && (serpent.leve > 0.02 || o.leve > 0)) && SC.d < 45; serpent.maille.visible = visible;
      if (auCou && H && serpent.mode !== 'cou') { serpent.passer('cou'); H.os.torse.add(serpent.maille); serpent.maille.position.set(0, 0.03, 0); } else if (!auCou && serpent.mode === 'cou') { serpent.passer('panier'); ctx.scene.add(serpent.maille); serpent.maille.position.set(SC.x, y, SC.z); }
      if (visible && vif) { // tant que la flûte joue, il en suit le bout ; dès qu'un autre l'intéresse, il ne bouge presque plus
        const q = cible ?? g, suit = flute.visible && !cible; o.suit = suit ? 1 : 0; if (suit) { flute.localToWorld(BOUT.set(0, -0.42, 0)); o.vers = Math.atan2(BOUT.x - SC.x, BOUT.z - SC.z); } else o.vers = Math.atan2(q.x - SC.x, q.z - SC.z); serpent.maj(Math.min(dt, 0.05), o);
      }
      if (!la) return;
      // Trop près du panier ; à cheval, c'est Barq qui a peur
      pres -= dt; barq -= dt; if (!j.aCheval && SC.dj < 1.05 && pres < 0) { pres = 70; R.retenir('hier_serpent_pres'); outils.jouer(TROP_PRES); }
      const m = ctx.cheval; if (m?.visible && barq < 0) { const d = Math.hypot(m.position.x - SC.x, m.position.z - SC.z); if (d < 5.5) { barq = 14; m.modele.hennir?.(); m.modele.cabrer?.(); R.son('hennir', m.position.x, m.position.z, { volume: 0.9, portee: 40 }); R.retenir('hier_serpent_barq'); if (!j.aCheval && !m.attache) m.allerA(m.position.x + (m.position.x - SC.x) / d * 6, m.position.z + (m.position.z - SC.z) / d * 6); else R.dire(g, 'Doucement, le grand ! Il a peur ! Le serpent aussi !'); } }
    },
    fait(verbe, a, b) {
      switch (verbe) {
        case 'ouvrir': veut = 1; R.son('boutique', SC.x, SC.z, { volume: 0.4, hauteur: 1.6, portee: 12 }); return;
        case 'fermer': veut = 0; o.leve = 0; return;
        case 'leve': o.leve = a; return;
        case 'coiffe': o.coiffe = a; return;
        case 'vers': cible = SC.acteurs[a] ?? null; return;
        case 'recule': R.reculer(a); return;
        case 'souffle': serpent.frapper(); R.son('haleine', SC.x, SC.z, { volume: 3, hauteur: 1.7, portee: 12 }); return;
        case 'tous': R.reagir(a, b); return;
        case 'air': M.dire({ ...AIR, texte: AIRS[a] }); return;
        case 'cou': auCou = true; return;
        case 'fin': remettre(); return;
      }
    },
    ranger: remettre,
    cacher() { R.cacher(); remettre(); panier.visible = couvercle.visible = serpent.maille.visible = flute.visible = false; },
    liberer() { R.renvoyer(); M.taire(); for (const m of [panier, couvercle, serpent.maille, flute]) m.removeFromParent(); },
  };
}

export const SERPENTS = {
  id: 'serpents', nom: 'Le montreur de serpents', lieu: [26.5, -20.8], heures: HEURES, portee: 80, repos: 7, rayon: 4, regie,
  acteurs: {
    montreur: { en: [0, 0.72], angle: N, assis: true, voix: 'Le montreur de serpents', habit: 28, modele: habiter('nomade', 9211, { corps: 'sec', age: 0.62 }) },
    petit: { en: [1.7, -2.3], angle: -0.6, voix: 'Un gamin', habit: 20, allure: 1.3, modele: habiter('enfant', 9226, { coupe: 'tunique', tete: 'rase' }) },
    vieux: { en: [-1.6, -1.5], angle: 0.8, voix: 'Un vieux', habit: 28, modele: habiter('vieux', 9239, { corps: 'rond', coupe: 'burnous', tete: 'calotte' }) },
  },
  accueil: [['montreur', 'saluer', 'N’aie pas peur. Lui, il a mangé hier. Moi, avant-hier.', 'Ton cheval sent le panier. Il est plus sage que toi.']],
  actes: ACTES,
};
