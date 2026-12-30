// Les étals recouverts pendant la prière : une étoffe jetée sur la marchandise, sans gardien. [P]
// Un seul maillage pour tout le souk ; un drap ne se recalcule que pendant les deux secondes où il se déroule.
import * as THREE from 'three';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { creerHasard } from '../../coeur/hasard.js';

const NU = 22, NV = 18, PAR = (NU + 1) * (NV + 1), SOL = 12;
// Hauteur de la marchandise sur chaque comptoir du souk, du nord au sud (rangs ouest et est, voir batiments/souk.js)
const HAUT_O = [0.86, 0.62, 0.5, 0.5, 0.84, 0.6, 0.86, 0.66, 0.42, 0.4, 0.4, 0.5, 0.56, 0.62, 0.84, 0.7], HAUT_E = [0.84, 0.62, 0.86, 0.6, 0.56, 0.5, 0.42, 0.86, 0.5, 0.62, 0.7, 0.66, 0.6, 0.4, 0.5, 0.86];
const TEINTES = [0x8f7a58, 0x6d5140, 0x7b7462, 0xa08c68, 0x5c5648, 0x84604a, 0x9c8a70, 0x5f6358].map((c) => new THREE.Color(c));
const lisse = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** @param {Array<object>} posts étals de la ville : { x, z, angle, cx, cz, siege } */
export function creerEtals(posts) {
  const r = creerHasard(515), n = posts.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * PAR * 3), nor = new Float32Array(n * PAR * 3), col = new Float32Array(n * PAR * 3), index = [], draps = [];
  posts.forEach((p, i) => {
    const souk = p.siege !== true, est = p.cx > 30, c = TEINTES[Math.floor(r() * TEINTES.length)], liteau = TEINTES[Math.floor(r() * TEINTES.length)], o = i * PAR;
    // Repère du drap : u le long du comptoir, v du fond vers l'allée
    const D = {
      i, souk, x: souk ? (est ? 33 : 27) : p.x - Math.sin(p.angle) * 0.42, z: souk ? p.cz + 0.35 : p.z - Math.cos(p.angle) * 0.42, a: souk ? (est ? -Math.PI / 2 : Math.PI / 2) : p.angle,
      k: 0, vers: 0, f: r() * 40, h: souk ? (est ? HAUT_E : HAUT_O)[Math.max(0, Math.min(15, Math.round((p.cz + 0.35 - 26) / 4)))] : 0.42, biais: (r() - 0.5) * 0.12, pend: 0.3 + r() * 0.16,
    };
    draps.push(D);
    for (let v = 0; v <= NV; v++) for (let u = 0; u <= NU; u++) {
      const q = (o + v * (NU + 1) + u) * 3, t = 0.86 + r() * 0.16, bord = Math.abs(v - NV * 0.86) < 1 || u === 2 || u === NU - 2, m = bord ? liteau : c; col[q] = m.r * t; col[q + 1] = m.g * t; col[q + 2] = m.b * t;
      if (u < NU && v < NV) { const a = o + v * (NU + 1) + u, b = a + 1, d = a + NU + 1; index.push(a, d, b, b, d, d + 1); }
    }
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(index);
  const m = new THREE.Mesh(g, habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { matiere: MATIERES.laine, simple: true, relief: 0.9 }));
  m.name = 'étals couverts'; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false;

  const p = { x: 0, y: 0, z: 0 };
  /** Un point du drap posé, dans le repère de l'étal. */
  function point(D, u, v) {
    const s = u * 2 - 1, f = D.f;
    if (D.souk) {
      // Dessus : la marchandise fait des bosses ; devant : le drap tombe en plis jusqu'à mi-comptoir
      const bosses = 0.9 + 0.07 * Math.sin(s * 5.3 + f) * Math.sin(v * 9 + f * 2) + 0.05 * Math.abs(Math.sin(s * 7.8 + f * 3)) + 0.03 * Math.sin(s * 17 + v * 6);
      const haut = 0.76 + D.h * bosses * lisse(-0.04, 0.05, v) * (1 - lisse(0.54, 0.68, v) * 0.75) * (1 - 0.7 * lisse(0.93, 1, Math.abs(s)));
      const w = Math.min(1, v / 0.62), t = Math.max(0, (v - 0.62) / 0.38), pli = Math.sin(s * 15 + f) * 0.6 + Math.sin(s * 26 + f * 1.7) * 0.4, ourlet = D.pend + 0.05 * Math.sin(s * 4 + f) + D.biais * s;
      p.x = s * 1.8 * (1 - 0.015 * t); p.y = haut * (1 - t) + ourlet * t; p.z = -1.37 + 1.36 * w + t * (0.05 + 0.045 * pli);
    } else { // au sol, sur les paniers : un drap plus rond qui traîne
      const q = v * 2 - 1, d = Math.min(1.42, Math.hypot(s, q)), k = 1 - lisse(0.5, 1.02, d);
      p.x = s * 1.42; p.z = q * 1.12; p.y = 0.06 + D.h * k * (0.8 + 0.2 * Math.sin(s * 6 + f) * Math.sin(q * 5 + f)) + 0.035 * (1 - k) * (1 + Math.sin(Math.atan2(q, s) * 9 + f));
    }
  }
  const indice = (o, a, b) => (o + Math.min(NV, Math.max(0, b)) * (NU + 1) + Math.min(NU, Math.max(0, a))) * 3;
  function poser(D) {
    const sa = Math.sin(D.a), ca = Math.cos(D.a), k = D.k, o = D.i * PAR;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const v = j / NV, q = indice(o, i, j), av = Math.min(v, k); point(D, i / NU, av);
      // Ce qui n'est pas encore déroulé voyage en rouleau au bord de l'étoffe ; le drap retombe avec un peu d'air dessous
      const reste = Math.max(0, v - k), tour = reste * 22, air = Math.sin(Math.PI * k) * 0.22 * Math.sin(Math.PI * Math.min(1, av / Math.max(k, 0.05)));
      const y = p.y + air + (reste > 0 ? 0.07 + 0.07 * Math.sin(tour) : 0), z = p.z + (reste > 0 ? 0.07 * Math.cos(tour) : 0);
      pos[q] = D.x + p.x * ca + z * sa; pos[q + 1] = k <= 0 ? SOL - 5 : SOL + y; pos[q + 2] = D.z - p.x * sa + z * ca;
    }
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const a = indice(o, i + 1, j), b = indice(o, i - 1, j), c = indice(o, i, j + 1), d = indice(o, i, j - 1), q = indice(o, i, j);
      const ux = pos[a] - pos[b], uy = pos[a + 1] - pos[b + 1], uz = pos[a + 2] - pos[b + 2], vx = pos[c] - pos[d], vy = pos[c + 1] - pos[d + 1], vz = pos[c + 2] - pos[d + 2];
      const x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = Math.hypot(x, y, z) || 1; nor[q] = x / l; nor[q + 1] = y / l; nor[q + 2] = z / l;
    }
  }
  for (const D of draps) poser(D);
  let sale = false;
  return {
    maillage: m, draps,
    /** Couvre ou découvre l'étal i ; `net` : tout de suite, quand personne ne regarde. */
    couvrir(i, oui, net = false) { const D = draps[i]; if (!D) return; D.vers = oui ? 1 : 0; if (net && D.k !== D.vers) { D.k = D.vers; poser(D); sale = true; } },
    maj(dt) {
      let vu = false;
      for (let i = 0; i < draps.length; i++) {
        const D = draps[i]; if (D.k !== D.vers) { D.k = D.vers > D.k ? Math.min(1, D.k + dt / 1.5) : Math.max(0, D.k - dt / 1.2); poser(D); sale = true; }
        if (D.k > 0) vu = true;
      }
      if (m.visible !== vu) m.visible = vu;
      if (sale) { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; sale = false; }
    },
    liberer() { m.removeFromParent(); g.dispose(); m.material.dispose(); },
  };
}

