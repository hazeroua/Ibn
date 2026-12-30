/**
 * Ce que le vent remue : étendards, haillons, linge, fumées et poussière. Tout suit `uVent` (coeur/brume.js), donc la météo :
 * par calme plat une étoffe pend, sous le sirocco elle claque. Rien n'est calculé par image en dehors de la carte graphique.
 *
 *   creerEtoffes([{ x, y, z, sorte: 'drapeau' | 'linge', l, h, couleur, raie?, dechire?, a? }], { nom })   → Mesh (un seul appel)
 *       drapeau : (x, y, z) est le haut de la hampe, il tourne avec le vent · linge : le milieu du fil, `a` son orientation
 *   creerFumees([{ x, y, z, force }], { couleur, opacite, bouffees, monte, file, taille })                → Mesh (un seul appel)
 *       monte : hauteur gagnée (m) · file : distance où le vent la couche (m), pour une force de 1
 */
import * as THREE from 'three';
import { uClarte, uVent } from '../../coeur/brume.js';
import { creerHasard, fbm } from '../../coeur/hasard.js';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { ton } from '../damas/mailleur.js';

/** aEt : distance au bord tenu (m), hauteur sous le fil (m), tirage, tenue (0 drapeau, 1 linge) · aNo : normale du fil. */
const GLSL = /* glsl */`
attribute vec4 aEt; attribute vec2 aNo;
void auVent(inout vec3 p, out vec3 n) {
  float t = uVent.z, f = uVent.w, g = 0.62 + 0.38 * sin(t * 0.9 + aEt.z + dot(p.xz, uVent.xy) * 0.05) + 0.16 * sin(t * 2.3 + aEt.z * 2.0), F = f * g;
  if (aEt.w < 0.5) {
    vec2 d = uVent.xy, q = vec2(-d.y, d.x); float s = smoothstep(0.05, 1.15, F), c = mix(0.24, 0.985, s), b = mix(0.95, 0.10, s), w = 3.4, o = aEt.x * w - t * (3.6 + 2.6 * f) + aEt.z + aEt.y * 0.9, A = (0.05 + 0.11 * s) * smoothstep(0.0, 0.7, aEt.x), e = sin(o) * A + sin(o * 1.9 + aEt.y * 2.0) * A * 0.35;
    p += vec3(d.x * aEt.x * c + q.x * e, -aEt.y - aEt.x * b, d.y * aEt.x * c + q.y * e); float k = cos(o) * A * w; n = normalize(vec3(q.x - d.x * k, 0.12 * k, q.y - d.y * k));
  } else {
    float v = aEt.y, m = clamp(F * dot(uVent.xy, aNo) * 0.55, -1.0, 1.0) + 0.05 * sin(t * 1.7 + aEt.z), a = m * (0.75 + 0.25 * v), pli = 0.045 * v * sin(aEt.x * 8.0 + aEt.z * 3.0 - t * 2.4 * m); vec3 N = vec3(aNo.x, 0.0, aNo.y);
    p += N * (v * sin(a) + pli) - vec3(0.0, v * cos(a), 0.0); n = normalize(N * cos(a) + vec3(0.0, sin(a), 0.0) + vec3(aNo.y, 0.0, -aNo.x) * cos(aEt.x * 8.0 + aEt.z * 3.0) * 0.36 * v);
  }
}`;
let etoffe = null, ombre = null;
function matiereEtoffe() {
  if (etoffe) return etoffe;
  etoffe = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }), { matiere: MATIERES.laine, uv: true });
  const avant = etoffe.onBeforeCompile, cle = etoffe.customProgramCacheKey();
  etoffe.onBeforeCompile = function (s, r) {
    avant.call(this, s, r); s.uniforms.uVent = uVent.uVent; if (!/uniform vec4 uVent/.test(s.vertexShader)) s.vertexShader = 'uniform vec4 uVent;\n' + s.vertexShader;
    s.vertexShader = s.vertexShader.replace('void main() {', GLSL + '\nvoid main() {').replace('#include <begin_vertex>', 'vec3 transformed = position; { vec3 nV; auVent(transformed, nV); vNormal = normalize(normalMatrix * nV); }');
  };
  etoffe.customProgramCacheKey = () => 'etoffe-au-vent|' + cle; etoffe.name = 'étoffe au vent'; etoffe.userData.partage = true;
  ombre = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  ombre.onBeforeCompile = (s) => { s.uniforms.uVent = uVent.uVent; s.vertexShader = 'uniform vec4 uVent;\n' + s.vertexShader.replace('void main() {', GLSL + '\nvoid main() {').replace('#include <begin_vertex>', 'vec3 transformed = position, nV; auVent(transformed, nV);'); };
  ombre.customProgramCacheKey = () => 'ombre-etoffe-au-vent';
  return etoffe;
}

