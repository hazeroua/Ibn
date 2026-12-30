// La robe d'un cavalier : fendue devant et derrière, chaque pan se pose sur sa cuisse, passe le genou et retombe le long de la jambe.
// Sans cela l'étoffe se tend en cercle autour des deux jambes et fait une plaque en travers du cheval.
import { mixer, onduler } from './maths.js';

const M = [0, 0, 0], O = [0, 0, 0];
const mettre = (T, x, y, z) => { T[0] = x; T[1] = y; T[2] = z; };
const entre = (a, b, t, k) => a[k] + (b[k] - a[k]) * t;

/**
 * Déplace les os de la robe (deux par direction : hauteur du genou, ourlet), déjà posés pour quelqu'un debout.
 * liste : [genou 0, ourlet 0, genou 1...] ; jambes : [gauche, droite] { genou, cheville } ; forme : gabarit de la jupe ; hy : hauteur des hanches ; w : 0 à pied, 1 en selle ; mehari : jambes en avant, les pans tombent de la cuisse sur le flanc.
 */
export function chevaucher(liste, forme, jambes, cx, cz, hy, milieu, w, t, vitesse, mehari = false) {
  const n = liste.length / 2, vent = Math.min(0.12, vitesse * 0.022);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), g = Math.abs(s) < 0.01 ? 0 : Math.sign(s), j = jambes[g < 0 ? 1 : 0], K = j.genou, C = j.cheville, q = Math.round((Math.acos(Math.max(-1, Math.min(1, c))) / Math.PI) * 4);
    const pli = (0.006 + vent * 0.12) * onduler(t * 2.4, k), hx = g * 0.1;
    if (mehari) {
      if (q === 0) { mettre(M, cx, hy + 0.05, cz + 0.2); mettre(O, cx, mixer(hy, K.y, 0.6), cz + 0.3); }
      else if (q === 1) { mettre(M, mixer(hx, K.x, 0.8) + g * 0.02, mixer(hy, K.y, 0.8) + 0.085, mixer(cz, K.z, 0.8) + 0.02); mettre(O, mixer(K.x, C.x, 0.5) + g * 0.05, mixer(K.y, C.y, 0.55) + 0.02, mixer(K.z, C.z, 0.55) + 0.045); }
      else if (q === 2) { mettre(M, mixer(hx, K.x, 0.6) + g * 0.1, mixer(hy, K.y, 0.6) - 0.02, mixer(cz, K.z, 0.6)); mettre(O, cx + g * 0.345, hy - 0.4, mixer(cz, K.z, 0.55) - vent * 0.4); } // le grand pan qui tombe sur le flanc
      else if (q === 3) { mettre(M, cx + g * 0.21, hy - 0.09, cz - 0.08); mettre(O, cx + g * 0.31, hy - 0.34, cz - 0.1 - vent * 0.5); }
      else { mettre(M, cx, hy - 0.05, cz - 0.16); mettre(O, cx, hy - 0.12, cz - 0.2); }
    } else if (q === 0) { mettre(M, cx, hy + 0.02, cz + 0.13); mettre(O, cx, hy - 0.01, cz + 0.17); } // la fente, au creux du giron
    else if (q === 1) { mettre(M, mixer(hx, K.x, 0.72) + g * 0.015, mixer(hy, K.y, 0.72) + 0.085, mixer(cz, K.z, 0.72) + 0.045); mettre(O, mixer(K.x, C.x, 0.62) + g * 0.035, mixer(K.y, C.y, 0.62), mixer(K.z, C.z, 0.62) + 0.075); } // sur la cuisse, puis devant le tibia
    else if (q === 2) { mettre(M, mixer(hx, K.x, 0.75) + g * 0.085, mixer(hy, K.y, 0.75) + 0.01, mixer(cz, K.z, 0.75) - 0.02); mettre(O, mixer(K.x, C.x, 0.78) + g * 0.075, mixer(K.y, C.y, 0.78), mixer(K.z, C.z, 0.78) - 0.03 - vent * 0.5); } // sur le côté
    else if (q === 3) { mettre(M, cx + g * 0.225, hy - 0.13, cz - 0.09); mettre(O, C.x + g * 0.035, mixer(K.y, C.y, 0.66), C.z - 0.17 - vent); } // derrière la jambe
    else { mettre(M, cx, hy - 0.035, cz - 0.17); mettre(O, cx, hy - 0.07, cz - 0.23); } // assise sur la selle
    const om = liste[2 * k].position, oo = liste[2 * k + 1].position, nm = Math.hypot(forme.mx * s, forme.mz * c), no = Math.hypot(forme.ox * s, forme.oz * c);
    // Les sommets portent déjà leur rayon de repos : l'os ne transmet que l'écart
    om.x += (M[0] - s * nm - om.x) * w; om.y += (M[1] - om.y) * w; om.z += (M[2] - c * nm - om.z) * w;
    oo.x += (O[0] - s * no + pli - oo.x) * w; oo.y += (O[1] + pli - oo.y) * w; oo.z += (O[2] - c * no - oo.z) * w;
  }
}
