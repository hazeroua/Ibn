// Bêtes des rues et des champs : chien (de berger ou errant), cigogne, et les toutes petites : lézard, sauterelle.
import * as THREE from 'three';
import { lireDetail, munirDetail, niveau, nuance, virer } from './corps/batisseur.js';
import { modelerBete } from './corps/betes_corps.js';
import { animerQuadrupede } from './corps/quadrupede.js';
import { adoucir, hasard, onduler } from './corps/maths.js';
import { POIL_CHIEN } from './corps/toison.js';
import { aile, animer, plan, plumer } from './corps/oiseaux.js';

const cache = new Map();
const garder = (cle, fn) => (n) => { const k = cle + '/' + n; if (!cache.has(k)) cache.set(k, fn(n)); return cache.get(k); };

// ——— Chien : sec, haut sur pattes, poil ras, queue en faucille ———
const CANIN = {
  hanche: [0, 0.5, -0.25], epaule: [0, 0.49, 0.2], dos: [0.51, 0], cou: [[0.545, 0.28], [0.59, 0.35]], tete: [0.63, 0.4], machoire: [0.595, 0.46], oreille: [0.044, 0.682, 0.392], oeil: [0, 0.65, 0.47],
  queue: [[0.55, -0.35], [0.5, -0.46], [0.5, -0.56]], couche: 0.17,
  ant: { x: 0.075, y: [0.38, 0.21, 0.07, 0.03], z: [0.17, 0.19, 0.18, 0.2] }, post: { x: 0.08, y: [0.45, 0.32, 0.2, 0.065, 0.03], z: [-0.25, -0.16, -0.32, -0.29, -0.265] },
};
const ROBES = ['#9a7a50', '#6e5a44', '#b7a88a', '#3a302a', '#8a6242'];
export function creerChien(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || ROBES[Math.abs(Math.floor(graine)) % ROBES.length], r = hasard(graine * 2.3), clair = nuance(robe, '#e8dcc4', 0.5), sombre = nuance(robe, '#1d1512', 0.45);
  const g = garder('chien' + robe, (d) => modelerBete({
    mesures: CANIN, fondu: 0.045, poils: POIL_CHIEN, ras: true, cotes: 5, couleurs: { robe, ventre: clair, dos: sombre, bas: clair, sabot: clair, nez: '#1c1614', oeil: '#2a1a0e', oreille: '#7a5a48' },
    masque: (l, a, k) => { virer(k, sombre, 0.35 * adoucir(0.35, 0.75, l)); },
    // Chien de rue : poitrail profond, taille creuse
    corps: [[-0.36, 0.5, 0.028, 0.035, 0.04], [-0.32, 0.495, 0.066, 0.07, 0.08], [-0.2, 0.5, 0.07, 0.072, 0.06], [-0.06, 0.503, 0.07, 0.07, 0.072], [0.08, 0.495, 0.087, 0.082, 0.14], [0.2, 0.49, 0.086, 0.092, 0.152], [0.29, 0.5, 0.058, 0.078, 0.1], [0.33, 0.505, 0.03, 0.035, 0.04]],
    cou: [[0.515, 0.2, 0.078, 0.092, 0.092, 0.85, 'poitrail'], [0.56, 0.285, 0.066, 0.074, 0.076, 0.85, ['poitrail', 0.4, 'cou1', 0.6]], [0.605, 0.35, 0.058, 0.062, 0.064, 0.75, 'cou2'], [0.64, 0.39, 0.05, 0.05, 0.052, 0.6, ['cou2', 0.4, 'tete', 0.6]]],
    nuque: [0.655, 0.355], incl: -1.34, tete: [[0, 0.036, 0.034, 0.036], [0.04, 0.06, 0.048, 0.054], [0.08, 0.062, 0.045, 0.056], [0.112, 0.045, 0.026, 0.05], [0.15, 0.034, 0.021, 0.042], [0.19, 0.031, 0.02, 0.034], [0.21, 0.018, 0.013, 0.018]],
    oeil: [0.1, 0.022, 0.038, 0.0095], oreille: [0.034, -0.062, 0.012, 0.034],
    ant: [[0.52, 0.18, 0.04, 0.07, 0.07, 0], [0.4, 0.175, 0.038, 0.052, 0.052, 0.6], [0.3, 0.18, 0.025, 0.03, 0.03, 1], [0.21, 0.19, 0.02, 0.023, 0.023, 1.5], [0.12, 0.185, 0.016, 0.018, 0.018, 2, 'bas'], [0.07, 0.18, 0.02, 0.022, 0.021, 2.5, 'bas'], [0.032, 0.195, 0.02, 0.028, 0.021, 3.4, 'sabot'], [0.013, 0.208, 0.023, 0.04, 0.024, 3.8, 'sabot'], [0, 0.208, 0.021, 0.037, 0.022, 4, 'sabot']],
    post: [[0.53, -0.25, 0.045, 0.08, 0.085, 0], [0.43, -0.24, 0.048, 0.075, 0.075, 0.6], [0.33, -0.185, 0.034, 0.045, 0.05, 1.5], [0.25, -0.26, 0.021, 0.026, 0.03, 2], [0.2, -0.318, 0.017, 0.02, 0.026, 2.5, 'bas'], [0.12, -0.3, 0.015, 0.017, 0.018, 3, 'bas'], [0.065, -0.29, 0.02, 0.022, 0.021, 3.5, 'bas'], [0.032, -0.273, 0.019, 0.028, 0.021, 4.4, 'sabot'], [0.013, -0.258, 0.022, 0.039, 0.024, 4.8, 'sabot'], [0, -0.258, 0.02, 0.036, 0.022, 5, 'sabot']],
    queue: [[0.54, -0.33, 0.026, 'bassin'], [0.53, -0.4, 0.022, 'queue1'], [0.5, -0.47, 0.02, ['queue1', 0.4, 'queue2', 0.6]], [0.49, -0.53, 0.019, 'queue2'], [0.5, -0.6, 0.015, 'queue3'], [0.52, -0.65, 0.004, 'queue3']],
    plus(b, k) { b.boule(k.surTete(0.209, 0.008), 0.013, 0.012, 0.011, '#14100e', 'tete', niveau(d, 4, 6, 10), niveau(d, 3, 4, 7)); },
  }, d));
  const bete = animerQuadrupede(g(lireDetail(options)), CANIN, { foulees: [[0, 0.45], [1.2, 0.8], [2.4, 1.15], [4.5, 1.8], [9, 3.2]], transitions: [1.6, 3.8, 6.5], portee: 1.05, broute: [0.95, 0.5, -0.5], port: [-0.18, 0, 0.1], nod: 0.7, repos: false, plein: 0.35, queue: 0.5, echelle: options.taille || 0.92 + r() * 0.2 }, { rayon: 0.9, graine });
  // La queue dit l'humeur : haute et battante quand il est content, basse sinon.
  bete.content = options.content ?? 1;
  bete.criniere = (os, t, v) => { const h = bete.content; os.queue1.rotation.x += 0.75 * h; os.queue2.rotation.x += 0.7 * h; os.queue3.rotation.x += 0.5 * h; const b = h * (v < 0.3 ? 0.5 : 0.2) * Math.sin(t * 13) * (0.6 + 0.4 * onduler(t * 0.6, 2)); os.queue1.rotation.y += b; os.queue2.rotation.y += b * 0.7; };
  munirDetail(bete, g, lireDetail(options)); bete.groupe.name = 'chien'; bete.hauteur = 0.75; bete.detailProche = 6; bete.maj(0.0001, {});
  return bete;
}

