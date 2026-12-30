/**
 * Trois étals de la place, à côté d'un marchand : à pied on les contourne, au galop Barq les renverse. Statut [F].
 * La table bascule, les fruits roulent cinq secondes puis s'arrêtent. Tout est remis debout dès que le joueur est loin. Aucun souvenir.
 */
import * as THREE from 'three';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { creerHasard } from '../../coeur/hasard.js';
import { fabriquerDecor } from '../../personnages/ville/accessoires_scenes.js';

const SOL = 12, PAR = 44, VUE = 40, LOIN = 45, GALOP = 4.6;
/** [x, z voulus, angle, couleur des fruits, rayon, étoffe de la table] */
const ETALS = [[26.2, 5.6, 1.2, 0xb0651f, 0.045, 0x5c3a2c], [47.6, 9.4, -Math.PI / 2, 0x7e2a1e, 0.052, 0x3f4a50], [48.4, -8.2, -Math.PI / 2, 0xb48a2a, 0.04, 0x6a5a34]];

export function creerEtals(ctx, endroits) {
  const h = creerHasard(233), C = new THREE.Color(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Vector3(), liste = [];
  const chair = habiller(new THREE.MeshStandardMaterial({ roughness: 0.55 }), { matiere: MATIERES.cuir, simple: true, relief: 0.35 }), fruits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), chair, ETALS.length * PAR); fruits.name = 'fruits des étals'; fruits.receiveShadow = true; fruits.frustumCulled = false; ctx.scene.add(fruits);
  const X = new Float32Array(fruits.count * 3), V = new Float32Array(fruits.count * 3), R = new Float32Array(fruits.count), D = new Float32Array(fruits.count * 3); let tour = 0;
  const ecrire = (i) => fruits.setMatrixAt(i, M.compose(P.set(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]), Q, T.setScalar(R[i])));
  const solider = (E) => { E.solide = ctx.collisions.ajouterBoite({ x: E.x, y: SOL, z: E.z, lx: 1.7, ly: 0.75, lz: 0.8, rotY: E.a, marchable: false }); };

  for (const [x, z, a, couleur, r, etoffe] of ETALS) {
    const e = endroits.place(x, z, 7, 2.1, 1.5, a); if (!e) continue; const E = { x: e.x, z: e.z, a: e.a, n: liste.length * PAR, renverse: false, roule: 0, bascule: 0, solide: 0, bras: new THREE.Group() }; liste.push(E);
    E.bras.add(fabriquerDecor([['treteau', 0, -0.35, { a: 0, l: 1.8, p: 0.85, h: 0.68, garni: [], couleur: etoffe }]], { x: 0, y: 0, z: 0 })); E.bras.name = 'étal'; E.bras.position.set(E.x, SOL, E.z); E.bras.rotation.order = 'YXZ'; E.bras.rotation.y = E.a; ctx.scene.add(E.bras); solider(E);
    // Un tas en pyramide longue, rangé du bas vers le haut
    const s = Math.sin(E.a), c = Math.cos(E.a); let k = 0;
    for (let y = 0; k < PAR; y++) { const L = Math.max(1, 7 - y), l = Math.max(1, 4 - y); for (let i = 0; i < L && k < PAR; i++) for (let j = 0; j < l && k < PAR; j++, k++) { const f = E.n + k, u = (i - (L - 1) / 2) * r * 2.05, v = 0.05 + (j - (l - 1) / 2) * r * 2.05; D[f * 3] = E.x + u * c + v * s; D[f * 3 + 1] = SOL + 0.7 + r + y * r * 1.5; D[f * 3 + 2] = E.z - u * s + v * c; R[f] = r * (0.92 + h() * 0.14); fruits.setColorAt(f, C.set(couleur).multiplyScalar(0.75 + h() * 0.5)); } }
    redresser(E);
  }
  fruits.count = liste.length * PAR;

  function redresser(E) { E.renverse = false; E.bascule = 0; E.bras.rotation.x = 0; E.bras.position.y = SOL; if (!E.solide) solider(E); for (let f = E.n; f < E.n + PAR; f++) { for (let c = 0; c < 3; c++) X[f * 3 + c] = D[f * 3 + c]; ecrire(f); } fruits.instanceMatrix.needsUpdate = true; }
  function renverser(E, vx, vz) {
    E.renverse = true; E.roule = 5; ctx.collisions.retirer(E.solide); E.solide = 0;
    for (let f = E.n; f < E.n + PAR; f++) { V[f * 3] = vx * (0.25 + h() * 0.5) + (h() - 0.5) * 2.6; V[f * 3 + 1] = 0.8 + h() * 2.2; V[f * 3 + 2] = vz * (0.25 + h() * 0.5) + (h() - 0.5) * 2.6; }
    ctx.son?.jouer?.('atterrissage', { sol: 'bois', volume: 1.3 }); ctx.pnj.foule?.({ x: E.x, z: E.z }, 'inquiete'); api.casses++;
  }
  function rouler(E, dt) {
    E.roule -= dt; E.bascule = Math.min(1, E.bascule + dt * 3.2); E.bras.rotation.x = E.bascule * E.bascule * 1.42; E.bras.position.y = SOL + E.bascule * 0.34; const frein = Math.exp(-dt * 1.9);
    for (let f = E.n; f < E.n + PAR; f++) {
      const i = f * 3; V[i + 1] -= 9.8 * dt; const x = X[i] + V[i] * dt, z = X[i + 2] + V[i + 2] * dt; X[i + 1] += V[i + 1] * dt;
      if (ctx.collisions.libre(x, X[i + 1], z, 0.03, 0.06)) { X[i] = x; X[i + 2] = z; } else { V[i] *= -0.4; V[i + 2] *= -0.4; }
      if (X[i + 1] < SOL + R[f]) { X[i + 1] = SOL + R[f]; V[i + 1] = V[i + 1] < -0.7 ? -V[i + 1] * 0.32 : 0; V[i] *= frein; V[i + 2] *= frein; } ecrire(f);
    }
    fruits.instanceMatrix.needsUpdate = true;
  }
  const api = {
    liste, fruits, casses: 0,
    maj(dt, x, z, vx, vz, galope) {
      for (let i = 0; i < liste.length; i++) { const E = liste[i]; if (E.roule > 0) rouler(E, dt); else if (galope && !E.renverse) { const dx = E.x - x, dz = E.z - z; if (dx * dx + dz * dz < 6.25 && dx * vx + dz * vz > 0 && vx * vx + vz * vz > GALOP * GALOP) renverser(E, vx, vz); } }
      if ((tour -= dt) > 0) return; tour = 0.5; let vu = false; const c = ctx.camera.position;
      for (let i = 0; i < liste.length; i++) { const E = liste[i], d = (c.x - E.x) ** 2 + (c.z - E.z) ** 2; E.bras.visible = d < VUE * VUE; vu ||= E.bras.visible; if (E.renverse && E.roule <= 0 && d > LOIN * LOIN) redresser(E); } fruits.visible = vu;
    },
  };
  return api;
}
