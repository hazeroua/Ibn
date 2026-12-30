// Matières de l'intérieur des mosquées : marbres antiques, chaux, jonc, bois peint, stuc. Un seul nuanceur, greffé sur le matériau
// physique de Three.js : brume et carte de lumière de la ville s'y appliquent comme partout.
// La couleur de sommet teinte ; `aMat` choisit la couche. L'usure est calculée sur place : salpêtre au pied des murs, suie au-dessus
// des lampes, marbre poli à hauteur d'épaule, nattes râpées sous les genoux et les fronts.
// Images : ressources/mosquee, fabriquées par outils/fabriquer_mosquee.mjs.
import * as THREE from 'three';
import { rendreImage } from '../../coeur/optique/memoire.js';
import { NEFS, PAS_RANG, PREMIER_RANG, SALLE } from './mosquee_plan.js';
import { NOMS_PIECES } from './mosquee_sculpture.js';

const NOMS = ['marbre', 'cipolin', 'granit', 'breche', 'sombre', 'travertin', 'chaux', 'jonc', 'bois', 'peint', 'stuc', 'panneau', 'tapis', 'dalles'], T = 1024, D = 512, NB = NOMS.length;
export const MQ = Object.freeze({ ...Object.fromEntries(NOMS.map((n, i) => [n, i])), verre: 14, laiton: 15, dore: 16, noir: 17 });
/** À ajouter à l'index : fil du bois tourné d'un quart sur les faces horizontales, sur les faces verticales. */
export const TOURNE_SOL = 32, TOURNE_MUR = 64;
// taille du motif (m), relief, rugosité x, rugosité + | reflet, métal, couche lue, famille d'usure (0 marbre, 1 mur, 2 natte, 3 bois, 4 rien)
const REGLAGES = {
  marbre: [1.7, 0.5, 1, -0.02, 1, 0, 0, 0], cipolin: [1.3, 0.5, 1, -0.02, 1, 0, 1, 0], granit: [0.8, 0.6, 1, 0, 0.9, 0, 2, 0], breche: [0.62, 0.5, 1, 0, 1, 0, 3, 0], sombre: [1.5, 0.5, 1, 0, 1, 0, 4, 0], travertin: [1.4, 0.8, 1, 0.08, 0.8, 0, 5, 0],
  chaux: [2.6, 1, 1, 0, 0.45, 0, 6, 1], jonc: [0.85, 1.1, 1, 0, 0.5, 0, 7, 2], bois: [1.25, 1, 1, 0, 0.7, 0, 8, 3], peint: [1.7, 0.9, 1, 0, 0.6, 0, 9, 3], stuc: [0.62, 1.15, 1, 0, 0.45, 0, 10, 4], panneau: [1.64, 1.1, 1, -0.05, 0.8, 0, 11, 3], tapis: [1.9, 1, 1, 0, 0.2, 0, 12, 4], dalles: [3.1, 0.9, 1, 0.02, 1, 0, 13, 5],
  verre: [1, 0, 0, 0.12, 1, 0, 6, 6], laiton: [0.6, 0.3, 0.3, 0.12, 1, 1, 6, 6], dore: [0.6, 0.4, 0.3, 0.2, 1, 1, 6, 6], noir: [1, 0.3, 0.6, 0.35, 0.25, 0, 6, 6],
};
const A = [], B = []; for (const n of Object.keys(MQ)) { const q = REGLAGES[n]; A.push(new THREE.Vector4(1 / q[0], q[1], q[2], q[3])); B.push(new THREE.Vector4(q[4], q[5], q[6], q[7])); }

