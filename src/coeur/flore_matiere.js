/**
 * Matière des plantes et des pierres scannées : planches d'images, vent, lumière à travers les feuilles, fondu entre niveaux de détail.
 * Tout ce qui pousse partage ces uniformes : `uPas` écarte les tiges sous les pas et les sabots, `uContreJour` règle la lumière qui traverse.
 */
import * as THREE from 'three';
import { uVent } from './brume.js';
import { uFlore } from './flore.js';

class V4 extends THREE.Vector4 { clone() { return this; } }
/** Corps qui écartent les herbes : x, y, z des pieds, rayon (0 : personne). */
export const uPas = { uPas: { value: Array.from({ length: 6 }, () => new V4(0, -999, 0, 0)) } };
export const uContreJour = { uContreJour: { value: 0.5 } };

/** Balancement : grandes rafales qui traversent le pays, frémissement propre à chaque feuille. s : amplitude en mètres. */
export const GLSL_SOUFFLE = /* glsl */`
uniform vec4 uVent; uniform vec4 uPas[6];
vec3 souffle(vec3 base, float h, float s, float brin) {
  float t = uVent.z, o = dot(base.xz, uVent.xy) * 0.055 - t * 1.15;
  float rafale = 0.45 + 0.45 * sin(o) + 0.25 * sin(o * 2.7 + base.x * 0.1), fremir = sin(t * (4.3 + brin * 2.6) + base.x * 1.7 + base.z * 2.3 + brin * 40.0) * 0.28;
  float a = (rafale + fremir) * uVent.w * s;
  return vec3(uVent.x * a, -0.18 * a * a, uVent.y * a) + vec3(cos(brin * 31.0), 0.0, sin(brin * 31.0)) * (fremir * 0.35 * s * uVent.w);
}
/** Les tiges s'écartent et se couchent autour des pieds. h : hauteur au-dessus de la racine. */
vec3 ecarter(vec3 base, float h) {
  vec3 d = vec3(0.0);
  for (int i = 0; i < 6; i++) { vec4 q = uPas[i]; if (q.w <= 0.0) continue; vec2 v = base.xz - q.xz; float l = length(v), f = (1.0 - smoothstep(q.w * 0.25, q.w, l)) * step(abs(base.y - q.y), 1.4); d += vec3(v.x / max(l, 0.05), -0.62, v.y / max(l, 0.05)) * (f * h * 0.85); }
  return d;
}`;

/** portee : apparition (début, fin) puis disparition (début, fin), en mètres. */
export const GLSL_FONDU = /* glsl */`
float trame(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }`;

const SOMMET_PARS = (ombre) => /* glsl */`#include <common>
attribute vec4 aFlore; attribute vec4 aJour; uniform vec4 uPortee;
varying vec2 vFUv; flat varying vec3 vFQuoi; varying vec3 vFJour; varying vec2 vFFondu;
${GLSL_SOUFFLE}`;
const SOMMET = (ombre) => /* glsl */`
  mat4 mI = instanceMatrix; vec3 base = mI[3].xyz; float tailleI = length(mI[1].xyz); vec3 transformed = position;
  vFUv = uv; vFQuoi = vec3(aFlore.x, aFlore.z, aFlore.w / 255.0); vFJour = vec3(aJour.x, position.y * tailleI, fract(base.x * 0.731 + base.z * 0.377));
  float loinI = distance(base.xz, ${ombre ? 'uOeil.xz' : 'cameraPosition.xz'}); vFFondu = vec2(smoothstep(uPortee.x, uPortee.y, loinI), smoothstep(uPortee.z, uPortee.w, loinI));`;
const PROJETER = /* glsl */`
  vec4 mondeI = instanceMatrix * vec4(transformed, 1.0);
  if (aFlore.y > 0.0) mondeI.xyz += souffle(base, position.y, aFlore.y / 255.0 * tailleI, fract(aFlore.w * 0.0713 + base.x * 0.37));
  #ifdef FL_BASSE
    mondeI.xyz += ecarter(base, max(0.0, mondeI.y - base.y));
  #endif
  vec4 mvPosition = viewMatrix * mondeI; gl_Position = projectionMatrix * mvPosition;`;

