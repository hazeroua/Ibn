// Le pelage de près : la peau est répétée en couches fines, percées de brins. Au-delà de dix mètres il n'en reste rien,
// et la longueur fond avec la distance dans le nuanceur : on ne le voit jamais apparaître.
import * as THREE from 'three';
import { MATIERES, nouvelleMatiere } from '../../personnages/corps/matiere.js';

const COUCHES = 11;
export const PORTEE_PELAGE = 11;
const PARS = /* glsl */`
attribute vec2 aPoil; varying vec3 vPoil; varying vec3 vPoilP; varying vec3 vPoilN;`;
const SOMMET = /* glsl */`#include <begin_vertex>
{
  float court_ = clamp(aPoil.y * 220.0, 1.6, 5.0), pres_ = 1.0 - smoothstep(court_, court_ * 2.0, -(modelViewMatrix * vec4(position, 1.0)).z); // un poil court se perd plus tôt
  vPoil = vec3(aPoil.x, aPoil.y * pres_, pres_); vPoilP = position; vPoilN = normal;
  float c_ = aPoil.x, l_ = aPoil.y * pres_;
  transformed += normalize(normal + vec3(0.0, -0.35, -0.9) * c_) * l_ * c_; // couché vers l'arrière
}`;
const FRAGMENT = /* glsl */`#include <alphatest_fragment>
{
  if (vPoil.y < 0.0004) discard;
  float maille = clamp(vPoil.y * 0.115, 0.0011, 0.0034); vec3 q = vPoilP / maille, i = floor(q), n = normalize(vPoilN);
  float mieux = 0.0, ton = 0.5;
  // Le brin le plus proche, mesuré le long de la peau : la case voisine compte aussi
  vec3 cote = sign(q - i - 0.5);
  for (int k = 0; k < 4; k++) {
    vec3 e = i + (k == 0 ? vec3(0.0) : k == 1 ? vec3(cote.x, 0.0, 0.0) : k == 2 ? vec3(0.0, cote.y, 0.0) : vec3(0.0, 0.0, cote.z));
    float h1 = hacher(e + 11.3), h2 = hacher(e + 47.1), h3 = hacher(e + 91.7);
    vec3 r = q - (e + 0.2 + 0.6 * vec3(h1, h2, h3)); r -= n * dot(r, n);
    float l = (0.45 + 0.55 * h3) * (1.0 - smoothstep(0.1, 0.85, length(r))); if (l > mieux) { mieux = l; ton = h2; }
  }
  float touffe = bruitNeige(vPoilP / (maille * 7.0));
  if (mieux * (0.7 + 0.6 * touffe) < vPoil.x * 0.92 + 0.03) discard;
  diffuseColor.rgb *= mix(0.42, 1.0, vPoil.x) * (0.86 + 0.28 * ton) * (0.88 + 0.24 * touffe);
}`;
const MATIERE_PELAGE = nouvelleMatiere({
  nom: 'pelage', simple: true,
  avant(s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + PARS).replace('#include <begin_vertex>', SOMMET);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPoil; varying vec3 vPoilP; varying vec3 vPoilN;').replace('#include <alphatest_fragment>', FRAGMENT);
  },
});

const cache = new WeakMap();
/** Répète la peau velue en couches. poil(x, y, z) : longueur du poil en mètres à cet endroit du corps au repos. */
function couches(g, poil) {
  if (cache.has(g)) return cache.get(g);
  const P = g.attributes.position, mat = g.attributes.aMat, n = P.count, ix = g.index.array, l = new Float32Array(n), garde = [];
  for (let i = 0; i < n; i++) l[i] = Math.round(mat.getX(i)) === MATIERES.poil ? Math.max(0, poil(P.getX(i), P.getY(i), P.getZ(i))) : 0;
  for (let i = 0; i < ix.length; i += 3) if (l[ix[i]] + l[ix[i + 1]] + l[ix[i + 2]] > 0.002) garde.push(ix[i], ix[i + 1], ix[i + 2]);
  const r = new THREE.BufferGeometry();
  for (const nom of Object.keys(g.attributes)) {
    const a = g.attributes[nom], s = new a.array.constructor(a.array.length * COUCHES);
    for (let k = 0; k < COUCHES; k++) s.set(a.array, k * a.array.length);
    r.setAttribute(nom, new THREE.BufferAttribute(s, a.itemSize, a.normalized));
  }
  const p = new Float32Array(n * COUCHES * 2), idx = new Uint32Array(garde.length * COUCHES);
  for (let k = 0; k < COUCHES; k++) {
    const c = (k + 1) / COUCHES;
    for (let i = 0; i < n; i++) { p[2 * (k * n + i)] = c; p[2 * (k * n + i) + 1] = l[i]; }
    for (let i = 0; i < garde.length; i++) idx[k * garde.length + i] = garde[i] + k * n;
  }
  r.setAttribute('aPoil', new THREE.BufferAttribute(p, 2)); r.setIndex(new THREE.BufferAttribute(idx, 1)); r.userData.triangles = idx.length / 3;
  cache.set(g, r); return r;
}

/** Ajoute `bete.pelage(oui)` : la maille du pelage n'existe qu'au premier besoin, et partage le squelette. */
export function vetirPelage(bete, poil, geometrie) {
  let m = null;
  bete.pelage = (oui) => {
    if (oui && !m) {
      m = new THREE.SkinnedMesh(couches(geometrie(), poil), MATIERE_PELAGE); m.bind(bete.maille.skeleton, bete.maille.bindMatrix);
      m.boundingSphere = bete.maille.boundingSphere; m.boundingBox = bete.maille.boundingBox; m.scale.copy(bete.maille.scale);
      m.castShadow = false; m.receiveShadow = true; m.name = 'pelage'; bete.groupe.add(m);
    }
    if (m) m.visible = !!oui;
  };
}