class Tableau extends THREE.DataArrayTexture { clone() { return this; } }
function tableau(l, h, n, srgb, v) { const d = new Uint8Array(l * h * 4 * n); d.fill(255); for (let i = 0; i < d.length; i += 4) { d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; } const t = new Tableau(d, l, h, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; }
let u = null, pretes = null;
/** Suie : tache douce autour de chaque lampe, en plan, 25 cm par point. */
function carteSuie(lampes) { const L = 216, H = 92, d = new Uint8Array(L * H); for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) { const x = SALLE.x0 + (i + 0.5) / L * (SALLE.x1 - SALLE.x0), z = SALLE.z0 + (j + 0.5) / H * (SALLE.z1 - SALLE.z0); let s = 0; for (const l of lampes) { const q = (x - l.x) ** 2 + (z - l.z) ** 2; if (q < 9) s += Math.exp(-q * 1.1) * (l.force ?? 1); } d[j * L + i] = Math.min(255, s * 210); } const t = new THREE.DataTexture(d, L, H, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

/** Nuage de bruit qui se raccorde tous les seize pas : une lecture d'image au lieu de douze calculs. */
function carteNuage() { const L = 512, d = new Uint8Array(L * L), g = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (k, l) => { const q = Math.sin((k % p) * 127.1 + (l % p) * 311.7 + s) * 43758.5453; return q - Math.floor(q); }, m = h(i, j), n = h(i + 1, j), o = h(i, j + 1), r = h(i + 1, j + 1); return m + (n - m) * u + (o - m) * v + (m - n - o + r) * u * v; }; for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const X = x / 32, Y = y / 32; d[y * L + x] = 255 * (g(X, Y, 16, 1) * 0.55 + g(X * 2, Y * 2, 32, 5) * 0.29 + g(X * 4, Y * 4, 64, 9) * 0.16); } const t = new THREE.DataTexture(d, L, L, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

/** Charge les images une seule fois. `renderer` : les envoie à la carte graphique tout de suite, pour qu'entrer dans la salle ne coûte rien. */
export function preparerMatieres(renderer) {
  if (pretes) return pretes; lesUniformes();
  // Toutes les images se décodent en même temps, hors du fil du jeu ; on ne les relit qu'une par une, dans la même toile
  const ouvrir = async (nom) => { const r = await fetch(new URL(`../../../ressources/mosquee/${nom}.webp`, import.meta.url)); if (!r.ok) throw new Error(`mosquée « ${nom} » : ${r.status}`); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); }, venues = new Map([...NOMS, 'sculpture'].map((n) => { const p = ouvrir(n); p.catch(() => {}); return [n, p]; })), g = new OffscreenCanvas(T, 256 * Math.max(6, NOMS_PIECES.length)).getContext('2d', { willReadFrequently: true });
  const lire = async (nom, l, h) => { const im = await venues.get(nom); g.clearRect(0, 0, l, h); g.drawImage(im, 0, 0); im.close(); await new Promise((o) => setTimeout(o)); return g.getImageData(0, 0, l, h).data; };
  pretes = (async () => {
    const c = u.mqCouleurs.value.image.data, e = u.mqReliefs.value.image.data;
    for (let k = 0; k < NB; k++) { try { const s = await lire(NOMS[k], T, T * 1.5), n = T * T * 4, o = D * D * 4 * k; c.set(s.subarray(0, n), n * k); for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) { const i = n + (y * T + x) * 4, j = o + (y * D + x) * 4; e[j] = s[i]; e[j + 1] = s[i + 1]; e[j + 2] = s[i + 2]; e[j + 3] = s[i + D * 4]; } } catch (q) { console.warn('Mosquée :', q.message); } }
    try { u.mqSculpt.value.image.data.set(await lire('sculpture', 512, 256 * NOMS_PIECES.length)); } catch (q) { console.warn('Mosquée :', q.message); }
    for (const n of ['mqCouleurs', 'mqReliefs', 'mqSculpt']) { u[n].value.needsUpdate = true; renderer?.initTexture(u[n].value); rendreImage(u[n].value, renderer); }
  })();
  return pretes;
}
export function lesUniformes() { return (u ??= { mqCouleurs: { value: tableau(T, T, NB, true, [186, 178, 162]) }, mqReliefs: { value: tableau(D, D, NB, false, [128, 128, 180]) }, mqSculpt: { value: tableau(512, 256, NOMS_PIECES.length, false, [128, 128, 255]) }, mqSuie: { value: carteSuie([]) }, mqA: { value: A }, mqB: { value: B }, mqSol: { value: SALLE.sol - 0.05 }, mqNuage_: { value: carteNuage() }, mqHeure: { value: 12 } }); }
export function poserSuie(lampes) { lesUniformes().mqSuie.value.dispose(); u.mqSuie.value = carteSuie(lampes); }

