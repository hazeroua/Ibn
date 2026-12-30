/**
 * Matières du jeu : un seul matériau physique, des couches photographiées (Poly Haven, CC0).
 *
 * La teinte vient de la couleur de sommet, la matière de l'attribut de sommet `aMat` (un flottant,
 * voir MATIERES) ou de l'option `matiere`. Les images se chargent en arrière-plan ; en attendant, la
 * surface est lisse. Attendre `matieresPretes` avant une capture.
 *
 *   creerMatiere({ matiere?, uv?, echelle?, relief?, simple?, ...options de MeshStandardMaterial })
 *   habiller(materiau, { matiere?, uv?, echelle?, relief?, simple? })   greffe sur un matériau existant (os compris)
 *
 *   matiere : index fixe, quand la géométrie n'a pas `aMat`
 *   uv      : utilise l'attribut `uv`, compté en mètres. Sans lui, projection sur les axes de l'objet au
 *             repos : la matière suit donc les os, sans coutures ni dépliage
 *   simple  : ni relief ni variation à grande échelle (foule, lointains)
 *   bati    : murs et mobilier de la ville : usure, coulures, pied sali (voir matieres_bati.js)
 *   echelle : multiplie la taille du motif · relief : multiplie la force du relief
 */
import * as THREE from 'three';
import { BATI_PARS } from './matieres_bati.js';
import { uVent } from './brume.js';
import { uMeteo } from '../vivant/uniformes.js';

const NOMS = ['chaux', 'chaux_lisse', 'pierre', 'pierre_taillee', 'tapis', 'laine', 'cuir', 'satin', 'bois', 'bois_fonce', 'roche', 'sable', 'sable_humide', 'terre', 'ecorce', 'pave', 'peau', 'metal', 'poil'];
const TAILLE = 512, COUCHES = NOMS.length;

/** Index à écrire dans `aMat`. Les derniers réutilisent des couches existantes. */
export const MATIERES = Object.freeze({ ...Object.fromEntries(NOMS.map((n, i) => [n, i])), oeil: 19, neige: 20, ivoire: 21, pierre_lisse: 22, pise: 23, zellige: 24, toile: 25 });

// couche, taille du motif (m), relief, contraste | rugosité x, rugosité +, métal, lustre | peau, reflet, usure, neige
const REGLAGES = [
  ['chaux', 1.6, 1.1, 1.1, 1, 0, 0, 0, 0, 0.5, 0.5, 0], ['chaux_lisse', 1.8, 1, 1.4, 1, 0.2, 0, 0, 0, 0.5, 0.45, 0],
  ['pierre', 2.4, 1.2, 1, 1, 0, 0, 0, 0, 0.6, 0.4, 0], ['pierre_taillee', 2.2, 1.1, 0.85, 1, 0.3, 0, 0, 0, 0.6, 0.35, 0],
  ['tapis', 0.55, 1.3, 0.75, 0.6, 0.4, 0, 0.55, 0, 0.25, 0.4, 0], ['laine', 0.32, 1.7, 1.5, 0.6, 0.4, 0, 0.6, 0, 0.3, 0.45, 0],
  ['cuir', 0.6, 1.5, 1.1, 0.85, -0.12, 0, 0, 0, 0.9, 0.5, 0], ['satin', 0.5, 1.6, 1.3, 0.9, 0, 0, 0.35, 0, 0.8, 0.3, 0],
  ['bois', 1.1, 1.1, 1, 0.9, -0.05, 0, 0, 0, 0.8, 0.4, 0], ['bois_fonce', 1.3, 2, 1.5, 0.74, -0.03, 0, 0, 0, 0.9, 0.5, 0],
  ['roche', 5, 1.2, 0.8, 1, 0, 0, 0, 0, 0.5, 0.35, 0], ['sable', 1.6, 1, 1, 1, 0, 0, 0, 0, 0.4, 0.4, 0],
  ['sable_humide', 1.6, 1, 1, 0.8, 0, 0, 0, 0, 0.8, 0.4, 0], ['terre', 2, 1.1, 1, 1, 0.1, 0, 0, 0, 0.4, 0.5, 0],
  ['ecorce', 0.9, 1.3, 1, 1, 0.1, 0, 0, 0, 0.5, 0.35, 0], ['pave', 2, 1.1, 0.9, 1, -0.1, 0, 0, 0, 0.7, 0.4, 0],
  ['peau', 0.085, 0.42, 0.8, 0.85, 0.02, 0, 0, 1, 0.75, 0.12, 0], ['metal', 0.5, 0.55, 1, 0.95, 0, 1, 0, 0, 1, 0.4, 0],
  ['poil', 0.12, 1.2, 1.2, 0.8, 0.1, 0, 0.8, 0, 0.5, 0.2, 0],
  ['peau', 0.2, 0, 0, 0, 0.07, 0, 0, 0.35, 1, 0, 0], ['sable', 0.9, 0.7, 0.5, 0.2, 0.42, 0, 0, 0.3, 0.7, 0.15, 1],
  ['satin', 0.4, 0.3, 0.5, 0.2, 0.26, 0, 0, 0.45, 1, 0.25, 0],
  ['sable', 1.1, 0.75, 0.7, 0.9, -0.05, 0, 0, 0, 0.6, 0.35, 0], ['terre', 1.7, 1.5, 1.35, 1, 0.1, 0, 0, 0, 0.3, 0.4, 0],
  ['chaux_lisse', 1.8, 0.5, 0.5, 0.3, 0.08, 0, 0, 0, 0.95, 0.2, 0], // zellige : le reflet 0,95 le désigne dans matieres_bati.js
  ['laine', 0.26, 1.5, 1.1, 0.6, 0.4, 0, 0.45, 0, 0.3, 0.45, 2], // toile tendue : le soleil passe au travers (dernière colonne : 2)
];
const A = [], B = [], C = [];
for (const [n, taille, relief, contraste, rm, ra, metal, lustre, peau, reflet, usure, neige] of REGLAGES) {
  A.push(new THREE.Vector4(NOMS.indexOf(n), 1 / taille, relief, contraste));
  B.push(new THREE.Vector4(rm, ra, metal, lustre)); C.push(new THREE.Vector4(peau, reflet, usure, neige));
}

