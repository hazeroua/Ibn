// Peau des gros plans. Attributs : aRide = place dans le visage déplié (u, v), couche + force des rides, âge ;
// aPeau = pores, brillance, minceur (oreilles, ailes du nez), lèvres.
import * as THREE from 'three';
import { RIDES } from './reliefs.js';
import { cartesDePeau, TUILE } from './peau_cartes.js';
import { bornerOmbres } from './matiere.js';
import { VISAGE, VISAGE_PARS, VISAGE_CLE, VISAGE_CIEL } from './lumiere_visage.js';

const SOMMET_PARS = /* glsl */`#include <common>
attribute vec4 aRide; attribute vec4 aPeau; varying vec4 vRide; varying vec4 vPeau; varying vec3 vRepos; varying vec3 vNRepos; flat varying float vCouche;`;
const SOMMET = /* glsl */`#include <begin_vertex>
vCouche = floor(aRide.z + 0.001); vRide = vec4(aRide.xy, aRide.z - vCouche, aRide.w); vPeau = aPeau; vRepos = position; vNRepos = normal;`;

const PARS = /* glsl */`#include <common>
uniform highp sampler2DArray rides; uniform sampler2D pores; uniform sampler2D teint;
varying vec4 vRide; varying vec4 vPeau; varying vec3 vRepos; varying vec3 vNRepos; flat varying float vCouche;
vec3 pLisse = vec3(0.0, 0.0, 1.0), pAvant = vec3(0.0); vec4 pPores; vec3 pPente; float pMince = 0.0, pHuile = 0.0;
/** Lumière tamisée au bord d'une ombre : le rouge va plus loin que le vert et le bleu. */
vec3 rougir(float s) { return s >= 0.999 ? vec3(1.0) : vec3(pow(s, 0.55), pow(s, 0.95), pow(s, 1.12)); }
/** Lit la carte des pores sur les trois faces du repos : pas de couture, pas d'étirement. */
void lirePores() {
  vec3 q = vRepos * ${(1 / TUILE).toFixed(1)}, n = normalize(vNRepos), w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z;
  vec4 a = texture2D(pores, q.zy), b = texture2D(pores, q.xz + 0.31), c = texture2D(pores, q.xy + 0.63);
  pPores = a * w.x + b * w.y + c * w.z;
  pPente = vec3(0.0, a.y - 0.502, a.x - 0.502) * w.x + vec3(b.x - 0.502, 0.0, b.y - 0.502) * w.y + vec3(c.x - 0.502, c.y - 0.502, 0.0) * w.z;
}`;

const COULEUR = /* glsl */`#include <color_fragment>
lirePores();
{
  vec4 t = texture2D(teint, vRide.xy); float age = vRide.w, m = pPores.a * 2.0 - 1.0, peau = 1.0 - vPeau.w;
  m += texture2D(pores, vRepos.xy * 5.3 + vRepos.z * 3.1).a * 2.0 - 1.0;
  diffuseColor.rgb *= 1.0 + m * vec3(0.045, 0.085, 0.09) * peau;                                          // marbrures : le sang n'est pas réparti également
  diffuseColor.rgb *= 1.0 - t.g * (0.25 + 0.75 * age) * vec3(0.05, 0.3, 0.3) * peau;                      // vaisseaux des joues et du nez
  diffuseColor.rgb *= 1.0 - t.r * (0.35 + 0.65 * age) * vec3(0.2, 0.1, 0.02) * peau;                      // veines : bleutées, à peine
  diffuseColor.rgb *= 1.0 - t.b * smoothstep(0.35, 1.0, age) * vec3(0.3, 0.44, 0.5) * peau;               // taches de vieillesse
  diffuseColor.rgb *= 1.0 - pPores.b * vPeau.x * vec3(0.12, 0.2, 0.22);
}`;

const NORMALE = /* glsl */`#include <normal_fragment_maps>
{
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
  // Rides : la carte dessinée du visage
  vec2 du = dFdx(vRide.xy), dv = dFdy(vRide.xy); vec4 r = textureGrad(rides, vec3(vRide.xy, vCouche), du, dv);
  vec3 n = normalize(cross(px, py)), p = cross(py, n), q = cross(n, px), T = p * du.x + q * dv.x, H = p * du.y + q * dv.y;
  float force = clamp(vRide.z, 0.0, 1.0), k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20));
  vec3 e = (T * (r.x * 2.0 - 1.0) + H * (r.y * 2.0 - 1.0)) * k * force;
  pLisse = normalize(normal + e * 0.5); normal = normalize(normal + e * 1.05);
  diffuseColor.rgb *= 1.0 - r.z * force * vec3(0.3, 0.42, 0.46);
  // Pores et ridules des lèvres : pente du relief lue au repos, reportée sur la surface telle qu'elle est pliée
  float ridule = sin(vRepos.x * 5200.0 + 2.6 * sin(vRepos.x * 900.0) + 1.5 * sin(vRepos.y * 700.0)) * smoothstep(0.35, 0.9, vPeau.w);
  vec3 pente = pPente * (0.0005 * vPeau.x + 0.00006) * 1000.0 + vec3(ridule * 0.045 * (0.5 + pPores.a), 0.0, 0.0);
  vec2 dh = vec2(dot(pente, dFdx(vRepos)), dot(pente, dFdy(vRepos)));
  vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
}`;

