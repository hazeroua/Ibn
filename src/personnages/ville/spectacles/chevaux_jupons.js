/**
 * Les chevaux-jupons : quatre danseurs, un tambour, et trois cent mille cavaliers.
 * [H] Ibn Khaldoun décrit ces chevaux de bois attachés à la robe, qui miment la charge et la fuite (Muqaddima, V, 31). Qu'on en ait vu devant
 * la Zitouna est supposé [P] ; la troupe et ses mots sont inventés [F].
 * En fin d'après-midi, et le matin où Bou Saïd annonce l'armée du sultan.
 */
import { Vector3 } from 'three';
import { creerChevalJupon, fabriquerArme } from './cheval_jupon.js';
import { creerRegie, direDemain } from './regie.js';
import { fabriquer } from './objets_spectacles.js';
import { habiter } from '../../corps/variete.js';
import './gestes_spectacles.js';

const PI = Math.PI, O = -PI / 2, E = PI / 2, S = 0, N = PI, POSTE = 6, APRES_MIDI = [15.6, 17.6], AVEC_MATIN = [7.3, 9.4, 15.6, 17.6], MATIN = new Set(['m2_matin', 'm2_lecon', 'm2_conteur']);
const DANSEURS = ['a', 'b', 'c', 'd'];

/** Tous en selle : la lance au poing, face au public. */
const EN_SELLE = DANSEURS.map((n) => [0, n, 'tient', 'sp_cavalier']);
const RANG = (t, v = 1.5) => [[t, 'a', 'va', -2.7, -1.6, v], [t + 0.1, 'b', 'va', -0.9, -1.9, v], [t + 0.2, 'c', 'va', 0.9, -1.8, v], [t + 0.1, 'd', 'va', 2.7, -1.5, v], ...DANSEURS.map((n) => [t + 0.6, n, 'face', S])];