function tableau(r, v, b, a) {
  const d = new Uint8Array(TAILLE * TAILLE * 4 * COUCHES);
  for (let i = 0; i < d.length; i += 4) { d[i] = r; d[i + 1] = v; d[i + 2] = b; d[i + 3] = a; }
  const t = new THREE.DataArrayTexture(d, TAILLE, TAILLE, COUCHES);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}
/** Couleur : 0,5 x racine(couleur / moyenne), et occlusion. Relief : normale x et y, rugosité, luminance. */
const couleurs = tableau(128, 128, 128, 255), reliefs = tableau(128, 128, 200, 128);
const uniformes = { matCouleurs: { value: couleurs }, matReliefs: { value: reliefs }, matA: { value: A }, matB: { value: B }, matC: { value: C }, matDetail: { value: 1 } };

/** Pour les sols, qui mêlent plusieurs matières dans leur propre nuanceur : mêmes images, mêmes réglages. */
export const uniformesMatieres = { matCouleurs: uniformes.matCouleurs, matReliefs: uniformes.matReliefs, matDetail: uniformes.matDetail };
export const GLSL_COUCHES = /* glsl */`
uniform highp sampler2DArray matCouleurs; uniform highp sampler2DArray matReliefs; uniform float matDetail;
struct Couche { vec3 c; float o; vec2 n; float r; }; // couleur / moyenne, occlusion, relief, rugosité
/** p en mètres ; dx, dy : ses dérivées ; taille du motif en mètres. */
Couche lireCouche(vec2 p, float couche, float taille, vec2 dx, vec2 dy) {
  vec3 u = vec3(p.x / taille, -p.y / taille, couche); vec2 a = vec2(dx.x, -dx.y) / taille, b = vec2(dy.x, -dy.y) / taille;
  vec4 c = textureGrad(matCouleurs, u, a, b), r = textureGrad(matReliefs, u, a, b);
  return Couche(c.rgb * c.rgb * 4.0, c.a, r.xy * 2.0 - 1.0, r.z);
}
/** Tache douce de 0 à 1, tirée de la luminance d'une photo : k règle le contraste. */
float nuance(vec2 u, float couche, float k, vec2 dx, vec2 dy) { return clamp((textureGrad(matReliefs, vec3(u, couche), dx, dy).a - 0.5) * k + 0.5, 0.0, 1.0); }`;

