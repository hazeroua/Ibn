/** Fin du chapitre : retour dans la tente, cinquante-trois ans plus tard. Les mêmes places, les mêmes silences. */
import * as THREE from 'three';
import { maquiller, planDuBanc, plateau, sousLaTente } from './decor.js';

export async function tente(ctx, m, k) {
  const P = await plateau(), A = P.ancres, T = await sousLaTente(P), Y = T.Y, R = T.rachid;
  ctx.son?.imposerAmbiance?.('tente');
  const bas = new THREE.Vector3(-0.9, 1, A.ibn_tente.z + 2.6), vus = (tam, ibn, rachid) => () => { T.tam.h.groupe.visible = tam; T.ibn.h.groupe.visible = ibn; R.h.groupe.visible = rachid; };
  T.ibn.vit('lassitude', 0.6, bas); T.ibn.affaisse = 0.5; R.vit('lassitude', 1, bas); T.tam.vit('calme', 1, 'mains');
  // Le cheval de bois du butin : aujourd'hui sous un tas de coupes. Le jour où DÉCORS donne son ancre, la scène finit sur lui, sans un mot
  const J = A.cheval_de_bois, bois = J && [J.x, J.y + 0.13, J.z];
  const pres = (c, k) => c.set(J.x + Math.sin(J.angle || 0) * 0.8 * k, J.y + 0.3 * k, J.z + Math.cos(J.angle || 0) * 0.8 * k);
  const plans = [
    planDuBanc(A, 'B', 8.5, 0.05),
    planDuBanc(A, 'C', 11.5, 0.08),
    planDuBanc(A, 'D', 6, 0.05),
    planDuBanc(A, 'C', 5.5, 0.03),
    // Un jouet qu'on a peut-être déjà vu dans une ruelle, avec une patte de plus
    ...(J ? [{ d: 5, courbe: 'lin', de: (c) => pres(c, 1.14), a: (c) => pres(c, 1), vise: bois, fov: 26, main: 0.0015, flou: { sur: bois, ouverture: 2 } }] : []),
  ];
  k.musique(0, 'emotion', 2);
  vus(true, false, false)();
  k.dire(2.6, 'tamerlan', 'Ton ami avait compris avant toi.', undefined, T.tam.h);
  // Il parle à sa pièce, puis regarde ce que ça fait
  k.a(3.4, () => T.tam.vit('curiosite', 0.6, Y.ibn)); k.a(5.4, () => T.tam.h.regarder(Y.rachid)); k.a(6.8, () => T.tam.h.regarder(Y.ibn));
  k.a(7.8, () => T.ibn.frisson(1)); k.a(9.3, () => { T.ibn.frisson(0); T.ibn.corps({ epaules: 0.04 }, 14); }); k.a(10.2, () => { T.ibn.affaisse = 0.1; T.ibn.h.regarder(Y.tam); T.ibn.corps({ epaules: 0, avant: -0.05 }, 9); }); k.a(12.4, () => T.ibn.h.regarder(bas));
  k.a(7.9, vus(true, true, false)); k.a(8.5, vus(false, true, false));
  k.a(14.6, () => T.ibn.vit('tendresse', 0.9, bas)); k.dire(10.8, 'vieil_ibn', 'Non.', 1.8, T.ibn.h);
  k.dire(13.6, 'vieil_ibn', 'Il avait choisi avant moi.', undefined, T.ibn.h); 
  k.a(8.5, () => P.calmer(true)); k.a(20, () => P.calmer(false)); k.a(26, () => P.calmer(true)); k.a(31.5, () => P.calmer(false));
  // Vers Rachid : la tête s'arrête à 30 degrés, sinon la longue barbe part d'un bloc ; les yeux font le reste
  const cote = new THREE.Vector3(A.ibn_tente.x - 1.75, Y.rachid.y, A.ibn_tente.z + 1.75); k.a(17, () => T.ibn.h.regarder(cote));
  k.a(19.4, vus(false, true, true)); k.a(20, vus(false, false, true)); k.son(21, 'cuir', { volume: 0.5 });
  
  // Rachid n'arrive pas à le regarder ; il essaie, une fois
  const sol = new THREE.Vector3(-1.7, 0.2, A.ibn_tente.z + 0.6); k.a(19.5, () => R.h.regarder(sol)); k.a(21.8, () => { R.vit('tendresse', 0.7, Y.ibn); R.corps({ epaules: 0.04 }, 10); }); k.a(23.6, () => { R.h.regarder(sol); R.corps({ epaules: -0.03, baisse: 0.1 }, 9); });
  k.a(25.4, vus(false, true, true)); k.a(26, vus(false, true, false)); k.a(27.4, () => T.ibn.h.regarder(J ? new THREE.Vector3(...bois) : bas));
  return { plans, scene: P.scene, preparer: () => maquiller(T.tam, T.ibn, R), maj(dt) { T.maj(dt); }, cadre(oeil, dt) { P.maj(dt, oeil); }, sortir() { T.retirer(); P.liberer(); } };
}
