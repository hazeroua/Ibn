/**
 * Sol enneigé, réutilisable (Damas) : congères au pied des murs, neige tassée des passages, pas gelés, boue et glace.
 *
 *   const { objet, hauteur } = creerSolNeige({
 *     x0, z0, lx, lz,              rectangle, en mètres
 *     pas: 0.12,                   maille ; 0,12 montre les pas, 0,3 suffit au loin
 *     base: (x, z) => 0,           terrain nu
 *     mur: (x, z) => 9,            distance au mur ou à l'obstacle le plus proche
 *     passage: (x, z) => 0,        0 : neige vierge · 1 : chemin piétiné
 *     vent: 0.6,                   direction du vent (radians) : la congère s'allonge sous lui
 *   });
 *   objet : Mesh prêt à ajouter · hauteur(x, z) : surface réelle, où poser gens et objets
 *
 * `relief(x, z, mur, passage, vent, D)` donne la même chose sans rien construire : D = { h, tasse, boue, glace }.
 */
import * as THREE from 'three';
import { bruit, hacher, lisse } from '../coeur/hasard.js';
import { creerMatiere, MATIERES } from '../coeur/matieres.js';

const part = (i, j, g) => hacher(i, j, g) / 4294967296;

export function relief(x, z, mur, passage, vent, D) {
  mur = Math.max(0, mur);
  const c = Math.cos(vent), s = Math.sin(vent), u = x * c + z * s, v = z * c - x * s;
  // Neige soufflée : vagues courtes, à lèvre franche sous le vent
  const f = u / 1.9 + 0.8 * bruit(v / 2.6, u / 7), dent = f - Math.floor(f), vague = dent < 0.78 ? dent / 0.78 : (1 - dent) / 0.22;
  let h = 0.17 + 0.07 * bruit(x / 4.1, z / 4.1) + 0.045 * vague * lisse(-0.2, 0.5, bruit(x / 6 + 9, z / 6));
  h += 0.55 * Math.exp(-mur * 1.25) * (0.75 + 0.45 * bruit(x / 2.7 + 30, z / 2.7)); // congère
  const p = lisse(0.15, 0.75, passage + 0.22 * bruit(x / 0.9, z / 0.9)); h = h * (1 - p) + p * (0.05 + 0.02 * bruit(x / 0.7, z / 0.7));
  h += 0.05 * lisse(0.05, 0.3, passage) * lisse(0.7, 0.35, passage); // bourrelet rejeté de chaque côté
  // Pas : un trou par case, rares dans la neige vierge, serrés et gelés sur le chemin
  const C = 0.36, i = Math.floor(x / C), k = Math.floor(z / C); let trou = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const I = i + a, K = k + b; if (part(I, K, 301) > 0.04 + 0.7 * lisse(0.02, 0.5, passage)) continue;
    const t = part(I, K, 302) * 0.9 - 0.45, X = x - (I + 0.25 + 0.5 * part(I, K, 303)) * C, Z = z - (K + 0.25 + 0.5 * part(I, K, 304)) * C, e = Math.hypot((X * Math.cos(t) - Z * Math.sin(t)) / 0.075, (X * Math.sin(t) + Z * Math.cos(t)) / 0.15);
    trou = Math.max(trou, lisse(1.15, 0.6, e));
  }
  h -= trou * (0.03 + 0.09 * (1 - p));
  const boue = p * lisse(0.0, 0.42, bruit(x / 1.4 + 70, z / 1.4) + 0.3 * trou), creux = lisse(-0.15, -0.45, bruit(x / 1.7, z / 1.7 + 50)) * p;
  D.h = Math.max(0.01, h - 0.02 * creux); D.tasse = p; D.boue = boue * (1 - creux); D.glace = creux; return D;
}

const VIERGE = [0.70, 0.76, 0.85], TASSEE = [0.52, 0.55, 0.60], BOUE = [0.105, 0.078, 0.055], GLACE = [0.20, 0.26, 0.31];

export function creerSolNeige({ x0, z0, lx, lz, pas = 0.12, base = () => 0, mur = () => 9, passage = () => 0, vent = 0.6 }) {
  const nx = Math.max(1, Math.round(lx / pas)), nz = Math.max(1, Math.round(lz / pas)), L = nx + 1, V = L * (nz + 1), D = { h: 0, tasse: 0, boue: 0, glace: 0 };
  const pos = new Float32Array(V * 3), col = new Float32Array(V * 3), mat = new Float32Array(V), idx = new Uint32Array(nx * nz * 6);
  const hauteur = (x, z) => base(x, z) + relief(x, z, mur(x, z), passage(x, z), vent, D).h;
  for (let k = 0, o = 0; k <= nz; k++) for (let i = 0; i <= nx; i++, o++) {
    const x = x0 + (i / nx) * lx, z = z0 + (k / nz) * lz; pos[o * 3] = x; pos[o * 3 + 1] = hauteur(x, z); pos[o * 3 + 2] = z;
    const g = 0.93 + 0.1 * bruit(x / 0.5, z / 0.5); for (let e = 0; e < 3; e++) { let c = VIERGE[e] + (TASSEE[e] - VIERGE[e]) * D.tasse; c += (BOUE[e] - c) * D.boue * 0.92; c += (GLACE[e] - c) * D.glace * 0.85; col[o * 3 + e] = c * g; }
    mat[o] = D.glace > 0.5 ? MATIERES.satin : D.boue > 0.5 ? MATIERES.terre : MATIERES.neige;
  }
  for (let k = 0, n = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const a = k * L + i, b = a + 1, c = a + L, d = c + 1;
    if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) <= Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) { idx[n++] = a; idx[n++] = c; idx[n++] = d; idx[n++] = a; idx[n++] = d; idx[n++] = b; } else { idx[n++] = a; idx[n++] = c; idx[n++] = b; idx[n++] = b; idx[n++] = c; idx[n++] = d; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
  const objet = new THREE.Mesh(g, creerMatiere({})); objet.name = 'neige_au_sol'; objet.receiveShadow = true; objet.matrixAutoUpdate = false;
  return { objet, hauteur };
}