async function charger() {
  const lire = async (nom, k) => {
    const rep = await fetch(new URL(`../../ressources/matieres/${nom}.webp`, import.meta.url));
    if (!rep.ok) throw new Error(`matière « ${nom} » : ${rep.status}`);
    const image = await createImageBitmap(new Blob([await rep.arrayBuffer()], { type: 'image/webp' }), { colorSpaceConversion: 'none' });
    const c = new OffscreenCanvas(TAILLE, TAILLE * 5), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(image, 0, 0); image.close();
    const s = g.getImageData(0, 0, TAILLE, TAILLE * 5).data, n = TAILLE * TAILLE * 4, o = n * k, d = couleurs.image.data, e = reliefs.image.data;
    for (let i = 0; i < n; i += 4) {
      d[o + i] = s[i]; d[o + i + 1] = s[i + 1]; d[o + i + 2] = s[i + 2]; d[o + i + 3] = s[n * 4 + i];
      e[o + i] = s[n + i]; e[o + i + 1] = s[n * 2 + i]; e[o + i + 2] = s[n * 3 + i]; e[o + i + 3] = (s[i] * 77 + s[i + 1] * 151 + s[i + 2] * 28) >> 8;
    }
  };
  await Promise.all(NOMS.map((n, k) => lire(n, k).catch((e) => console.warn('Matières :', e.message))));
  couleurs.needsUpdate = reliefs.needsUpdate = true;
}
/** Tenue quand toutes les images sont en place. Ne rejette jamais. */
export const matieresPretes = charger();

/** 0 : couleur seule · 1 : relief complet. Suit la qualité du jeu. */
export function reglerMatieres(niveau) { uniformes.matDetail.value = niveau > 0 ? 1 : 0; }

const SOMMET_PARS = /* glsl */`#include <common>
uniform vec4 matA[26]; uniform vec4 matB[26]; uniform vec4 matC[26];
flat varying vec4 vMatA; flat varying vec4 vMatB; flat varying vec4 vMatC;
#ifdef MAT_FIXE
#else
  attribute float aMat;
#endif
#ifdef MAT_UV
  varying vec2 vMatUv;
#else
  varying vec3 vMatP; varying vec3 vMatN; varying mat3 vMatAxes;
#endif`;
const SOMMET = /* glsl */`#include <defaultnormal_vertex>
{
  #ifdef MAT_FIXE
    int im_ = MAT_FIXE;
  #else
    int im_ = int(aMat + 0.5);
  #endif
  vMatA = matA[im_]; vMatB = matB[im_]; vMatC = matC[im_];
  vMatA.y *= MAT_ECHELLE; vMatA.z *= MAT_RELIEF;
  #ifdef MAT_UV
    vMatUv = uv * vMatA.y;
  #else
    vMatP = position; vMatN = normal; vMatAxes = normalMatrix;
    #ifdef USE_INSTANCING
      vMatP = position * length(instanceMatrix[0].xyz) + fract(instanceMatrix[3].xyz * 1.37) * 3.0;
      vMatAxes = vMatAxes * mat3(instanceMatrix);
    #endif
    #ifdef USE_SKINNING
      vMatAxes = vMatAxes * mat3(skinMatrix);
    #endif
  #endif
}`;