const ECLAIRER = /* glsl */`
float lobe(vec3 n, vec3 h, float dotNL, float dotNV, float a) { return D_GGX(a, saturate(dot(n, h))) * V_GGX_SmithCorrelated(a, dotNL, dotNV); }
void RE_Direct_Peau(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  if (max(pAvant.r, pAvant.g) < 1e-4) return;
  vec3 L = directLight.direction, base = material.diffuseContribution * RECIPROCAL_PI;
  float fin = dot(geometryNormal, L), lis = dot(pLisse, L);
  // Diffusion sous la peau : chaque couleur lit un relief plus ou moins flou et passe plus ou moins l'arête de l'ombre
  vec3 w = vec3(0.3, 0.1, 0.045), l = saturate((mix(vec3(fin), vec3(lis), vec3(0.8, 0.45, 0.25)) + w) / (1.0 + w));
  reflectedLight.directDiffuse += directLight.color * mix(l, l * l, w * 1.5) * base * 0.97;
  // Lumière qui traverse les parties minces
  float dos = saturate(dot(-L, geometryViewDir) * 0.7 + 0.3) * saturate(0.35 - lis);
  reflectedLight.directDiffuse += mix(directLight.color, pAvant, smoothstep(0.6, 1.0, pMince)) * pMince * dos * vec3(1.0, 0.36, 0.2) * (0.02 + base) * 0.17;
  // Deux reflets : la peau sèche, large ; le film gras ou humide, plus serré
  if (fin > 0.0) {
    vec3 h = normalize(L + geometryViewDir); float nv = saturate(dot(geometryNormal, geometryViewDir)) + 1e-4, a = material.roughness * material.roughness, b = a * mix(0.42, 0.16, pHuile * pHuile);
    float F = 0.028 + 0.972 * pow(1.0 - saturate(dot(geometryViewDir, h)), 5.0) * 0.8;
    reflectedLight.directSpecular += directLight.color * fin * F * (0.8 * lobe(geometryNormal, h, fin, nv, a) + (0.1 + 0.55 * pHuile) * lobe(normalize(geometryNormal + pLisse), h, fin, nv, b));
  }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Peau`;

/** Substitution tramée : à 0 rien ne se voit, à 1 tout est là. */
export const PARAITRE_PARS = '\nuniform float paraitre;', PARAITRE = '#include <clipping_planes_fragment>\nif (paraitre < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= paraitre) discard;';
const LUMIERES = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? get\w*Shadow\([\s\S]*?\)) : 1\.0;/g, 'pAvant = directLight.color; directLight.color *= rougir( $1 : 1.0 );').replace(/(get\w+LightInfo\( [^;]*;)/g, '$1 pAvant = directLight.color;');

/** Matériau de peau d'un héros (programme commun). `paraitre` : { value } de 0 à 1, le gros plan se substitue au corps par une trame. */
export function matierePeau(paraitre) {
  const { pores, teint } = cartesDePeau(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
  m.name = 'peau-gros-plan'; m.customProgramCacheKey = () => 'peau-gros-plan';
  m.onBeforeCompile = (s) => {
    bornerOmbres(s);
    Object.assign(s.uniforms, { visage: VISAGE, paraitre, rides: { value: RIDES }, pores: { value: pores }, teint: { value: teint } });
    s.vertexShader = s.vertexShader.replace('#include <common>', SOMMET_PARS).replace('#include <begin_vertex>', SOMMET);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', PARS + PARAITRE_PARS + VISAGE_PARS).replace('#include <clipping_planes_fragment>', PARAITRE).replace('#include <color_fragment>', COULEUR).replace('#include <normal_fragment_maps>', NORMALE)
      .replace('#include <roughnessmap_fragment>', 'pHuile = clamp(vPeau.y, 0.0, 1.0); pMince = vPeau.z; float roughnessFactor = clamp(0.62 - 0.2 * pHuile + 0.25 * (pPores.a - 0.5) + 0.12 * pPores.b, 0.28, 0.9);')
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment + ECLAIRER)
      .replace('#include <lights_fragment_begin>', LUMIERES).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + VISAGE_CIEL + VISAGE_CLE)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = clamp(gl_FragColor.rgb, vec3(0.0), vec3(400.0));');
  };
  return m;
}