const ACTES = [
  // La revue : on compte les cavaliers. Ce sont toujours les mêmes.
  { nom: 'revue', pas: [
    ...EN_SELLE, [0, 'meneur', 'face', S], [0.4, 'meneur', 'tient', 'sp_tambour'], [1, 'meneur', 'dit', 'Place ! Place ! Voici l’armée du sultan de Fès !'], [1.4, 'regie', 'curieux', 0.6],
    [4.4, 'a', 'va', -0.6, 1.5, 2.4], [5, 'meneur', 'dit', 'Cent mille cavaliers !'], [7, 'a', 'va', 2.6, 0.9, 2.6], [7.4, 'b', 'va', -0.6, 1.5, 2.4], [8.4, 'a', 'va', 3.4, -2.6, 3], [9.4, 'meneur', 'dit', 'Deux cent mille !'], [10, 'b', 'va', 2.6, 0.9, 2.6], [10.2, 'a', 'va', -2.4, -2.9, 3.4],
    [11.4, 'b', 'va', 3.4, -2.6, 3], [12, 'a', 'va', -2.4, 0.6, 3], [13, 'a', 'va', -0.4, 1.6, 2.6], [13.4, 'meneur', 'dit', 'TROIS cent mille !'], [13.6, 'b', 'va', -2.2, -2.9, 3.4], [15, 'petite', 'fait', 'montrer'], [15.4, 'petite', 'dit', 'C’est le même ! C’est encore le même !'], [15.8, 'a', 'face', 'petite'], [16, 'regie', 'tous', 'rire', 'joie'],
    [18, 'meneur', 'tient', null], [18.2, 'meneur', 'face', 'petite'], [18.6, 'meneur', 'dit', 'C’est son frère.'], [21, 'a', 'dit', 'On est… une famille… nombreuse.'], [21.2, 'a', 'fait', 'saluer'], [23.6, 'petite', 'dit', 'Alors pourquoi il est tout essoufflé ?'], [26, 'a', 'tient', null], [26, 'a', 'assis', true], [26.6, 'regie', 'tous', 'applaudir', 'joie'],
    [28, 'meneur', 'tient', 'sp_quete'], [28.4, 'meneur', 'va', 1.4, 2.2, 1], [30, 'meneur', 'dit', 'Une pièce pour nourrir trois cent mille chevaux ! Ils mangent peu.'], [34, 'a', 'assis', false], [35, 'meneur', 'va', 4, 0.8, 1.1], [35.5, 'meneur', 'tient', null], ...RANG(36), [40, 'regie', 'fin'],
  ] },
  // La charge, droit sur le public ; puis la fuite, devant un chien.
  { nom: 'charge', pas: [
    ...EN_SELLE, [0.2, 'meneur', 'face', S], [0.6, 'meneur', 'dit', 'Et maintenant, bonnes gens, ne bougez pas. Surtout, ne bougez pas.'], [1, 'meneur', 'tient', 'sp_tambour'], ...RANG(1.2, 2),
    [4, 'a', 'fait', 'sp_cabrer'], [4, 'regie', 'cabre', 'a'], [4.5, 'c', 'fait', 'sp_cabrer'], [4.5, 'regie', 'cabre', 'c'], [5.2, 'b', 'fait', 'sp_cabrer'], [5.2, 'regie', 'cabre', 'b'], [5.4, 'd', 'fait', 'sp_cabrer'], [5.4, 'regie', 'cabre', 'd'],
    [7.6, 'meneur', 'dit', 'CHARGEZ !'], [7.8, 'regie', 'cri'], ...DANSEURS.map((n) => [8, n, 'tient', 'sp_charge']), [8.1, 'a', 'va', -2.3, 2.5, 3.9], [8.1, 'b', 'va', -0.8, 2.8, 4], [8.15, 'c', 'va', 0.8, 2.7, 3.8], [8.2, 'd', 'va', 2.2, 2.4, 3.9], [8.7, 'regie', 'curieux', 1.7], [8.8, 'petite', 'fait', 'sp_recul'],
    ...DANSEURS.map((n, i) => [9.7 + i * 0.09, n, 'fait', 'sp_cabrer']), ...DANSEURS.map((n, i) => [9.7 + i * 0.09, 'regie', 'cabre', n]), [11.6, 'regie', 'curieux', 0], [12, 'regie', 'tous', 'rire', 'joie'], [12.4, 'c', 'dit', 'Même pas mal !'],
    [14.6, 'petite', 'va', 0.2, 3.1, 1.2], [15.8, 'petite', 'dit', 'Ouaf !'], [16.3, 'c', 'dit', 'Un chien ! UN CHIEN !'], ...DANSEURS.map((n) => [16.5, n, 'tient', 'sp_fuite']), [16.5, 'a', 'va', -3.4, -2.4, 3.9], [16.55, 'b', 'va', 2.4, -2.9, 3.8], [16.5, 'c', 'va', 3.9, -0.6, 4], [16.6, 'd', 'va', 3.2, -1.8, 3.8], [17, 'regie', 'tous', 'rire', 'joie'],
    [19.4, 'meneur', 'tient', null], [19.6, 'c', 'face', 'petite'], [20, 'meneur', 'dit', 'La charge était payante. La fuite est offerte.'], [22, 'petite', 'fait', 'rire'], [23, 'regie', 'tous', 'applaudir', 'joie'], ...EN_SELLE.map(([, ...q]) => [23, ...q]), [24, 'meneur', 'fait', 'saluer'], ...RANG(25), [30, 'regie', 'fin'],
  ] },
  // Le duel : on meurt très longtemps, quand le public est bon.
  { nom: 'duel', pas: [
    ...EN_SELLE, [0.3, 'meneur', 'face', S], [0.6, 'meneur', 'dit', 'Le sultan de Fès, contre… qui veut. Qui veut ?'], [1.4, 'a', 'va', -3.4, 0.2, 1.6], [1.4, 'c', 'va', 3, 0.1, 1.6], [1.4, 'b', 'va', -1.6, -2.7, 1.4], [1.5, 'd', 'va', 1.4, -2.7, 1.4], [3.6, 'a', 'face', 'c'], [3.6, 'c', 'face', 'a'], [3.4, 'b', 'face', S], [3.4, 'd', 'face', S], [3.8, 'c', 'dit', 'Toi ! Avec ton cheval de cuisine !'], [6, 'a', 'dit', 'C’est ta mère qui l’a cousu !'],
    [8, 'meneur', 'tient', 'sp_tambour'], [8.4, 'a', 'fait', 'sp_cabrer'], [8.4, 'regie', 'cabre', 'a'], [8.7, 'c', 'fait', 'sp_cabrer'], [8.7, 'regie', 'cabre', 'c'], [10.6, 'a', 'tient', 'sp_charge'], [10.6, 'c', 'tient', 'sp_charge'], [10.7, 'a', 'va', 2.9, 0.75, 3.9], [10.7, 'c', 'va', -2.5, -0.45, 3.9], [11.4, 'regie', 'choc'], [11.6, 'regie', 'curieux', 0.8],
    [12.6, 'meneur', 'tient', null], [12.8, 'c', 'tient', null], [12.8, 'c', 'face', S], [13, 'c', 'fait', 'sp_mourir'], [13, 'a', 'tient', 'sp_cavalier'], [13, 'a', 'face', 'c'], [13.4, 'c', 'dit', 'Je meurs… Dites à mon cheval… que c’était une chaise…'], [16.2, 'c', 'assis', true], [16.4, 'regie', 'chute', 'c'], [17.4, 'petite', 'va', -1.2, 0.7, 1], [19, 'petite', 'face', 'c'], [19.4, 'petite', 'dit', 'Il respire.'], [21, 'c', 'dit', 'Non.'], [22, 'regie', 'tous', 'rire', 'joie'],
    [24, 'meneur', 'va', -0.6, 1.4, 1.1], [24.4, 'meneur', 'dit', 'Une pièce, et il se relève. Deux, et je le laisse là.'], [25.6, 'meneur', 'tient', 'sp_quete'], [30, 'regie', 'debout', 'c'], [30, 'c', 'assis', false], [30.6, 'c', 'dit', 'Je l’ai entendue tomber ! La pièce !'], [32, 'c', 'fait', 'saluer'], [33, 'regie', 'tous', 'applaudir', 'joie'], [34, 'petite', 'va', -4, 2.5, 1.2], [34, 'meneur', 'va', 4, 0.8, 1.1], [35, 'meneur', 'tient', null], ...EN_SELLE.map(([, ...q]) => [35, ...q]), ...RANG(36), [40, 'regie', 'fin'],
  ] },
];
/** Un vrai cheval approche : l'armée se défait. */
const UN_VRAI = [
  [0, 'regie', 'cri'], [0.1, 'c', 'dit', 'Un vrai ! C’EST UN VRAI !'], ...DANSEURS.map((n, i) => [0.2 + i * 0.12, n, 'tient', 'sp_fuite']), [0.2, 'regie', 'fuir'], [0.8, 'regie', 'tous', 'rire', 'joie'], [4.2, 'meneur', 'tient', null], [4.4, 'meneur', 'face', 'joueur'], [4.8, 'meneur', 'dit', 'Seigneur, si tu pouvais reculer ton cheval… Les miens sont sensibles.'],
  [8.4, 'a', 'dit', 'Il m’a regardé. Il a regardé MES PATTES.'], [11, 'petite', 'fait', 'rire'], ...EN_SELLE.map(([, ...q]) => [12, ...q]), ...RANG(12.5, 1.2), [17, 'regie', 'fin'],
];
/** Celui qui a payé commande l'armée : ils chargent, et tombent à ses pieds. */
const GENERAL = [
  ...EN_SELLE, [0.2, 'meneur', 'face', 'joueur'], [0.4, 'meneur', 'dit', 'Une pièce ! Une vraie ! Bonnes gens, voici notre général !'], [1, 'regie', 'tous', 'applaudir', 'joie'], ...DANSEURS.map((n) => [1.6, n, 'face', 'joueur']), [3.8, 'a', 'dit', 'Général ! On attaque qui ?'], [5.4, 'meneur', 'tient', 'sp_tambour'], [6, 'meneur', 'dit', 'Il a levé la main ! Il a bougé ! CHARGEZ LE GÉNÉRAL !'],
  [6.8, 'regie', 'cri'], ...DANSEURS.map((n) => [7, n, 'tient', 'sp_charge']), [7, 'regie', 'vers', 1.9, 3.8], [9.6, 'regie', 'cabreTous'], [11.8, 'meneur', 'tient', null], [12, 'meneur', 'dit', 'Il n’a pas reculé ! Ou il n’a pas compris. Saluez !'], ...DANSEURS.map((n, i) => [12.6 + i * 0.2, n, 'fait', 'saluer']), [14, 'regie', 'tous', 'applaudir', 'joie'], ...EN_SELLE.map(([, ...q]) => [16, ...q]), ...RANG(16.4), [21, 'regie', 'fin'],
];

