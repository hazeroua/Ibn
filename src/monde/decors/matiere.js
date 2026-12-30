/**
 * Matière des décors : un seul matériau pour les objets scannés et ceux que le code fabrique, donc un seul appel de rendu.
 * Attribut `aObj` (4 octets) : couche d'image du scan (0 : matière du jeu, lue dans `aMat`), poussière, suie, neige.
 * Poussière et neige se posent sur ce qui regarde le ciel ; la suie noircit par taches.
 */
import * as THREE from 'three';
import { habiller } from '../../coeur/matieres.js';
import { uniformesScans } from './scans.js';

const SOMMET = /* glsl */`#include <common>
attribute vec4 aObj; flat varying vec4 vObj; varying vec2 vObjUv; varying vec4 vObjP;`;
const SOMMET_CORPS = /* glsl */`#include <begin_vertex>
vObj = vec4(aObj.x, aObj.yzw / 255.0); vObjUv = uv; vObjP = vec4(position, normal.y);`;
const PARS = /* glsl */`#include <common>
uniform highp sampler2DArray objCouleurs; uniform highp sampler2DArray objReliefs;
flat varying vec4 vObj; varying vec2 vObjUv; varying vec4 vObjP;
vec3 objC; float objR = 0.8, objMetal = 0.0, objSale = 0.0;
void lireObjet() {
  vec3 q = vec3(vObjUv, vObj.x - 1.0); vec4 c = texture(objCouleurs, q), r = texture(objReliefs, q); objC = c.rgb;
  #ifdef OBJ_ALPHA
    if (r.a < 0.38) discard; objMetal = 0.0;
  #else
    objMetal = r.a;
  #endif
  objR = r.z; matC_ = vec4(0.5, 0.5, 0.5, 1.0); matR_ = r;
  vec3 dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition); vec2 d1 = dFdx(vObjUv), d2 = dFdy(vObjUv);
  vec3 n = normalize(cross(dp1, dp2)), a = cross(dp2, n), b = cross(n, dp1), T = a * d1.x + b * d2.x, H = a * d1.y + b * d2.y; float k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20));
  matDelta = (T * (r.x * 2.0 - 1.0) - H * (r.y * 2.0 - 1.0)) * k;
}`;
const COULEUR = /* glsl */`objMetal = vMatB.z;
if (vObj.x > 0.5) lireObjet(); else lireMatiere();`;
const SALIR = /* glsl */`
  if (vObj.x > 0.5) diffuseColor.rgb = vColor.rgb * objC;
  {
    float t = texture(matReliefs, vec3(vObjP.xz * 0.9 + vObjP.y * 0.7, 13.0)).a, t2 = texture(matReliefs, vec3(vObjP.xy * 2.3 + vObjP.z, 11.0)).a, haut = smoothstep(-0.25, 0.85, vObjP.w);
    float p = clamp(vObj.y * (0.25 + 0.75 * haut) * (0.35 + 1.3 * t2), 0.0, 0.92), s = clamp(vObj.z * (0.3 + 1.5 * t), 0.0, 0.94), g = smoothstep(0.35, 0.62, vObj.w * (0.35 + 0.8 * haut) * (0.7 + 0.6 * t2) + (vObj.w - 0.5) * 0.3) * step(0.01, vObj.w);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.255, 0.205, 0.15) * (0.75 + 0.5 * t2), p);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.0155, 0.013), s);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.56, 0.64), g);
    objSale = max(max(p, s), g); objMetal *= 1.0 - objSale;
  }
  matPeau = vMatC.x;`;

function greffer(s) {
  Object.assign(s.uniforms, uniformesScans);
  s.vertexShader = s.vertexShader.replace('#include <common>', SOMMET).replace('#include <begin_vertex>', SOMMET_CORPS);
  let f = s.fragmentShader; const remplacer = (a, b) => { if (f.includes(a)) f = f.replace(a, b); else console.warn('Décors : matieres.js a changé,', a.slice(0, 40)); };
  f = f.replaceAll('vMatB.z', 'objMetal');
  remplacer('#include <common>', PARS); remplacer('lireMatiere();', COULEUR); remplacer('matPeau = vMatC.x;', SALIR);
  // Le texte des matières est lu avant les fonctions qui s'en servent : lireObjet vient après elles
  const i = f.indexOf('void lireObjet()'), j = f.indexOf('\n}', i) + 2, corps = f.slice(i, j); f = f.slice(0, i) + f.slice(j); remplacer('/** Lit la matière', corps + '\n/** Lit la matière');
  remplacer('float metalnessFactor', 'roughnessFactor = mix(vObj.x > 0.5 ? clamp(objR, 0.08, 1.0) : roughnessFactor, 0.94, objSale * 0.9);\nfloat metalnessFactor');
  s.fragmentShader = f;
}

let trace = null;
/** Voile mince des traces : l'alpha de sommet dit l'épaisseur, une photo de grain ronge le bord. */
export function matiereTrace() {
  if (trace) return trace;
  trace = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { uv: true });
  const avant = trace.onBeforeCompile, cle = trace.customProgramCacheKey(), cible = 'matPeau = vMatC.x;';
  trace.onBeforeCompile = function (s, r) {
    avant.call(this, s, r); if (!s.fragmentShader.includes(cible)) { console.warn('Traces : matieres.js a changé'); return; }
    s.fragmentShader = s.fragmentShader.replace(cible, cible + /* glsl */`
  float grainT = texture(matReliefs, vec3(vMatUv * 0.9, 13.0)).a * 0.6 + texture(matReliefs, vec3(vMatUv * 3.7, 11.0)).a * 0.4;
  diffuseColor.a = smoothstep(0.30, 0.72, diffuseColor.a * 0.95 + (grainT - 0.5) * 1.1 * min(1.0, diffuseColor.a * 5.0)) * 0.94;
  if (diffuseColor.a < 0.01) discard;`);
  };
  trace.customProgramCacheKey = () => 'trace|' + cle; trace.name = 'trace'; trace.userData.partage = true; return trace;
}

const cache = new Map();
/** transparence : plantes (contours découpés). options : celles de MeshStandardMaterial. */
export function matiereDecor({ transparence = false, ...options } = {}) {
  const cle = JSON.stringify([transparence, options]); if (cache.has(cle)) return cache.get(cle);
  const m = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide, ...options }), { uv: true }), avant = m.onBeforeCompile, cleAvant = m.customProgramCacheKey();
  if (transparence) m.defines.OBJ_ALPHA = '';
  m.onBeforeCompile = function (s, r) { avant.call(this, s, r); greffer(s); }; m.customProgramCacheKey = () => 'decor|' + transparence + '|' + cleAvant;
  m.name = 'decor'; m.userData.partage = true; cache.set(cle, m); return m;
}
