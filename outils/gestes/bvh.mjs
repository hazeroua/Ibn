// Lecture d'un mouvement enregistré (fichier BVH) : positions et orientations de chaque articulation, image par image.
// Unités de sortie : mètres. Repère : y vers le haut ; au repos la personne regarde vers +Z, bras gauche vers +X (comme notre corps).
import fs from 'node:fs';

/** Unité des fichiers de Carnegie Mellon : (1 / 0,45) pouce. */
const METRE = 0.0254 / 0.45, RAD = Math.PI / 180;

export const fois = (A, B) => { const R = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[3 * i + j] = A[3 * i] * B[j] + A[3 * i + 1] * B[3 + j] + A[3 * i + 2] * B[6 + j]; return R; };
export const inverse = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
export const tourner = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
export const rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
export const ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
export const rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vect = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** @returns {{ n: number, noms: string[], parent: number[], repos: Object, pose: (i: number) => { p: Object, r: Object } }} */
export function lireBvh(fichier) {
  const mots = fs.readFileSync(fichier, 'utf8').split(/\s+/).filter(Boolean), J = [], pile = [];
  let k = 0, canaux = 0;
  for (; mots[k] !== 'MOTION'; k++) {
    const m = mots[k];
    if (m === 'ROOT' || m === 'JOINT') { J.push({ nom: mots[++k], parent: pile.at(-1) ?? -1, repos: [0, 0, 0], canaux: [], debut: 0 }); pile.push(J.length - 1); k++; }
    else if (m === 'End') { J.push({ nom: J[pile.at(-1)].nom + 'Bout', parent: pile.at(-1), repos: [0, 0, 0], canaux: [], debut: 0 }); pile.push(J.length - 1); k += 2; }
    else if (m === '}') pile.pop();
    else if (m === 'OFFSET') { J[pile.at(-1)].repos = [1, 2, 3].map((i) => mots[k + i] * METRE); k += 3; }
    else if (m === 'CHANNELS') { const n = +mots[k + 1], j = J[pile.at(-1)]; j.debut = canaux; j.canaux = mots.slice(k + 2, k + 2 + n); canaux += n; k += 1 + n; }
  }
  // MOTION Frames: n Frame Time: t valeurs…
  const n = +mots[k + 2], V = Float64Array.from({ length: n * canaux }, (_, i) => +mots[k + 6 + i]);
  /** Image i ; la pose en T (première du fichier) est écartée. */
  const pose = (i) => {
    const b = Math.max(1, Math.min(n - 1, i + 1)) * canaux, p = {}, r = {};
    for (const j of J) {
      const q = j.parent < 0 ? null : J[j.parent].nom, t = [...j.repos];
      let R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      j.canaux.forEach((c, w) => {
        const v = V[b + j.debut + w];
        if (c.endsWith('position')) t['XYZ'.indexOf(c[0])] = v * METRE; else R = fois(R, (c[0] === 'X' ? rx : c[0] === 'Y' ? ry : rz)(v * RAD));
      });
      p[j.nom] = q ? plus(p[q], tourner(r[q], t)) : t; r[j.nom] = q ? fois(r[q], R) : R;
    }
    return { p, r };
  };
  return { n: n - 1, noms: J.map((j) => j.nom), parent: J.map((j) => j.parent), repos: Object.fromEntries(J.map((j) => [j.nom, j.repos])), pose };
}