/** Petites nattes déroulées devant l'étal par ceux qui prient sur place. [P] `lieux` : { x, z }, la tête vers +Z. */
export function creerNattes(lieux) {
  const g = new THREE.PlaneGeometry(0.74, 1.5, 6, 14).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(0xa28a5c), b = new THREE.Color(0x6a5138);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), m = Math.abs(x) > 0.3 || Math.abs(z) > 0.6 ? b : a; c[i * 3] = m.r; c[i * 3 + 1] = m.g; c[i * 3 + 2] = m.b; p.setY(i, 0.012 + 0.006 * Math.sin(x * 9 + z * 5) + (Math.abs(z) > 0.7 ? 0.012 : 0)); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { matiere: MATIERES.tapis, simple: true }), Math.max(1, lieux.length)); m.name = 'nattes'; m.receiveShadow = true; m.frustumCulled = false; m.visible = false;
  const N = lieux.map((l, i) => ({ l, k: 0, vers: 0, a: Math.sin(i * 7.3) * 0.06 })), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), e = new THREE.Vector3();
  return {
    maillage: m, poser(l, oui) { for (const n of N) if (n.l === l) n.vers = oui ? 1 : 0; },
    maj(dt) {
      let vu = false, sale = false;
      for (let i = 0; i < N.length; i++) { const n = N[i]; if (n.k !== n.vers) { n.k = n.vers > n.k ? Math.min(1, n.k + dt / 0.9) : Math.max(0, n.k - dt / 0.9); sale = true; } if (n.k > 0) vu = true; }
      if (vu && !m.visible) sale = true; m.visible = vu; if (!sale) return;
      for (let i = 0; i < N.length; i++) { const n = N[i]; m.setMatrixAt(i, M.compose(o.set(n.l.x, SOL + 0.03, n.l.z - 0.28 + 0.75 * n.k), q.setFromAxisAngle(Y, n.a), e.set(n.k > 0 ? 1 : 0, 1, Math.max(0.001, n.k)))); }
      m.instanceMatrix.needsUpdate = true;
    },
    liberer() { m.removeFromParent(); g.dispose(); m.material.dispose(); m.dispose(); },
  };
}
