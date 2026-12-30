/**
 * La mise en scène des conversations du jeu : à chaque réplique, ce que font les deux corps, celui qui parle et celui qui écoute.
 * On filme à deux, de côté, au niveau des visages. Le joueur peut passer une réplique à tout moment : chaque réplique repart d'un état connu.
 */
import * as THREE from 'three';
import { jouerADeux } from '../personnages/corps/gestes_vrais.js';
import { creerCoureur } from './acteurs.js';
import { JOUER } from './jouer.js';
import { livre } from './objets.js';
import { diriger } from './scenes/jeu.js';

const TENIR = { coude: [0.8, -0.6, -0.4], tourne: [0, 0.3, -0.5], doigts: 0.35 };

/**
 * La terrasse. Rachid veut qu'Ibn vienne ; il cache qu'il n'irait pas sans lui ; ce qui le trahit : il l'a déjà par la manche.
 * Ibn veut y aller ; il le cache derrière son livre ; ce qui le trahit : il regarde l'escalier, pas la page.
 */
function terrasse(S) {
  const { ibn, lui, tI, tL, apres } = S, L = livre(), escalier = new THREE.Vector3(60, S.y + 1.2, 64.6); let tourne = 0;
  /** Le livre dans les mains d'Ibn. bas : Rachid l'a fait descendre. */
  const lire = (bas = 0) => { ibn.h.ancre('torse').add(L); L.position.set(0, -0.02 - bas, 0.345); L.rotation.set(0.62, 0, 0); for (const m of ['G', 'D']) ibn.main(m, [0.105, 1.145 - bas, 0.3 + ibn.h.carac.saillie], TENIR); };
  /** Le livre refermé contre la hanche : il ne lira plus. */
  const ranger = () => { ibn.main('D', null); ibn.main('G', null); ibn.h.ancre('mainG').add(L); L.position.set(0, -0.05, 0.02); L.rotation.set(0, 0, Math.PI / 2); };
  return {
    ecart: 0.85,
    maj(dt) { if (tourne > 0) { const a = Math.min(tourne, dt * 6.5); tourne -= a; L.rotateY(a); } },
    sortir() { L.removeFromParent(); },
    lignes: {
      'Le vieux Hamdan a reçu des figues de Djerba. Tu viens, ou tu lis ?'() {
        lire(); ibn.corps({ baisse: 0.2 }); ibn.vit('concentration', 0.7, L); lui.vit('jubile', 0.6, tI); lui.corps({ avant: 0.1, cote: 0.05 });
        apres(0.5, () => { lui.main('D', [0.3, 1.36, 0.16], { coude: [0.8, -0.6, 0], tourne: [0, 0.6, 0], doigts: 0.7 }); lui.h.regarder(escalier); });
        apres(1.2, () => { ibn.vit('curiosite', 0.8, escalier); ibn.corps({ baisse: 0 }); }); apres(1.6, () => { lui.main('D', null); lui.h.regarder(tI); });
        apres(2.2, () => { ibn.vit('concentration', 1, L); ibn.corps({ baisse: 0.26, tourne: -0.12 }, 50); }); apres(2.5, () => { lui.vit('mefiance', 0.8, L); lui.corps({ incline: 0.24, avant: 0.16 }, 18); });
        apres(3.2, () => lui.main('D', L, { coude: [0.7, -0.5, -0.4], tourne: [0, -1.1, 0], doigts: 0.15 })); apres(3.75, () => { lire(0.1); ibn.corps({ baisse: 0.05, tourne: 0 }); lui.corps({ incline: 0.08 }); });
        apres(4.1, () => { ibn.vit('retenu', 0.8, tL); lui.vit('amusement', 0.9, tI); }); apres(4.8, () => lui.main('D', null));
        apres(6.5, () => { lui.h.regarder(escalier); lui.corps({ cote: -0.08, tourne: 0.12 }, 12); }); apres(7.4, () => ibn.h.regarder(escalier)); apres(8.2, () => { lui.h.regarder(tI); lui.corps({ tourne: 0, cote: 0.05 }, 14); }); apres(8.8, () => ibn.h.regarder(L));
      },
      'Voilà. Quatre ans que je t’éduque, ça commence à payer.'() {
        ranger(); ibn.vit('amusement', 1, tL); lui.vit('jubile', 1, tI); lui.corps({ avant: 0.05, incline: 0, cote: 0 });
        apres(0.6, () => S.aDeux('main_sur_epaule')); apres(1.4, () => ibn.h.regarder(null)); apres(2.2, () => ibn.vit('rire', 0.5, tL));
      },
      'Tu tiens ton livre à l’envers.'() {
        lire(0.05); ibn.vit('concentration', 1, L); ibn.corps({ baisse: 0.2 }); lui.vit('amusement', 0.5, L);
        apres(0.2, () => lui.main('D', L, { coude: [0.7, -0.6, -0.3], tourne: [0, 0.4, 0], doigts: 0.2, vif: 60 }));
        apres(0.8, () => { lui.h.ancre('mainD').attach(L); lui.main('D', [0.1, 1.3, 0.34], { doigts: 0.6 }); tourne = Math.PI; ibn.vit('surprise', 0.9, L); ibn.corps({ baisse: 0 }, 60); });
        apres(1.6, () => { lui.main('D', ibn.h.ancre('mainD'), { doigts: 0.5 }); lui.vit('retenu', 1, tI); }); apres(2.1, () => { lire(0.05); lui.main('D', null); }); apres(2.5, () => { ibn.vit('retenu', 0.7, tL); });
      },
      '… C’est un exercice.'() {
        tourne = 0; lire(0.05); lui.main('D', null); ibn.vit('inquietude', 0.4, L); ibn.corps({ baisse: 0.14, epaules: 0.03 }); lui.vit('retenu', 1, tI);
        apres(0.7, () => ibn.vit('retenu', 0.9, tL)); apres(1.1, () => { lui.vit('rire', 1, null); lui.rire(0.9); lui.corps({ avant: -0.16, baisse: -0.18 }, 40); }); apres(1.7, () => ibn.vit('rire', 0.6, L)); apres(2.6, () => { lui.rire(0); lui.corps({ avant: 0.05, baisse: 0 }, 16); lui.h.regarder(tI); });
      },
      'Bien sûr. Je paie en courant.'() {
        ranger(); ibn.vit('mefiance', 0.8, tL); lui.vit('calme', 1, tI);
        apres(0.2, () => { lui.main('D', [0.02, 1.3, 0.17], { coude: [0.8, -0.6, 0], tourne: [0, 0, 0.1], doigts: 0.1 }); lui.corps({ baisse: 0.1, avant: 0 }); }); apres(1.3, () => { lui.vit('rire', 0.9, tI); lui.rire(0.6); lui.main('D', null); lui.corps({ baisse: -0.1 }); }); apres(1.8, () => { ibn.vit('rire', 0.7, tL); ibn.corps({ baisse: 0.12 }); }); apres(2.6, () => lui.rire(0));
      },
      'Je parle, tu prends, on court. Et ne réfléchis pas au milieu.'() {
        ranger(); lui.rire(0); lui.corps({ avant: 0.06, baisse: 0, incline: 0, cote: 0 }); ibn.corps({ baisse: 0, tourne: 0, epaules: 0 }); lui.vit('jubile', 0.8, tI); ibn.vit('ecoute', 0.8, tL);
        apres(0.35, () => S.aDeux('tirer_bras')); apres(1.2, () => ibn.vit('surprise', 0.5, lui.h.ancre('mainD')));
        // Il est parti avant la fin de sa phrase
        apres(2.3, () => { S.lacher(); S.partir(['maison_descente'], 2.6); ibn.vit('amusement', 0.9, tL); }); apres(3.4, () => ibn.corps({ avant: 0.06 }, 12));
      },
    },
  };
}