const SOMMET_PARS = /* glsl */`#include <common>
uniform vec4 mqA[18]; uniform vec4 mqB[18]; flat varying vec4 vMqA; flat varying vec4 vMqB; flat varying vec4 vMqC; varying vec3 vMqP; varying vec3 vMqN;
#ifdef MQ_PIECE
  attribute vec4 aPierre; varying vec2 vMqUv; // couche, décalage, pièce sculptée, poli
#else
  attribute float aMat;
#endif
#ifdef MQ_UV
  varying vec2 vMqUv;
#endif`;
const SOMMET = /* glsl */`#include <defaultnormal_vertex>
{
  #ifdef MQ_PIECE
    float m_ = aPierre.x; vMqC = vec4(aPierre.y, aPierre.z, aPierre.w, 1.0); vMqUv = uv;
  #else
    float m_ = aMat; vMqC = vec4(0.0, step(63.5, m_), 0.0, 0.0); m_ -= 64.0 * vMqC.y; vMqC.w = step(31.5, m_); m_ -= 32.0 * vMqC.w;
  #endif
  #ifdef MQ_UV
    vMqUv = uv;
  #endif
  int i_ = int(m_ + 0.5); vMqA = mqA[i_]; vMqB = mqB[i_]; vMqN = objectNormal;
  vec4 p_ = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    p_ = instanceMatrix * p_; vMqN = mat3(instanceMatrix) * vMqN;
  #endif
  vMqP = (modelMatrix * p_).xyz; vMqN = normalize(mat3(modelMatrix) * vMqN);
}`;
const FRAGMENT_PARS = /* glsl */`#include <common>
uniform highp sampler2DArray mqCouleurs; uniform highp sampler2DArray mqReliefs; uniform highp sampler2DArray mqSculpt; uniform sampler2D mqSuie; uniform sampler2D mqNuage_; uniform float mqSol; uniform float mqHeure;
flat varying vec4 vMqA; flat varying vec4 vMqB; flat varying vec4 vMqC; varying vec3 vMqP; varying vec3 vMqN;
#if defined(MQ_PIECE) || defined(MQ_UV)
  varying vec2 vMqUv;
#endif
vec3 mqDelta = vec3(0.0); float mqRug = 0.6, mqAo = 1.0, mqPoli = 0.0;
float mqH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float mqNuage(vec2 p) { return texture(mqNuage_, p * 0.0625).r; }
void mqLire(vec2 p, vec2 dx, vec2 dy, out vec3 c, out vec4 r) { vec3 q = vec3(p, vMqB.z); c = textureGrad(mqCouleurs, q, dx, dy).rgb; r = textureGrad(mqReliefs, q, dx, dy); }
vec3 mqMatiere(vec3 teinte) {
  vec3 c, d = vec3(0.0); vec4 r; vec3 n = normalize(vMqN), P = vMqP; float y = P.y - mqSol; vec2 plan;
  #ifdef MQ_UV
    vec2 q = vMqUv * vMqA.x; mqLire(q, dFdx(q), dFdy(q), c, r); vec3 e1 = dFdx(P), e2 = dFdy(P); vec2 f1 = dFdx(vMqUv), f2 = dFdy(vMqUv); vec3 a = cross(e2, n), b = cross(n, e1), X = a * f1.x + b * f2.x, Y = a * f1.y + b * f2.y; float k = inversesqrt(max(max(dot(X, X), dot(Y, Y)), 1e-20)); d = (X * (r.x * 2.0 - 1.0) - Y * (r.y * 2.0 - 1.0)) * k; plan = P.xz;
  #else
    vec3 p = P * vMqA.x; p.y = y * vMqA.x;
    #ifdef MQ_PIECE
      p += vec3(vMqC.x * 3.7, vMqC.x * 5.3, vMqC.x * 7.1); float o = (vMqC.x - 0.5) * 0.9; p = vec3(p.x, p.y + (p.x + p.z) * o, p.z); // chaque bloc a été débité dans son sens
    #endif
    vec3 dx = dFdx(p), dy = dFdy(p), w3 = abs(n); ivec3 ma = w3.x > w3.y && w3.x > w3.z ? ivec3(0, 2, 1) : w3.y > w3.z ? ivec3(1, 0, 2) : ivec3(2, 0, 1), me = ma.x == 1 ? (w3.x > w3.z ? ivec3(0, 2, 1) : ivec3(2, 0, 1)) : ma.x == 0 ? (w3.y > w3.z ? ivec3(1, 0, 2) : ivec3(2, 0, 1)) : (w3.x > w3.y ? ivec3(0, 2, 1) : ivec3(1, 0, 2));
    #ifndef MQ_PIECE
      if (ma.x == 1 ? vMqC.w > 0.5 : vMqC.y > 0.5) ma.yz = ma.zy; if (me.x == 1 ? vMqC.w > 0.5 : vMqC.y > 0.5) me.yz = me.zy;
    #endif
    vec2 s = vec2(1.0, -1.0), g = clamp((vec2(w3[ma.x], w3[me.x]) - 0.5773) / 0.4227, 0.0, 1.0); g = pow(g, vec2(0.35)) + vec2(1e-3, 0.0); g /= g.x + g.y;
    mqLire(vec2(p[ma.y], p[ma.z]) * s, vec2(dx[ma.y], dx[ma.z]) * s, vec2(dy[ma.y], dy[ma.z]) * s, c, r); d[ma.y] += (r.x * 2.0 - 1.0) * g.x; d[ma.z] += (r.y * 2.0 - 1.0) * g.x;
    if (g.y > 0.04) { vec3 c2; vec4 r2; mqLire(vec2(p[me.y], p[me.z]) * s, vec2(dx[me.y], dx[me.z]) * s, vec2(dy[me.y], dy[me.z]) * s, c2, r2); c = mix(c, c2, g.y); r = mix(r, r2, g.y); d[me.y] += (r2.x * 2.0 - 1.0) * g.y; d[me.z] += (r2.y * 2.0 - 1.0) * g.y; }
    plan = ma.x == 1 ? P.xz : vec2(P.x + P.z, P.y);
  #endif
  mqRug = r.z * vMqA.z + vMqA.w; mqAo = r.a; mqDelta = d * vMqA.y; float usure = vMqB.w, gn = mqNuage(plan * 0.55); c *= teinte;
  #ifdef MQ_PIECE
  {
    vec3 t = texture(mqSculpt, vec3(vMqUv, vMqC.y)).rgb; vec3 Tn = normalize(cross(n, vec3(0.0, 1.0, 0.0)) + vec3(1e-5)); if (abs(n.y) < 0.5) { vec2 q = t.xy * 2.0 - 1.0; q = clamp(sign(q) * max(abs(q) - 0.014, 0.0), -0.96, 0.96); float z = sqrt(max(0.05, 1.0 - dot(q, q))); mqDelta += (Tn * q.x + vec3(0.0, 1.0, 0.0) * q.y) / z; } mqAo *= t.z;
    c *= mix(vec3(0.5, 0.42, 0.34), vec3(1.0), smoothstep(0.3, 0.95, t.z)); // la crasse reste dans les creux
    float epaule = smoothstep(0.75, 1.15, y) * smoothstep(1.75, 1.4, y) * vMqC.z, pied = smoothstep(0.55, 0.05, y) * (0.5 + 0.8 * gn);
    mqPoli = epaule; mqRug = mix(mqRug, 0.16, epaule * 0.85) + 0.14 * gn * (1.0 - epaule); mqDelta *= 1.0 - 0.45 * epaule; c *= mix(vec3(1.0), vec3(0.93, 0.87, 0.78), epaule * 0.8) * mix(vec3(1.0), vec3(0.62, 0.55, 0.46), pied * 0.7) * (0.86 + 0.26 * mqNuage(vec2(plan.x * 3.0, y * 0.8) + vMqC.x * 9.0));
  }
  #endif
  if (usure > 0.5 && usure < 1.5 && abs(n.y) < 0.6) { // chaux : salpêtre, humidité, reprises, mains
    float bord = 0.75 + 0.75 * mqNuage(vec2(plan.x * 0.7, 3.0)), hu = smoothstep(bord + 0.25, bord - 0.35, y + 0.35 * (gn - 0.5)), sel = smoothstep(0.42, 0.66, mqNuage(plan * vec2(5.0, 6.0))) * smoothstep(0.32, 0.0, abs(y - bord - 0.05 + 0.3 * (gn - 0.5)));
    c = mix(c, c * vec3(0.66, 0.6, 0.5), hu * 0.75); c = mix(c, vec3(0.8, 0.78, 0.73), sel * 0.55); mqRug += sel * 0.1; mqDelta *= 1.0 + hu * 0.8;
    float re = mqH(floor(plan * vec2(0.31, 0.42)) + 0.5) * 0.45 + 0.35, rx = smoothstep(0.0, 0.05, 0.36 - max(abs(fract(plan.x * 0.31) - 0.5), abs(fract(plan.y * 0.42) - 0.5)) + 0.12 * (mqNuage(plan * 2.1) - 0.5)); if (re > 0.6) c *= mix(vec3(1.0), re > 0.7 ? vec3(1.1, 1.08, 1.05) : vec3(0.88, 0.83, 0.76), rx * 0.8);
    c *= mix(1.0, 0.82, smoothstep(0.5, 0.75, mqNuage(plan * vec2(1.3, 1.9) + 4.0)) * smoothstep(1.9, 1.2, y)); c *= 0.86 + 0.28 * mqNuage(vec2(plan.x * 1.9, plan.y * 0.16)) ; // coulées
  }
  if (usure > 1.5 && usure < 2.5) { // jonc : râpé là où tombent les genoux et les fronts
    float rang = (${(PREMIER_RANG + 0.0).toFixed(2)} - P.z) / ${PAS_RANG.toFixed(2)}, zf = fract(rang + 0.5) - 0.5, genou = exp(-pow((zf + 0.27) * 7.0, 2.0)), front = exp(-pow((zf + 0.62) * 9.0, 2.0)) + exp(-pow((zf - 0.38) * 9.0, 2.0)), pas = 0.45 + 0.55 * cos((P.x + 3.1 * mqH(vec2(floor(rang + 0.5), 2.0))) * 10.47);
    float u_ = clamp((genou + front * 0.55) * pas * smoothstep(0.25, 0.6, gn + 0.12), 0.0, 1.0); c = mix(c, vec3(dot(c, vec3(0.4, 0.45, 0.15))) * vec3(1.24, 1.02, 0.7) * 1.06, u_ * 0.55); mqDelta *= 1.0 - 0.6 * u_; mqRug = max(mqRug, 0.66); c *= mix(0.86, 1.08, mqNuage(P.xz * 1.7 + 11.0));
  }
  if (usure > 4.5 && usure < 5.5) { mqPoli = 0.7; mqRug += 0.18 * (gn - 0.4); c *= 0.75 + 0.4 * gn; }
  // Suie des lampes à huile : elle monte, noircit les arcs, les poutres et le plafond
  vec2 us = vec2((P.x - (${SALLE.x0.toFixed(2)})) / ${(SALLE.x1 - SALLE.x0).toFixed(2)}, (P.z - (${SALLE.z0.toFixed(2)})) / ${(SALLE.z1 - SALLE.z0).toFixed(2)}); float su = texture(mqSuie, us).r * smoothstep(2.9, 5.2, y) * (0.45 + 0.8 * mqNuage(plan * 1.1 + 5.0)); c *= mix(vec3(1.0), vec3(0.34, 0.27, 0.21), clamp(su, 0.0, 0.88));
  return c * mix(1.0, mqAo, 0.8);
}`;
const COTE = NEFS[0].l, AXE = NEFS[7].l / 2;
/** Reflets du jour sur le poli : baies de la qibla et portes de la cour, retrouvées par le calcul ; les bords fondent avec la distance. */
const REFLET = /* glsl */`
#if NUM_HEMI_LIGHTS > 0
{
  float net = 1.0 - smoothstep(0.1, 0.62, roughnessFactor); if (net > 0.02 && vMqP.z < ${SALLE.z1.toFixed(1)} && vMqP.z > ${SALLE.z0.toFixed(1)} && vMqP.x > ${SALLE.x0.toFixed(1)} && vMqP.x < ${SALLE.x1.toFixed(1)}) {
    vec3 v_ = normalize(vMqP - cameraPosition), n_ = normalize(normal * mat3(viewMatrix) * 0.14 + normalize(vMqN) * 0.86), r_ = reflect(v_, n_); float f_ = (0.045 + 0.955 * pow(1.0 - clamp(dot(-v_, n_), 0.0, 1.0), 5.0)) * net * mix(1.0, 0.35, step(0.5, vMqB.w)), sud = step(0.0, r_.z), t_ = ((sud > 0.5 ? ${SALLE.z1.toFixed(2)} : ${SALLE.z0.toFixed(2)}) - vMqP.z) / (abs(r_.z) < 0.02 ? 0.02 : r_.z);
    vec3 h_ = vMqP + r_ * t_; float fl = 0.35 + (0.12 + roughnessFactor) * t_ * 0.5, xa = h_.x - (${SALLE.axe.toFixed(2)}), k_ = abs(xa) - ${AXE.toFixed(3)}, dx_ = k_ < 0.0 ? abs(xa) : abs(fract(k_ / ${COTE.toFixed(3)}) - 0.5) * ${COTE.toFixed(3)}, yy = h_.y - mqSol, lx = sud > 0.5 ? 0.4 : (k_ < 0.0 ? 1.5 : 1.05), y0 = sud > 0.5 ? 4.35 : 0.0, y1 = sud > 0.5 ? 6.1 : 3.4;
    float l_ = smoothstep(lx + fl, lx - fl, dx_) * smoothstep(y0 - fl, y0 + fl, yy) * smoothstep(y1 + fl, y1 - fl, yy) * min(1.0, (lx * 2.0) / (fl * 2.0 + 0.4)) / (1.0 + t_ * 0.05) * step(abs(h_.x - (${((SALLE.x0 + SALLE.x1) / 2).toFixed(2)})), ${((SALLE.x1 - SALLE.x0) / 2).toFixed(2)});
    outgoingLight += (hemisphereLights[0].skyColor * 0.6 + uClRebond * (sud > 0.5 ? 0.25 : 0.7)) * (l_ * f_ * 0.75 * mqAo) + clPlus * (f_ * 0.12);
  }
}
#endif
`;
/** Verre des lampes : il s'éclaire à la même minute que sa flamme (même tirage que les lanternes de chantier.js). */
const VERRE = /* glsl */`
if (vMqB.w > 5.5 && vMqB.y < 0.5 && vMqA.w < 0.2) { vec2 c_ = floor(vMqP.xz / 4.0 + 0.5); float q_ = fract(sin(dot(c_, vec2(12.9898, 78.233))) * 43758.5), a_ = mqHeure > 12.0 ? smoothstep(0.0, 0.02, mqHeure - 17.5 - q_ * 1.3) : 1.0 - smoothstep(0.0, 0.02, mqHeure - 4.8 - q_ * 1.1); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.62, 0.3) * a_ * 1.5; }
`;

