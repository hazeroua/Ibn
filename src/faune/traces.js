/**
 * Ce que les bêtes laissent : empreintes, crottes, plumes, terriers, os blanchis. On les lit avant de voir la bête.
 *   marquer(type, x, z, angle, h)   une empreinte fraîche ('fendu' | 'griffe' | 'patte' | 'lion')
 * Les restes du passé sont semés par case, toujours les mêmes, et naissent hors de portée de l'œil.
 */
import * as THREE from 'three';
import { creerHasard, hacher } from '../coeur/hasard.js';

const TYPES = { fendu: 0, griffe: 1, patte: 2, lion: 3 }, MAX = 420, DUREE = 260, CASE = 26, VUE = 30;

/** Quatre empreintes dessinées : sabot fendu, patte griffue, doigts d'oiseau, grosse patte ronde. */
function dessin() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.filter = 'blur(1.6px)';
  const o = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 5, 108); g.quadraticCurveTo(64 + s * 40, 98, 64 + s * 30, 58); g.quadraticCurveTo(64 + s * 22, 22, 64 + s * 9, 18); g.quadraticCurveTo(64 + s * 6, 60, 64 + s * 5, 108); g.fill(); }
  const patte = (x, k, griffes) => { o(x, 84, 25 * k, 20 * k); for (const [a, b, r] of [[-30, 56, -0.35], [-12, 34, -0.1], [12, 34, 0.1], [30, 56, 0.35]]) { o(x + a * k, 84 + (b - 84) * k, 9 * k, 13 * k, r); if (griffes) { g.beginPath(); g.moveTo(x + a * k - 3, b - 12); g.lineTo(x + a * k * 1.1, b - 24); g.lineTo(x + a * k + 3, b - 12); g.fill(); } } };
  patte(192, 1, true); patte(448, 1.2, false);
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 7; for (const [x, y] of [[-34, 24], [0, 8], [34, 24], [0, 116]]) { g.beginPath(); g.moveTo(320, 82); g.lineTo(320 + x, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.anisotropy = 4; return t;
}
function formes() {
  const tas = (n, r, coul) => { const l = [], a = creerHasard(5); for (let i = 0; i < n; i++) { const b = new THREE.SphereGeometry(r * (0.8 + 0.4 * a()), 6, 5); b.scale(1, 0.75, 1.25); b.translate((a() - 0.5) * r * 7, r * 0.55, (a() - 0.5) * r * 7); l.push([b, coul]); } return l; };
  const os = (x, z, a, l, r) => { const b = new THREE.CapsuleGeometry(r, l, 3, 6).rotateX(Math.PI / 2).rotateY(a); b.translate(x, r * 1.1, z); return [b, '#cfc6b0']; };
  const crane = () => { const a = new THREE.SphereGeometry(0.06, 9, 7); a.scale(0.85, 0.8, 1.1); a.translate(0, 0.05, 0); const b = new THREE.ConeGeometry(0.04, 0.15, 7).rotateX(Math.PI / 2); b.translate(0, 0.035, 0.1); const l = [[a, '#d3cab4'], [b, '#cbc1a9']]; for (const s of [1, -1]) { const c = new THREE.ConeGeometry(0.014, 0.19, 5).rotateZ(-s * 1.0).rotateX(-0.5); c.translate(s * 0.1, 0.12, -0.03); l.push([c, '#6b5d4a']); const o = new THREE.SphereGeometry(0.016, 5, 4); o.translate(s * 0.044, 0.062, 0.045); l.push([o, '#2a231c']); } return l; };
  const plume = () => { const g = new THREE.PlaneGeometry(0.05, 0.24, 2, 6).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / 0.12, x = p.getX(i); p.setX(i, x * Math.max(0.05, 1 - Math.abs(z) ** 2.6) + 0.02 * z * z); p.setY(i, 0.012 + 0.03 * z * z + Math.abs(x) * 0.2); } g.computeVertexNormals(); return [[g, '#a9a49a']]; };
  const terrier = () => { const l = [], a = new THREE.CircleGeometry(0.17, 12).rotateX(-0.85); a.translate(0, 0.1, 0.02); l.push([a, '#0e0a07']); const h = creerHasard(3); for (let i = 0; i < 13; i++) { const u = (i / 13) * 6.283, b = new THREE.SphereGeometry(0.06 + 0.035 * h(), 6, 4); b.scale(1.3, 0.65, 1.1); b.translate(Math.cos(u) * 0.21, 0.09 + Math.sin(u) * 0.11 + (Math.sin(u) < 0 ? -0.03 : 0), 0.03 - Math.sin(u) * 0.13); l.push([b, i % 2 ? '#9b7d56' : '#8a6d49']); } for (let i = 0; i < 9; i++) { const b = new THREE.SphereGeometry(0.09 + 0.05 * h(), 6, 4); b.scale(1.5, 0.28, 1.3); b.translate((h() - 0.5) * 0.4, 0.0, 0.22 + h() * 0.32); l.push([b, '#a5875f']); } return l; };
  return { crottes: tas(13, 0.011, '#2c2119'), bouse: tas(7, 0.03, '#3a2c1c'), os: [os(0, 0, 0.4, 0.26, 0.014), os(0.2, 0.16, 1.5, 0.2, 0.012), os(-0.2, 0.12, -0.5, 0.15, 0.011), ...[0, 1, 2, 4, 5].map((i) => { const g = new THREE.TorusGeometry(0.085 - Math.abs(i - 2.5) * 0.009, 0.0055, 5, 9, 2.1 + 0.5 * Math.sin(i * 5)); g.rotateZ(0.35 + 0.2 * Math.sin(i * 3)); g.rotateY(0.18 * Math.sin(i * 7)); g.translate(-0.05, -0.02, -0.32 + i * 0.062); return [g, '#c4b89c']; }), os(-0.05, -0.18, 0.05, 0.36, 0.013)], crane: crane(), plume: plume(), terrier: terrier() };
}
function fondre(liste) {
  const p = [], n = [], c = [], k = new THREE.Color(); for (const [g0, coul] of liste) { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); k.set(coul); for (let i = 0; i < g.attributes.position.count; i++) { p.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)); n.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); c.push(k.r, k.g, k.b); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return G;
}
/** Chance de trouver chaque reste dans une case de 26 m, selon le milieu. */
const SEMIS = {
  steppe: { crottes: 0.16, os: 0.025, crane: 0.012, plume: 0.05, terrier: 0.035 }, olivier: { crottes: 0.12, plume: 0.09, terrier: 0.04, bouse: 0.06 }, montagne: { crottes: 0.2, os: 0.03, crane: 0.02, plume: 0.04 },
  dune: { crottes: 0.05, os: 0.03, crane: 0.015, terrier: 0.05 }, cote: { plume: 0.14 }, sebkha: { plume: 0.16, os: 0.02 },
};