/**
 * Le puits. Mbarka veut finir ses seaux ; elle cache qu'elle est épuisée ; ce qui la trahit : elle s'essuie les mains avant de dire le chiffre.
 * Ibn veut un nombre ; il cache qu'il est gêné de la déranger ; ce qui le trahit : il regarde la corde, pas elle.
 */
function puits(S) {
  const { ibn, lui, tI, tL, apres } = S, corde = lui.h.ancre('mainD'), tirer = () => lui.h.geste('puiser', { boucle: true });
  return {
    ecart: 1.15, dos: true,
    lignes: {
      'Si tu viens boire, tire toi-même. Si tu viens parler, tire aussi.'() { tirer(); lui.vit('effort', 0.7, 'mains'); ibn.vit('ecoute', 0.7, corde); apres(1.4, () => lui.h.regarder(tI)); apres(2.4, () => { lui.h.regarder('mains'); ibn.vit('retenu', 0.5, tL); }); apres(3.6, () => ibn.h.regarder(corde)); },
      'Je viens compter. L’armée du sultan a bu ici ?'() { tirer(); ibn.vit('curiosite', 0.6, corde); ibn.corps({ avant: 0.06 }); apres(0.8, () => ibn.h.regarder(tL)); apres(1.8, () => lui.vit('mefiance', 0.7, tI)); },
      'Elle a bu. Pas un merci. Il y en a un qui a craché dans le seau.'() { tirer(); lui.vit('agacement', 0.7, 'mains'); apres(1, () => lui.h.regarder(tI)); apres(2.4, () => lui.vit('colere', 0.6, 'mains')); apres(3, () => ibn.vit('surprise', 0.7, tL)); },
      'Combien de chevaux ?'() { tirer(); ibn.vit('curiosite', 0.9, tL); lui.vit('effort', 0.8, 'mains'); apres(1.6, () => lui.h.regarder(tI)); apres(5, () => lui.h.regarder('mains')); },
      'Trois cent mille ! Mon puits serait un trou sec, et moi au fond, avec un seau.'() { lui.reprendre(); lui.vit('surprise', 1, tI); lui.corps({ avant: -0.12 }, 50); ibn.vit('retenu', 0.6, tL); apres(1, () => { lui.vit('rire', 1, tI); lui.rire(1); lui.corps({ avant: 0.18, baisse: 0.1 }, 40); }); apres(2.2, () => ibn.vit('rire', 0.6, tL)); apres(3.4, () => lui.rire(0)); },
      'Mes bras les ont comptés. Touche. Non, ne touche pas.'() { lui.reprendre(); lui.vit('lassitude', 0.6, tI); lui.main('D', [0.12, 1.25, 0.42], { coude: [0.7, -0.7, 0], tourne: [0, 1, 0], doigts: 0.6 }); apres(1.4, () => { ibn.main('D', corde, { coude: [0.6, -0.8, 0], tourne: [0, 0, 0], doigts: 0.2 }); ibn.vit('curiosite', 0.8, corde); }); apres(2.3, () => { lui.main('D', null, { vif: 120 }); lui.vit('mefiance', 0.9, tI); ibn.main('D', null, { vif: 90 }); ibn.vit('surprise', 0.8, tL); }); },
      'Quatre cents chevaux. Après, moi je n’ai plus de bras, et lui n’a plus d’eau.'() {
        lui.reprendre(); lui.vit('lassitude', 0.8, 'mains'); ibn.vit('ecoute', 0.9, tL); ibn.main('D', null);
        for (const m of ['D', 'G']) lui.main(m, [0.13, 1.02, 0.2], { coude: [0.8, -0.4, -0.4], tourne: [0, 0.2, 0], doigts: 0.15 }); apres(0.45, () => { for (const m of ['D', 'G']) lui.main(m, [0.16, 0.86, 0.22], { vif: 30 }); }); // elle s'essuie les mains
        apres(0.9, () => { lui.h.regarder(tI); lui.corps({ avant: -0.05 }, 10); }); apres(1.5, () => ibn.vit('concentration', 0.8, corde)); apres(2, () => { for (const m of ['D', 'G']) lui.main(m, null, { vif: 14 }); lui.corps({ epaules: -0.03, avant: 0.05 }, 8); }); apres(3, () => { lui.h.regarder('mains'); ibn.vit('tendresse', 0.6, tL); });
      },
    },
  };
}