direDemain([
  [['femme', 'marchand'], 'hier_jupons_general', 'C’est toi, le général ? Quatre chevaux de bois, et pas une victoire. Bravo.'], ['gamin', 'hier_jupons_general', 'Général ! Général ! On attaque la boulangerie quand ?'],
  [['porteur', 'marchand'], 'hier_jupons_barq', 'Ton cheval a mis en fuite l’armée du sultan. Quatre hommes. Deux ont perdu une babouche.'], ['gamin', 'hier_jupons_barq', 'Ton cheval, il a rigolé, hier. Je l’ai vu.'],
  [['femme', 'gamin'], 'hier_jupons', 'Moi j’en ai compté quatre. Le crieur dit trois cent mille. L’un de nous deux sait compter.'],
]);

/** Fait vivre les quatre bêtes : elles suivent les danseurs, se cabrent, tombent, et attendent par terre quand ils s'en vont. */
function regie(ctx, SC, outils) {
  const R = creerRegie(ctx, SC), v3 = { x: 0, z: 0, angle: 0, y: 0, etat: POSTE, assis: false }, betes = DANSEURS.map((nom, k) => {
    const c = creerChevalJupon(k), arme = fabriquerArme(k % 2 ? 'sabre' : 'lance', k); c.maille.visible = false; ctx.scene.add(c.maille); arme.rotation.set(PI / 2, 0, 0); arme.visible = false;
    const g = SC.acteurs[nom]; return { nom, k, g, c, arme, x: g.x, z: g.z, a: g.angle, haut: 0, y: 0.62, tang: 0, vt: 0, cabre: 0, chute: 0, phase: k * 0.3, t: 0, mis: false, ex: (g.modele?.taille ?? 1.7) / 1.72 };
  }), par = {}; for (const b of betes) par[b.nom] = b;
  // Le tambour de terre cuite du meneur : une peau, un col de poterie
  const caisse = fabriquer('darbouka'); caisse.visible = false; let lent = 0, bat = 0, tb = 0, matin = null, paye = false, barq = 0, pasVus = 0, connu = false;
  R.curieux([[-4.3, 3.6, { peur: 1 }], [-2.4, 4.6, { tenue: 'femme' }], [0.9, 4.8, { peur: 0.2 }], [2.9, 4.4, { tenue: 'gamin' }], [-5.3, 1.2, { tenue: 'femme', gestes: ['rire', 'parler', null] }]]);
  R.proposer({ id: 'sp_jupons', texte: 'Donner une pièce au tambour', rayon: 3, ou: () => SC.acteurs.meneur, si: () => R.riche() && !paye && SC.acteurs.meneur.etat === POSTE && !ctx.joueur.aCheval, faire: () => { if (!R.payer()) return; paye = true; R.retenir('hier_jupons_general'); outils.jouer(GENERAL); } });

  /** `vif` : on le regarde. Sinon il reste seulement à sa place, deux fois par seconde. */
  function poser(b, dt, la, vif) {
    const g = b.g, H = g.corps?.humain, porte = g.etat === POSTE && (la || b.mis), M = b.c.maille;
    b.haut += ((porte ? 1 : 0) - b.haut) * Math.min(1, dt * 3.2); b.mis = porte;
    if (porte) { const l = Math.hypot(g.x - b.x, g.z - b.z), k = b.haut > 0.9 || l < 0.05 ? 1 : Math.min(1, dt * 5); b.x += (g.x - b.x) * k; b.z += (g.z - b.z) * k; b.a = g.angle; }
    // Ressort du tangage : le galop le secoue, le cabré le lance
    const v = porte ? g.vitesse : 0; b.phase += dt * (v > 0.3 ? 1.5 + v * 0.42 : 0); b.cabre = Math.max(0, b.cabre - dt); const galop = Math.min(1, v / 3), s = Math.sin(b.phase * 2 * PI), vise = -(b.cabre > 0 ? 0.62 * Math.sin(Math.min(1, (1.5 - b.cabre) / 1.1) * PI) : 0) + 0.1 * galop * s + b.chute * 0.16;
    if (vif) { const p = Math.min(dt, 0.05); b.vt += ((vise - b.tang) * 90 - b.vt * 11) * p; b.tang += b.vt * p; } else b.vt = b.tang = 0;
    const pose = outils.sol(b.x, b.z), S0 = b.ex; let y = 0.97 * S0; if (H) { H.os.bassin.getWorldPosition(ici); y = ici.y - g.y + 0.05; } y += 0.03 * galop * Math.cos(b.phase * 2 * PI);
    b.y = 0.6 * S0 + (y - 0.6 * S0) * b.haut; const parent = porte && H && b.haut > 0.9 ? H.groupe : ctx.scene; if (M.parent !== parent) parent.add(M);
    const e = parent === ctx.scene ? 1 : H.groupe.scale.x; M.scale.setScalar(S0 / e); if (e !== 1 || parent !== ctx.scene) { M.position.set(0, b.y / e, 0); M.rotation.set(b.tang, 0, 0.05 * galop * Math.cos(b.phase * PI)); } else { M.position.set(b.x, (porte ? g.y : pose) + b.y, b.z); M.rotation.set(b.tang * b.haut, b.a, 0, 'YXZ'); }
    if (H && b.arme.parent !== H.ancre('mainD')) H.ancre('mainD').add(b.arme); b.arme.visible = porte && !!H && b.haut > 0.8 && !!g.tient?.startsWith('sp_');
    if (vif) { b.t += dt; b.c.regler(Math.hypot(b.x - ctx.camera.position.x, b.z - ctx.camera.position.z)); b.c.balancer(dt, 0, v, -b.y / S0, b.t + b.k); }
  }

  return {
    ...R, betes,
    maj(dt, la) {
      R.maj(dt, la); if (la) R.ecarter(dt, 4.3); const id = ctx.recit?.active && ctx.recit.courante?.id, m = MATIN.has(id); // le matin de l'armée, ils devancent Bou Saïd
      if (m !== matin) { matin = m; for (const g of SC.noms) g.plages = m ? AVEC_MATIN : APRES_MIDI; if (m) SC.tour = ACTES.length - 1; }
      // Ce matin-là, ceux qui viennent de loin sont déjà en place : on ne déplace que ceux que personne ne voit, vers un endroit que personne ne regarde
      if (m && !la && ctx.temps.heure > 7.3 && ctx.temps.heure < 9.4) for (const g of SC.noms) if (g.etat !== POSTE && !outils.vu(g.poste.x, SC.y, g.poste.z) && (g.etat === 0 || !outils.vu(g.x, g.y, g.z))) { g.x = g.poste.x; g.z = g.poste.z; g.y = outils.sol(g.x, g.z); g.vitesse = 0; g.n = 0; g.angle = g.poste.angle ?? g.angle; g.etat = POSTE; }
      const h = ctx.temps.heure, heure = (h > 15.6 && h < 17.6) || (m && h > 7.3 && h < 9.4), meneur = SC.acteurs.meneur, Hm = meneur.corps?.humain;
      if (h < 15) paye = false; const vif = R.voir(dt, outils.vu, 4), pas = vif ? dt : 0.5; let bouge = vif; if (!vif && (lent -= dt) < 0) { lent = 0.5; bouge = true; }
      for (const b of betes) { const vis = heure || b.g.etat === POSTE; if (b.c.maille.visible !== vis && (vis || !outils.vu(b.x, SC.y, b.z))) b.c.maille.visible = vis; if (bouge && b.c.maille.visible) poser(b, pas, la, vif); }
      if (Hm && caisse.parent !== Hm.os.torse) { Hm.os.torse.add(caisse); caisse.position.set(0.13, -0.17, 0.2); caisse.rotation.set(1.25, 0.5, 0.1); } caisse.visible = !!Hm && meneur.etat === POSTE;
      if (la && meneur.tient === 'sp_tambour' && SC.dj < 40) { tb += dt; const u = tb % 1.32; if (bat === 0 && u > 0.14) { bat = 1; R.son('grave', meneur.x, meneur.z, { vrai: true }); } else if (bat === 1 && u > 0.6) { bat = 2; R.son('clair', meneur.x, meneur.z, { vrai: true, volume: 0.8 }); } else if (bat === 2 && u > 0.97) { bat = 3; R.son('clair', meneur.x, meneur.z, { vrai: true }); } else if (bat === 3 && u < 0.14) bat = 0; } else { tb = 0; bat = 0; }
      // Les pieds martèlent le pavé
      if (SC.dj < 22 && (pasVus -= dt) < 0) { pasVus = 0.17; for (const b of betes) if (b.mis && b.g.vitesse > 2.4) { R.son('pas', b.g.x, b.g.z, { volume: 0.7, portee: 22 }); break; } }
      // Barq arrive : quatre faux chevaux devant un vrai
      barq -= dt; const j = ctx.joueur; if (la && j.aCheval && SC.dj < 6.5 && barq < 0) { barq = 90; R.retenir('hier_jupons_barq'); outils.jouer(UN_VRAI); } else if (la && !connu && SC.dj < 9 && SC.etat === 1 && SC.t > 12) { connu = true; R.retenir('hier_jupons'); }
      const p = j.position; v3.x = p.x; v3.z = p.z; v3.y = p.y; SC.acteurs.joueur = SC.acteurs.joueur ?? v3;
    },
    fait(verbe, a, b) {
      const j = ctx.joueur.position;
      switch (verbe) {
        case 'curieux': R.reculer(a); return;
        case 'tous': R.reagir(a, b); return;
        case 'cabre': par[a].cabre = 1.5; return;
        case 'cabreTous': for (const q of betes) { q.cabre = 1.5; q.g.corps?.humain.geste('sp_cabrer'); q.g.tient = 'sp_cavalier'; } return;
        case 'chute': par[a].chute = 1; return;
        case 'debout': par[a].chute = 0; return;
        case 'cri': R.son('cri', SC.x, SC.z, { volume: 0.8, portee: 34 }); return;
        case 'choc': R.son('boutique', SC.x, SC.z, { volume: 1.6, hauteur: 0.8 }); R.son('etoffe', SC.x, SC.z, { volume: 2 }); return;
        // Entourer le joueur, à `a` mètres ; ou s'en écarter
        case 'vers': { const an = Math.atan2(SC.x - j.x, SC.z - j.z); betes.forEach((q, i) => { const w = an + (i - 1.5) * 0.5; q.g.sx = j.x + Math.sin(w) * a; q.g.sz = j.z + Math.cos(w) * a; q.g.sv = b; q.g.vers = v3; }); return; }
        case 'fuir': { const an = Math.atan2(SC.x - j.x, SC.z - j.z); betes.forEach((q, i) => { const w = an + (i - 1.5) * 0.45, r = 3.2 + (i % 2) * 0.5; q.g.sx = SC.x + Math.sin(w) * r; q.g.sz = SC.z + Math.cos(w) * r; q.g.sv = 3.9; q.g.vers = v3; }); return; }
        case 'fin': R.reculer(0); for (const q of betes) q.chute = q.cabre = 0; return;
      }
    },
    cacher() { R.cacher(); for (const b of betes) { b.c.maille.visible = false; b.haut = 0; b.mis = false; b.chute = b.cabre = 0; b.x = b.g.base.x; b.z = b.g.base.z; } },
    ranger() { for (const b of betes) b.chute = b.cabre = 0; R.reculer(0); },
    liberer() { R.renvoyer(); for (const b of betes) { b.c.maille.removeFromParent(); b.arme.removeFromParent(); } caisse.removeFromParent(); },
  };
}
const ici = new Vector3();

