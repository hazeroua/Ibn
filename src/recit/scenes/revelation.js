/** Première sortie de la ville : Barq piaffe, la caméra s'élève, le monde s'ouvre. */
import { repere } from './outils.js';

export function revelation(ctx, m, k) {
  const j = ctx.joueur, porte = m.ancres.ancre('bab_jedid'), x = porte.x, z = porte.z + 26, y = ctx.terrain.hauteur(x, z), L = repere({ x, y, z, angle: 0 });
  // Vers le sud, à quelques foulées de la porte : la caméra peut s'élever sans toucher les murs.
  if (ctx.cheval) { if (!j.aCheval) { j.teleporter(x + 1.5, z, 0); ctx.cheval.teleporter(x, z, 0); j.monter(); } ctx.cheval.teleporter(x, z, 0); }
  if (!ctx.cheval) j.teleporter(x, z, 0);
  const plans = [
    { d: 3.6, courbe: 'lin', de: L(1.9, 1.5, 3.8), a: L(1.2, 1.7, 3.5), vise: L(0, 2.25, 0.2), fov: 42 },
    { d: 8.6, de: L(-1.5, 2.9, -6), par: L(-3, 4, -10), a: L(-5, 17, -14), vise: L(0, 2.6, 12), vers: L(-40, 2, 190), fov: 52, fovA: 62 },
  ];
  k.musique(0, 'chevauchee', 1.5);
  k.son(0.7, 'ebrouer', { volume: 0.8 }); k.a(1.7, () => { ctx.cheval?.modele?.cabrer?.(); ctx.son?.jouer('hennir', { volume: 0.8 }); });
  return { plans, sortir() { ctx.cameraJeu?.orienter?.(0, 0.2); } };
}