/** Un bol de bois tourné. */
function bol() {
  const f = new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.034, 0.008], [0.058, 0.03], [0.066, 0.056], [0.061, 0.056], [0.052, 0.032], [0, 0.014]].map(([x, y]) => new THREE.Vector2(x, y)), 24), o = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ color: '#5d3d22', roughness: 0.75 }));
  o.castShadow = o.receiveShadow = true; return o;
}

/**
 * Le cheikh. Il veut que ce garçon mange et rie ; il cache que les soldats l'ont blessé ; ce qui le trahit : il ne rit plus en disant « Personne ».
 * Ibn veut sa réponse vite ; il cache son impatience ; ce qui le trahit : il parle avant d'avoir bu.
 */
function cheikh(S) {
  let penche = 0; const { ibn, lui, tI, tL, apres } = S, B = bol(), M = lui.h.ancre('mainD'), poser = (h) => { h.ancre('mainD').add(B); penche = 0; };
  const tenirLui = () => { B.visible = true; poser(lui.h); lui.main('D', [0.12, 1.14, 0.3], { coude: [0.8, -0.6, -0.1], tourne: [0, 1.3, 0], doigts: 0.35 }); }, tenirIbn = () => { B.visible = true; poser(ibn.h); ibn.main('D', [0.1, 1.16, 0.28], { coude: [0.8, -0.6, -0.1], tourne: [0, 1.3, 0], doigts: 0.35 }); };
  const rire = (f = 1) => { lui.vit('rire', 1, tI); lui.rire(f); lui.corps({ avant: -0.24, baisse: -0.22 }, 34); apres(1.1, () => lui.corps({ avant: 0.24, baisse: 0.1 }, 26)); apres(2.3, () => { lui.rire(0); lui.corps({ avant: 0, baisse: 0 }, 12); }); };
  B.visible = false;
  /** Un bol plein reste d'aplomb, quel que soit le poignet. */
  const droit = new THREE.Quaternion(), pente = new THREE.Quaternion(), creux = new THREE.Vector3(), axe = new THREE.Vector3(1, 0, 0); let bu = 0;
  const aplomb = (dt) => {
    const m = B.parent; if (!m || !B.visible) return; bu += (penche - bu) * (1 - Math.exp(-dt * 6)); m.updateWorldMatrix(true, false); m.getWorldQuaternion(droit).invert(); B.quaternion.copy(droit).multiply(ibn.h.groupe.quaternion).multiply(pente.setFromAxisAngle(axe, -bu));
    creux.set(0, -0.09, 0.035).applyMatrix4(m.matrixWorld); creux.y -= 0.03; B.position.copy(m.worldToLocal(creux));
  };
  return {
    ecart: 1.05, maj: aplomb, sortir() { B.removeFromParent(); B.geometry.dispose(); B.material.dispose(); },
    lignes: {
      'Un garçon de la ville, sur un cheval de la campagne. Lequel des deux s’est perdu ?'() { lui.vit('mefiance', 0.4, tI); lui.corps({ incline: 0.1 }, 12); ibn.vit('ecoute', 0.7, tL); apres(1.8, () => { lui.vit('amusement', 1, tI); lui.corps({ incline: -0.05, avant: 0.08 }); }); apres(2.6, () => ibn.vit('retenu', 0.8, null)); },
      'Je cherche des gens qui ont vu l’armée du sultan.'() { ibn.vit('concentration', 0.7, tL); ibn.corps({ avant: 0.1 }, 40); lui.corps({ avant: 0 }); apres(1.2, () => { lui.vit('calme', 1, 'mains'); tenirLui(); }); },
      'Assieds-toi. Ici, on boit d’abord et on demande ensuite.'() { tenirLui(); lui.vit('tendresse', 0.7, tI); ibn.corps({ avant: 0 }); apres(0.4, () => lui.main('G', [0.3, 1.02, 0.36], { coude: [0.7, -0.7, 0], tourne: [0, 0.9, 0], doigts: 0.1, vif: 20 })); apres(1.4, () => lui.main('G', null)); apres(1.7, () => { ibn.vit('retenu', 0.6, B); lui.main('D', [0.02, 1.22, 0.46], { vif: 18 }); }); apres(2.6, () => ibn.h.regarder(tL)); },
      'Ils sont passés là. Un cavalier est tombé, juste devant ma tente. Boum. Les autres ont fait le tour.'() { tenirLui(); const la = new THREE.Vector3(S.x + 9, S.y + 0.4, S.z + 7); lui.vit('amusement', 0.7, la); lui.main('G', [0.3, 1.34, 0.4], { coude: [0.7, -0.8, 0], tourne: [0, 0, 0], doigts: 0.15 }); apres(1, () => ibn.h.regarder(la)); apres(2.6, () => { lui.main('G', [0.26, 0.98, 0.4], { vif: 160 }); lui.h.regarder(tI); }); apres(2.9, () => ibn.vit('surprise', 0.6, tL)); apres(3.6, () => { lui.main('G', [0.5, 1.2, 0.2], { vif: 12 }); lui.vit('agacement', 0.5, la); }); apres(5, () => lui.main('G', null)); },
      'Personne ne s’est arrêté ?'() { tenirLui(); ibn.vit('inquietude', 0.6, tL); lui.vit('calme', 1, B); },
      'Personne. C’est ma mère qui l’a relevé. Il a demandé combien il nous devait. Elle l’a giflé.'() { tenirLui(); lui.vit('accable', 0.4, B); ibn.vit('ecoute', 1, tL); apres(1.5, () => lui.vit('tendresse', 0.6, tI)); apres(3.6, () => lui.vit('retenu', 0.9, tI)); apres(4.6, () => { lui.main('G', [-0.05, 1.42, 0.36], { coude: [0.8, -0.4, 0], tourne: [0, 0, 0], doigts: 0.05, vif: 200 }); ibn.vit('surprise', 1, tL); ibn.corps({ avant: -0.1 }, 90); }); apres(5.3, () => { lui.main('G', null); ibn.vit('rire', 0.5, tL); }); },
      'Il a retrouvé la ville tout seul.'() { tenirLui(); ibn.corps({ avant: 0 }); apres(0.9, () => { rire(1.2); ibn.vit('rire', 1, tL); ibn.rire(0.7); }); apres(2.8, () => ibn.rire(0)); },
      'Il a laissé une pièce en partant. Elle cherche encore à qui la jeter.'() { tenirLui(); ibn.corps({ avant: 0 }); apres(1.4, () => { rire(1.2); ibn.vit('rire', 1, tL); ibn.rire(0.7); }); apres(3.2, () => ibn.rire(0)); },
      'Ici, si tu tombes, il y en a dix qui te relèvent, et vingt qui se moquent. Bois.'() {
        tenirLui(); ibn.rire(0); lui.rire(0); lui.corps({ avant: 0, baisse: 0 }); lui.vit('tendresse', 0.9, tI); ibn.vit('ecoute', 1, tL);
        // Le bol va de sa main à celle d'Ibn
        apres(2.4, () => { lui.main('D', [-0.02, 1.22, 0.5], { vif: 24 }); ibn.vit('tendresse', 0.7, B); }); apres(3, () => ibn.main('D', M, { coude: [0.7, -0.7, 0], tourne: [0, 1.2, 0], doigts: 0.2, vif: 40 })); apres(3.7, () => { tenirIbn(); lui.main('D', null); }); apres(4.4, () => { ibn.main('D', [0.02, 1.5, 0.19], { tourne: [0, 0.9, 0.3], doigts: 0.4, vif: 22 }); ibn.corps({ baisse: -0.12 }, 12); penche = 0.7; lui.vit('amusement', 0.7, tI); }); apres(6, () => { ibn.corps({ baisse: 0 }); tenirIbn(); ibn.vit('tendresse', 0.8, tL); });
      },
      'Et tiens. La pièce de ce cavalier. Ma mère ne veut plus la voir.'() {
        tenirIbn(); ibn.corps({ baisse: 0 }); ibn.vit('curiosite', 0.8, M); lui.vit('mefiance', 0.4, 'mains'); lui.main('D', [0.1, 0.98, 0.16], { coude: [0.8, -0.4, -0.3], tourne: [0, 0.2, 0], doigts: 0.8 });
        apres(0.8, () => { lui.main('D', [-0.02, 1.14, 0.5], { coude: [0.7, -0.7, 0], tourne: [0, -1.1, 0], doigts: 0.7, vif: 26 }); lui.vit('amusement', 0.8, tI); B.visible = false; ibn.main('D', M, { coude: [0.7, -0.7, 0], tourne: [0, 1.3, 0], doigts: 0.2, vif: 30 }); }); apres(1.7, () => { lui.main('D', null); ibn.main('D', [0.08, 1.2, 0.26], { tourne: [0, 1.2, 0], doigts: 0.7 }); }); apres(2.3, () => ibn.vit('tendresse', 0.8, tL));
      },
    },
  };
}