const FRAGMENT_PARS = /* glsl */`#include <common>
#ifdef MAT_BATI
  uniform vec4 uVent; uniform vec4 uMeteo; float batiMouille = 0.0;
#endif
uniform highp sampler2DArray matCouleurs; uniform highp sampler2DArray matReliefs; uniform float matDetail;
flat varying vec4 vMatA; flat varying vec4 vMatB; flat varying vec4 vMatC;
#ifdef MAT_UV
  varying vec2 vMatUv;
#else
  varying vec3 vMatP; varying vec3 vMatN; varying mat3 vMatAxes;
#endif
vec4 matC_, matR_; float matToile = 0.0, matTrame = 0.0; vec3 matDelta = vec3(0.0); float matPeau = 0.0, matLustre = 0.0, matOmbre = 1.0; vec3 matLisse = vec3(0.0, 0.0, 1.0), matTeinte = vec3(1.0);
/**
 * À quelques mètres, le grain fin se fond dans sa moyenne et tout devient un aplat. On relit alors la même photo, plus grande :
 * nœuds du bois, feutrage de la laine, bosses de l'enduit restent là. Une toile tendue prend à la place de longs plis.
 * Renvoie sa force ; m : relief, rugosité, clarté.
 */
float grainMoyen(vec2 u, vec2 gx, vec2 gy, out vec4 m) {
  m = vec4(0.5); if (matDetail < 0.5 || vMatC.x > 0.3 || vMatA.x > 17.5) return 0.0;
  if (vMatC.w > 1.5) { vec2 e = vec2(0.42, 0.06) / vMatA.y; matToile = 1.0; m = textureLod(matReliefs, vec3(u * e, 13.0), 4.6); m.xy = clamp((m.xy - 0.5) * 3.2 + 0.5, 0.0, 1.0); matTrame = clamp(0.5 + (m.a - 0.5) * 3.0 + 0.5 * matC_.g * 2.0 * 0.5, 0.45, 1.5); return 1.1; }
  float lod = 0.5 * log2(max(dot(gx, gx), dot(gy, gy)) * 262144.0), w = smoothstep(0.6, 3.0, lod) * (1.0 - smoothstep(24.0, 50.0, vViewPosition.z)); if (w < 0.03) return 0.0;
  float s = clamp(0.7 / vMatA.y, 0.2, 0.55); mat2 t = mat2(0.93, 0.36, -0.36, 0.93) * s; m = textureLod(matReliefs, vec3(t * u + 0.31, vMatA.x), max(0.0, lod + log2(s) - 0.7));
  matC_.rgb *= mix(1.0, clamp(m.a * 2.0, 0.6, 1.45), w * 0.75 * min(vMatA.w, 1.2)); matR_.z = clamp(matR_.z - (m.a - 0.5) * 0.7 * w, 0.05, 1.0); return w;
}
/** Lit la matière : matC_ couleur et occlusion, matR_ relief, rugosité ; matDelta : écart de normale (repère vue). */
void lireMatiere() {
  #ifdef MAT_UV
    vec3 q = vec3(vMatUv, vMatA.x);
    matC_ = texture(matCouleurs, q); matR_ = texture(matReliefs, q);
    vec3 dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition); vec2 d1 = dFdx(vMatUv), d2 = dFdy(vMatUv);
    vec3 n = normalize(cross(dp1, dp2)), a = cross(dp2, n), b = cross(n, dp1);
    vec3 T = a * d1.x + b * d2.x, H = a * d1.y + b * d2.y; float k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20));
    matDelta = (T * (matR_.x * 2.0 - 1.0) + H * (matR_.y * 2.0 - 1.0)) * k;
    vec4 m_; float g_ = grainMoyen(vMatUv, d1, d2, m_); matDelta += (T * (m_.x * 2.0 - 1.0) + H * (m_.y * 2.0 - 1.0)) * (k * g_);
    vec2 grand = vMatUv * 0.137;
  #else
    // Les deux axes dominants seulement (d'après I. Quilez), gradients pris avant le choix
    vec3 p = vMatP * vMatA.y, dx = dFdx(p), dy = dFdy(p), n = abs(vMatN);
    ivec3 ma = n.x > n.y && n.x > n.z ? ivec3(0, 1, 2) : n.y > n.z ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
    ivec3 mi = n.x < n.y && n.x < n.z ? ivec3(0, 1, 2) : n.y < n.z ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
    ivec3 me = ivec3(3) - mi - ma;
    // y du monde toujours vers le haut de l'image pour les faces verticales
    ivec2 ua = ma.x == 0 ? ivec2(2, 1) : ma.x == 1 ? ivec2(0, 2) : ivec2(0, 1), ue = me.x == 0 ? ivec2(2, 1) : me.x == 1 ? ivec2(0, 2) : ivec2(0, 1);
    vec3 qa = vec3(p[ua.x], p[ua.y], vMatA.x), qe = vec3(p[ue.x] + 0.37, p[ue.y] + 0.61, vMatA.x);
    vec2 w = clamp((vec2(n[ma.x], n[me.x]) - 0.5773) / 0.4227, 0.0, 1.0); w = pow(w, vec2(0.25)) + vec2(1e-3, 0.0); w /= w.x + w.y;
    vec2 xa = vec2(dx[ua.x], dx[ua.y]), ya = vec2(dy[ua.x], dy[ua.y]);
    matC_ = textureGrad(matCouleurs, qa, xa, ya); matR_ = textureGrad(matReliefs, qa, xa, ya);
    vec3 d = vec3(0.0); d[ua.x] += (matR_.x * 2.0 - 1.0) * w.x; d[ua.y] += (matR_.y * 2.0 - 1.0) * w.x;
    if (w.y > 0.04) {
      vec2 xe = vec2(dx[ue.x], dx[ue.y]), ye = vec2(dy[ue.x], dy[ue.y]);
      vec4 c2 = textureGrad(matCouleurs, qe, xe, ye), r2 = textureGrad(matReliefs, qe, xe, ye);
      matC_ = mix(matC_, c2, w.y); matR_ = mix(matR_, r2, w.y); d[ue.x] += (r2.x * 2.0 - 1.0) * w.y; d[ue.y] += (r2.y * 2.0 - 1.0) * w.y;
    }
    vec4 m_; float g_ = grainMoyen(qa.xy, xa, ya, m_); d[ua.x] += (m_.x * 2.0 - 1.0) * g_; d[ua.y] += (m_.y * 2.0 - 1.0) * g_;
    matDelta = vMatAxes * d * inversesqrt(max(dot(vMatAxes[0], vMatAxes[0]), 1e-8));
    vec2 grand = vec2(p[ua.x], p[ua.y]) * 0.137;
  #endif
  matOmbre = 1.0;
  #ifndef MAT_SIMPLE
    matOmbre = textureLod(matReliefs, vec3(grand, 13.0), 2.0).a * 2.0; // usure : grandes taches de terre
    matOmbre = clamp(1.0 + (matOmbre * matOmbre - 1.0) * vMatC.z * 2.6, 0.45, 1.4);
  #endif
}`;

