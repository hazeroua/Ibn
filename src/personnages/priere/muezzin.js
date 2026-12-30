// Le muezzin de la Zitouna : il sort sur la terrasse du minaret, porte la main à l'oreille et se tourne vers chaque côté de la ville.
// Le minaret en 1347 : [P], aucune mention avant 1438. L'homme : [F]. Aucune voix n'est fabriquée : voir ressources/sons/adhan/LISEZ-MOI.md
import { creerHumain } from '../humain.js';
import { GESTES, versMain } from '../corps/gestes.js';
import { I } from '../corps/squelette.js';
import { onduler } from '../corps/maths.js';
import { SOL } from '../../monde/batiments/plan.js';

/** Terrasse du minaret, tout autour du lanternon. Le garde-corps cache les pieds. */
export const MINARET = { x: -41.6, y: SOL + 27, z: -25.6 };
const COTES = [[1, 0], [0, -1], [-1, 0], [0, 1]];

GESTES.priere_appel ??= {
  duree: 9, tenu: true, boucle: true, libre: 1.1,
  poser(P, u, t, f) {
    // Main droite ouverte contre l'oreille, coude haut ; la gauche posée sur le parapet
    versMain(P, -1, 1, 0.135, 1.635, 0.035, 1, -0.05, -0.15, 0.5, 0.9, -0.35, 0.05); versMain(P, 1, 1, 0.22, 1.02, 0.3, 0.8, -0.8, -0.3, -0.9, 0.2, 0, 0.12);
    P[I.H] -= 0.2 + 0.03 * onduler(t * 0.5, 1); P[I.T] -= 0.09 + 0.03 * Math.sin(t * 0.9); P[I.H + 1] += 0.1 * onduler(t * 0.35, 3); f.bouche = Math.max(f.bouche, 0.25 + 0.2 * Math.abs(onduler(t * 0.8, 2)));
  },
};

/** `lieu` : centre et hauteur de la terrasse ; R : où il marche ; coeur : demi-largeur du lanternon ; apres : secondes de retard sur la Zitouna. */
export function creerMuezzin(ctx, { lieu = MINARET, R = 3.15, coeur = 2, apres = 0, graine = 71, robe = '#e2dac6' } = {}) {
  const k0 = R / 3.15;
  const H = creerHumain({ tenue: 'marchand', graine, barbe: 'pleine', objets: [], couleurs: { robe, parement: '#a2916a', coiffe: '#e6dfcd', cheveux: '#77716a' } });
  H.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); H.groupe.visible = false; ctx.scene.add(H.groupe);
  const etat = { vitesse: 0, auSol: true, assis: false, tourne: 0 }; let x = 0, z = 0, angle = 0, cote = 0, reste = 0, sortie = false, actif = false, retard = 0, attente = 0;
  return {
    humain: H, get actif() { return actif; },
    commencer() { actif = true; sortie = false; attente = apres; x = coeur * 1.05; z = 0; angle = Math.PI / 2; cote = 0; reste = 13; H.groupe.visible = !attente; H.geste(null); },
    /** Il a fini : il rentre par la baie d'où il est sorti. */
    finir() { sortie = true; H.geste(null); },
    maj(dt) {
      if (!actif || (retard += dt) < 0.03) return; const pas = Math.min(0.1, retard), [cx, cz] = COTES[cote]; retard = 0; if (attente > 0) { attente -= pas; if (attente > 0) return; H.groupe.visible = true; }
      let bx = cx * R, bz = cz * R;
      if (sortie) { const dehors = x < R - 0.3 * k0 && Math.abs(z) > 0.6 * k0; bx = dehors || Math.abs(z) > 0.3 * k0 ? R : coeur; bz = dehors ? z : 0; if (x < coeur * 1.1 && x > 0 && Math.abs(z) < 0.35 * k0) { actif = false; H.groupe.visible = false; return; } }
      // Autour du lanternon, jamais au travers : on passe par les coins
      if (Math.abs(bx - x) > 0.4 * k0 && Math.abs(bz - z) > 0.4 * k0) { if (Math.abs(x) >= R - 0.2 * k0) bx = x; else bz = z; }
      const dx = bx - x, dz = bz - z, l = Math.hypot(dx, dz), v = l > 0.05 ? Math.min(1, l * 3) : 0, vers = v ? Math.atan2(dx, dz) : Math.atan2(cx, cz);
      if (!v && !sortie) { if (!H.gesteActuel && reste > 0) H.geste('priere_appel', { boucle: true }); if ((reste -= pas) < 0) { H.geste(null); cote = (cote + 1) % 4; reste = 9; } }
      const e = Math.atan2(Math.sin(vers - angle), Math.cos(vers - angle)); angle += e * Math.min(1, pas * 5); if (l > 1e-3) { const k = Math.min(1, (v * pas) / l); x += dx * k; z += dz * k; }
      H.groupe.position.set(lieu.x + x, lieu.y + (lieu === MINARET ? 0.3 : 0), lieu.z + z); H.groupe.rotation.y = angle; etat.vitesse = v;
      const c = ctx.camera.position; if (Math.hypot(c.x - lieu.x, c.z - lieu.z) < 220) H.maj(pas, etat);
    },
    liberer() { H.groupe.removeFromParent(); H.liberer?.(); },
  };
}
