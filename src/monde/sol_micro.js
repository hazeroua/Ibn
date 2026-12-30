/**
 * Le petit relief du monde, en ville comme dehors. Une seule vérité : `hauteur` (terrain.js) et l'affichage (sol_nappe.js)
 * appellent tous deux `micro`.
 *
 *   micro(x, z, base, pente, D)   D = { h, nu, eau, aux } : écart en mètres, terre à vif, épaisseur d'eau, pierre taillée
 *   usure(x, z)                   0 : jamais foulé · 1 : poli par les pieds et les sabots (pour RENDU et DÉCORS)
 */
import { CARTE, SOL_VILLE, enVille, microVille, usureVille } from './sol_micro_ville.js';
import { microDehors, usureDehors } from './sol_micro_dehors.js';
import { SOL } from './batiments/plan.js';
import { lisse } from '../coeur/hasard.js';
import { calme } from '../coeur/relief.js';

const X1 = CARTE.x0 + CARTE.nx * CARTE.pas, Z1 = CARTE.z0 + CARTE.nz * CARTE.pas;
/** Distance au bord du rectangle de la ville : positive dehors. Les autres régions n'ont pas ce rectangle. */
export const horsVille = (x, z) => (calme ? 1e3 : Math.max(CARTE.x0 - x, x - X1, CARTE.z0 - z, z - Z1));

export function micro(x, z, base, pente, D) {
  if (enVille(x, z)) { microVille(x, z, D); D.h += (SOL_VILLE - SOL) * lisse(0, -2.5, horsVille(x, z)); return D; }
  microDehors(x, z, base, pente, D);
  if (calme) { const k = calme(x, z); if (k < 1) { D.h *= k; D.nu *= k; if (D.eau > -0.06) D.eau = D.eau * k - 0.06 * (1 - k); } return D; } // rues et cours d'une autre région
  const d = horsVille(x, z); if (d < 2.5) { const k = lisse(0, 2.5, d); D.h *= k; D.eau = Math.min(D.eau, -0.03); }
  return D;
}

export const usure = (x, z) => (enVille(x, z) ? usureVille(x, z) : usureDehors(x, z));
