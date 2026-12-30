/**
 * Ce qui se mange debout : les beignets du matin, le jus de grenade et le lait de l'après-midi.
 * [H] Les isfanj, pâte de semoule serrée dans le poing et jetée dans l'huile, sont décrits par les livres de cuisine d'Occident musulman ; le lait
 * vendu en vases de faïence l'est à Fès (Léon l'Africain). [P] leur place ici. [F] les gens, les prix et les mots.
 */
import { InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { creerRegie, direDemain } from './regie.js';
import { fabriquer } from './objets_spectacles.js';
import { habiter } from '../../corps/variete.js';
import './gestes_spectacles.js';

const POSTE = 6, PI = Math.PI, NB = 11, M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), U = new Vector3(), HAUT = new Vector3(0, 1, 0);

/** Le joueur achète, tient, et mange. `apres` : ce qui se dit quand la bouche est pleine. */
function comptoir(ctx, SC, R, outils, { id, texte, objet, qui, merci, mots, fait, sinon }) {
  const m = fabriquer(objet), tenir = { t: 0, n: 0 }; m.visible = false;
  R.proposer({ id, texte, rayon: 2.6, ou: () => SC, si: () => tenir.t <= 0 && R.riche() && SC.acteurs[qui].etat === POSTE && !ctx.joueur.aCheval, faire: () => {
    if (!R.payer()) return; R.retenir(fait); R.dire(SC.acteurs[qui], merci[tenir.n % merci.length]); tenir.t = 7.5; tenir.dit = false; tenir.n++;
    const H = ctx.joueur.humain, a = H?.ancre?.('mainD'); if (a) { a.add(m); m.position.set(0, -0.01, 0.045); m.rotation.set(0.4, 0, 0.5); m.visible = true; }
  } });
  return {
    maj(dt) {
      if (tenir.t <= 0) return; const avant = tenir.t; tenir.t -= dt;
      if (avant > 6.2 && tenir.t <= 6.2) ctx.joueur.jouerGeste?.('manger', { boucle: false, objet: false });
      if (!tenir.dit && tenir.t < 4.4) { tenir.dit = true; const t = mots[(tenir.n - 1) % mots.length]; ctx.joueur.humain?.parler?.(t); ctx.interface?.rumeur?.('Toi', t, 0, { murmure: true }); }
      if (tenir.t < 1.4) m.visible = false;
    }, liberer() { m.removeFromParent(); },
  };
}

