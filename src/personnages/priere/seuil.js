// Le seuil de la salle : les babouches qu'on y laisse, un peu en désordre. Une paire par fidèle, posée quand il entre, reprise quand il sort. [P]
import * as THREE from 'three';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { creerHasard } from '../../coeur/hasard.js';
import { NEFS, SALLE } from '../../monde/batiments/mosquee_plan.js';

const CUIRS = [0xa07a3e, 0x6b4630, 0x8a5a36, 0x54382a, 0xb08d56, 0x74403a, 0x5f5344, 0x8d7a5c].map((c) => new THREE.Color(c));

/** Une babouche : semelle plate, bout pointu, talon écrasé. */
function babouche() {
  const L = [[-0.125, 0.032, 0.012], [-0.08, 0.04, 0.016], [-0.02, 0.037, 0.03], [0.04, 0.043, 0.052], [0.09, 0.036, 0.044], [0.13, 0.014, 0.026]], N = 7, p = [], c = [], x = [];
  L.forEach(([z, l, h], i) => { for (let k = 0; k < N; k++) { const a = Math.PI * (k / (N - 1)); p.push(-Math.cos(a) * l, 0.006 + Math.sin(a) * h, z); const s = i < 3 && k > 0 && k < N - 1 ? 0.42 : k === 0 || k === N - 1 ? 0.6 : 1; c.push(s, s, s); } if (i) for (let k = 0; k < N - 1; k++) { const a = (i - 1) * N + k, b = a + N; x.push(a, b, a + 1, a + 1, b, b + 1); } });
  return { p, c, x };
}

const PORTEE = 25; // mètres : plus loin, une babouche n'est qu'un point

export function creerSeuil(fideles) {
  const r = creerHasard(88), b = babouche(), p = [], c = [], x = [], n = b.p.length / 3;
  for (const s of [-1, 1]) { const o = p.length / 3, a = s * 0.12, d = s > 0 ? 0.03 : 0; for (let i = 0; i < n; i++) { const X = b.p[3 * i], Z = b.p[3 * i + 2]; p.push(s * 0.052 + X * Math.cos(a) + Z * Math.sin(a), b.p[3 * i + 1], Z * Math.cos(a) - X * Math.sin(a) + d); c.push(b.c[3 * i], b.c[3 * i + 1], b.c[3 * i + 2]); } for (const i of b.x) x.push(o + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(x); g.computeVertexNormals();
  const max = fideles.length + 1, m = new THREE.InstancedMesh(g, habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { matiere: MATIERES.cuir ?? MATIERES.laine, simple: true }), max);
  m.name = 'babouches'; m.frustumCulled = false; m.receiveShadow = true; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), o = new THREE.Vector3(), u = new THREE.Vector3(), t = new THREE.Color();
  // Chacun a son endroit, contre le mur, de part et d'autre de la porte de sa nef ; le milieu reste libre pour passer
  const places = fideles.map((f) => {
    if (f.seuil) return { x: f.seuil.x, z: f.seuil.z, a: r() * 6.28, rz: 0, y: 0, vu: null };
    const nef = NEFS[f.nef], s = r() < 0.5 ? -1 : 1, x0 = nef.cx + s * (0.75 + r() * 0.95), z = SALLE.z0 - 0.98 - r() ** 1.3 * 1.9, penche = r() < 0.12; return { x: x0, z, a: (r() < 0.75 ? 0 : Math.PI) + (r() - 0.5) * 1.5, rz: penche ? 1.35 : 0, y: penche ? 0.05 : 0, vu: null };
  });
  const teintes = new Float32Array(max * 3), dernier = { x: 1e9, z: 1e9 }; let aRefaire = true;
  const poser = (i, p, k) => { m.setMatrixAt(i, M.compose(o.set(p.x, SALLE.sol + 0.019 + p.y, p.z), q.setFromEuler(e.set(0, p.a, p.rz)), u.setScalar(k))); };
  places.forEach((p, i) => { p.vu = false; const k = 0.75 + r() * 0.4; t.copy(CUIRS[Math.floor(r() * CUIRS.length)]).multiplyScalar(k).toArray(teintes, i * 3); });
  const mien = { x: 0, z: 0, a: 0.2, rz: 0, y: 0, vu: false }; t.set(0xa07a3e).toArray(teintes, (max - 1) * 3); m.setColorAt(0, t); m.count = 0;
  /** Range en tête les seules paires présentes et proches : les autres ne coûtent rien. */
  function ranger(oeil) {
    let n = 0; const C = m.instanceColor.array;
    for (let i = 0; i < max; i++) {
      const p = i < places.length ? places[i] : mien; if (!p.vu) continue; const k = oeil ? Math.min(1, (PORTEE - Math.hypot(p.x - oeil.x, p.z - oeil.z)) / 3) : 1; if (k <= 0) continue;
      poser(n, p, k); C[n * 3] = teintes[i * 3]; C[n * 3 + 1] = teintes[i * 3 + 1]; C[n * 3 + 2] = teintes[i * 3 + 2]; n++;
    }
    m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
  return {
    maillage: m,
    /** Les babouches du héros, là où il est entré ; null : il les a reprises. */
    heros(p) { if (p) { mien.x = p.x; mien.z = p.z; mien.a = p.a; } mien.vu = !!p; aRefaire = true; },
    /** `oeil` : position de la caméra. */
    maj(oeil) {
      let sale = aRefaire || !!oeil && (oeil.x - dernier.x) ** 2 + (oeil.z - dernier.z) ** 2 > 0.25; for (let i = 0; i < fideles.length; i++) { const f = fideles[i], oui = f.etat !== 0 && !f.dehors && f.pieds; if (oui !== places[i].vu) { places[i].vu = oui; sale = true; } }
      if (!sale) return; aRefaire = false; if (oeil) { dernier.x = oeil.x; dernier.z = oeil.z; } ranger(oeil);
    },
    liberer() { m.removeFromParent(); g.dispose(); m.material.dispose(); m.dispose(); },
  };
}
