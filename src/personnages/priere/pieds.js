// Pieds nus : la peau de la cheville descend sur les babouches et leur semelle.
import { MATIERES } from '../../coeur/matieres.js';
import { D, NOMS_OS } from '../corps/squelette.js';

const OS = new Set(['piedG', 'piedD', 'orteilsG', 'orteilsD'].map((n) => NOMS_OS.indexOf(n)));
/** Repère les points du pied et un point de cheville qui donnera la peau ; null si la géométrie n'a pas d'os. */
export function lirePieds(g) {
  const { position: p, skinIndex: s, color: c, aMat: m } = g.attributes, l = []; let peau = -1, e = 1; if (!s || !c) return null;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.085 && OS.has(s.getX(i))) l.push(i); else if (y < 0.3 && Math.hypot(Math.abs(p.getX(i)) - D.hanche[0], p.getZ(i)) < 0.062 && Math.abs(y - 0.15) < e && (!m || m.getX(i) === MATIERES.peau) && NOMS_OS[s.getX(i)].startsWith('tibia')) { e = Math.abs(y - 0.15); peau = i; } }
  if (peau < 0) return null; const n = c.itemSize, avant = new c.array.constructor(l.length * n), mat = m ? new m.array.constructor(l.length) : null;
  l.forEach((i, k) => { for (let q = 0; q < n; q++) avant[k * n + q] = c.array[i * n + q]; if (m) mat[k] = m.array[i]; });
  return { l, peau, avant, mat, nus: false };
}
/** Déchausse (nus) ou rechausse une géométrie lue par lirePieds. */
export function peindrePieds(g, v, nus) {
  if (!v || v.nus === nus) return; v.nus = nus; const c = g.attributes.color, m = g.attributes.aMat, n = c.itemSize;
  v.l.forEach((i, k) => { for (let q = 0; q < n; q++) c.array[i * n + q] = nus ? c.array[v.peau * n + q] : v.avant[k * n + q]; if (m) m.array[i] = nus ? m.array[v.peau] : v.mat[k]; }); c.needsUpdate = true; if (m) m.needsUpdate = true;
}