const COULEUR = /* glsl */`#include <color_fragment>
lireMatiere();
{
  vec3 r = matC_.rgb * matC_.rgb * 4.0; // l'inverse de l'encodage : couleur / moyenne
  diffuseColor.rgb *= max(vec3(0.0), 1.0 + (r - 1.0) * vMatA.w) * mix(1.0, matC_.a, 0.75) * matOmbre;
  #ifdef MAT_BATI
    diffuseColor.rgb *= MAT_BATI;
    if (matDetail > 0.5) vieillir(diffuseColor.rgb);
    batiEau = step(vMatB.x, 0.001) * step(abs(vMatB.y - 0.07), 0.002) * step(0.9, vMatN.y); if (batiEau > 0.5) diffuseColor.rgb = vec3(0.013, 0.021, 0.017); // eau : tout vient du reflet
    if (uMeteo.x > 0.01) { // pluie : les dessus luisent, les murs foncent par longues coulées ; rien à l'abri
      lireClarte(-vViewPosition, normalize(vNormal)); float dessus_ = smoothstep(0.35, 0.8, vMatN.y), coule = textureLod(matReliefs, vec3((vMatP.x + vMatP.z) * 0.42, vMatP.y * 0.035, 11.0), 2.0).a;
      batiMouille = uMeteo.x * smoothstep(0.2, 0.55, clCiel) * mix(0.25 + 0.75 * smoothstep(0.42, 0.62, coule + 0.10 * uMeteo.y + 0.12 * exp(-max(vMatP.y, 0.0))), 1.0, dessus_); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.54, 0.52), batiMouille);
    }
  #endif
  matPeau = vMatC.x; matLustre = vMatB.w;
  #ifdef MAT_BATI
    if (batiEau > 0.5) matPeau = 0.0;
  #endif
  matTeinte = diffuseColor.rgb;
}`;
const RUGOSITE = 'float roughnessFactor = clamp(matR_.z * vMatB.x + vMatB.y + (1.0 - matOmbre) * 0.1, 0.05, 1.0);\n#ifdef MAT_BATI\n  roughnessFactor = mix(min(1.0, roughnessFactor + batiRug), 0.3, batiMouille * 0.75);\n#endif';
const METAL = 'float metalnessFactor = vMatB.z;';
const NORMALE = /* glsl */`#include <normal_fragment_maps>
matLisse = normal;
#ifndef MAT_SIMPLE
  if (matDetail > 0.5) normal = normalize(normal + matDelta * vMatA.z);
#else
  if (matDetail > 0.5 && vMatC.x < 0.3 && vMatA.x < 17.5) normal = normalize(normal + matDelta * (vMatA.z * 0.8));
#endif
  if (matToile > 0.5) matLisse = normal;`;

