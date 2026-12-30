// Poils brin par brin (gros plans). Un brin est un exemplaire : courbe à quatre points, largeur, couleur, ondulation,
// ombre dans la masse ; le nuanceur en fait un ruban tourné vers la caméra. Vu de plus loin, il en garde moins et les élargit
// un peu (GROS_MAX) : la barbe conserve sa masse sans jamais montrer de gros traits. Jamais plus fin qu'un pixel : en dessous, c'est l'opacité qui baisse.
import * as THREE from 'three';
import { NOMS_EXPRESSIONS } from './donnees.js';
import { NOMS_OS } from './squelette.js';
import { hasard } from './maths.js';
import { bornerOmbres } from './matiere.js';
import { VISAGE, VISAGE_PARS, VISAGE_CLE, VISAGE_CIEL } from './lumiere_visage.js';

const NE = NOMS_EXPRESSIONS.length, PAR_LIGNE = 113; // brins par ligne de la texture d'écarts (113 x 9 = 1017 cases)
const hauteur = { value: 1080 }, taille = new THREE.Vector2(), tete = new THREE.Vector3(), GROS_MAX = 2.6, OS_TETE = NOMS_OS.indexOf('tete');

export class Brins {
  constructor() { this.b = [[], [], [], []]; this.n = []; this.c = []; this.o = []; this.si = []; this.sw = []; this.e = []; this.nb = 0; }
  /**
   * pts : quatre points par lesquels passe le brin ; largeur (m) ; ombre : [racine, pointe] de 0 (enfoui) à 1 (à l'air) ;
   * onde : [amplitude (m), tours, phase, resserrement] ; neige : 0 à 1 à la pointe ; os : [4 rangs, 4 poids], le quatrième gagne vers la pointe.
   */
  ajouter({ pts, n, largeur, couleur, ombre, onde, neige = 0, si, sw, ecarts = null, alea }) {
    const [a, u, v, d] = pts, w = [largeur, alea, ombre[0], ombre[1]];
    // Points de contrôle de Bézier de la courbe qui passe par u au tiers et v aux deux tiers.
    const p1 = [0, 1, 2].map((k) => (-5 * a[k] + 18 * u[k] - 9 * v[k] + 2 * d[k]) / 6), p2 = [0, 1, 2].map((k) => (2 * a[k] - 9 * u[k] + 18 * v[k] - 5 * d[k]) / 6);
    [a, p1, p2, d].forEach((p, k) => this.b[k].push(p[0], p[1], p[2], w[k]));
    this.n.push(...n); this.c.push(couleur[0], couleur[1], couleur[2], neige); this.o.push(...onde); this.si.push(...si); this.sw.push(...sw);
    if (ecarts) { const o = this.nb * NE * 4; this.e.length = Math.max(this.e.length, o); for (let k = 0; k < NE; k++) { this.e[o + 4 * k] = ecarts[3 * k]; this.e[o + 4 * k + 1] = ecarts[3 * k + 1]; this.e[o + 4 * k + 2] = ecarts[3 * k + 2]; } }
    this.nb++;
  }

