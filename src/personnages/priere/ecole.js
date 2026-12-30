// La petite école : des enfants assis en rond récitent leur planche de bois devant le maître, dans la cour de la médersa.
// [H] les enfants apprenaient le Coran et l'écriture ; [P] les planches, le lieu ; [F] les personnes. Les planches sont nues : aucune fausse écriture. RÉCIT écrira les scènes sur ces ancres.
import * as THREE from 'three';
import { BANDE, CADENCE, creerAssemblee } from './foule_priere.js';
import { fidele } from './rangs.js';
import { creerHasard } from '../../coeur/hasard.js';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { SOL } from '../../monde/batiments/plan.js';
import { dansPlages } from '../ville/horaires.js';

/** Médersa : repère local (x le long de la façade, z vers la place) → monde. */
const CENTRE = { x: 66.5, z: -14.3 }, Y = SOL + 0.075, monde = (x, z) => ({ x: CENTRE.x - z, z: CENTRE.z + x });
const HEURES = [7, 11.4, 13.4, 15.1], MAITRE = [0, -4.6], ARCS = [[1.7, 4], [2.6, 6]];
const A = (x, z, angle) => ({ ...monde(x, z), y: Y, angle });
/** Le maître regarde vers la place ; une place reste libre au premier rang. */
export const ANCRES_PETITE_ECOLE = { ecole_maitre: A(...MAITRE, -Math.PI / 2), ecole_place_libre: null, ecole_porte: A(0, 8.5, Math.PI / 2) };

export function creerEcole(ctx, modeles) {
  const r = creerHasard(77), l = [], ajouter = (x, z, habit, o) => { const p = monde(x, z), c = ANCRES_PETITE_ECOLE.ecole_maitre, f = fidele(p.x, p.z, habit, r, o); f.y = o.maitre ? Y : Y - 0.045; f.angle = o.maitre ? -Math.PI / 2 : Math.atan2(c.x - p.x, c.z - p.z); f.phase = r() * 9; l.push(f); };
  ajouter(...MAITRE, 4, { maitre: true });
  for (const [R, n] of ARCS) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (R < 2 ? 0.52 : 0.42) + (r() - 0.5) * 0.09, d = R + (r() - 0.5) * 0.16, x = MAITRE[0] + Math.sin(a) * d, z = MAITRE[1] + Math.cos(a) * d; if (R < 2 && i === 2) { const p = monde(x, z), c = ANCRES_PETITE_ECOLE.ecole_maitre; ANCRES_PETITE_ECOLE.ecole_place_libre = { ...p, y: Y, angle: Math.atan2(c.x - p.x, c.z - p.z) }; continue; } ajouter(x, z, [12, 29, 13, 28, 13, 29, 12][l.length % 7], { taille: 0.95 + r() * 0.12 }); }
  const troupe = creerAssemblee(modeles, l), groupe = troupe.groupe; groupe.name = 'petite-ecole';
  // Planches : bois pâle, un trou de suspension, une bordure usée ; la natte sous eux
  const mat = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { matiere: MATIERES.cuir, simple: true }), teinter = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c), t = new Float32Array(n * 3); for (let i = 0; i < n; i++) { t[3 * i] = k.r; t[3 * i + 1] = k.g; t[3 * i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(t, 3)); return g; };
  const planche = teinter(new THREE.BoxGeometry(0.2, 0.31, 0.014), 0xb39468), M = new THREE.InstancedMesh(planche, mat, l.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), o = new THREE.Vector3(), u = new THREE.Vector3(1, 1, 1);
  M.name = 'planches'; M.frustumCulled = false; M.castShadow = M.receiveShadow = true; groupe.add(M);
  const natte = new THREE.Mesh(teinter(new THREE.BoxGeometry(3.7, 0.02, 5.6), 0x9c8557), habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { matiere: MATIERES.tapis, simple: true })); { const p = monde(0, -3.2); natte.position.set(p.x, Y - 0.004, p.z); } natte.receiveShadow = true; groupe.add(natte); ctx.scene.add(groupe);
  let t = 0;
  return {
    groupe, ancres: ANCRES_PETITE_ECOLE, eleves: l,
    /** @param {boolean} calme pendant l'appel et la prière, la leçon s'arrête */
    maj(dt, calme) {
      const c = ctx.camera.position, vu = Math.hypot(c.x - CENTRE.x, c.z - CENTRE.z) < 60; if (groupe.visible !== vu) groupe.visible = vu; if (!vu) return; t += dt;
      const h = ctx.temps.heure, la = dansPlages(h, HEURES); // ils n'arrivent ni ne partent sous les yeux : seulement quand la cour est hors de vue
      if (la !== troupe.la) { const v = ctx.pnj?.foule?.vie?.rues; if (troupe.la === undefined || !(v?.vu(CENTRE.x + 4, SOL, CENTRE.z) ?? false)) { troupe.la = la; for (const f of l) f.visible = la; M.visible = la; } }
      if (!troupe.la) return; const B = BANDE.reciter, n = B.nb - 1;
      for (let i = 0; i < l.length; i++) {
        const f = l[i], s = t * (0.8 + 0.4 * ((i * 0.37) % 1)) + f.phase, E = BANDE.ecouter; if (f.maitre || calme) f.dessin = E.debut + ((s * CADENCE * 0.5) % (E.nb - 1)); else f.dessin = B.debut + ((s * CADENCE) % n);
        const penche = f.maitre || calme ? 0 : 0.075 * Math.sin((((s * CADENCE) % n) / n) * Math.PI * 2), k = f.taille * (f.maitre ? 0 : 0.76), d = (0.34 + penche * 0.8) * k; o.set(f.x + Math.sin(f.angle) * d, f.y + 0.42 * k, f.z + Math.cos(f.angle) * d); e.set(-0.55 + penche, f.angle, 0); m.compose(o, q.setFromEuler(e), u.setScalar(f.maitre ? 0 : 1)); M.setMatrixAt(i, m);
      }
      M.instanceMatrix.needsUpdate = true; troupe.maj(ctx.camera);
    },
    liberer() { troupe.liberer(); planche.dispose(); mat.dispose(); M.dispose(); natte.geometry.dispose(); natte.material.dispose(); },
  };
}