export function creerEtoffes(liste, { nom = 'étoffes au vent', graine = 9, ombres = true } = {}) {
  const r = creerHasard(graine), p = [], n = [], c = [], uv = [], et = [], no = [], idx = [];
  for (const E of liste) {
    const { l = 1.5, h = 1, couleur = 0x8a7a5a, raie = null, dechire = 0, sorte = 'drapeau', a = 0 } = E, linge = sorte === 'linge', nu = linge ? 6 : 12, nv = linge ? 6 : 5, o = p.length / 3, g = r() * 50, f = r() * 6.28, nx = Math.sin(a), nz = Math.cos(a), garde = new Uint8Array((nu + 1) * (nv + 1));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, ronge = dechire * (0.55 + 0.6 * fbm(v * 5 + g, 2, 2)); // le bord libre est effiloché, plus ou moins loin selon la bande
      const U = linge ? (u - 0.5) * l : Math.min(u, 1 - ronge * 0.6) * l, creux = linge ? 0.12 * Math.sin(Math.PI * (0.5 + (u - 0.5) * 0.6)) * 0 : 0, V = v * h * (linge ? 1 + 0.06 * Math.sin(u * 9 + g) : 1 - 0.18 * u);
      garde[j * (nu + 1) + i] = dechire && u > 0.35 && fbm(u * 6 + g, v * 7, 2) > 0.42 - dechire * 0.3 ? 0 : 1; // trous
      if (linge) p.push(E.x + nz * U, E.y - creux, E.z - nx * U); else p.push(E.x, E.y, E.z);
      const pale = 0.72 + 0.34 * fbm(u * 3 + g, v * 3, 3) + (v > 0.9 ? -0.1 : 0), q = ton(raie && (Math.abs(v - 0.2) < 0.09 || Math.abs(v - 0.8) < 0.09) ? raie : couleur, pale); c.push(q[0], q[1], q[2]);
      n.push(nx, 0, nz); uv.push(u * l, V); et.push(linge ? U : U, V, f, linge ? 1 : 0); no.push(nx, nz);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, A = o + k, B = A + 1, C = A + nu + 1; if (!garde[k] && !garde[k + 1]) continue; idx.push(A, C, B, B, C, C + 1); }
  }
  const G = new THREE.BufferGeometry(); for (const [k, t, w] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['uv', uv, 2], ['aEt', et, 4], ['aNo', no, 2]]) G.setAttribute(k, new THREE.BufferAttribute(new Float32Array(t), w)); G.setIndex(idx);
  G.computeBoundingSphere(); G.boundingSphere.radius += 4; const m = new THREE.Mesh(G, matiereEtoffe()); m.customDepthMaterial = ombre; m.castShadow = ombres; m.receiveShadow = true; m.name = nom; return m;
}

/** Bouffées en plans tournés vers l'œil, au bord fondu. Une fumée de foyer monte peu et file loin : c'est elle qu'on voit d'abord. */
export function creerFumees(sources, { couleur = 0xaab6c4, opacite = 0.3, bouffees = 12, monte = 5, file = 13, taille = 1, vitesse = 0.05, clarte = 1, nom = 'fumées couchées' } = {}) {
  const geo = new THREE.PlaneGeometry(2, 2), N = sources.length * bouffees, dep = new Float32Array(N * 4), pha = new Float32Array(N * 2), r = creerHasard(41);
  sources.forEach((s, i) => { for (let j = 0; j < bouffees; j++) { const k = i * bouffees + j; dep.set([s.x, s.y, s.z, s.force ?? 1], k * 4); pha.set([(j + r() * 0.6) / bouffees + i * 0.37, r() * 6.28], k * 2); } });
  geo.setAttribute('depart', new THREE.InstancedBufferAttribute(dep, 4)); geo.setAttribute('phase', new THREE.InstancedBufferAttribute(pha, 2));
  const mat = new THREE.MeshLambertMaterial({ color: couleur, transparent: true, opacity: opacite, depthWrite: false, side: THREE.DoubleSide }), f = (x) => x.toFixed(3); mat.color.multiplyScalar(clarte); // la lumière traverse la fumée : elle rend plus qu'un mur, sans jamais briller la nuit
  mat.onBeforeCompile = (s) => {
    s.uniforms.uVent = uVent.uVent; s.uniforms.uSoir = uClarte.uClEchelle; // w : 0 le jour, 1 la nuit
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 depart; attribute vec2 phase; uniform vec4 uVent; varying vec3 vBf;')
      .replace('#include <begin_vertex>', /* glsl */`
      float vv = fract(uVent.z * ${f(vitesse)} + phase.x), ff = clamp(uVent.w, 0.15, 2.4), T = depart.w * ${f(taille)}, aa = phase.y + vv * 2.0;
      vec3 centre = depart.xyz + vec3(uVent.x, 0.0, uVent.y) * pow(vv, 1.35) * ${f(file)} * depart.w * (0.35 + 0.65 * ff) + vec3(sin(aa) * 0.3, (1.0 - exp(-vv * 3.2)) * ${f(monte)} * depart.w / (0.55 + 0.45 * ff), cos(aa) * 0.3) * mix(1.0, depart.w, 0.5);
      vec3 droite = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), haut = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      float R = (0.10 + 1.25 * pow(vv, 0.8)) * T; vec3 transformed = centre + (droite * position.x * (1.0 + 0.5 * vv) + haut * position.y * 0.8) * R;
      vBf = vec3(position.xy, vv + 7.0 * floor(phase.y * 3.0)); vNormal = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBf; uniform vec4 uSoir;')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { float u = fract(vBf.z), g = floor(vBf.z), d = length(vBf.xy); vec2 q = vBf.xy * 1.7 + g; float b = sin(q.x * 2.3 + sin(q.y * 1.9 + u * 3.0)) * sin(q.y * 2.7 + sin(q.x * 1.3 - u * 2.0));
        diffuseColor.a *= smoothstep(1.0, 0.15, d + 0.28 * b) * smoothstep(0.0, 0.07, u) * pow(1.0 - u, 1.25); if (diffuseColor.a < 0.004) discard; diffuseColor.rgb *= 1.0 - 0.75 * clamp(uSoir.w, 0.0, 1.0); }`);
  };
  mat.customProgramCacheKey = () => `fumee-couchee|${vitesse}|${taille}|${file}|${monte}`;
  const m = new THREE.InstancedMesh(geo, mat, N), id = new THREE.Matrix4(); for (let i = 0; i < N; i++) m.setMatrixAt(i, id); m.frustumCulled = false; m.renderOrder = 3; m.name = nom; return m;
}
