/**
 * Oiseaux au sol : ils picorent, tournent la tête, s'envolent quand on approche et reviennent quand la place est libre.
 *
 *   const V = creerVolee([[x, z, angle], …], sol, { taille, couleur, distance, revient });
 *   parent.add(V.groupe);  V.maj(dt, oeil)
 *
 * Deux objets instanciés en tout (posés, volants) ; rien n'est alloué par image.
 */
import * as THREE from 'three';
import { Etabli } from './etabli.js';
import { corbeau } from './objets_dehors.js';
import { instances } from '../damas/dehors.js';

export function creerVolee(points, sol, { taille = 1.15, couleur = 0x17171b, distance = 4.2, revient = 0 } = {}) {
  const groupe = new THREE.Group(); groupe.name = 'volée';
  const faire = (o) => { const A = new Etabli({ finesse: 1, graine: 3 }); corbeau(A, { bec: 0, c: couleur, ...o }); const I = instances(A, points.map(([x, z]) => ({ x, y: 0, z })), false); I.frustumCulled = false; groupe.add(I); return I; }, posees = faire({}), volantes = faire({ vol: true });
  const etats = points.map(([x, z, a], i) => ({ x, y: sol(x, z) + 0.03, z, a, t: i * 1.7, vol: 0 })), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(); let age = 1;
  return {
    groupe,
    maj(dt, oeil) {
      if ((age += dt) < 0.033) return; const pas = Math.min(age, 0.1); age = 0;
      for (let i = 0; i < etats.length; i++) {
        const c = etats[i], loin = Math.hypot(oeil.x - c.x, oeil.z - c.z); c.t += pas;
        if (!c.vol && loin < distance && Math.abs(oeil.y - c.y) < 4) c.vol = 0.001; if (c.vol) { c.vol += pas; if (revient && c.vol > revient + i * 0.4 && loin > distance * 2.5) c.vol = 0; }
        const v = c.vol, pique = v ? 0 : Math.max(0, Math.sin(c.t * 0.9)) ** 6 * (0.75 + 0.25 * Math.sin(c.t * 14)), tourne = v ? 0 : 0.5 * Math.sin(Math.floor(c.t * 0.45) * 2.3), d = v * 5.5;
        e.set(v ? -0.3 : 0.1 + pique, c.a + tourne, 0); q.setFromEuler(e); p.set(c.x + Math.sin(c.a) * d, c.y + v * 1.9, c.z + Math.cos(c.a) * d);
        posees.setMatrixAt(i, M.compose(p, q, s.setScalar(v ? 0 : taille))); volantes.setMatrixAt(i, M.compose(p, q, s.set(taille, taille * Math.sin(c.t * 22), taille).multiplyScalar(v && v < 8 ? 1 : 0)));
      }
      posees.instanceMatrix.needsUpdate = volantes.instanceMatrix.needsUpdate = true;
    },
  };
}