/** Un melon à côtes, un peu pâle au pied. */
function melon() {
  const f = new THREE.SphereGeometry(0.105, 30, 20), p = f.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color(), vert = new THREE.Color('#7c7a3c'), or = new THREE.Color('#b98a3e');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), q = Math.cos(a * 10), k = 1 + 0.028 * q * (1 - Math.abs(y) / 0.105); p.setXYZ(i, x * k, y * 1.12, z * k); t.copy(vert).lerp(or, 0.5 + 0.4 * q); c.set([t.r, t.g, t.b], i * 3); }
  f.setAttribute('color', new THREE.BufferAttribute(c, 3)); f.computeVertexNormals(); const o = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); o.castShadow = o.receiveShadow = true; return o;
}

/**
 * L'étal, avant puis après le vol. Hamdan veut qu'on respecte ses melons ; il cache qu'il ne vend plus rien ; ce qui le trahit : il en prend un dans ses bras.
 * Rachid veut du temps ; il cache qu'il s'amuse ; ce qui le trahit : entre deux insolences, il jette un œil à Ibn. Ibn, lui, ne regarde que les figues.
 */
function etal(S) {
  const { ibn, lui, tI, tL, apres } = S, M = melon(), r = S.tiers, tR = r?.h.ancre('tete') ?? tI, figues = new THREE.Vector3(S.x + 1.9, S.y + 0.8, S.z); lui.h.ancre('torse').add(M); M.position.set(0, 0.0, 0.29); M.visible = false;
  /** Le melon serré contre lui, comme un enfant. */
  const serrer = () => { if (!M.visible) apres(0.45, () => { M.visible = true; }); lui.main('G', [0.02, 1.12, 0.36], { coude: [0.9, -0.4, -0.1], tourne: [0, 0.4, 0], doigts: 0.35 }); lui.main('D', [0.06, 1.26, 0.35], { coude: [0.9, -0.4, -0.1], tourne: [0, 0.2, 0], doigts: 0.35 }); };
  return {
    dos: true, fixe: true, sortir() { M.removeFromParent(); M.geometry.dispose(); M.material.dispose(); },
    lignes: {
      'Maître Hamdan ! Ma mère demande si tes melons sont aussi vieux que l’an dernier.'() {
        r?.vit('amusement', 0.8, tL); r?.main('G', [0.2, 1.46, 0.3], { coude: [0.7, -0.7, 0], tourne: [0, 0, 0], doigts: 0.1 }); r?.corps({ avant: 0.08 }); lui.vit('ecoute', 0.6, tR); ibn.vit('retenu', 0.5, tR);
        apres(1.1, () => r?.main('G', null)); apres(1.7, () => r?.vit('calme', 1, tI)); apres(2.3, () => { r?.vit('amusement', 0.9, tL); lui.vit('surprise', 0.9, tR); lui.corps({ avant: -0.08 }, 60); }); apres(2.7, () => ibn.h.regarder(figues));
      },
      'Vieux ? VIEUX ? Ces melons ont été cueillis ce matin par ma propre fille !'() {
        r?.vit('retenu', 0.9, tL); lui.vit('agacement', 0.6, tR); lui.corps({ avant: 0 }); apres(0.6, () => { lui.vit('colere', 0.8, tR); lui.corps({ avant: 0.2, epaules: 0.05, baisse: -0.06 }, 60); });
        apres(1.5, () => { serrer(); lui.h.regarder(M); lui.corps({ avant: 0.05, epaules: 0 }); }); apres(2.7, () => { lui.vit('colere', 1, tR); lui.corps({ avant: 0.12, baisse: -0.08 }, 40); }); apres(2.9, () => ibn.vit('concentration', 0.6, figues));
      },
      'Celui-là a de la barbe, maître Hamdan.'() {
        serrer(); r?.vit('mefiance', 0.6, M); r?.corps({ avant: 0.2, incline: 0.14 }, 14); r?.main('D', [0.14, 1.32, 0.5], { coude: [0.7, -0.8, 0], tourne: [0, 0, 0], doigts: 0.55 }); lui.vit('mefiance', 0.8, tR);
        apres(1, () => lui.vit('inquietude', 0.7, M)); apres(1.5, () => r?.h.regarder(tI)); apres(2.1, () => { r?.main('D', null); r?.vit('retenu', 1, tL); });
      },
      'Où ça, de la barbe ? Montre-moi ça !'() {
        serrer(); lui.vit('inquietude', 1, M); lui.corps({ baisse: 0.24, avant: 0.1 }, 50); r?.corps({ avant: 0.05, incline: 0 }); apres(0.7, () => { M.rotation.y += 1.2; lui.corps({ incline: 0.16 }); }); apres(1.4, () => { M.rotation.y += 1.2; lui.vit('colere', 0.7, tR); lui.corps({ baisse: -0.04, incline: 0 }, 60); }); apres(1.6, () => r?.vit('amusement', 0.8, tI));
      },
      'Je le savais ! On m’avait prévenu ! Fils de juristes, et VOLEURS !'() {
        lui.vit('surprise', 1, tI); ibn.vit('surprise', 1, tL); r?.vit('surprise', 0.7, tL); apres(0.5, () => { lui.vit('colere', 1, tI); lui.main('D', [0.1, 1.5, 0.5], { coude: [0.7, -0.6, 0], tourne: [0, 0, 0], doigts: 0.6, vif: 140 }); lui.corps({ avant: 0.26, epaules: 0.06 }, 70); });
        apres(0.8, () => { ibn.corps({ avant: -0.16 }, 60); ibn.vit('crainte', 0.8, tL); }); apres(1.8, () => { lui.main('D', [0.1, 1.38, 0.52], { vif: 160 }); lui.h.regarder(tR); }); apres(2.3, () => lui.main('D', [0.12, 1.52, 0.48], { vif: 160 })); apres(2.6, () => { ibn.h.regarder(tR); lui.h.regarder(tI); });
      },
      'Prévenu ? Par qui ? … Les toits ! Cours !'() {
        lui.vit('colere', 1, tR); r?.vit('mefiance', 1, tL); ibn.vit('crainte', 0.6, tR); ibn.corps({ avant: 0 }); apres(1.4, () => { r?.vit('surprise', 0.8, tI); r?.main('G', [0.3, 1.62, 0.3], { coude: [0.8, -0.6, 0], tourne: [0, 0, 0], doigts: 0.2, vif: 140 }); r?.corps({ avant: 0.12, tourne: 0.2 }, 80); }); apres(1.7, () => ibn.corps({ avant: 0.16 }, 60));
      },
    },
  };
}