  /** seg : tronçons par brin. */
  geometrie(seg) {
    if (!this.nb) return null;
    const g = new THREE.InstancedBufferGeometry(), p = [], i = [], r = hasard(5), ordre = Array.from({ length: this.nb }, (_, k) => k);
    // Brins battus comme un jeu de cartes : en dessiner les n premiers, c'est en garder un échantillon égal partout.
    for (let k = this.nb - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [ordre[k], ordre[j]] = [ordre[j], ordre[k]]; }
    const ranger = (l, k, T = Float32Array) => { const x = new T(this.nb * k); ordre.forEach((q, n) => { for (let w = 0; w < k; w++) x[n * k + w] = l[q * k + w]; }); return x; }, F = (l, k) => new THREE.InstancedBufferAttribute(ranger(l, k), k);
    for (let s = 0; s <= seg; s++) { p.push(-1, s / seg, 0, 1, s / seg, 0); if (s < seg) i.push(2 * s, 2 * s + 1, 2 * s + 2, 2 * s + 1, 2 * s + 3, 2 * s + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i);
    this.b.forEach((l, k) => g.setAttribute('b' + k, F(l, 4)));
    g.setAttribute('normal', F(this.n, 3)); g.setAttribute('teinteB', F(this.c, 4)); g.setAttribute('onde', F(this.o, 4));
    g.setAttribute('skinIndex', new THREE.InstancedBufferAttribute(ranger(this.si, 4, Uint8Array), 4)); g.setAttribute('skinWeight', F(this.sw, 4));
    g.instanceCount = this.nb;
    const L = PAR_LIGNE * NE, H = Math.ceil(this.nb / PAR_LIGNE), d = new Uint16Array(L * H * 4);
    for (let y = 0, k = 0; k < this.nb; k++) { y = Math.floor(k / PAR_LIGNE); const o = 4 * (y * L + (k % PAR_LIGNE) * NE), s = ordre[k] * NE * 4; for (let w = 0; w < NE * 4; w++) d[o + w] = THREE.DataUtils.toHalfFloat((this.e[s + w] || 0) * 100); }
    const t = new THREE.DataTexture(d, L, H, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true;
    g.userData = { triangles: this.nb * seg * 2, brins: this.nb, ecarts: t, epais: this.b[0].reduce((m, x, k) => (k % 4 === 3 ? Math.max(m, x) : m), 0) };
    return g;
  }
}

/** Le brin dans le sommet : position au repos, écart d'expression, os, ondulation. `gros` : épaississement pour l'ombre portée. */
const PARS = /* glsl */`#include <common>
attribute vec4 b0; attribute vec4 b1; attribute vec4 b2; attribute vec4 b3; attribute vec4 teinteB; attribute vec4 onde;
uniform highp sampler2D ecarts; uniform float expression[${NE}]; uniform float hauteurPx; uniform float nombre;
varying vec4 vBrin; varying vec3 vTan; varying vec4 vTeinte; varying vec3 vNor; varying vec2 vStrie;
// Les os sont en repère du monde : on y entre et on en revient.
#ifdef USE_SKINNING
  #define VERS_OBJET bindMatrixInverse
  #define DEPUIS_OBJET bindMatrix
#else // le préchauffage dessine aussi la matière sans squelette
  #define VERS_OBJET mat4(1.0)
  #define DEPUIS_OBJET mat4(1.0)
  #define skinWeight vec4(1.0, 0.0, 0.0, 0.0)
  #define boneMatX mat4(1.0)
  #define boneMatY mat4(1.0)
  #define boneMatZ mat4(1.0)
  #define boneMatW mat4(1.0)
#endif`;
const CORPS = /* glsl */`
  float s_ = position.y, u_ = 1.0 - s_; vec3 ec_ = vec3(0.0);
  int li_ = gl_InstanceID / ${PAR_LIGNE}, co_ = (gl_InstanceID - li_ * ${PAR_LIGNE}) * ${NE};
  for (int k = 0; k < ${NE}; k++) if (expression[k] > 0.004) ec_ += texelFetch(ecarts, ivec2(co_ + k, li_), 0).xyz * expression[k] * 0.01;
  vec3 q_ = u_ * u_ * u_ * b0.xyz + 3.0 * u_ * u_ * s_ * b1.xyz + 3.0 * u_ * s_ * s_ * b2.xyz + s_ * s_ * s_ * b3.xyz;
  vec3 t_ = u_ * u_ * (b1.xyz - b0.xyz) + 2.0 * u_ * s_ * (b2.xyz - b1.xyz) + s_ * s_ * (b3.xyz - b2.xyz);
  float lt_ = max(length(t_), 1e-6); t_ /= lt_;
  if (onde.x > 0.0) { // boucles et ondulations : une hélice autour de la courbe
    vec3 e1_ = normalize(cross(t_, normal + vec3(0.013, 0.0, 0.007))), e2_ = cross(e1_, t_); float am_ = onde.x * smoothstep(0.0, 0.35, s_) * (1.0 - onde.w * s_), ph_ = onde.y * 6.2832 * s_ + onde.z;
    q_ += (e1_ * cos(ph_) + e2_ * sin(ph_)) * am_; t_ = normalize(t_ * lt_ * 3.0 + (e2_ * cos(ph_) - e1_ * sin(ph_)) * am_ * onde.y * 6.2832);
  }
  q_ += ec_;
  float bout_ = skinWeight.w * s_; mat4 M_ = VERS_OBJET * ((boneMatX * skinWeight.x + boneMatY * skinWeight.y + boneMatZ * skinWeight.z) * (1.0 - bout_) + boneMatW * bout_) * DEPUIS_OBJET;
  vec3 transformed = (M_ * vec4(q_, 1.0)).xyz; t_ = mat3(M_) * t_;
  float fin_ = b0.w * mix(1.0, 0.22, s_ * s_);`;

const SOMMET = /* glsl */`${CORPS}
  vNor = normalize(normalMatrix * mat3(M_) * normal); vTan = mat3(modelViewMatrix) * t_; vTeinte = teinteB;`;
const PROJETER = /* glsl */`
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  float px_ = max(-mvPosition.z, 0.05) * 2.0 / (projectionMatrix[1][1] * hauteurPx), gros_ = clamp(0.85 * px_ / b0.w, 1.0, ${GROS_MAX.toFixed(2)}); fin_ *= gros_;
  float garde_ = step(float(gl_InstanceID) * gros_, nombre), large_ = max(fin_, px_ * 1.05) * garde_;
  vStrie = vec2(position.x, smoothstep(0.0009, 0.0018, b0.w)); vBrin = vec4(min(1.0, fin_ / (px_ * 1.05)), b1.w, mix(b2.w, b3.w, s_), s_);
  vec3 cote_ = cross(normalize(vTan), normalize(mvPosition.xyz)); cote_ /= max(length(cote_), 0.05);
  mvPosition.xyz += cote_ * position.x * large_ * 0.5;
  gl_Position = projectionMatrix * mvPosition;`;

const FRAG_PARS = /* glsl */`
varying vec4 vBrin; varying vec3 vTan; varying vec4 vTeinte; varying vec3 vNor; varying vec2 vStrie;
/** Une mèche large est faite de brins : chacun a sa clarté, les bords s'effilochent. x : clarté, y : présence. */
vec2 strier() {
  float u = (vStrie.x * 0.5 + 0.5) * 9.0 + 0.35 * sin(vBrin.w * 9.0 + vBrin.y * 40.0), i = floor(u), h = fract(sin(i * 12.9898 + vBrin.y * 78.233) * 43758.5453), f = abs(fract(u) - 0.5) * 2.0;
  float bout = step(vBrin.w, 0.55 + 0.6 * h) * step(abs(vStrie.x) * (0.75 + 0.5 * vBrin.w), 0.55 + 0.55 * h);
  return mix(vec2(1.0), vec2((0.5 + 0.85 * h) * (1.0 - 0.45 * f * f), bout), vStrie.y);
}
void RE_Direct_Brin(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 N, const in vec3 V, const in vec3 cc, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  if (max(directLight.color.r, directLight.color.g) < 1e-4) return;
  vec3 L = directLight.direction, T = normalize(vTan), H = normalize(L + V), c = material.diffuseContribution;
  float tl = dot(T, L), travers = sqrt(max(0.0, 1.0 - tl * tl)), nl = dot(N, L), air = vBrin.z;
  float face = saturate((nl + 0.45) / 1.45); face *= face;
  // Le corps du poil : éclairé en travers, assombri au fond de la masse
  reflectedLight.directDiffuse += directLight.color * c * RECIPROCAL_PI * travers * face * mix(0.3, 1.0, air) * 1.15;
  // Deux reflets décalés : le premier blanc vers la racine, le second teinté vers la pointe
  float a = dot(normalize(T + N * (0.1 + 0.08 * vBrin.y)), H), b = dot(normalize(T - N * (0.14 + 0.1 * vBrin.y)), H);
  float r1 = pow(max(0.0, 1.0 - a * a), 60.0), r2 = pow(max(0.0, 1.0 - b * b), 14.0);
  reflectedLight.directSpecular += directLight.color * face * air * (r1 * 0.028 + r2 * c * 0.2);
  // À contre-jour, la lumière traverse les brins isolés
  float dos = pow(saturate(dot(-L, V)), 5.0) * travers;
  reflectedLight.directSpecular += directLight.color * dos * air * air * (c * 1.1 + 0.012);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Brin`;

const TRAME = /* glsl */`{
  if (strier().y < 0.5) discard;
  float t = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + vBrin.y * 7.0);
  diffuseColor.a = clamp(vBrin.x + (t - 0.5) * 0.24, 0.0, 1.0); if (diffuseColor.a < 0.12) discard;
}`;

/** Poils courts : fondus par transparence, sans tramage ; tous de même ton, leur ordre ne se voit pas. */
const FONDU = 'diffuseColor.a = vBrin.x * strier().y; if (diffuseColor.a < 0.06) discard;';

/** Matériau d'un personnage : `expression` est son tableau de poids d'expressions, `ecarts` la texture du lot de brins. */
export function matiereBrins(expression, ecarts, nombre, fondu = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide, forceSinglePass: true, ...(fondu ? { transparent: true } : { alphaToCoverage: true }) }), cle = fondu ? 'brins-fondus' : 'brins';
  m.userData.nombre = null; m.name = cle; m.customProgramCacheKey = () => cle; const u = { ecarts: { value: ecarts }, expression: { value: expression }, hauteurPx: hauteur, nombre: { value: nombre } }; m.userData.nombre = u.nombre;
  m.onBeforeCompile = (s) => {
    bornerOmbres(s); Object.assign(s.uniforms, u, { visage: VISAGE });
    s.vertexShader = s.vertexShader.replace('#include <common>', PARS).replace('#include <begin_vertex>', SOMMET).replace('#include <skinning_vertex>', '').replace('#include <project_vertex>', PROJETER);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment + FRAG_PARS + VISAGE_PARS).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + VISAGE_CIEL + VISAGE_CLE)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vTeinte.rgb * mix(0.42, 1.0, smoothstep(0.0, 0.45, vBrin.w)) * mix(0.45, 1.0, vBrin.z) * (0.72 + 0.56 * vBrin.y) * strier().x; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.72), vTeinte.a * smoothstep(0.35, 0.8, vBrin.w));')
      .replace('#include <alphatest_fragment>', fondu ? FONDU : TRAME)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNor); vec3 nonPerturbedNormal = normal;');
  };
  return m;
}
/** Ombre portée : moins de brins, plus larges. */
export function ombreBrins(expression, ecarts, nombre) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), u = { ecarts: { value: ecarts }, expression: { value: expression }, hauteurPx: hauteur, nombre: { value: nombre } };
  m.customProgramCacheKey = () => 'brins-ombre';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', PARS).replace('#include <begin_vertex>', `${CORPS} vTan = mat3(modelViewMatrix) * t_; vBrin = vec4(0.0); vTeinte = teinteB; vNor = normal;`).replace('#include <skinning_vertex>', '')
      .replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); vec3 cote_ = cross(normalize(vTan), vec3(0.0, 0.0, 1.0)); mvPosition.xyz += cote_ / max(length(cote_), 0.1) * position.x * fin_ * 2.2; gl_Position = projectionMatrix * mvPosition;');
  };
  return m;
}