// ——— Les beignets ———
const BEIGNETS_ACTES = [
  // Trop chaud
  { pas: [
    [0, 'friteuse', 'tient', 'sp_petrir'], [0.6, 'porteur', 'va', -0.25, -1.2, 1], [1.4, 'cliente', 'va', -0.9, -2, 0.9], [2, 'petit', 'va', -1.5, -2.9, 1.2], [3, 'porteur', 'face', 'friteuse'], [3.4, 'porteur', 'dit', 'Un beignet. Le plus gros. J’ai trois sacs à monter.'], [6, 'friteuse', 'tient', 'sp_repecher'], [6.6, 'friteuse', 'dit', 'Attends, il est ch…'], [7.6, 'porteur', 'fait', 'prendre'], [8.6, 'porteur', 'tient', 'jongler'], [8.7, 'regie', 'brule', 'porteur'], [9, 'porteur', 'dit', 'Chaud ! Chaud ! Chaud !'], [11, 'friteuse', 'tient', null], [11.2, 'friteuse', 'dit', '…chaud.'], [11.6, 'petit', 'fait', 'rire'], [13.4, 'cliente', 'dit', 'Souffle dessus. Pas sur moi.'],
    [15, 'porteur', 'tient', null], [15.2, 'porteur', 'va', 1.7, -2.4, 1], [16, 'friteuse', 'tient', 'sp_petrir'], [16.4, 'cliente', 'va', -0.25, -1.2, 0.8], [18, 'cliente', 'face', 'friteuse'], [18, 'porteur', 'face', 'friteuse'], [18, 'porteur', 'tient', 'manger'], [19, 'cliente', 'dit', 'Pour moi, froid. J’ai de la mémoire.'], [23, 'friteuse', 'dit', 'Froid, c’est demain. Reviens demain.'], [28, 'cliente', 'va', 1.4, -3.1, 0.8], [30, 'porteur', 'tient', null], [31, 'regie', 'fin'],
  ] },
  // Le trou
  { pas: [
    [0, 'friteuse', 'tient', 'sp_petrir'], [0.4, 'cliente', 'va', -0.25, -1.2, 0.9], [2.4, 'cliente', 'face', 'friteuse'], [4, 'friteuse', 'tient', 'sp_repecher'], [6, 'cliente', 'fait', 'prendre'], [6.2, 'friteuse', 'tient', 'sp_petrir'], [8, 'cliente', 'dit', 'Dis-moi. Le trou est plus gros qu’hier.'], [10.8, 'friteuse', 'dit', 'Le trou est offert.'], [13, 'porteur', 'fait', 'rire'], [14, 'cliente', 'tient', 'juger'], [14.4, 'cliente', 'dit', 'Alors donne-moi deux trous, et le beignet autour.'], [17.6, 'friteuse', 'tient', null], [18, 'friteuse', 'fait', 'reflechir'], [20, 'friteuse', 'dit', 'Celle-là, je vais y penser toute la nuit.'], [23, 'cliente', 'tient', null], [23.2, 'cliente', 'va', 1.4, -3, 0.9], [24, 'friteuse', 'tient', 'sp_petrir'], [30, 'regie', 'fin'],
  ] },
  // Celui qui compte
  { pas: [
    [0, 'friteuse', 'tient', 'sp_petrir'], [0.4, 'petit', 'va', -0.3, -1.25, 1.1], [2.6, 'petit', 'face', 'friteuse'], [3, 'petit', 'dit', 'Ma mère en veut six. Elle a donné pour cinq.'], [6, 'friteuse', 'dit', 'Et le sixième ?'], [8, 'petit', 'dit', 'Le sixième, c’est moi qui le mange en route. Donc il n’existe pas.'], [12, 'friteuse', 'tient', 'sp_repecher'], [12.4, 'cliente', 'fait', 'rire'], [13, 'porteur', 'fait', 'rire'], [14, 'friteuse', 'dit', 'Tiens. Et n’oublie pas d’étudier le droit.'], [15, 'petit', 'fait', 'prendre'], [16, 'petit', 'va', 2.4, -3.4, 3], [17, 'regie', 'brule', 'petit'], [17.4, 'petit', 'dit', 'Aïe ! Il existe ! Il existe !'], [20, 'friteuse', 'tient', 'sp_petrir'], [28, 'regie', 'fin'],
  ] },
];
direDemain([
  [['femme', 'porteur'], 'hier_beignet', 'Tu as soufflé dessus, hier ? Non. Personne ne souffle. On se brûle, et on recommence.'], ['gamin', 'hier_beignet', 'Tu as mangé un beignet hier et tu ne m’as pas appelé. Je l’ai su par l’odeur.'],
  [['femme', 'marchand'], 'hier_grenade', 'Grenade, hier ? Montre tes manches. Voilà. Tout le monde se fait avoir.'],
]);

function regieBeignets(ctx, SC, outils) {
  const R = creerRegie(ctx, SC), y = outils.sol(SC.x, SC.z), A = SC.acteurs, modele = fabriquer('beignet'), bain = new InstancedMesh(modele.geometry, modele.material, NB); bain.castShadow = false; bain.receiveShadow = true; bain.frustumCulled = false; bain.visible = false; ctx.scene.add(bain);
  const achat = comptoir(ctx, SC, R, outils, { id: 'sp_beignet', texte: 'Acheter un beignet', objet: 'beignet', qui: 'friteuse', fait: 'hier_beignet', merci: ['Tiens. Attends un peu avant de… Trop tard.', 'Encore toi ? Tes doigts ont oublié ?', 'Le même ? Ils sont tous le même. C’est ça, le secret.'], mots: ['Chaud ! Chaud. Oh, que c’est bon. Chaud !', 'Celui d’après est toujours meilleur.', 'Ne le dites pas à ma mère.'] });
  const F = Array.from({ length: NB }, (_, i) => ({ a: i * 2.4, r: 0.05 + 0.19 * Math.sqrt((i + 0.4) / NB), t: i * 1.7 })); let gre = 0, t = 0;
  return {
    ...R,
    maj(dt, la) {
      R.maj(dt, la); achat.maj(dt); t += dt; const cuit = la && SC.d < 40; if (bain.visible !== cuit) bain.visible = cuit; if (!cuit) return;
      for (let i = 0; i < NB; i++) { // ils dérivent, se poussent, se retournent d'un coup
        const f = F[i]; f.t += dt; if (f.t > 17) f.t = 0; const e = Math.min(1, f.t * 3), ret = Math.min(1, Math.max(0, (f.t - 7) * 3)), a = f.a + 0.18 * Math.sin(t * 0.4 + i), r = f.r + 0.012 * Math.sin(t * 1.3 + i * 2);
        Q.setFromAxisAngle(HAUT, f.a * 3 + t * 0.15); M.makeRotationZ(ret * PI); V.set(SC.x + Math.sin(a) * r, y + 0.592 + 0.006 * Math.sin(t * 7 + i) + 0.05 * Math.sin(ret * PI) + 0.1 * (1 - e), SC.z + Math.cos(a) * r); U.setScalar(0.92 * e + 0.001); const rot = R2.setFromRotationMatrix(M); Q.multiply(rot); bain.setMatrixAt(i, M.compose(V, Q, U));
      } bain.instanceMatrix.needsUpdate = true;
      if ((gre -= dt) < 0 && SC.dj < 11) { gre = 0.09 + Math.random() * 0.22; R.son('gravier', SC.x, SC.z, { volume: 0.55, hauteur: 2.2 + Math.random() * 0.9, portee: 11 }); } // l'huile qui chante
    },
    fait(verbe, a, b) { if (verbe === 'tous') R.reagir(a, b); else if (verbe === 'brule') { const g = A[a]; g.corps?.humain.geste('peur'); } },
    cacher() { R.cacher(); bain.visible = false; }, liberer() { R.renvoyer(); achat.liberer(); bain.removeFromParent(); },
  };
}
const R2 = new Quaternion();

