import { writeFileSync } from 'node:fs';

// Même grille que le premier niveau de sol_nappe.js, fixe puisque la ville tient dans une texture.
export function ecrireNappe(sol, vers, trois) {
  const { x0, z0, nx, nz, pas } = sol.CARTE;
  const maille = 0.125, largeur = nx * pas / maille + 1, hauteur = nz * pas / maille + 1;
  const points = new Uint16Array(largeur * hauteur * 4), demi = trois.DataUtils.toHalfFloat;
  const d = {};
  sol.placerRegards();
  for (let j = 0, i = 0; j < hauteur; j++) {
    for (let k = 0; k < largeur; k++) {
      sol.microVille(x0 + k * maille, z0 + j * maille, d);
      points[i++] = demi(d.h);
      points[i++] = demi(d.nu);
      points[i++] = demi(d.eau);
      points[i++] = demi(d.aux);
    }
  }
  writeFileSync(vers + 'nappe.bin', points);
  return { largeur, hauteur };
}
