/**
 * Les montagnes derrière le camp. Elles ont leur propre lumière, peinte une fois pour toutes : la lune sur les pentes, la neige
 * en haut, l'air bleu qui les éloigne. Sans cela, la brume les rendait toutes de la même couleur, et la lueur d'un feu proche
 * s'y découpait comme une pièce de papier beige.
 */
import * as THREE from 'three';
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from './mailleur.js';

const LUNE = new THREE.Vector3(0.52, 0.62, 0.42).normalize(), ROCHE = 0x1a2029, NEIGE = 0x55657f, AIR = 0x141a25;

/** @param sol hauteur du terrain (x, z) */
export function creerMontagnes(sol) {
  const NU = 420, NV = 30, L = NU + 1, p = [], c = [], idx = [], creux = (v) => 0.5 * (v + Math.sqrt(v * v + 16)), h = (x, z) => { const d = Math.hypot(x, z - 60), k = lisse(340, 560, d); return sol(x, z) * 1.03 + 2.5 + k * creux(30 * (0.6 - 1.6 * Math.abs(fbm(x * 0.007 + 9, z * 0.007, 3))) + 15 * (0.5 - 1.7 * Math.abs(fbm(x * 0.021 + 4, z * 0.021, 3))) + 5 * fbm(x * 0.07, z * 0.07, 3)); };
  const N = new THREE.Vector3();
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const a = (i / NU) * Math.PI * 1.24 - Math.PI * 0.12, d = 345 + 330 * (j / NV) ** 0.9, x = Math.cos(a) * d, z = 60 + Math.sin(a) * d, y = h(x, z), e = 5; p.push(x, y, z);
    N.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize(); const haut = y / 110, lune = Math.max(0, N.dot(LUNE)) ** 2.2, neige = lisse(0.18, 0.62, haut + 0.35 * fbm(x * 0.02, z * 0.02, 3)) * lisse(0.45, 0.85, N.y);
    const roc = ton(ROCHE, 0.55 + 0.9 * lune + 0.25 * fbm(x * 0.06, z * 0.06, 3)), blanc = ton(NEIGE, 0.12 + 0.5 * lune); c.push(...meler(meler(roc, blanc, neige), AIR, 0.42 + 0.4 * (1 - lisse(0.02, 0.5, haut))));
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * L + i; idx.push(a, a + 1, a + L, a + 1, a + L + 1, a + L); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); o.name = 'montagnes'; o.renderOrder = 4; return o;
}
