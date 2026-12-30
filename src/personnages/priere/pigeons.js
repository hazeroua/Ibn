// Les pigeons de la Zitouna : posés sur le parvis et dans la cour, ils s'envolent tous ensemble quand l'appel commence, puis reviennent.
import { creerVolee } from '../../monde/decors/volee.js';
import { SOL } from '../../monde/batiments/plan.js';
import { NEFS } from '../../monde/batiments/mosquee_plan.js';

const LIEUX = [{ x: 22, z: -15 }, { x: -20, z: -21 }, { x: -9, z: -24 }], NB = 11, TOUS = 9, LOIN = { x: 1e4, y: SOL, z: 1e4 };
const bruit = (a, b) => { const v = Math.sin(a * 77.7 + b * 21.3) * 43758.5453; return v - Math.floor(v); };

export function creerPigeons(ctx) {
  const volees = LIEUX.map((l, k) => {
    const points = Array.from({ length: NB }, (_, i) => [l.x + (bruit(i, k) - 0.5) * 6, l.z + (bruit(i, k + 9) - 0.5) * 5, bruit(i, k + 20) * 6.28]);
    const v = creerVolee(points, () => SOL + 0.02, { taille: 0.8, couleur: [0x5c6068, 0x50545c, 0x6a6660][k], distance: TOUS, revient: 26 }); ctx.scene.add(v.groupe); return { v, y: SOL, ...l };
  });
  // Un couple entré par la cour s'est installé sur les tirants de la salle : il ne craint plus personne
  const nid = creerVolee([[NEFS[10].x0, 0.95, 1.2], [NEFS[10].x0, 1.35, -2.1], [NEFS[4].x0, 11.2, 0.4]], () => SOL + 3.17, { taille: 0.8, couleur: 0x5c6068, distance: 1, revient: 26 }); ctx.scene.add(nid.groupe);
  let alerte = 0;
  return {
    envoler() { alerte = 0.6; },
    maj(dt) {
      { const c = ctx.camera.position, vu = Math.hypot(c.x + 12, c.z - 6) < 40; if (nid.groupe.visible !== vu) nid.groupe.visible = vu; if (vu) nid.maj(dt, LOIN); }
      alerte -= dt; const j = ctx.joueur.position, c = ctx.camera.position;
      for (const l of volees) { const vu = Math.hypot(c.x - l.x, c.z - l.z) < 90; if (l.v.groupe.visible !== vu) l.v.groupe.visible = vu; if (vu || alerte > 0) l.v.maj(dt, alerte > 0 || Math.hypot(j.x - l.x, j.z - l.z) < 5.5 ? l : LOIN); }
    },
    liberer() { nid.groupe.removeFromParent(); for (const l of volees) l.v.groupe.removeFromParent(); },
  };
}
