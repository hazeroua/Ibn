/** La paille que l'on traverse : des brins sautent sous les pas, retombent en tournant, et restent un moment. Un seul appel, rien quand tout dort. */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { SOL as ENSEMBLES } from '../../monde/decors/ensembles.js';
import { ILOTS } from '../../monde/decors/ilots.js';

const N = 90, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), T = new THREE.Vector3(), PAILLE = /^(brins|foin)$/;

export function creerPaille(ctx) {
  // Là où le décor a de la paille : on lit ses listes, sans y toucher
  const zones = [], dans = (x, z, a, objets) => { for (const [n, u, v, o = {}] of objets) if (PAILLE.test(n)) zones.push({ x: x + u * Math.cos(a) + v * Math.sin(a), z: z - u * Math.sin(a) + v * Math.cos(a), r: 0.45 + (o.k ?? 0.5) * 0.7 }); };
  for (const I of ILOTS) dans(I.x, I.z, I.a, I.objets); for (const p of ctx.tunis?.decors?.debord?.poses ?? []) if (ENSEMBLES[p.nom]) dans(p.x, p.z, p.a, ENSEMBLES[p.nom].objets);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 1 }), N), r = creerHasard(5), C = new THREE.Color(); m.name = 'brins de paille'; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; ctx.scene.add(m);
  const p = new Float32Array(N * 3), v = new Float32Array(N * 3), a = new Float32Array(N * 3), w = new Float32Array(N), vie = new Float32Array(N), l = new Float32Array(N), sol = new Float32Array(N); for (let i = 0; i < N; i++) { l[i] = 0.05 + r() * 0.13; m.setColorAt(i, C.set(i % 3 ? 0xa58c54 : 0x84693a)); }
  let suivant = 0, vifs = 0, cadence = 0;
  function lever(x, y, z, vx, vz, n, force) { for (let k = 0; k < n; k++) { const i = suivant, q = i * 3, t = Math.random() * 6.283, g = Math.random(); suivant = (suivant + 1) % N; p[q] = x + Math.cos(t) * 0.28; p[q + 1] = y + 0.03; p[q + 2] = z + Math.sin(t) * 0.28; v[q] = vx * 0.35 * g + Math.cos(t) * 0.5 * force; v[q + 1] = (0.6 + g * 1.5) * force; v[q + 2] = vz * 0.35 * g + Math.sin(t) * 0.5 * force; a[q] = t; a[q + 1] = g * 6; a[q + 2] = 0; w[i] = 4 + g * 9; vie[i] = 7 + g * 5; sol[i] = y; } vifs = 1; }
  return {
    zones, lever,
    maj(dt, J, vx, vz) {
      const vit = Math.hypot(vx, vz); if (J && vit > 1 && (cadence -= dt) < 0) { cadence = vit > 4 ? 0.09 : 0.2; for (let i = 0; i < zones.length; i++) { const Z = zones[i]; if ((Z.x - J.x) ** 2 + (Z.z - J.z) ** 2 < Z.r * Z.r) { lever(J.x, J.y, J.z, vx, vz, vit > 4 ? 6 : 2, vit > 4 ? 1.2 : 0.6); if (vit > 4) ctx.particules?.emettre('poussiere', J.x, J.y + 0.1, J.z, 2, 0.5); break; } } }
      if (!vifs) return; vifs = 0;
      for (let i = 0; i < N; i++) {
        const q = i * 3; if (vie[i] > 0) { vifs++; vie[i] -= dt; if (p[q + 1] > sol[i] + 0.006) { v[q + 1] = Math.max(-1.1, v[q + 1] - 7 * dt); const f = 1 - 1.6 * dt; v[q] *= f; v[q + 2] *= f; for (let c = 0; c < 3; c++) p[q + c] += v[q + c] * dt; a[q + 1] += w[i] * dt; a[q + 2] += w[i] * 0.6 * dt; } else { p[q + 1] = sol[i] + 0.004; a[q + 2] = 0; a[q] = 0; } }
        const s = vie[i] > 0 ? Math.min(1, vie[i]) : 0; m.setMatrixAt(i, M.compose(P.set(p[q], p[q + 1], p[q + 2]), Q.setFromEuler(E.set(a[q], a[q + 1], a[q + 2])), T.set(l[i] * s, 0.005 * s, 0.005 * s)));
      }
      m.instanceMatrix.needsUpdate = true; m.visible = vifs > 0;
    },
  };
}