function greffer(s) {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', SOMMET_PARS).replace('#include <defaultnormal_vertex>', SOMMET);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAGMENT_PARS).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mqMatiere(diffuseColor.rgb);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mqRug, 0.07, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMqB.y;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + mat3(viewMatrix) * mqDelta);')
    .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(/(void RE_Direct_Physical\([^{]*\{)/, '$1\n  if (max(directLight.color.r, directLight.color.g) < 1e-4 || dot(geometryNormal, directLight.direction) <= 0.0) return;'))
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = mix(vMqB.x, 1.0, vMqB.y); material.specularColor *= vMqB.x; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, vMqB.y);')
    .replace('#include <opaque_fragment>', VERRE + REFLET + '#include <opaque_fragment>\ngl_FragColor.rgb = clamp(gl_FragColor.rgb, vec3(0.0), vec3(400.0));');
}
/** genre : 'piece' (pierres sculptées, instanciées), 'uv' (nattes et tapis), sinon projection sur les axes. */
export function creerMatiereMosquee(genre = '') {
  lesUniformes(); const m = new THREE.MeshStandardMaterial({ vertexColors: genre !== 'piece', roughness: 1, metalness: 0, side: genre === 'uv' ? THREE.DoubleSide : THREE.FrontSide, shadowSide: genre === 'piece' ? THREE.FrontSide : THREE.DoubleSide });
  // Les nattes passent devant le pavé de la ville, qui se décale lui aussi
  m.defines = { STANDARD: '' }; if (genre === 'piece') m.defines.MQ_PIECE = ''; if (genre === 'uv') { m.defines.MQ_UV = ''; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6; } m.onBeforeCompile = greffer; m.customProgramCacheKey = () => 'mosquee|' + genre; m.name = 'mosquee ' + genre; return m;
}