// ——— Cigogne blanche : rémiges noires, bec et pattes rouge brique ———
const CIGOGNE = { hanche: [0.045, 0.56, -0.02], genou: [0.31, -0.045], pied: [0.02, 0], corps: [0.66, 0], cou: [[0.72, 0.16], [0.8, 0.24], [0.9, 0.25]], tete: [0.985, 0.25], aile: [0.09, 0.73, 0.09] };
const COTES = ['G', 'D'], AXE = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion(), REPOS = new THREE.Quaternion();
/** Aile ouverte : le plat tourné vers le ciel, la pointe vers le large. */
const ouvrir = (s) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -s * 1.42).multiply(new THREE.Quaternion().setFromAxisAngle(AXE, -s * 1.5));
const OUVERTE = { G: ouvrir(1), D: ouvrir(-1) };
export function creerCigogne(options = {}) {
  const graine = options.graine ?? 1, blanc = '#c9c2b2', noir = '#1c1a1c', brique = '#8a3f2c';
  const g = garder('cigogne', (d) => {
    const b = plumer(plan(CIGOGNE)), sub = niveau(d, 1, 1, 3);
    b.zone = 'corps';
    b.fuseau([[-0.29, 0.645, 0.01, 0.015], [-0.2, 0.655, 0.05, 0.05], [-0.07, 0.665, 0.1, 0.095], [0.06, 0.675, 0.108, 0.11], [0.15, 0.695, 0.075, 0.085], [0.21, 0.715, 0.035, 0.04]].map(([z, y, w, h]) => ({ c: [0, y, z], rx: w, av: h, ar: h })), { n: niveau(d, 6, 10, 20), sub, axe: 'z', couleur: blanc, os: 'corps', pli: 120, nuancer: (q, a, p, k) => virer(k, noir, 0.85 * adoucir(-0.19, -0.27, p[2])) });
    b.zone = 'cou';
    b.fuseau([[0.7, 0.13, 0.06, 'corps', 1.1], [0.745, 0.21, 0.042, 'cou0', 0.9], [0.81, 0.25, 0.033, ['cou0', 0.4, 'cou1', 0.6], 0.3], [0.88, 0.258, 0.029, 'cou1', 0], [0.94, 0.256, 0.026, 'cou2', 0], [0.985, 0.262, 0.027, ['cou2', 0.4, 'tete', 0.6], 0.4]].map(([y, z, w, os, incl]) => ({ c: [0, y, z], rx: w, av: w, incl, os })), { n: niveau(d, 5, 7, 14), sub, bas: false, couleur: blanc, pli: 130 });
    b.zone = 'tete'; b.boule([0, 1.0, 0.275], 0.034, 0.036, 0.048, blanc, 'tete', niveau(d, 6, 8, 14), niveau(d, 4, 5, 9)); b.zone = '';
    b.souder('corps', 'cou', 0.05); b.souder('cou', 'tete', 0.025);
    b.meche([[0, 1.0, 0.31, 0.017], [0, 0.992, 0.38, 0.0125], [0, 0.98, 0.46, 0.007], [0, 0.972, 0.51, 0.001]], { n: niveau(d, 4, 6, 10), sub: niveau(d, 1, 1, 2), couleur: brique, os: 'tete', bouts: true });
    for (const s of [1, -1]) {
      const c = s > 0 ? 'G' : 'D', x = s * 0.045;
      if (d) b.boule([s * 0.029, 1.005, 0.292], 0.005, 0.007, 0.007, '#120b0a', 'tete', niveau(d, 4, 5, 9), niveau(d, 3, 3, 6));
      aile(b, c, s, 0.1, 0.71, 0.14, 0.48, 0.17, [blanc, blanc, noir, noir], d);
      b.fuseau([{ c: [x, 0.62, -0.015], rx: 0.036, av: 0.048, os: 'corps', coul: blanc }, { c: [x, 0.55, -0.021], rx: 0.019, av: 0.024, os: 'cuisse' + c, coul: blanc }, { c: [x, 0.49, -0.028], rx: 0.0095, av: 0.01, os: 'cuisse' + c, coul: brique }, { c: [x, 0.33, -0.044], rx: 0.0085, av: 0.009, os: 'cuisse' + c, coul: brique }, { c: [x, 0.31, -0.046], rx: 0.0115, av: 0.012, os: ['cuisse' + c, 0.5, 'patte' + c, 0.5], coul: brique }, { c: [x, 0.28, -0.042], rx: 0.0085, av: 0.0085, os: 'patte' + c, coul: brique }, { c: [x, 0.02, 0], rx: 0.0075, av: 0.0075, os: 'patte' + c, coul: brique }], { n: niveau(d, 4, 5, 9), sub: niveau(d, 1, 1, 2), fondre: true, couleur: brique });
      for (const [dx, dz] of [[-0.035, 0.06], [0, 0.075], [0.035, 0.06], [0, -0.03]]) b.meche([[x, 0.014, 0, 0.0075], [x + dx * 0.6, 0.01, dz * 0.6, 0.006], [x + dx, 0.003, dz, 0.0015]], { n: niveau(d, 3, 4, 6), sub: 1, couleur: brique, os: 'pied' + c });
    }
    return b.geometrie();
  });
  const bete = animer(g(lireDetail(options)), CIGOGNE, { rayon: 0.9, hauteur: 1.05, foulee: 0.6, v0: 0.6, leve: 0.17, penche: 0.35, battement: 7, picoreSeul: true, unePatte: true }, graine, options.taille || 0.95 + hasard(graine)() * 0.12, (os, e) => {
    const p = e.picore, n = 0.08 * e.am * Math.sin(2 * e.a);
    os.cou0.rotation.x = 0.8 * p + n; os.cou1.rotation.x = 0.7 * p + n; os.cou2.rotation.x = 0.35 * p - n; os.tete.rotation.x = 0.25 * p + 0.1 * p * Math.sin(e.t * 8) - n; os.cou1.rotation.y = 0.35 * (1 - p) * (1 - e.envol) * onduler(e.t * 0.35, 8);
    // En vol : ailes ouvertes à l'horizontale, cou tendu, pattes en traîne
    const w = adoucir(0.05, 0.75, e.envol), bat = w * (0.12 + 0.42 * Math.sin(e.t * 7));
    os.cou0.rotation.x += 0.55 * w; os.cou1.rotation.x += 0.5 * w; os.tete.rotation.x -= 0.95 * w;
    for (const c of COTES) { const s = c === 'G' ? 1 : -1, a = os['aile' + c]; a.quaternion.slerpQuaternions(REPOS, OUVERTE[c], w).premultiply(Q.setFromAxisAngle(AXE, s * bat)); a.scale.set(1, 1 + 0.75 * w, 1 + 1.05 * w); if (w > 0) { os['cuisse' + c].rotation.x += (1.42 - os['cuisse' + c].rotation.x) * w; os['patte' + c].rotation.x *= 1 - w; } }
  });
  munirDetail(bete, g, lireDetail(options)); bete.groupe.name = 'cigogne'; bete.maj(0.0001, {});
  return bete;
}

