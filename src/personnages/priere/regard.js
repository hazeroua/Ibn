/**
 * Ce que l'on ne peut pas voir depuis la salle de prière n'est pas dessiné.
 * Les murs sont pleins ; seule la façade de la cour est ouverte. Tant qu'elle est hors du champ, les arbres, la campagne et les maisons éloignées sont cachés derrière la pierre.
 * Les maisons voisines restent : ce sont elles qui font de l'ombre sur les fenêtres hautes. Le calque suffit à cacher, sans toucher à `visible` que chaque module règle pour lui-même.
 */
import * as THREE from 'three';
import { SALLE } from '../../monde/batiments/mosquee_plan.js';

const MARGE = 1.5, LARGEUR = 1.15, CACHES = ['plantations', 'terrain', 'lieux'], VOISINAGE = 40, avant = new THREE.Vector3();

export function creerRegard(ctx) {
  const objets = [], maisons = [], z = SALLE.z0 + 0.4, x0 = SALLE.x0 - MARGE, x1 = SALLE.x1 + MARGE;
  let ferme = false, cherche = false;
  /** Vu de dessus : une partie de la façade [x0, x1] tombe-t-elle dans l'angle du regard ? */
  function clos() {
    const c = ctx.camera, p = c.position;
    if (p.x < SALLE.x0 || p.x > SALLE.x1 || p.z < z + 0.2 || p.z > SALLE.z1 || p.y < SALLE.sol || p.y > SALLE.sol + SALLE.plafond) return false;
    avant.set(0, 0, -1).applyQuaternion(c.quaternion); const plat = Math.hypot(avant.x, avant.z), t = Math.tan(c.fov * Math.PI / 360), fond = plat - Math.abs(avant.y) * t; if (fond < 0.05) return false;
    const k = t * c.aspect / fond * LARGEUR, fx = avant.x / plat, fz = avant.z / plat, dz = z - p.z;
    let bas = 0, haut = 1;
    for (let cote = -1; cote <= 1; cote += 2) { // chaque bord du champ coupe la façade
      const a = cote * (-(x0 - p.x) * fz + dz * fx) - k * ((x0 - p.x) * fx + dz * fz), b = cote * (-(x1 - p.x) * fz + dz * fx) - k * ((x1 - p.x) * fx + dz * fz);
      if (a > 0 && b > 0) return true;
      if (a > 0) bas = Math.max(bas, a / (a - b)); else if (b > 0) haut = Math.min(haut, a / (a - b));
    }
    return bas > haut;
  }
  const loin = (b) => Math.max(b.min.x - SALLE.x1, SALLE.x0 - b.max.x, b.min.z - SALLE.z1, SALLE.z0 - b.max.z) > VOISINAGE, boite = new THREE.Box3();
  function trouver() {
    for (const nom of CACHES) { const o = ctx.scene.getObjectByName(nom); if (o) objets.push(o); }
    for (const M of ctx.tunis?.morceaux ?? []) for (const o of [M.o, M.o2]) { if (!o) continue; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (loin(boite.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))) maisons.push(o); }
  }
  function montrer(oui) { for (const o of objets) o.visible = oui; for (const o of maisons) o.layers.mask = oui ? 1 : 0; }
  return {
    get ferme() { return ferme; },
    maj() {
      const f = clos(); if (f === ferme) return; ferme = f;
      if (!cherche) { cherche = true; trouver(); }
      montrer(!f);
    },
    liberer() { if (ferme) montrer(true); ferme = false; },
  };
}