const FRAG_PARS = /* glsl */`#include <common>
uniform highp sampler2DArray flCouleurs; uniform highp sampler2DArray flReliefs; uniform float uContreJour;
varying vec2 vFUv; flat varying vec3 vFQuoi; varying vec3 vFJour; varying vec2 vFFondu;
${GLSL_FONDU}
/** Découpe nette à toute distance : la transparence moyenne baisse au loin, on la relève d'après la taille des points. */
float decoupe(vec4 c) { vec2 a = dFdx(vFUv) * 1024.0, b = dFdy(vFUv) * 1024.0; float niv = max(0.0, 0.5 * log2(max(dot(a, a), dot(b, b)))); return c.a * (1.0 + niv * 0.11); }
void fondre() { float t = trame(gl_FragCoord.xy); if (vFFondu.x < 1.0 && t >= vFFondu.x) discard; if (vFFondu.y > 0.0 && t < vFFondu.y) discard; }`;

const COULEUR = /* glsl */`
  fondre(); if (trame(gl_FragCoord.xy + 17.0) > smoothstep(0.5, 1.3, length(vViewPosition))) discard; // la caméra ne reste jamais prise dans un arbre
  vec3 fq = vec3(vFUv, vFQuoi.x); vec4 fC = texture(flCouleurs, fq), fR = texture(flReliefs, fq); float feuille = step(0.5, vFQuoi.y), creuxF = mix(fC.a, 1.0, feuille);
  if (feuille > 0.5) {
    float al = decoupe(fC);
    #ifdef ALPHA_TO_COVERAGE
      al = clamp((al - 0.5) / max(fwidth(al), 0.12) + 0.5, 0.0, 1.0); if (al < 0.04) discard; diffuseColor.a = al;
    #else
      if (al < 0.5) discard;
    #endif
  }
  float nu = vFQuoi.z - 0.5; vec3 cF = fC.rgb;
  if (vFQuoi.y > 1.5) cF = cF / 0.30 * vColor.rgb * (1.0 + nu * 0.5);
  else { cF *= vColor.rgb; if (feuille > 0.5) cF = mix(cF, cF * vec3(1.32, 1.12, 0.62), clamp(nu * 1.3 + (vFJour.z - 0.5) * 0.35, -0.4, 0.75)) * (1.0 + nu * 0.35); }
  #ifndef FL_PIERRE
    if (feuille < 0.5) cF *= 1.55; // écorce blanchie par le soleil
  #endif
  #ifdef FL_PIERRE
    // La pierre sort de terre : son pied en garde la couleur, la poussière reste sur ce qui regarde le ciel
    float gr = fC.g * 2.0; cF = mix(cF, uTerre * (0.6 + 0.8 * gr), clamp((1.0 - smoothstep(0.0, 0.05 + 0.13 * gr, vFJour.y)) * 0.8 + smoothstep(0.55, 1.0, vFHaut) * 0.32 * (1.0 - smoothstep(0.15, 0.5, gr)), 0.0, 0.85));
  #endif
  diffuseColor.rgb = cF * mix(0.55 + 0.45 * creuxF, 1.0, feuille);`;
const NORMALE = /* glsl */`
  vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;
  {
    vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec2 d1 = dFdx(vFUv), d2 = dFdy(vFUv); vec3 g = normalize(cross(a, b)), xa = cross(b, g), ya = cross(g, a), T = xa * d1.x + ya * d2.x, H = xa * d1.y + ya * d2.y;
    float k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20)); vec2 r = fR.xy * 2.0 - 1.0; if (feuille > 0.5 && !gl_FrontFacing) r = -r;
    normal = normalize(normal + (T * r.x - H * r.y) * k * mix(1.15, 0.75, feuille));
  }`;
const LUMIERE = /* glsl */`#include <lights_fragment_begin>
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 vue = normalize(vViewPosition), L = directionalLights[0].direction;
    if (feuille > 0.5) { // la lumière traverse les feuilles minces, surtout à contre-jour
      float dos = max(dot(-vue, L), 0.0), tra = (0.22 + 0.78 * dos * dos) * max(0.0, 0.55 - 0.45 * dot(normal, L)) * fR.z * vFJour.x;
      reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.15, 1.25, 0.55) * (tra * uContreJour);
    }
    vec3 demi = normalize(vue + L); float br = pow(max(dot(normal, demi), 0.0), 22.0) * mix((1.0 - fR.z) * 0.10, 0.055, feuille); reflectedLight.directDiffuse += directLight.color * br * step(0.0, dot(normal, L));
  }
  #endif`;