const danseur = (graine, plus) => habiter('peuple', graine, { age: 0.3, ...plus });
export const CHEVAUX_JUPONS = {
  id: 'jupons', nom: 'Les chevaux-jupons', lieu: [30.6, -6.6], heures: APRES_MIDI, portee: 90, repos: 5, rayon: 5.5, regie,
  acteurs: {
    a: { en: [-2.7, -1.6], angle: S, voix: 'Le sultan', habit: 26, allure: 1.3, modele: danseur(9101, { corps: 'grand', coupe: 'tunique', tete: 'turban', couleur: '#a39578', accent: '#7d4a3e' }) },
    b: { en: [-0.9, -1.9], angle: S, voix: 'Un cavalier', habit: 27, allure: 1.2, modele: danseur(9117, { corps: 'rond', coupe: 'saroual', tete: 'rase', couleur: '#8b867b', accent: '#465e74', age: 0.55 }) },
    c: { en: [0.9, -1.8], angle: S, voix: 'Le mort', habit: 26, allure: 1.4, modele: danseur(9133, { corps: 'sec', coupe: 'saroual', tete: 'nu', couleur: '#cbc2ae', accent: '#8d6f3e', age: 0.18 }) },
    d: { en: [2.7, -1.5], angle: S, voix: 'Un cavalier', habit: 27, allure: 1.1, modele: danseur(9148, { corps: 'fort', coupe: 'tunique', tete: 'foulard', couleur: '#6d5641', accent: '#a59a83', age: 0.4 }) },
    meneur: { en: [4, 0.8], angle: -0.7, voix: 'Le tambour', habit: 28, allure: 1.1, modele: habiter('homme', 9160, { corps: 'petit', coupe: 'gilet', tete: 'bonnet', age: 0.66, couleur: '#b0a488', accent: '#7d4a3e' }) },
    petite: { en: [-4, 2.5], angle: 2.2, voix: 'Une gamine', habit: 22, allure: 1.4, modele: habiter('fillette', 9174, {}) },
  },
  accueil: [['meneur', 'saluer', 'Recule un peu. Les chevaux sont en bois, les coups de pied non.', 'Tiens-le bien, le tien. Les miens sont jaloux.']],
  actes: ACTES,
};
