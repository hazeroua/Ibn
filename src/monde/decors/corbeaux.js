/**
 * Les corbeaux du bivouac : quelques-uns tournent toujours, les autres fouillent les restes. On approche, ils s'arrachent du sol
 * l'un après l'autre, prennent de la hauteur en rond, et reviennent se poser ailleurs quand la place est libre.
 *
 *   const C = creerCorbeaux({ x, z, places: [[x, z], …], sol, enVol: 3 });   groupe.add(C.groupe);   C.maj(dt, oeil)
 *
 * Deux objets instanciés ; rien n'est alloué par image.
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { Etabli } from './etabli.js';
import { corbeau } from './objets_dehors.js';
import { instances } from '../damas/dehors.js';

const POSE = 0, MONTE = 1, TOURNE = 2, DESCEND = 3, PEUR = 26;

export function creerCorbeaux({ x: X, z: Z, places, sol, enVol = 3, taille = 1.35, finesse = 2 }) {
  const groupe = new THREE.Group(), h = creerHasard(66), n = places.length + enVol; groupe.name = 'corbeaux';
  const faire = (o) => { const A = new Etabli({ finesse, graine: 3 }); corbeau(A, { bec: 0, ...o }); const I = instances(A, Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 })), false); I.frustumCulled = false; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); groupe.add(I); return I; }, posees = faire({}), volants = faire({ vol: true });
  const libre = new Uint8Array(places.length), L = [];
  for (let i = 0; i < n; i++) { const pose = i < places.length, p = places[i] ?? [X, Z], R = 13 + h() * 16, H = 8 + h() * 9, a = h() * 6.28; if (pose) libre[i] = 1; L.push({ e: pose ? POSE : TOURNE, place: pose ? i : -1, x: p[0], y: sol(p[0], p[1]) + 0.02, z: p[1], a, R, H, ang: a, sens: h() < 0.5 ? 1 : -1, t: h() * 9, reste: 8 + h() * 30, envie: 25 + h() * 70, v: 0, penche: 0, r: h() }); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(); let age = 1;
  /** Avance vers un point en l'air, sans jamais tourner sec. */
  function voler(c, cx, cy, cz, vit, dt) {
    const dx = cx - c.x, dz = cz - c.z, d = Math.hypot(dx, dz); let k = Math.atan2(dx, dz) - c.a; k = Math.atan2(Math.sin(k), Math.cos(k)); const w = Math.max(-1.7, Math.min(1.7, k * 2.2));
    c.a += w * dt; c.penche += (-w * 0.42 - c.penche) * Math.min(1, dt * 3); c.v += (vit - c.v) * Math.min(1, dt * 2); c.x += Math.sin(c.a) * c.v * dt; c.z += Math.cos(c.a) * c.v * dt; c.y += Math.max(-2.4, Math.min(3, (cy - c.y) * 0.9)) * dt; return d;
  }
  const api = {
    groupe, oiseaux: L, get enVol() { let k = 0; for (let i = 0; i < n; i++) if (L[i].e) k++; return k; },
    maj(dt, oeil) {
      if ((age += dt) < 0.03) return; const pas = Math.min(age, 0.1); age = 0;
      for (let i = 0; i < n; i++) {
        const c = L[i], loin = Math.hypot(oeil.x - c.x, oeil.z - c.z); c.t += pas; let bat = 1;
        if (c.e === POSE) { c.envie -= pas; if (loin < PEUR * (0.55 + 0.45 * c.r) || c.envie < 0) { c.e = MONTE; c.v = 2.5; libre[c.place] = 0; c.place = -1; c.reste = 12 + c.r * 26; c.a = loin < 40 ? Math.atan2(c.x - oeil.x, c.z - oeil.z) + (c.r - 0.5) * 1.6 : c.a; } }
        else if (c.e === DESCEND) {
          const l = places[c.place], y = sol(l[0], l[1]) + 0.02, d = voler(c, l[0], y + Math.min(9, Math.hypot(l[0] - c.x, l[1] - c.z) * 0.32), l[1], Math.min(7, 1.2 + Math.hypot(l[0] - c.x, l[1] - c.z) * 0.5), pas); bat = d < 5 ? 1 : 0.35;
          if (Math.hypot(oeil.x - l[0], oeil.z - l[1]) < PEUR + 6) { libre[c.place] = 0; c.place = -1; c.e = TOURNE; c.reste = 10 + c.r * 15; } else if (d < 0.5) { c.e = POSE; c.x = l[0]; c.z = l[1]; c.y = y; c.envie = 30 + ((c.t * 7) % 60); c.penche = 0; }
        } else {
          c.ang += (c.sens * 6.5 * pas) / c.R; const d = voler(c, X + Math.cos(c.ang) * c.R * 1.25, sol(X, Z) + c.H, Z + Math.sin(c.ang) * c.R, c.e === MONTE ? 8.5 : 6.8, pas); if (c.e === MONTE && d < 9) c.e = TOURNE; bat = c.e === MONTE ? 1 : Math.sin(c.t * 0.55 + c.r * 9) > 0.1 ? 0.8 : 0.08; // il bat, puis il plane
          if (c.e === TOURNE && (c.reste -= pas) < 0 && i < places.length) { const k = Math.floor((c.t * 13 + i * 5) % places.length), l = places[k]; if (!libre[k] && Math.hypot(oeil.x - l[0], oeil.z - l[1]) > PEUR + 10) { libre[k] = 1; c.place = k; c.e = DESCEND; } else c.reste = 4; }
        }
        const vol = c.e !== POSE, pique = vol ? 0 : Math.max(0, Math.sin(c.t * 0.9)) ** 6 * (0.75 + 0.25 * Math.sin(c.t * 14)), saute = !vol && Math.sin(c.t * 0.31 + i) > 0.93 ? Math.abs(Math.sin(c.t * 9)) * 0.09 : 0;
        e.set(vol ? -0.12 : 0.1 + pique, c.a + (vol ? 0 : 0.6 * Math.sin(Math.floor(c.t * 0.45) * 2.3)), c.penche); q.setFromEuler(e); p.set(c.x, c.y + saute, c.z);
        posees.setMatrixAt(i, M.compose(p, q, s.setScalar(vol ? 0 : taille))); const y = vol ? 0.25 + bat * Math.sin(c.t * 15) : 0; volants.setMatrixAt(i, M.compose(p, q, s.set(vol ? taille : 0, taille * y, vol ? taille : 0)));
      }
      posees.instanceMatrix.needsUpdate = volants.instanceMatrix.needsUpdate = true;
    },
  };
  api.maj(1, { x: 1e6, z: 1e6 }); return api;
}
