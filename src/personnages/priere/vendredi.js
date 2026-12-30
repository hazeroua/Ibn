// Le vendredi à midi : l'imam monte en chaire, s'assied pendant l'appel, parle debout appuyé sur son bâton, se rassied un instant, reprend, puis descend prier.
// [H] le prêche avant la prière, les deux parties, l'assise entre elles, le bâton. Ce qu'il dit n'est ni affiché ni entendu en clair. À faire relire par un imam.
import * as THREE from 'three';
import { BANDE, CADENCE, CYCLE } from './foule_priere.js';
import { nouvelleMatiere } from '../corps/matiere.js';
import { CHAIRE, IMAM, SALLE } from '../../monde/batiments/mosquee_plan.js';

/** Secondes ajoutées entre l'appel et la prière. */
export const PRECHE = 50;
const DZ = (CHAIRE.z1 - 0.75 - CHAIRE.z0) / 7, MARCHE = 0.3, ASSISE = 4; // il s'arrête sur la cinquième marche : la dernière reste vide [P]
const CHEMIN = [[IMAM.x, IMAM.z], [-20.85, 19.65], [-20.9, 16.75], [CHAIRE.x, 16.5], [CHAIRE.x, CHAIRE.z0 + (ASSISE + 0.5) * DZ]];
const LONGS = CHEMIN.slice(1).map(([x, z], i) => Math.hypot(x - CHEMIN[i][0], z - CHEMIN[i][1])), TOTAL = LONGS.reduce((a, b) => a + b, 0), PAS = 0.92;
const MONTE = 2, EN_HAUT = MONTE + TOTAL / PAS, ASSIS1 = [EN_HAUT + 1, 41], PARLE1 = [43, 67], ASSIS2 = [68, 74], PARLE2 = [76, 99], DESCEND = 100;

export function creerPreche(ctx, flux) {
  const imam = flux.fideles.find((f) => f.imam); let actif = false, s = 0;
  const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.42, 7).translate(0, 0.71, 0), nouvelleMatiere({ nom: 'baton-preche', simple: true })); const n = baton.geometry.attributes.position.count, c = new THREE.Color(0x4a3220);
  baton.geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); for (const [nom, k] of [['aMat', 1], ['aRide', 4]]) baton.geometry.setAttribute(nom, new THREE.Float32BufferAttribute(new Float32Array(n * k), k));
  baton.visible = false; ctx.scene.add(baton);
  const y0 = SALLE.sol;
  /** À `d` mètres de sa place, sur le chemin de la chaire ; `sens` : 1 il monte, -1 il descend. */
  function marcher(d, sens, dt) {
    let k = 0, r = d; while (k < LONGS.length - 1 && r > LONGS[k]) r -= LONGS[k++]; const [ax, az] = CHEMIN[k], [bx, bz] = CHEMIN[k + 1], q = Math.min(1, r / LONGS[k]), dx = (bx - ax) * sens, dz = (bz - az) * sens;
    imam.x = ax + (bx - ax) * q; imam.z = az + (bz - az) * q; imam.y = y0 + (k === 3 ? Math.max(0, Math.min(ASSISE + 1, (imam.z - CHAIRE.z0) / DZ + 0.5)) * MARCHE : 0); tourner(Math.atan2(dx, dz), dt, 6);
    const B = BANDE.marche; imam.dessin = B.debut + ((d * sens / (CYCLE * 1.15) + 50) % 1) * (B.nb - 1);
  }
  const tourner = (a, dt, v = 3) => { const e = a - imam.angle; imam.angle += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * v); };
  /** Assis de a à b : il s'assied en une seconde et demie, se relève de même. */
  function siege(a, b) { const B = BANDE.siege, u = Math.min((s - a) / 1.5, (b + 1 - s) / 1.5); imam.dessin = B.debut + Math.max(0, Math.min(1, u)) * (B.nb - 1); }
  function parler(a) { const B = BANDE.precher, u = ((s - a) * CADENCE) % (B.nb - 1); imam.dessin = B.debut + u; }
  return {
    get actif() { return actif; }, get seconde() { return s; }, baton,
    commencer() { if (!imam) return; actif = true; s = 0; },
    finir() { if (!actif) return; actif = false; baton.visible = imam.conduit = false; imam.y = y0; imam.x = imam.px; imam.z = imam.pz; imam.debut = -1; },
    maj(dt) {
      if (!actif) return; s += dt; if (!imam.conduit) { if (imam.etat !== 2) return; imam.conduit = true; } // il doit d'abord être arrivé
      if (s < MONTE) { imam.dessin = BANDE.incliner.debut; } else if (s < EN_HAUT) marcher((s - MONTE) * PAS, 1, dt);
      else if (s < DESCEND) {
        tourner(Math.PI, dt); if (s < ASSIS1[0]) imam.dessin = BANDE.incliner.debut; else if (s < ASSIS1[1] + 1) siege(...ASSIS1); else if (s < PARLE1[1]) parler(PARLE1[0]); else if (s < ASSIS2[1] + 1) siege(...ASSIS2); else if (s < PARLE2[1]) parler(PARLE2[0]); else imam.dessin = BANDE.incliner.debut;
        const debout = s > EN_HAUT + 0.8; baton.visible = debout; if (debout) { const a = imam.angle, cx = 0.33, cz = 0.2; baton.position.set(imam.x + Math.cos(a) * cx + Math.sin(a) * cz, imam.y - 0.02 - (cz > 0.18 ? MARCHE * 0 : 0), imam.z - Math.sin(a) * cx + Math.cos(a) * cz); }
      } else if (s < DESCEND + TOTAL / PAS) { baton.visible = false; marcher(TOTAL - (s - DESCEND) * PAS, -1, dt); } else this.finir();
    },
    liberer() { baton.removeFromParent(); baton.geometry.dispose(); },
  };
}