const MISES = { terrasse, puits, cheikh, etal };

/** @param {object} ctx @param {object} ancres @param {string} nom clé de MISES @param {string} autre identifiant du personnage */
export function creerMise(ctx, ancres, nom, autre) {
  const p = ctx.pnj.obtenir(autre), j = ctx.joueur, C = ctx.collisions; if (!MISES[nom] || !JOUER[nom] || !p?.humain || j.aCheval) return null;
  const libre = { retirer() {} }, ibn = diriger({ h: j.humain, ...libre }), lui = diriger({ h: p.humain, ...libre }), agenda = [], regardait = p.regarde, ami = nom === 'etal' ? ctx.pnj.obtenir('rachid') : null, amiRegardait = ami?.regarde; let t = 0, duo = null, coureur = null, allure = 0;
  const S = {
    ibn, lui, tiers: ami?.humain ? diriger({ h: ami.humain, ...libre }) : null, x: p.position.x, y: p.position.y, z: p.position.z, tI: ibn.h.ancre('tete'), tL: lui.h.ancre('tete'),
    /** Dans s secondes, si la réplique dure encore. */
    apres(s, f) { agenda.push({ t: t + s, f }); },
    /** Lui agit, Ibn reçoit : un vrai contact ; sans lui, la scène continue. */
    aDeux(geste) { S.lacher(); const g = duo = jouerADeux(p, j, geste, { placer: false, haut: true, regards: false }); g?.fini.then(() => { if (duo === g) { duo = null; ibn.reprendre(); lui.reprendre(); } }); },
    lacher() { if (!duo) return; const g = duo; duo = null; g.arreter(); ibn.reprendre(); lui.reprendre(); },
    partir(chemin, vitesse) { lui.h.geste(null); allure = vitesse; const q = p.position; coureur = creerCoureur(ctx, p, [{ x: q.x, y: q.y, z: q.z, angle: p.angle }, ...ancres.chemin(chemin)]); coureur.poser(0); },
  };
  const M = MISES[nom](S);

  // De vrais amis ne se parlent pas à trois mètres : on se rapproche pendant la coupe, si la place est libre
  const a = p.position, dx = j.position.x - a.x, dz = j.position.z - a.z, d = Math.hypot(dx, dz) || 1, x = a.x + dx / d * M.ecart, z = a.z + dz / d * M.ecart, y = C.sol(x, a.y + 0.4, z), vers = Math.atan2(dx, dz);
  if (!M.fixe && Math.abs(y - a.y) < 0.4 && C.libre(x, y + 0.08, z, 0.25, 1.5)) j.teleporter(x, z, vers + Math.PI, y);
  if (ami) ami.regarde = false; p.regarde = false; if (!M.dos) { p.teleporter(a.x, a.z, vers, a.y); p.rester(vers); } else p.rester(p.angle); // dos : tout à son ouvrage, il ne se retourne pas

  // Un seul côté pour toute la conversation : on ne traverse jamais la ligne des regards
  const milieu = new THREE.Vector3(), axe = new THREE.Vector3(), cote = new THREE.Vector3(), tir = new THREE.Vector3();
  milieu.copy(a).add(j.position).multiplyScalar(0.5); milieu.y += 1.42; axe.copy(a).sub(j.position).setY(0).normalize(); cote.set(axe.z, 0, -axe.x);
  const place = (s, qui) => { tir.copy(cote).multiplyScalar(1.75 * s).addScaledVector(axe, qui === 'ibn' ? 0.95 : -0.95); const l = tir.length(); tir.divideScalar(l); return Math.min(l, C.rayon(milieu, tir, l + 0.3) - 0.25); };
  const degage = (s) => Math.min(place(s, 'ibn'), place(s, autre)), bord = degage(1) >= degage(-1) ? 1 : -1;
  return {
    /** Trop loin l'un de l'autre pour tenir à deux : la caméra garde son champ-contrechamp. */
    seul: !!M.fixe,
    ligne(l) { agenda.length = 0; S.lacher(); M.lignes[l.texte]?.(); },
    /** Les deux dans le cadre, tourné vers le visage de celui qui parle. */
    cadre(qui, oeil, vise) { const l = Math.max(1.1, place(bord, qui)); oeil.copy(milieu).addScaledVector(tir, l); vise.copy(milieu); vise.y -= 0.12; },
    maj(dt) { t += dt; for (let i = 0; i < agenda.length; i++) if (agenda[i].t <= t) { const { f } = agenda[i]; agenda.splice(i--, 1); f(); } M.maj?.(dt); coureur?.maj(dt, allure); },
    sortir() { agenda.length = 0; duo?.arreter(true); duo = null; coureur?.liberer(); M.sortir?.(); ibn.retirer(); lui.retirer(); S.tiers?.retirer(); S.tiers?.h.regarder(null); S.tiers?.h.ressentir('calme', 0); if (ami) ami.regarde = amiRegardait; ibn.h.ressentir('calme', 0); lui.h.ressentir('calme', 0); p.regarde = regardait; },
  };
}