/** Lézards ou sauterelles : quelques triangles chacun, un seul objet instancié. `membres[i]` : { x, y, z, angle, bond, visible }. */
export function creerMenues(nombre, espece) {
  const p = [], n = [], c = [], idx = [], V = new THREE.Vector3(), W = new THREE.Vector3(), lezard = espece === 'lezard', C = new THREE.Color();
  const tuyau = (pts, coul, m = 6) => { const b = p.length / 3; C.set(coul); pts.forEach(([x, y, z, r, k = 1]) => { for (let j = 0; j < m; j++) { const a = (j / m) * 6.2832; V.set(Math.sin(a) * r, Math.cos(a) * r * k, 0); p.push(x + V.x, y + V.y, z); W.copy(V).normalize(); n.push(W.x, W.y, 0); const l = 0.75 + 0.35 * Math.cos(a); c.push(C.r * l, C.g * l, C.b * l); } }); for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m; j++) { const a = b + i * m + j, d = b + i * m + ((j + 1) % m); idx.push(a, d, a + m, d, d + m, a + m); } };
  if (lezard) {
    tuyau([[0, 0.012, 0.075, 0.002], [0, 0.014, 0.06, 0.009], [0, 0.015, 0.042, 0.011, 0.8], [0, 0.013, 0.03, 0.008], [0, 0.013, 0.01, 0.012, 0.8], [0, 0.012, -0.025, 0.011, 0.8], [0.006, 0.01, -0.06, 0.006], [0.014, 0.007, -0.11, 0.003], [0.006, 0.006, -0.15, 0.0008]], 0x6e6448);
    for (const s of [-1, 1]) for (const [z, d] of [[0.02, 0.018], [-0.022, -0.016]]) tuyau([[s * 0.008, 0.011, z, 0.0035], [s * 0.022, 0.012, z + d * 0.4, 0.0028], [s * 0.03, 0.002, z + d, 0.002]], 0x5e543c, 4);
  } else {
    tuyau([[0, 0.014, 0.026, 0.002], [0, 0.015, 0.02, 0.006], [0, 0.014, 0.008, 0.006], [0, 0.013, -0.02, 0.0045], [0, 0.013, -0.034, 0.001]], 0x7c7a40);
    for (const s of [-1, 1]) { tuyau([[s * 0.005, 0.012, 0, 0.0026], [s * 0.011, 0.026, -0.016, 0.0018]], 0x6a6434, 4); tuyau([[s * 0.011, 0.026, -0.016, 0.0014], [s * 0.012, 0.001, -0.03, 0.0008]], 0x5a4a2a, 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
  const o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), nombre); o.name = espece; o.frustumCulled = false; o.count = 0; o.castShadow = false; o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const membres = Array.from({ length: nombre }, () => ({ x: 0, y: 0, z: 0, angle: 0, visible: false, t: 0, vx: 0, vy: 0, vz: 0, attente: 0 }));
  return {
    objet: o, membres,
    ecrire() {
      const T = o.instanceMatrix.array; let k = 0;
      for (let i = 0; i < membres.length; i++) { const m = membres[i]; if (!m.visible) continue; const s = Math.sin(m.angle), q = Math.cos(m.angle), j = 16 * k++; T[j] = q; T[j + 1] = 0; T[j + 2] = -s; T[j + 3] = 0; T[j + 4] = 0; T[j + 5] = 1; T[j + 6] = 0; T[j + 7] = 0; T[j + 8] = s; T[j + 9] = 0; T[j + 10] = q; T[j + 11] = 0; T[j + 12] = m.x; T[j + 13] = m.y; T[j + 14] = m.z; T[j + 15] = 1; }
      o.count = k; o.visible = k > 0; o.instanceMatrix.needsUpdate = true;
    },
  };
}
