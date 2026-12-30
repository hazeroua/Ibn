/**
 * Un feu de camp éclaire les gens autour de lui et jette leurs ombres vers le dehors. Il emprunte pour cela la lumière de la lanterne
 * (coeur/lanterne_lumiere.js) tant que le joueur ne s'en sert pas : aucune lumière de plus, et rien du tout le jour ou de loin.
 *
 *   const l = creerLumiereFeu(ctx, [{ x, y, z, force? }])   y : cœur de la flamme ; force en candelas
 *   l.maj(dt, nuit)                                          nuit : 0 à 1
 */
const PRES = 34, LOIN = 48; // mètres : au-delà, la clarté du lieu suffit
/** Trois ondes sans commune mesure : jamais deux fois la même danse, jamais d'éclair. */
const danse = (t, g) => Math.sin(t * 1.9 + g) * 0.5 + Math.sin(t * 3.7 + g * 2.3) * 0.32 + Math.sin(t * 6.3 + g * 4.1) * 0.18;

export function creerLumiereFeu(ctx, feux) {
  let mien = false, age = 1, t = 0, x = 0, y = 0, z = 0, dernier = null;
  return {
    maj(dt, nuit) {
      const L = ctx.lampe; if (!L) return; t += dt;
      const p = ctx.camera.position; let f = null, d = LOIN;
      if (nuit > 0.02 && !ctx.sceneActive && !ctx.lanterne?.sortie) for (let i = 0; i < feux.length; i++) { const q = feux[i], e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; f = q; } }
      if (!f) { if (mien) { mien = false; dernier = null; if (!ctx.lanterne?.sortie) L.poser(0, -9000, 0, 0); } return; }
      mien = true; const k = Math.min(1, (LOIN - d) / (LOIN - PRES));
      // La source ne bouge qu'avec ses ombres, sinon elles se décolleraient des pieds
      if ((age += dt) > (d < 16 ? 0.14 : 0.3) || f !== dernier) { age = 0; dernier = f; x = f.x + danse(t, 1) * 0.022; y = f.y + danse(t, 5) * 0.03; z = f.z + danse(t, 9) * 0.022; L.poser(x, y, z, 0); L.axe.set(0, -1.5, 0); L.ombres(); } // axe plus long que 1 : l'ombre du socle s'élargit, les pierres et les bûches ne blanchissent pas
      L.poser(x, y, z, (f.force ?? 15) * nuit * k * (1 + 0.13 * danse(t * 1.25, 3)));
    },
  };
}