const OCCLUSION = /* glsl */`#include <lights_fragment_end>
  { float jourF = mix(0.75 + 0.25 * creuxF, vFJour.x, feuille); reflectedLight.indirectDiffuse *= jourF; reflectedLight.directDiffuse *= 0.55 + 0.45 * jourF;
    #if NUM_HEMI_LIGHTS > 0
      // Au pied d'un mur, on voit peu de ciel : sans ce que renvoient l'air et le sol, comme pour les corps, un arbuste serait un trou noir
      if (uClOrigine.w > 0.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * RECIPROCAL_PI * clRemplir * (2.4 * feuille * (1.0 - smoothstep(0.1, 0.65, clCiel)) * (0.5 + 0.5 * jourF));
    #endif
  }`;

export const uOeil = { uOeil: { value: new THREE.Vector3() } };
export const uTerre = { uTerre: { value: new THREE.Vector3(0.30, 0.215, 0.135) } };

/** portee : Vector4 propre à chaque lot. basse : plante que l'on écarte en marchant. */
export function matiereFlore({ portee, basse = false, pierre = false }) {
  const m = new THREE.MeshLambertMaterial({ side: pierre ? THREE.FrontSide : THREE.DoubleSide, alphaToCoverage: !pierre }); m.defines = {}; if (basse) m.defines.FL_BASSE = ''; if (pierre) m.defines.FL_PIERRE = '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uVent, uFlore, uPas, uContreJour, uTerre, { uPortee: { value: portee } });
    s.vertexShader = s.vertexShader.replace('#include <common>', SOMMET_PARS(false) + (pierre ? '\nvarying float vFHaut;' : '')).replace('#include <begin_vertex>', SOMMET(false) + (pierre ? '\n  vFHaut = normalize(mat3(instanceMatrix) * normal).y;' : '')).replace('#include <project_vertex>', PROJETER).replace('#include <worldpos_vertex>', 'vec4 worldPosition = mondeI;')
      // Les normales de feuillage désignent le dehors de la couronne : on ne les retourne jamais
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize(mat3(viewMatrix) * (mat3(instanceMatrix) * objectNormal));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_PARS + (pierre ? '\nvarying float vFHaut; uniform vec3 uTerre;' : '')).replace('#include <map_fragment>', '').replace('#include <color_fragment>', COULEUR).replace('#include <alphatest_fragment>', '').replace('#include <normal_fragment_begin>', NORMALE).replace('#include <normal_fragment_maps>', '')
      .replace('#include <lights_fragment_begin>', LUMIERE).replace('#include <lights_fragment_end>', OCCLUSION);
  };
  m.customProgramCacheKey = () => `flore|${basse}|${pierre}`; m.name = 'flore'; return m;
}

/** Ombre portée : même découpe, même vent. */
export function ombreFlore({ portee, basse = false, pierre = false }) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.defines = basse ? { FL_BASSE: '' } : {};
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uVent, uFlore, uPas, uOeil, { uPortee: { value: portee } });
    s.vertexShader = s.vertexShader.replace('#include <common>', SOMMET_PARS(true) + '\nuniform vec3 uOeil;').replace('#include <begin_vertex>', SOMMET(true)).replace('#include <project_vertex>', PROJETER).replace('#include <worldpos_vertex>', 'vec4 worldPosition = mondeI;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_PARS).replace('#include <map_fragment>', pierre ? '' : 'if (vFFondu.y > 0.5 || vFFondu.x < 0.5) discard; if (vFQuoi.y > 0.5) { vec4 fC = texture(flCouleurs, vec3(vFUv, vFQuoi.x)); if (decoupe(fC) < 0.26) discard; }').replace('#include <alphatest_fragment>', '');
  };
  m.customProgramCacheKey = () => `floreOmbre|${basse}|${pierre}`; return m;
}
