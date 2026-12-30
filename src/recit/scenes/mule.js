/**
 * La queue du cortège, sous le rempart : trois cavaliers, puis un vieil homme qui lit sur une mule qui fait ce qu'elle veut.
 * [H] al-Abili est entré à Tunis avec l'armée d'Abu al-Hasan ; [F] la mule et ce qu'ils se disent.
 */
import * as THREE from 'three';
import { creerHumain } from '../../personnages/humain.js';
import { creerMule } from '../muletier.js';
import { faireLire, lecture } from '../objets.js';
import { monter, enSelle } from './armee.js';

/** Durée de la rencontre, en secondes. */
export const DUREE = 41;
const AXE = -183.5;

/**
 * @param {object} k outils de scène @param {number} t0 début dans la cinématique
 * @param {{ibn, rachid, YI:THREE.Vector3, L:Function, cacher(ibn:boolean, rachid:boolean):void}} o
 */
export async function rencontre(ctx, k, t0, { ibn, rachid, a, YI, YR, L }) {
  const H = (x, z) => ctx.collisions.sol(x, ctx.terrain.hauteur(x, z) + 0.4, z), groupe = new THREE.Group(); groupe.name = 'queue du cortège'; ctx.scene.add(groupe); groupe.visible = false;
  // Elle s'arrête sous eux, un peu plus au sud, sans qu'on lui ait rien demandé
  const HALTE = a.z + 5.5, hommes = [0, 1, 2].map((i) => { const v = monter(i + 9); v.x = AXE + (i % 2 ? 1.5 : -0.6); v.z = HALTE + 9 + i * 4.6; groupe.add(v.groupe); return v; });
  const vieux = creerHumain({ tenue: 'savant', graine: 61, detail: 2 }), v = enSelle(creerMule(), vieux); groupe.add(v.groupe); faireLire(vieux);
  groupe.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  vieux.preparer?.(); vieux.grosPlan?.(true); vieux.grosPlan?.(null);
  let z = HALTE - 11, cap = 0, pas = 1.35, but = 1.35, s = 0, recule = false; const tete = new THREE.Vector3(), x0 = AXE + 0.4;
  let x = x0; const placer = (dt) => {
    pas += (but - pas) * Math.min(1, dt * 2.4); x += Math.sin(cap) * pas * dt; z += Math.cos(cap) * pas * dt;
    v.groupe.position.set(x, H(x, z), z); v.groupe.rotation.y = cap; v.maj(dt, pas);
    groupe.updateWorldMatrix(true, true); vieux.ancre('tete').getWorldPosition(tete);
  };
  for (let i = 0; i < 30; i++) { placer(1 / 30); } z = HALTE - 9.2; x = x0; placer(1e-4);
  // Là où il sera, une fois la mule plantée : les cadres s'y accrochent
  const S = { x: x0, y: H(x0, HALTE), z: HALTE }, visage = (c) => c.copy(tete).setY(tete.y - 0.07), P = (dx, h, dz) => [S.x + dx, S.y + h, S.z + dz];
  const T = (t) => t0 + t;

  const plans = [
    // Ce qu'il voit, penché au créneau : la fin de la colonne, puis la mule
    { d: 6.4, courbe: 'lin', de: L(1.0, 1.75, 1.0), a: L(1.0, 1.65, 1.25), vise: (c, u) => c.set(x - 1.5 * (1 - u), S.y + 1.3, z + 0.6 + 14 * (1 - u) ** 4), fov: 36, fovA: 13 },
    // Lui, sa page, et personne aux rênes
    { d: 4.6, courbe: 'lin', de: P(-3.4, 1.7, 5.2), a: P(-2.5, 1.95, 3.6), vise: (c) => visage(c).setY(tete.y - 0.32), fov: 36, fovA: 32 },
    { d: 2.6, courbe: 'lin', de: L(1.0, 1.52, 1.6), a: L(0.95, 1.5, 1.5), vise: (c) => c.copy(YI).setY(YI.y - 0.05), fov: 30 },
    { d: 2.6, courbe: 'lin', de: P(1.9, 3.0, 2.3), a: P(1.85, 2.98, 2.2), vise: (c) => visage(c).setY(tete.y - 0.16), fov: 23 },
    { d: 2.6, courbe: 'lin', de: L(0.95, 1.5, 1.5), a: L(0.9, 1.5, 1.42), vise: (c) => c.copy(YI).setY(YI.y - 0.05), fov: 29 },
    { d: 3.6, courbe: 'lin', de: P(1.85, 2.98, 2.2), a: P(1.75, 2.92, 2.05), vise: (c) => visage(c).setY(tete.y - 0.13), fov: 20 },
    { d: 2, courbe: 'lin', de: L(0.9, 1.5, 1.42), a: L(0.87, 1.5, 1.36), vise: (c) => c.copy(YI).setY(YI.y - 0.05), fov: 28 },
    { d: 3.4, courbe: 'lin', de: P(1.1, 2.5, 2.3), a: P(1.05, 2.48, 2.2), vise: (c) => visage(c).setY(tete.y - 0.16), fov: 19 },
    // Elle fait demi-tour ; le mur, tout là-haut un garçon
    { d: 6.4, courbe: 'lin', de: P(-7.5, 1.2, 5.5), a: P(-7.9, 1.3, 4.6), vise: P(1.6, 3.4, -1.6), fov: 48 },
    // Le long du chemin de ronde : Rachid ne quitte pas les bannières des yeux, Abd al-Rahman regarde une mule
    { d: 6.8, courbe: 'lin', de: L(4.3, 1.5, -0.95), a: L(4.1, 1.5, -0.9), vise: L(0.9, 1.42, -0.05), fov: 32 },
  ];

  k.a(T(-0.05), () => { groupe.visible = true; lecture.leve = 0; }); k.a(T(0.2), () => ibn.h.regarder(tete));
  for (let i = 0; i < 9; i++) k.a(T(0.2 + i * 0.62), () => ctx.son?.jouer('sabot', { sol: 'terre', volume: 0.35, hauteur: 1.1, distance: 8 }));
  k.a(T(5.6), () => { but = 0; }); k.son(T(6.9), 'ebrouer', { volume: 0.5, distance: 4 });
  k.a(T(8), () => { recule = true; vieux.regarder(YI); }); k.dire(T(8.3), 'vieux', 'Toi, là-haut. Tu remues les lèvres.', 2.6, vieux);
  k.dire(T(11.3), 'ibn', '… Je compte.', 2, ibn.h);
  k.dire(T(13.9), 'vieux', 'Combien ?', 2, vieux);
  k.dire(T(16.5), 'ibn', 'Trente mille.', 2.1, ibn.h);
  k.dire(T(19.3), 'vieux', 'Tu en as oublié un.', 2.6, vieux);
  k.dire(T(22.7), 'ibn', 'Qui ?', 1.5, ibn.h);
  k.a(T(24.6), () => { recule = false; vieux.regarder(null); }); k.dire(T(25.4), 'vieux', 'Moi.', 2, vieux); k.son(T(24.9), 'page', { volume: 0.6 });
  // Personne n'a rien demandé à la mule
  k.a(T(26.6), () => { but = 0.55; }); k.dire(T(28.2), 'vieux', 'Pas par là. … Bon. Par là.', 2.7, vieux);
  k.dire(T(31.1), 'ibn', 'Attendez ! Vous êtes qui ?', 1.7, ibn.h); k.dire(T(32.9), 'vieux', 'Recompte !', 1.4, vieux);
  k.a(T(34), () => { rachid.h.regarder(new THREE.Vector3(-420, 24, 20)); }); k.dire(T(35), 'rachid', 'À qui tu parles ?', 1.9, rachid.h);
  k.dire(T(37.6), 'ibn', 'À trente mille et un.', 3, ibn.h);

  return {
    plans, YR,
    maj(dt, t) {
      s = t - t0; if (s < -0.1) return;
      for (const h of hommes) { h.z += 1.5 * dt; h.groupe.position.set(h.x, H(h.x, h.z), h.z); h.maj(dt); }
      if (s > 26.6 && cap > -Math.PI) cap = Math.max(-Math.PI, cap - dt * 0.62); if (s > 31.5) but = 1.3;
      lecture.leve += ((recule ? 1 : 0) - lecture.leve) * Math.min(1, dt * 4); placer(dt);
    },
    liberer() { lecture.leve = 0; for (const h of hommes) h.liberer(); v.liberer(); groupe.removeFromParent(); },
  };
}