const DIRECT_AVANT = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );';
/** Peau : le rouge diffuse plus loin que le bleu et passe l'arête de l'ombre. Laine, poil : duvet éclairé en lisière. */
const DIRECT_APRES = /* glsl */`
  vec3 irrDiffuse = irradiance;
  if (matPeau > 0.0) {
    vec3 w = vec3(0.42, 0.16, 0.08) * matPeau; float lisse_ = dot(matLisse, directLight.direction), fin_ = dot(geometryNormal, directLight.direction);
    vec3 l = saturate((mix(vec3(fin_), vec3(lisse_), vec3(0.75, 0.4, 0.2)) + w) / (1.0 + w)); irrDiffuse = directLight.color * mix(l, l * l, w) ;
  }
  reflectedLight.directDiffuse += irrDiffuse * diffuseBRDF * ( 1.0 - F );
  if (matLustre > 0.0) {
    float bord = 1.0 - saturate(dot(matLisse, geometryViewDir)); bord *= bord * bord;
    float dos = saturate(dot(-directLight.direction, geometryViewDir)), l = saturate((dot(matLisse, directLight.direction) + 0.35) / 1.35);
    reflectedLight.directDiffuse += directLight.color * l * bord * (0.35 + 1.3 * dos * dos) * matLustre * (matTeinte * 0.7 + 0.035) * RECIPROCAL_PI;
  }
  if (matToile > 0.5) { // le soleil traverse la toile : sa couleur se resserre, les plis et l'ombre de ce qui passe au-dessus se lisent par en dessous
    float t_ = saturate(-dot(matLisse, directLight.direction)); vec3 c_ = matTeinte * matTeinte / max(max(matTeinte.r, max(matTeinte.g, matTeinte.b)), 0.02);
    reflectedLight.directDiffuse += directLight.color * mix(matTeinte, c_, 0.6) * (t_ * matTrame * 0.34 * RECIPROCAL_PI);
  }`;