export const BEIGNETS = {
  id: 'beignets', nom: 'La marchande de beignets', lieu: [25.5, 20], heures: [6.5, 9.3], portee: 70, repos: 12, rayon: 3.4, regie: regieBeignets,
  acteurs: {
    friteuse: { en: [0, 0.62], angle: PI, voix: 'La marchande de beignets', habit: 9, modele: habiter('femme', 9411, { corps: 'forte', age: 0.5, tete: 'chale', couleur: '#7c644a' }) },
    porteur: { en: [-1, -2], angle: 0.4, voix: 'Un porteur', habit: 26, modele: habiter('porteur', 9420, { corps: 'large' }) },
    cliente: { en: [-0.4, -2.7], angle: 0.1, voix: 'Une cliente', habit: 10, modele: habiter('femme', 9436, { corps: 'menue', tete: 'chale' }) },
    petit: { en: [0.9, -2.6], angle: -0.3, voix: 'Un gamin', habit: 20, allure: 1.4, modele: habiter('enfant', 9447, { coupe: 'longue' }) },
  },
  decor: [['sp_fourneau', 0, 0, { a: 0 }], ['sp_pate', 0.62, 0.42, { a: 0.4 }], ['sac', 0.95, 1, { l: 0.5 }], ['jarre', -0.95, 1.05, { h: 0.6 }]],
  accueil: [['friteuse', 'saluer', 'Au bout de la file. La file, c’est lui.', 'Pas de cheval au-dessus de l’huile ! Ni dessous !']],
  actes: BEIGNETS_ACTES,
};

