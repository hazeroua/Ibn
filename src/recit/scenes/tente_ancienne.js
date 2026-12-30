/** Fin du chapitre : retour dans la tente, cinquante-trois ans plus tard. Les mêmes places, les mêmes silences. */
import * as THREE from 'three';
import { maquiller, planDuBanc, plateau, sousLaTente } from './decor.js';

export async function tente(ctx, m, k) {
  const P = await plateau(), A = P.ancres, T = await sousLaTente(P), Y = T.Y, R = T.rachid;
  T.tam.h.humeur('colere'); T.rachid.geste('pommeau', { boucle: true });
  ctx.son?.imposerAmbiance?.('tente');
  const bas = new THREE.Vector3(-0.9, 1, A.ibn_tente.z + 2.6), vus = (tam, ibn, rachid) => () => { T.tam.h.groupe.visible = tam; T.ibn.h.groupe.visible = ibn; R.h.groupe.visible = rachid; };
  T.ibn.h.regarder(bas); R.h.humeur('triste'); T.tam.h.humeur(null);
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
  k.a(7.9, vus(true, true, false)); k.a(8.5, vus(false, true, false));
  k.a(9.4, () => T.ibn.h.humeur('triste')); k.dire(10.8, 'vieil_ibn', 'Non.', 1.8, T.ibn.h);
  k.dire(13.6, 'vieil_ibn', 'Il avait choisi avant moi.', undefined, T.ibn.h); k.a(17, () => T.ibn.h.regarder(Y.rachid));
  k.a(19.4, vus(false, true, true)); k.a(20, vus(false, false, true)); k.son(21, 'cuir', { volume: 0.5 });
  k.a(25.4, vus(false, true, true)); k.a(26, vus(false, true, false)); k.a(27.4, () => T.ibn.h.regarder(J ? new THREE.Vector3(...bois) : bas));
  return { plans, scene: P.scene, preparer: () => maquiller(T.tam, T.ibn, R), maj(dt) { T.maj(dt); }, cadre(oeil, dt) { P.maj(dt, oeil); }, sortir() { T.retirer(); P.liberer(); } };
}