/** À l'ombre, une toile laisse encore filtrer le ciel : dessous, jamais un trou noir ni un gris uni. */
const FILTRE = /* glsl */`#if NUM_HEMI_LIGHTS > 0
if (matToile > 0.5) outgoingLight += matTeinte * hemisphereLights[0].skyColor * (RECIPROCAL_PI * 1.3 * sqrt(clCiel) * matTrame * saturate(0.5 - 0.9 * dot(matLisse, viewMatrix[1].xyz)));
#endif
`;
const EAU = FILTRE + /* glsl */`#if defined(MAT_BATI) && defined(USE_FOG) && NUM_HEMI_LIGHTS > 0
if (batiEau > 0.5) {
  vec3 q = ((vec4(-vViewPosition, 1.0) - viewMatrix[3]) * viewMatrix).xyz, vue = normalize(cameraPosition - q); float t = uVent.z;
  vec2 r = vec2(cos(q.x * 21.0 + q.z * 9.0 + t * 1.9) + 0.6 * cos(q.x * 43.0 - q.z * 31.0 - t * 2.7), cos(q.z * 23.0 - q.x * 8.0 + t * 1.6) + 0.6 * cos(q.z * 39.0 + q.x * 27.0 + t * 3.1)) * 0.016;
  vec3 n = normalize(vec3(r.x, 1.0, r.y)), d = reflect(-vue, n); float f = 0.025 + 0.975 * pow(1.0 - max(dot(vue, n), 0.0), 5.0);
  outgoingLight += mix(hemisphereLights[0].groundColor * 0.35 * clCiel, hemisphereLights[0].skyColor * 0.75 * (0.25 + 0.75 * clCiel), smoothstep(0.05, 0.45, d.y)) * f;
} else if (batiMouille > 0.05) { // reflet du ciel sur ce qui est mouillé
  vec3 vue = normalize(vViewPosition); float f = 0.03 + 0.7 * pow(1.0 - max(dot(vue, normal), 0.0), 5.0); vec3 d = reflect(-vue, normal) * mat3(viewMatrix);
  outgoingLight += hemisphereLights[0].skyColor * (0.7 * clCiel * smoothstep(-0.1, 0.5, d.y) * f * batiMouille);
}
#endif
`;
function greffer(s) {
  Object.assign(s.uniforms, uniformes, uVent, uMeteo);
  s.vertexShader = s.vertexShader.replace('#include <common>', SOMMET_PARS).replace('#include <defaultnormal_vertex>', SOMMET);
  let physique = THREE.ShaderChunk.lights_physical_pars_fragment;
  if (physique.includes(DIRECT_AVANT)) physique = physique.replace(DIRECT_AVANT, DIRECT_APRES); else console.warn('Matières : éclairage de Three.js modifié, peau et lustre inactifs.');
  // Une lumière éteinte, hors de portée, masquée ou derrière la surface ne coûte rien
  physique = physique.replace(/(void RE_Direct_Physical\([^{]*\{)/, '$1\n  if (max(directLight.color.r, directLight.color.g) < 1e-4 || (matPeau <= 0.0 && matLustre <= 0.0 && dot(geometryNormal, directLight.direction) <= 0.0)) return;');
  const lumieres = THREE.ShaderChunk.lights_fragment_begin.replaceAll('( directLight.visible && receiveShadow )', '( directLight.visible && receiveShadow && max( directLight.color.r, directLight.color.b ) > 0.004 && dot( geometryNormal, directLight.direction ) > ( matToile > 0.5 ? -2.0 : matPeau > 0.0 || matLustre > 0.0 ? -0.43 : 0.0 ) )').replaceAll('vDirectionalShadowCoord[ i ] )', 'vDirectionalShadowCoord[ i ] - vec4( 0.0, 0.0, matToile * 0.0006, 0.0 ) )'); // une toile ne se fait pas d'ombre à elle-même
  // Le reflet des matières sourdes est retenu : une laine ne brille pas
  s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAGMENT_PARS).replace('#include <color_pars_fragment>', `#include <color_pars_fragment>\n#ifdef MAT_BATI\n${BATI_PARS}\n#endif`).replace('#include <color_fragment>', COULEUR)
    .replace('#include <roughnessmap_fragment>', RUGOSITE).replace('#include <metalnessmap_fragment>', METAL).replace('#include <normal_fragment_maps>', NORMALE)
    .replace('#include <lights_physical_pars_fragment>', physique).replace('#include <lights_fragment_begin>', lumieres)
    .replace('#include <opaque_fragment>', EAU + '#include <opaque_fragment>\ngl_FragColor.rgb = clamp(gl_FragColor.rgb, vec3(0.0), vec3(400.0));') // un reflet au ras d'une flamme ne doit pas saturer l'image HDR
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularF90 = mix(vMatC.y, 1.0, vMatB.z); material.specularColor *= vMatC.y; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, vMatB.z);`);
}

/** Greffe les matières sur un matériau existant ; ses autres réglages sont gardés. */
export function habiller(materiau, { matiere, uv = false, echelle = 1, relief = 1, simple = false, bati = 0 } = {}) {
  const d = materiau.defines ??= {}, avant = materiau.onBeforeCompile, cle = `matieres|${matiere ?? 's'}|${+uv}|${echelle}|${relief}|${+simple}|${bati}`;
  if (matiere !== undefined) d.MAT_FIXE = Math.round(matiere);
  if (uv) d.MAT_UV = ''; if (simple) d.MAT_SIMPLE = ''; if (bati) d.MAT_BATI = bati.toFixed(1); // facteur des couleurs rangées sur 16 bits
  d.MAT_ECHELLE = (1 / echelle).toFixed(4); d.MAT_RELIEF = relief.toFixed(3);
  const cleAvant = materiau.customProgramCacheKey?.call(materiau) ?? '';
  materiau.onBeforeCompile = function (s, r) { avant?.call(this, s, r); greffer(s); };
  materiau.customProgramCacheKey = () => cle + cleAvant;
  materiau.needsUpdate = true;
  return materiau;
}

const cache = new Map();
/** Matériau physique prêt à l'emploi, partagé entre les appels aux options identiques (sauf s'il a une image). */
export function creerMatiere({ matiere, uv, echelle, relief, simple, ...reste } = {}) {
  const partage = Object.values(reste).every((v) => typeof v !== 'object'), cle = JSON.stringify([matiere, uv, echelle, relief, simple, partage ? reste : 0]);
  if (partage && cache.has(cle)) return cache.get(cle);
  const m = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...reste }), { matiere, uv, echelle, relief, simple });
  m.name = 'matiere'; m.userData.partage = partage;
  if (partage) cache.set(cle, m);
  return m;
}