export function creerTraces(ctx) {
  const { terrain, scene } = ctx, g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), vie = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2).fill(-1e5), 2).setUsage(THREE.DynamicDrawUsage), uT = { value: 0 }; g.setAttribute('aVie', vie);
  const mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, alphaMap: null, map: dessin(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }); mat.name = 'traces';
  mat.onBeforeCompile = (s) => {
    s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aVie; varying float vAge; varying vec2 vCase; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAge = (uT - aVie.x) / ' + DUREE.toFixed(1) + '; vCase = vec2((uv.x + aVie.y) * 0.25, uv.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAge; varying vec2 vCase;').replace('#include <map_fragment>', 'float e_ = texture2D(map, vCase).a, b_ = texture2D(map, vCase + vec2(0.004, 0.03)).a; float f_ = smoothstep(0.0, 0.004, vAge) * (1.0 - smoothstep(0.4, 1.0, vAge)); diffuseColor = vec4(mix(vec3(0.05, 0.034, 0.02), vec3(0.55, 0.43, 0.28), clamp(b_ - e_, 0.0, 1.0)), (0.5 * e_ + 0.3 * max(0.0, b_ - e_)) * f_); if (diffuseColor.a < 0.01) discard;');
  };
  mat.customProgramCacheKey = () => 'faune-traces';
  const im = new THREE.InstancedMesh(g, mat, MAX); im.count = 0; im.frustumCulled = false; im.renderOrder = 4; im.name = 'traces'; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.receiveShadow = true; scene.add(im);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let k = 0, cote = 1, tick = 0;
  function poser(x, z, a) { terrain.normale(x, z, N); P.set(x, terrain.hauteur(x, z) + 0.004, z); return q.setFromUnitVectors(Y, N).multiply(q2.setFromAxisAngle(Y, a)); }
  function marquer(type, x, z, angle, h) {
    const f = terrain.molle?.(x, z) ?? 0.4; if (f < 0.12) return; cote = -cote; const l = type === 'lion' ? 0.14 : type === 'patte' ? 0.028 + h * 0.07 : 0.018 + h * 0.055, e = h * 0.09 * cote, X = x + Math.cos(angle) * e, Z = z - Math.sin(angle) * e, i = k; k = (k + 1) % MAX;
    im.setMatrixAt(i, m.compose(P, poser(X, Z, angle + Math.PI + 0.06 * cote), S.set(l, 1, l * 1.25))); vie.array[i * 2] = uT.value; vie.array[i * 2 + 1] = TYPES[type] ?? 1; im.count = Math.max(im.count, i + 1); im.instanceMatrix.addUpdateRange(i * 16, 16); vie.addUpdateRange(i * 2, 2); im.instanceMatrix.needsUpdate = vie.needsUpdate = true;
  }
  // ——— Restes semés ———
  const restes = {}, matR = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); matR.name = 'restes';
  for (const [nom, l] of Object.entries(formes())) { const o = new THREE.InstancedMesh(fondre(l), matR, 26); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.castShadow = nom === 'crane' || nom === 'terrier'; o.name = 'reste:' + nom; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o); restes[nom] = o; }
  const noms = Object.keys(restes); let fx = 1e9, fz = 1e9;
  function semer(cx, cz) {
    fx = cx; fz = cz; for (const n of noms) restes[n].count = 0; const R = Math.ceil(VUE / CASE) + 1, ci = Math.floor(cx / CASE), cj = Math.floor(cz / CASE);
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) {
      const r = creerHasard(hacher(i, j, 9001)), x = (i + r()) * CASE, z = (j + r()) * CASE, T = SEMIS[terrain.biome(x, z)]; if (!T || (terrain.niveauEau(x, z) ?? -1) > terrain.hauteur(x, z) - 0.1) continue;
      for (let n = 0; n < noms.length; n++) { const X = x + r() * 5, Z = z + r() * 5, p = r(), a = r() * 6.283, t = 0.85 + 0.4 * r(), o = restes[noms[n]]; if (p > (T[noms[n]] ?? 0) || o.count >= 26 || terrain.distancePiste(X, Z) < 0.3) continue; o.setMatrixAt(o.count++, m.compose(P, poser(X, Z, a), S.set(t, t, t))); }
    }
    for (const n of noms) restes[n].instanceMatrix.needsUpdate = true;
  }
  return { marquer, objet: im, restes, maj() { uT.value = ctx.temps.ecoule; if (++tick % 12 === 0) { const c = ctx.camera.position; if (Math.hypot(c.x - fx, c.z - fz) > 10) semer(c.x, c.z); } } };
}