/** Maillage de brins posé sur le squelette d'un personnage. */
export function poserBrins(g, maille, expression, { ombre = 0.2, fondu = false } = {}) {
  const b = new THREE.SkinnedMesh(g, matiereBrins(expression, g.userData.ecarts, g.userData.brins, fondu));
  b.part = 1; b.doser = (k) => { b.part = k; b.material.userData.nombre.value = g.userData.brins * k; }; // pousse ou se retire, brin par brin
  b.bind(maille.skeleton, maille.bindMatrix); b.boundingSphere = maille.boundingSphere; b.boundingBox = maille.boundingBox; b.receiveShadow = true;
  b.onBeforeRender = (r, scene, camera) => {
    const c = r.getRenderTarget(); hauteur.value = c ? c.height : r.getDrawingBufferSize(taille).y;
    // Même calcul que dans le nuanceur, pris au plus près et pour le brin le plus gros : on n'en retire jamais un visible.
    const z = -tete.setFromMatrixPosition(maille.skeleton.bones[OS_TETE].matrixWorld).applyMatrix4(camera.matrixWorldInverse).z - 0.5, px = (Math.max(z, 0.05) * 2) / (camera.projectionMatrix.elements[5] * hauteur.value);
    g.instanceCount = Math.ceil((g.userData.brins * b.part) / Math.min(GROS_MAX, Math.max(1, (0.85 * px) / g.userData.epais)));
  };
  if (ombre) { b.castShadow = true; b.customDepthMaterial = ombreBrins(expression, g.userData.ecarts, g.userData.brins); b.onBeforeShadow = () => { g.instanceCount = Math.ceil(g.userData.brins * ombre); }; b.onAfterShadow = () => { g.instanceCount = g.userData.brins; }; }
  return b;
}
