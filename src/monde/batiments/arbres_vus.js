/**
 * Les plantes et les scènes posées que les murs cachent ne sont pas dessinées. Les plantes sont rangées par carrés de 8 m, chaque scène compte seule ;
 * une table calculée d'avance dit ce qui se voit depuis chaque case de rue.
 * Au-dessus des toits, hors des rues, ou si les plantations ont changé depuis le calcul : tout est montré.
 *
 *   plantation.vues = creerVuesArbres(plantation, lots, sol)     vues.lire(oeil) : un octet par plante, ou null si tout se montre
 *   vues.marquer(oeil)                                           met `cache` sur chaque scène de `lots` (creerDecors)
 */
import * as THREE from 'three';
import { SIGNE, VUES } from './vues_arbres.js';

export const PRES = 12, LOIN = 80; // plus près, la plante est toujours montrée ; plus loin, ce n'est qu'une image légère
const CASE = 6, CARRE = 8, HAUT = 5.6, cle = (i, j) => (i + 500) * 1000 + j + 500;
/** Des scènes ont été retirées depuis le calcul de la table : rang d'alors de chaque scène gardée. À mettre à null après un nouveau calcul. */
const ANCIEN = { scenes: 74, somme: 9396.325354712084, rangs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 35, 36, 37, 38, 39, 40, 42, 44, 45, 46, 47, 48, 50, 51, 52, 60, 61, 62, 63, 64, 65, 66, 68, 69, 70, 71, 72, 73] };

/** Une scène vue comme une plante unique : sa boîte réelle n'est lue que par le calcul de la table. */
function scene(l) {
  const mat = new Float32Array(16); mat[0] = mat[5] = mat[10] = mat[15] = 1; mat[12] = l.x; mat[14] = l.z;
  const forme = { get geometry() { const b = new THREE.Box3(); for (const o of l.niveaux) if (o) b.union(new THREE.Box3().setFromObject(o)); b.min.x -= l.x; b.max.x -= l.x; b.min.z -= l.z; b.max.z -= l.z; return { boundingBox: b }; } };
  return { n: 1, mat, pres: forme, loin: forme, seule: true, r: l.r };
}

export function creerVuesArbres(plantation, lots, sol) {
  const rangs = new Map(), carre = [], L = [...(plantation.scans ?? []), ...plantation.lots, ...lots.map(scene)]; let somme = ANCIEN?.somme ?? 0, rang = 0;
  for (const { n, mat, seule, r = 0 } of L) for (let i = 0; i < n; i++) {
    if (seule && ANCIEN) { carre.push(rangs.size + ANCIEN.rangs[rang++]); continue; } // les plantes passent avant : leurs rangs sont déjà tous donnés
    const x = mat[i * 16 + 12], z = mat[i * 16 + 14], c = seule ? -1 - carre.length : cle(Math.floor(x / CARRE), Math.floor(z / CARRE)); somme += Math.abs(x) + 2 * Math.abs(z) + 3 * r;
    if (!rangs.has(c)) rangs.set(c, rangs.size); carre.push(rangs.get(c));
  }
  const carres = rangs.size + (ANCIEN?.scenes ?? 0), signe = `${carres}/${carre.length + (ANCIEN ? ANCIEN.scenes - lots.length : 0)}/${Math.round(somme)}`, T = new Map(), vus = new Uint8Array(carres), plantes = new Uint8Array(carre.length); let cx = 1e9, cz = 1e9, tout = true;
  const actif = signe === SIGNE && (!ANCIEN || ANCIEN.rangs.length === lots.length); if (actif) for (const e of VUES.split(/\s+/)) {
    const [c, m] = e.split(':'), [i, j] = c.split(',').map(Number), l = []; let b = 0n; for (const k of m) b = b * 36n + BigInt(parseInt(k, 36));
    for (let k = 0; b > 0n; k++, b >>= 1n) if (b & 1n) l.push(k); T.set(cle(i, j), Uint16Array.from(l));
  }
  /** Réunit la case et ses huit voisines : on peut avancer de six mètres sans que rien ne manque. */
  function relire(i, j) {
    tout = !(T.has(cle(i, j)) || T.has(cle(i + 1, j)) || T.has(cle(i - 1, j)) || T.has(cle(i, j + 1)) || T.has(cle(i, j - 1))); if (tout) return;
    vus.fill(0); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = T.get(cle(i + a, j + b)); if (l) for (let k = 0; k < l.length; k++) vus[l[k]] = 1; }
    for (let k = 0; k < plantes.length; k++) plantes[k] = vus[carre[k]];
  }
  return {
    actif, signe, listes: L, carre, carres,
    /** Mis à vrai par les essais : tout montrer, pour comparer. */
    coupe: false,
    marquer(p) { const v = this.lire(p), d = carre.length - lots.length; for (let i = 0; i < lots.length; i++) lots[i].cache = v !== null && !v[d + i]; },
    lire(p) {
      if (!actif || this.coupe || p.y > sol + HAUT) return null;
      const i = Math.floor(p.x / CASE), j = Math.floor(p.z / CASE); if (i !== cx || j !== cz) { cx = i; cz = j; relire(i, j); } return tout ? null : plantes;
    },
  };
}
