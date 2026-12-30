/**
 * La lumière de la lanterne, greffée dans l'éclairage commun plutôt qu'ajoutée comme lumière Three.js :
 * une PointLight à ombres alourdirait tous les matériaux du monde, même en plein jour.
 * Ici, quelques lignes dans la même greffe que la clarté de la ville (brume.js), sautées quand elle est éteinte.
 *
 *   const lampe = preparerLampe(renderer, scene)     une seule fois, avant de bâtir le monde
 *   lampe.poser(x, y, z, force)                      force en candelas ; 0 : éteinte, et plus rien n'est calculé
 *   lampe.ombres()                                   redessine ses ombres à l'image suivante (six faces, rayon PORTEE)
 */
import * as THREE from 'three';
import { uClarte } from './brume.js';

export const PORTEE = 7.5;
const PRES = 0.03, TAILLE = 512;
class V3Partage extends THREE.Vector3 { clone() { return this; } }
class V4Partage extends THREE.Vector4 { clone() { return this; } }
class OmbrePartagee extends THREE.CubeDepthTexture { clone() { return this; } }

const profondeur = new OmbrePartagee(TAILLE, THREE.UnsignedIntType);
profondeur.name = 'ombre de la lanterne'; profondeur.format = THREE.DepthFormat; profondeur.compareFunction = THREE.LessEqualCompare; profondeur.minFilter = profondeur.magFilter = THREE.LinearFilter;
export const uLampe = { uLpPos: { value: new V4Partage(0, -9999, 0, 0) }, uLpTeinte: { value: new V3Partage(1, 0.35, 0.085) }, uLpAxe: { value: new V3Partage(0, -1, 0) }, uLpOmbre: { value: profondeur } };

const A = (PORTEE / (PORTEE - PRES)).toFixed(6), B = ((PRES * PORTEE) / (PORTEE - PRES)).toFixed(6);
const GLSL = /* glsl */`
uniform vec4 uLpPos; uniform vec3 uLpTeinte; uniform vec3 uLpAxe; uniform highp samplerCubeShadow uLpOmbre;
float lpOmbre(const in vec3 v) { vec3 a = abs(v); return texture(uLpOmbre, vec4(v, ${A} - ${B} / max(max(a.x, a.y), a.z) - 0.0002)); }
/** Lumière reçue de la lanterne : position et normale dans le repère de la vue. */
vec3 lueurLampe(const in vec3 posVue, const in vec3 nVue) {
  if (uLpPos.w <= 0.0) return vec3(0.0);
  vec3 p = ((vec4(posVue, 1.0) - viewMatrix[3]) * viewMatrix).xyz, n = nVue * mat3(viewMatrix), l = uLpPos.xyz - p;
  float d2 = dot(l, l); if (d2 > ${(PORTEE * PORTEE).toFixed(2)}) return vec3(0.0);
  float d = sqrt(d2), nl = dot(n, l) / d; if (nl <= 0.0) return vec3(0.0);
  float q = d2 * ${(1 / (PORTEE * PORTEE)).toFixed(6)}, bord = 1.0 - q * q;
  vec3 v = n * (0.02 + 0.008 * d) - l, t = normalize(cross(v, vec3(0.31, 0.95, 0.12))) * d * 0.006, s = normalize(cross(v, t)) * d * 0.006;
  float o = 0.25 * (lpOmbre(v + t) + lpOmbre(v - t) + lpOmbre(v + s) + lpOmbre(v - s));
  // Son socle et ses montants, si près de la flamme, ne font qu'une ombre très douce, qui se balance avec elle
  float bas = dot(v, uLpAxe) / d, cage = (1.0 - 0.62 * smoothstep(0.84, 0.96, bas) - 0.35 * smoothstep(0.74, 0.95, -bas)) * (1.0 - 0.2 * smoothstep(0.78, 1.0, cos(atan(v.z, v.x) * 6.0)) * (1.0 - bas * bas));
  // La flamme d’huile n’est pas un point : tout près, elle caresse au lieu de brûler
  return mix(uLpTeinte, vec3(1.0, 0.37, 0.095), 0.3 / (0.3 + d2)) * (uLpPos.w * nl * bord * bord * o * cage / (d2 + 1.2));
}`;
{
  const C = THREE.ShaderChunk, appel = 'vec3 clPlus = lireClarte( geometryPosition, geometryNormal );';
  if (C.lights_fragment_begin.includes(appel)) {
    C.lights_pars_begin += GLSL; C.lights_fragment_begin = C.lights_fragment_begin.replace(appel, 'vec3 clPlus = lireClarte( geometryPosition, geometryNormal ) + lueurLampe( geometryPosition, geometryNormal );');
    Object.assign(uClarte, uLampe); for (const nom of Object.keys(THREE.ShaderLib)) { const u = THREE.ShaderLib[nom].uniforms; if (u?.fogColor) Object.assign(u, uLampe); }
  } else console.warn('Lanterne : la greffe de brume.js a changé, la lanterne n’éclairera pas.');
}

export function preparerLampe(renderer, scene) {
  const l = new THREE.PointLight(0xffffff, 1, PORTEE, 2), o = l.shadow, P = uLampe.uLpPos.value, mienne = [l], ombres = renderer.shadowMap, base = ombres.render; l.name = 'lanterne';
  o.map = new THREE.WebGLCubeRenderTarget(TAILLE); o.map.depthTexture = profondeur; o.mapSize.set(TAILLE, TAILLE); o.camera.near = PRES; o.camera.far = PORTEE; o.camera.updateProjectionMatrix(); o.autoUpdate = false; o.needsUpdate = true; l.position.set(0, -9000, 0); l.updateMatrixWorld();
  /** Les pièces répétées que rien ne trie (toute une mosquée, par exemple) : celles dont aucun exemplaire n'est près d'ici ne sont pas redessinées six fois. */
  const loin = [], M = new THREE.Matrix4(), C = new THREE.Vector3(), Q = new THREE.Vector3(); let tri = -1e9;
  const juger = (o) => {
    if (!o.isInstancedMesh || o.frustumCulled || !o.castShadow || !o.count) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!(g.boundingSphere.radius >= 0)) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); C.copy(g.boundingSphere.center).applyMatrix4(M); if (C.distanceTo(l.position) < PORTEE + 5 + g.boundingSphere.radius * M.getMaxScaleOnAxis()) return; }
    loin.push(o);
  };
  // Three.js dessine d'abord ses ombres ; les nôtres suivent, dans la même passe
  ombres.render = function (lumieres, s, camera) { base.call(ombres, lumieres, s, camera); if (s !== scene || !o.needsUpdate) return;
    const t = performance.now(); if (t - tri > 2500 || Q.distanceToSquared(l.position) > 9) { tri = t; Q.copy(l.position); loin.length = 0; scene.traverseVisible(juger); }
    for (let i = 0; i < loin.length; i++) loin[i].castShadow = false; base.call(ombres, mienne, s, camera); for (let i = 0; i < loin.length; i++) loin[i].castShadow = true; };
  return {
    position: l.position,
    poser(x, y, z, force) { P.set(x, y, z, force); l.position.set(x, y, z); },
    /** Sens où pend la lampe (vecteur du monde, vers le bas). */
    axe: uLampe.uLpAxe.value, ecartees: loin,
    ombres() { l.updateMatrixWorld(); o.needsUpdate = true; },
  };
}
