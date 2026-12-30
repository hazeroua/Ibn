/**
 * Où sont les toiles tendues de Tunis, vues du ciel : la pluie s'y arrête, le pavé reste sec dessous, l'eau goutte à leurs bords.
 * Les toiles se déclarent en se construisant (batiments/toiles.js) ; la carte se dessine une fois, un octet tous les 50 cm (400 Ko).
 *
 *   noterToile(coins, bords)   coins : quatre points du monde, dans l'ordre · bords : [{ x, y, z, debit }] d'où l'eau tombe
 *   sousToile(x, z, y)         vrai si une toile de Tunis couvre ce point (y : hauteur de la tête) ; aucune allocation
 *   uToiles                    uniforme partagé · abriToile(p) en GLSL : hauteur de la toile au-dessus de ce point, 0 s'il n'y en a pas
 */
import * as THREE from 'three';

const X0 = -172, Z0 = -152, PAS = 0.5, NX = 688, NZ = 616, SOL = 12, HAUT = 10;
let grille = null; const toiles = []; export const GOUTTIERES = [];
export const uToiles = { uToiles: { value: null } };
export const GLSL_TOILES = /* glsl */`uniform lowp sampler2D uToiles;
float abriToile(vec2 p) { return textureLod(uToiles, (p - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(NX * PAS).toFixed(1)}, ${(NZ * PAS).toFixed(1)}), 0.0).r * ${HAUT.toFixed(1)}; }`;

const dedans = (p) => p.x > X0 && p.z > Z0 && p.x < X0 + NX * PAS && p.z < Z0 + NZ * PAS;
export function noterToile(coins, bords) { if (!coins.every(dedans)) return; toiles.push(coins); for (const b of bords) GOUTTIERES.push(b); }

export function sousToile(x, z, y = SOL + 1.7) { const i = Math.floor((x - X0) / PAS), k = Math.floor((z - Z0) / PAS); if (!grille || i < 0 || k < 0 || i >= NX || k >= NZ) return false; const v = grille[k * NX + i]; return v > 0 && SOL + (v / 255) * HAUT > y; }

/** Dessine la carte avec ce qui est bâti. Sans toile, elle reste vide et ne change rien. */
export function dessinerToiles() {
  if (uToiles.uToiles.value) return uToiles; const d = grille = new Uint8Array(NX * NZ);
  for (const c of toiles) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = 0, aire = 0; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); y += p.y / 4; aire += p.x * q.z - q.x * p.z; }
    const s = Math.sign(aire) || 1, v = Math.max(1, Math.min(255, ((y - SOL) / HAUT) * 255));
    for (let k = Math.max(0, Math.floor((z0 - Z0) / PAS)); k <= Math.min(NZ - 1, (z1 - Z0) / PAS); k++) for (let i = Math.max(0, Math.floor((x0 - X0) / PAS)); i <= Math.min(NX - 1, (x1 - X0) / PAS); i++) {
      const x = X0 + (i + 0.5) * PAS, z = Z0 + (k + 0.5) * PAS; let ok = true; for (let e = 0; e < 4 && ok; e++) { const p = c[e], q = c[(e + 1) % 4]; ok = s * ((q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x)) >= 0; }
      if (ok) d[k * NX + i] = Math.max(d[k * NX + i], v);
    }
  }
  const t = new THREE.DataTexture(d, NX, NZ, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; uToiles.uToiles.value = t; return uToiles;
}
