/**
 * Prologue : la corde, la marche entre les feux, la tente de Tamerlan. Huit plans, environ 80 secondes.
 * Ibn Khaldoun veut sauver ce qui peut l'être ; il cache qu'il a froid ; ce qui le trahit : il tremble tant qu'on ne le regarde pas.
 * Tamerlan veut savoir ; il cache sa curiosité derrière ses pièces ; ce qui le trahit : il se penche avant de dire « Raconte ».
 * Rachid veut demander pardon ; il cache sa honte sous l'acier ; ce qui le trahit : il parle au sol.
 */
import * as THREE from 'three';
import { diriger } from './jeu.js';
import { comedien } from './outils.js';
import { maquiller, planDuBanc, plateau, sousLaTente } from './decor.js';

const { smoothstep } = THREE.MathUtils;

const souffle = () => new Promise((ok) => setTimeout(ok, 0));

/** Construite pendant l'écran titre : on rend la main entre deux personnages, et rien ne s'entend avant l'instant 0. */
export async function prologue(ctx, m, k) {
  const P = await plateau(), A = P.ancres, scene = P.scene, H = A.rempart_haut, haut = A.corde_haut, bas = A.corde_bas, che = A.chemin, seuil = A.tente_seuil;
  k.a(0, () => ctx.son?.imposerAmbiance?.('damas')); await souffle();
  const ZC = bas.z + 0.34, ibn = diriger(comedien(scene, { tenue: 'vieil_ibn', graine: 1332, neige: 1 }, { x: bas.x, y: H.y - 0.6, z: ZC, angle: Math.PI })), I = ibn.position; ibn.recul = 9;   // on ne le voit que de loin ou de dos : pas de visage de gros plan, qui figerait l'image
  // Deux ombres tiennent la corde ; une haie de soldats regarde passer le vieil homme
  await souffle(); const tenir = [-0.8, 0.85].map((x, i) => { const g = comedien(scene, { tenue: 'porteur', graine: 30 + i }, { x: H.x + x, y: H.y, z: H.z, angle: 0 }); g.geste('corde', { boucle: true }); return g; });
  const gardes = []; for (let i = 0; i < 6; i++) { await souffle(); const c = i % 2 ? 1 : -1, q = che[2 + (i >> 1)], dz = (i % 2) * 5 + (i >> 1) * 2; gardes.push(comedien(scene, { tenue: 'soldat', graine: 60 + i }, { x: q.x + (c > 0 ? 4.6 : -2.9), y: 0, z: q.z + dz, angle: -c * 1.4 })); }
  for (const g of gardes) g.h.groupe.visible = false;
  await souffle(); const T = await sousLaTente(P), Y = T.Y, R = T.rachid; T.ibn.h.groupe.visible = R.h.groupe.visible = false;

  // Une torche tenue hors champ, au pied du mur, et un peu de lune : sans elles, le vieil homme est noir sur noir
  const torche = new THREE.PointLight('#ff9a4a', 0, 40, 1.6), lune = new THREE.PointLight('#8fb0e8', 0, 40, 1.4); scene.add(torche, lune);

  /** Point du chemin à une distance z. */
  function surChemin(z) { let i = 0; while (i < che.length - 2 && che[i + 1].z < z) i++; const a = che[i], b = che[i + 1], u = Math.min(1, Math.max(0, (z - a.z) / (b.z - a.z))); return a.x + (b.x - a.x) * u; }

  // Rachid se révèle en trois temps : la main sur le sabre, la cotte de mailles, le visage
  const D = A.plans.D, main = new THREE.Vector3(), maille = new THREE.Vector3(R.position.x, 1.15, R.position.z); R.h.groupe.updateWorldMatrix(true, true); R.h.ancre('mainG').getWorldPosition(main);
  const monte1 = (u) => smoothstep(u, 0.27, 0.42), monte2 = (u) => smoothstep(u, 0.52, 0.66);
  const devoiler = (v, u) => v.copy(main).lerp(maille, monte1(u)).lerp(D.cible, monte2(u));

  const plans = [
    // 1. La mer de feux, vue du rempart ; plus à gauche ou plus en arrière, la bannière du sultan bouche le bord droit
    { d: 10, courbe: 'lin', de: [H.x - 5.5, H.y + 5.25, H.z - 1.6], a: [H.x - 5, H.y + 5.3, H.z - 1.2], vise: [H.x + 13, 3, 78], fov: 43, fovA: 42 },
    // 2. D'en bas : un vieil homme au bout d'une corde
    { d: 11.5, courbe: 'lin', de: [2.4, 0.75, 10.4], a: [2.3, 0.8, 10.1], vise: (v) => v.set(-0.2, I.y + 1.25, ZC), fov: 40, fovA: 34 },
    // 3. Seul entre les feux : on le laisse s'éloigner
    { d: 8.5, courbe: 'lin', de: [2.6, 1.45, 31], a: [2.6, 1.5, 31.3], vise: (v) => v.set(I.x * 0.4 - 0.4, 1.75, I.z + 9), fov: 38 },
    // 4. Le seuil
    planDuBanc(A, 'A', 6, 0.12),
    // 5. Tamerlan derrière ses pièces
    planDuBanc(A, 'B', 15.5, 0.06),
    // 6. Le vieil homme se tait
    planDuBanc(A, 'C', 6.5, 0.04),
    // 7. La main, la maille, le visage
    { d: 11.5, courbe: 'lin', de: D.position, vise: devoiler, fov: (u) => 11.5 + 2.5 * monte1(u) + (D.fov - 14) * monte2(u), flou: { sur: devoiler, ouverture: 2.8 } },
    // 8. Les figues
    planDuBanc(A, 'C', 12, 0.12),
  ];
  const deb = plans.map(((s) => (p) => { const t = s; s += p.d; return t; })(0)), DESC = deb[1], SOL = deb[1] + 8.6, MARCHE = deb[2], SEUIL = deb[3], TAM = deb[4], TAIT = deb[5], RACHID = deb[6], FIGUES = deb[7];

  k.musique(0, 'nuit', 2);
  k.dire(2, null, 'Damas, hiver 1401.', 3); k.dire(5.6, null, 'L’armée du sultan s’est enfuie cette nuit.', 3.9);
  ibn.geste('corde', { boucle: true });
  k.dire(DESC + 2.2, null, 'Elle a oublié un vieux juge derrière elle.', 4.6);
  for (let i = 0; i < 4; i++) k.son(DESC + 0.8 + i * 2.1, 'tissu', { volume: 0.7 });
  k.son(SOL, 'atterrissage', { sol: 'sable', volume: 0.7 }); k.a(SOL + 0.1, () => { ibn.reprendre(); ibn.affaisse = 0.8; ibn.frisson(0.8); });
  k.a(MARCHE, () => { I.set(surChemin(34.5), 0, 34.5); ibn.angle = 0; ibn.etat.auSol = true; ibn.etat.vitesse = 1; for (const g of tenir) g.h.groupe.visible = false; for (const g of gardes) { g.h.groupe.visible = true; g.h.regarder(ibn.h.groupe); } });
  for (let i = 0; i < 12; i++) k.son(MARCHE + 0.3 + i * 0.68, 'pas', { sol: 'sable', volume: 0.75 });
  k.a(SEUIL, () => { for (const g of gardes) g.h.groupe.visible = false; ibn.etat.vitesse = 0; I.set(-0.1, 0, seuil.z + 0.5); ibn.angle = 0; ibn.h.regarder(Y.tam); ibn.frisson(1); ibn.corps({ avant: 0.12, baisse: 0.14, epaules: 0.03 }); });
  // Au seuil, il tremble ; puis il se redresse, parce qu'on va le voir
  k.a(SEUIL + 2.4, () => { ibn.frisson(0); ibn.affaisse = 0.2; ibn.corps({ avant: -0.05, baisse: -0.04, epaules: 0.05 }, 9); }); k.a(SEUIL + 3.5, () => ibn.corps({ epaules: -0.02 }, 10));
  k.musique(SEUIL, 'tension', 3);
  k.a(TAM, () => { ctx.son?.imposerAmbiance?.('tente'); ibn.h.groupe.visible = false; T.tam.vit('calme', 1, 'mains'); });
  const baisse = new THREE.Vector3(-0.9, 1, A.ibn_tente.z + 2.6), sol = new THREE.Vector3(-1.7, 0.2, A.ibn_tente.z + 0.6);
  k.a(TAM + 2.8, () => T.tam.h.regarder(Y.ibn)); k.a(TAM + 5.2, () => T.tam.h.regarder('mains')); k.a(TAM + 6.6, () => T.tam.vit('curiosite', 0.7, Y.ibn));
  // La pièce s'arrête, il se penche ; puis il s'en aperçoit, et reprend son jeu
  k.a(TAM + 8.2, () => { T.tam.reprendre(); T.tam.corps({ avant: 0.26, baisse: -0.06, incline: 0.07 }, 9); }); k.a(TAM + 12.6, () => { T.tam.corps({ avant: -0.04, baisse: 0, incline: 0 }, 10); T.tam.vit('mefiance', 0.6, Y.ibn); }); k.a(TAM + 13.9, () => { T.tam.geste('piece', { boucle: true }); T.tam.h.regarder('mains'); });
  k.dire(TAM + 2, 'tamerlan', 'On dit que tu sais pourquoi les empires naissent et meurent.', undefined, T.tam.h);
  k.dire(TAM + 9.3, 'tamerlan', 'Raconte. Si ton histoire me plaît, je t’écoute.', undefined, T.tam.h);
  k.a(TAIT - 0.6, () => { T.ibn.h.groupe.visible = true; T.ibn.vit('lassitude', 0.7, baisse); T.ibn.frisson(1); T.ibn.affaisse = 0.6; });
  k.a(TAIT + 2.3, () => { T.ibn.frisson(0); T.ibn.vit('crainte', 0.5, baisse); T.ibn.corps({ epaules: 0.04 }, 40); }); k.a(TAIT + 3.5, () => { T.ibn.affaisse = 0.15; T.ibn.vit('inquietude', 0.8, Y.tam); T.ibn.corps({ epaules: 0, avant: -0.05, baisse: -0.03 }, 9); }); k.a(TAIT + 5.6, () => T.ibn.h.regarder(baisse));
  k.dire(TAIT + 1.5, 'tamerlan', 'Sinon, Damas brûle.', 2.9, T.tam.h);
  // On l'entend avant de le voir
  for (let i = 0; i < 3; i++) k.son(RACHID - 1.5 + i * 0.62, 'pas', { sol: 'bois', volume: 0.7 });
  k.a(TAIT, () => P.calmer(true)); k.a(RACHID, () => P.calmer(false)); k.a(FIGUES, () => P.calmer(true));
  k.a(RACHID - 0.5, () => { R.h.groupe.visible = true; }); k.a(RACHID, () => { T.ibn.h.groupe.visible = false; });
  k.son(RACHID + 0.5, 'cuir', { volume: 0.8 }); k.son(RACHID + 3.4, 'boucle', { volume: 0.6 });
  k.a(RACHID - 0.4, () => R.vit('lassitude', 1, sol)); k.a(RACHID + 5.9, () => { R.h.regarder(Y.ibn); R.corps({ epaules: 0.04 }, 10); }); k.a(RACHID + 6.8, () => { R.vit('tendresse', 0.5, sol); R.corps({ epaules: -0.02, baisse: 0.08 }, 9); }); k.a(RACHID + 9.4, () => R.h.regarder(Y.ibn)); k.a(RACHID + 10.9, () => R.h.regarder(sol));
  k.musique(RACHID + 7.2, 'emotion', 3);
  k.dire(RACHID + 8, 'vieux_rachid', 'Tu as vieilli, Abd al-Rahman.', 3.2, R.h);
  k.a(FIGUES - 0.6, () => { T.ibn.h.groupe.visible = true; T.ibn.vit('surprise', 0.5, baisse); T.ibn.frisson(0); }); k.a(FIGUES, () => { R.h.groupe.visible = false; });
  // Il reconnaît la voix avant le visage
  const vers = new THREE.Vector3(-1.6, 1.2, 153); k.a(FIGUES + 0.9, () => { T.ibn.h.regarder(vers); T.ibn.corps({ epaules: 0.05, avant: -0.05, baisse: 0 }, 12); }); k.a(FIGUES + 2.2, () => { T.ibn.vit('tendresse', 1, vers); T.ibn.corps({ epaules: -0.02 }, 8); }); k.a(FIGUES + 3.6, () => { T.ibn.h.regarder(baisse); T.ibn.corps({ baisse: 0.1, avant: 0.05 }, 8); }); k.a(FIGUES + 4.8, () => T.ibn.vit('amusement', 0.8, baisse)); k.a(FIGUES + 6.8, () => { T.ibn.h.regarder(vers); T.ibn.corps({ baisse: 0, incline: 0.06 }, 10); });
  k.a(FIGUES + 9.6, () => { T.ibn.frisson(0.8); T.ibn.vit('tendresse', 0.8, vers); });          // et il ne cache plus qu'il a froid
  k.dire(FIGUES + 6, 'vieil_ibn', 'Alors il faut commencer par les figues.', 5, T.ibn.h);

  return {
    plans, scene, lieux: [[H.x - 6, H.y + 5.2, H.z - 2], A.plans.B.position.toArray()],
    preparer: () => maquiller(T.tam, T.ibn, R),
    maj(dt, t) {
      const mur = t > DESC && t < MARCHE, v = 1 + 0.1 * Math.sin(t * 11) + 0.07 * Math.sin(t * 17.3); torche.intensity = mur ? 13 * v : 0; lune.intensity = mur ? 5 : 0;
      if (mur) { torche.position.set(-1.9, 0.9 + I.y * 0.9, ZC + 1.7); lune.position.set(2.6, I.y + 3.4, ZC + 1.4); }
      if (t < TAM) {
        if (t < SOL) {                                                 // le long de la corde, par à-coups
          const u = Math.max(0, (t - DESC + 0.6) / (SOL - DESC + 0.6)), pas = u * 9, s = Math.floor(pas) + smoothstep(pas % 1, 0.25, 1);
          I.set(haut.x + Math.sin(t * 1.1) * 0.05, (H.y - 0.6) * (1 - Math.min(1, s / 9)), ZC); ibn.etat.auSol = false;
        } else if (t < MARCHE) { I.set(bas.x, 0, ZC); ibn.etat.auSol = true; ibn.angle += (0.35 - ibn.angle) * Math.min(1, dt * 1.6); } else if (t < SEUIL) { const x = surChemin(I.z + 0.8); ibn.angle = Math.atan2(x - I.x, 0.8); }
        ibn.h.groupe.visible = t > DESC - 0.2; ibn.maj(dt); if (t >= SEUIL) T.maj(dt); else if (t >= MARCHE) for (const g of gardes) g.maj(dt); else for (const g of tenir) g.maj(dt);
      } else T.maj(dt);
    },
    cadre(oeil, dt) { P.maj(dt, oeil); },
    sortir() { for (const g of [ibn, ...tenir, ...gardes]) g.retirer(); T.retirer(); P.liberer(); },
  };
}
