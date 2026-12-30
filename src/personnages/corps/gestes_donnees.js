// Lecture de ressources/gestes.bin : des passages joués par de vraies personnes (outils/fabriquer_gestes.mjs).
// S'il manque, le jeu tourne quand même, avec les gestes calculés.
import { I } from './squelette.js';

/** nom → { nom, duree, n, voies, fixe, q, moy, fin, boucle, haut, miroir, visage, duo, paire } */
export const CLIPS = {};
let ips = 30;
try {
  const rep = await fetch(new URL('../../../ressources/gestes.bin', import.meta.url));
  if (!rep.ok) throw new Error('réponse ' + rep.status);
  const tampon = await rep.arrayBuffer(), debut = new DataView(tampon).getUint32(0, true) + 4, D = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, 4, debut - 4)));
  ips = D.ips;
  for (const nom in D.clips) {
    const s = D.clips[nom], nv = s.voies.length, c = (CLIPS[nom] = {
      nom, n: s.n, duree: (s.n - 1) / ips, q: new Uint16Array(tampon, debut + s.debut * 2, s.n * nv), nv, rang: Uint8Array.from(s.voies, (v) => v[0]), bas: Float32Array.from(s.voies, (v) => v[1]), pas: Float32Array.from(s.voies, (v) => v[2] / 65535),
      fixe: s.fixe, moy: new Float32Array(I.TAILLE), fin: s.fin, boucle: !!s.boucle, haut: !!s.haut, miroir: s.miroir !== false, visage: s.visage ?? null, duo: s.duo ?? null, paire: s.paire ?? null,
    });
    for (const [i, x] of s.fixe) c.moy[i] = x;
    for (let v = 0; v < nv; v++) { let m = 0; for (let k = 0; k < c.n; k++) m += c.q[k * nv + v]; c.moy[c.rang[v]] = c.bas[v] + (m / c.n) * c.pas[v]; }
  }
} catch (e) { console.warn('gestes.bin : ' + e.message); }

const BASES = [I.B, I.JAMBEG, I.JAMBED], GENOUX = [I.JAMBEG + 6, I.JAMBED + 6];
/** La même pose, lue depuis une autre place b = [x, z, angle] : quand le corps a bougé pendant le geste. */
export function rebaser(P, b) {
  const c = Math.cos(b[2]), s = Math.sin(b[2]);
  for (const k of BASES) { const x = P[k] - b[0], z = P[k + 2] - b[1]; P[k] = x * c - z * s; P[k + 2] = x * s + z * c; }
  P[I.BR + 1] -= b[2]; P[I.JAMBEG + 4] -= b[2]; P[I.JAMBED + 4] -= b[2];
  for (const k of GENOUX) { const x = P[k], z = P[k + 2]; P[k] = x * c - z * s; P[k + 2] = x * s + z * c; }
}
/** Pose du passage c au temps t (secondes), écrite dans E. */
export function lireClip(c, t, E) {
  const x = Math.max(0, Math.min(c.n - 1, t * ips)), k = Math.min(c.n - 2, Math.floor(x)), f = x - k, a = k * c.nv, b = a + c.nv, { q, rang, bas, pas, fixe } = c;
  for (let i = 0; i < fixe.length; i++) E[fixe[i][0]] = fixe[i][1];
  for (let v = 0; v < c.nv; v++) E[rang[v]] = bas[v] + (q[a + v] + (q[b + v] - q[a + v]) * f) * pas[v];
}