// ——— La grenade et le lait ———
const GRENADE_ACTES = [
  // La tache
  { pas: [
    [0, 'vendeur', 'tient', 'sp_presser'], [0.6, 'client', 'va', 0.15, -1.15, 0.9], [2.4, 'client', 'face', 'vendeur'], [2.8, 'client', 'dit', 'Une coupe. Et attention, ma robe est neuve.'], [6, 'vendeur', 'dit', 'Je presse depuis vingt ans. Jamais une tache.'], [8.4, 'vendeur', 'tient', null], [8.6, 'vendeur', 'fait', 'prendre'], [9.6, 'client', 'fait', 'prendre'], [11, 'gamin', 'va', 0.9, -1.4, 2.6], [12, 'client', 'fait', 'peur'], [12.1, 'gamin', 'dit', 'Pardon !'], [13.4, 'client', 'dit', 'Ma robe !'], [15, 'vendeur', 'fait', 'juger'], [15.4, 'vendeur', 'dit', 'Ce n’est pas une tache. C’est une couleur de sultan.'], [19, 'client', 'tient', 'juger'], [19.4, 'client', 'dit', '…De quel sultan ?'], [21.6, 'vendeur', 'dit', 'Celui qui arrive. Tu es en avance, c’est tout.'], [24, 'gamin', 'fait', 'rire'], [25, 'client', 'tient', null], [25.4, 'client', 'va', 2.3, -2.2, 0.9], [26, 'vendeur', 'tient', 'sp_presser'], [27, 'gamin', 'va', -1.5, -1.6, 1.2], [33, 'regie', 'fin'],
  ] },
  // Celui qui goûte
  { pas: [
    [0, 'client', 'va', 0.15, -1.15, 0.9], [2, 'client', 'face', 'vendeur'], [2.4, 'client', 'dit', 'Je peux goûter le lait ?'], [4, 'vendeur', 'fait', 'prendre'], [6, 'client', 'tient', 'sp_boire'], [9, 'client', 'tient', null], [9.4, 'client', 'dit', 'Hmm. Et la grenade, pour comparer ?'], [12, 'vendeur', 'fait', 'prendre'], [14, 'client', 'tient', 'sp_boire'], [17, 'client', 'tient', null], [17.4, 'client', 'dit', 'Maintenant j’ai oublié le goût du lait.'], [20, 'vendeur', 'tient', 'juger'], [21, 'vendeur', 'dit', 'Moi, j’ai retenu celui de ta tête.'], [23.4, 'gamin', 'fait', 'rire'], [24, 'client', 'fait', 'prier_non'], [25, 'client', 'va', 2.3, -2.2, 1.3], [27, 'vendeur', 'tient', 'sp_presser'], [34, 'regie', 'fin'],
  ] },
  // Les grains
  { pas: [
    [0, 'vendeur', 'tient', 'sp_presser'], [0.4, 'gamin', 'va', -0.3, -1.1, 1], [2, 'gamin', 'face', 'vendeur'], [2.6, 'gamin', 'dit', 'Combien de grains, dans une grenade ?'], [5, 'vendeur', 'dit', 'Six cent treize. Toujours.'], [7.4, 'client', 'dit', 'Tu les as comptés ?'], [9.4, 'vendeur', 'dit', 'Compte. Si je me trompe, tu ne paies pas.'], [12, 'vendeur', 'tient', null], [12, 'gamin', 'fait', 'prendre'], [13.4, 'gamin', 'tient', 'compter'], [14, 'gamin', 'dit', 'Un. Deux. Trois. Quatre…'], [19, 'client', 'va', 0.6, -1.2, 0.8], [21, 'gamin', 'dit', '…Trente et un. Trente… Il en a mangé un !'], [23, 'client', 'dit', 'Six cent douze, alors.'], [25, 'vendeur', 'fait', 'rire'], [26, 'gamin', 'tient', null], [26.4, 'gamin', 'va', -1.5, -1.6, 1.1], [27, 'client', 'va', 2.3, -2.2, 0.9], [28, 'vendeur', 'tient', 'sp_presser'], [34, 'regie', 'fin'],
  ] },
];
function regieGrenade(ctx, SC, outils) {
  const R = creerRegie(ctx, SC), coupe = fabriquer('gobelet'), achat = comptoir(ctx, SC, R, outils, { id: 'sp_grenade', texte: 'Acheter une coupe de grenade', objet: 'gobelet', qui: 'vendeur', fait: 'hier_grenade', merci: ['Bois au-dessus du sol, pas au-dessus de toi.', 'La deuxième efface la première. Pas la tache.'], mots: ['Ça pique, et puis c’est doux. Comme mon maître. Non, lui, ça pique.', 'Ma manche. Elle était blanche, ma manche.'] }); coupe.visible = false;
  return { ...R, maj(dt, la) { R.maj(dt, la); achat.maj(dt); const g = SC.acteurs.client, H = g.corps?.humain; if (H && coupe.parent !== H.ancre('mainD')) { H.ancre('mainD').add(coupe); coupe.position.set(0, -0.01, 0.045); coupe.rotation.set(0.2, 0, 0); } coupe.visible = !!H && g.tient === 'sp_boire'; }, fait(verbe, a, b) { if (verbe === 'tous') R.reagir(a, b); }, liberer() { R.renvoyer(); achat.liberer(); coupe.removeFromParent(); } };
}
export const GRENADE = {
  id: 'grenade', nom: 'Le vendeur de grenade et de lait', lieu: [41, -20.6], heures: [10, 12, 13.4, 15.1], portee: 70, repos: 12, rayon: 3.4, regie: regieGrenade,
  acteurs: {
    vendeur: { en: [0, 0.75], angle: PI, voix: 'Le vendeur de grenade', habit: 3, modele: habiter('homme', 9511, { corps: 'rond', coupe: 'gilet', tete: 'turban', age: 0.45 }) },
    client: { en: [2.3, -2.2], angle: -0.7, voix: 'Un client', habit: 5, modele: habiter('homme', 9527, { corps: 'grand', coupe: 'riche', tete: 'linge', couleur: '#cbc2ae', age: 0.4 }) },
    gamin: { en: [-1.5, -1.6], angle: 0.8, voix: 'Un gamin', habit: 21, modele: habiter('ado', 9533, {}) },
  },
  decor: [['treteau', 0, 0, { a: 0, l: 1.7, p: 0.75, h: 0.72, garni: [], couleur: 0x3a4a5a }], ['sp_lait', -0.55, 0.05, { y: 0.74, a: 0.2 }], ['sp_lait', -0.24, -0.12, { y: 0.74, a: 1.2, k: 0.82, decor: 1 }], ['sp_grenades', 0.5, 0.05, { y: 0.74, a: 0 }], ['sp_gobelets', 0.08, 0.1, { y: 0.74, a: 0 }], ['couffin', 1.2, 0.4, { k: 0.24 }], ['sp_ecorces', -0.3, 0.75, { a: 0.5 }]],
  accueil: [['vendeur', 'montrer', 'Goûte ! Le premier grain est gratuit. Pas le deuxième.', 'Pour toi, une coupe. Pour lui, un seau. Et tu paies le seau.']],
  actes: GRENADE_ACTES,
};
