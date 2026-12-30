// Matières des êtres vivants : celles du jeu (src/coeur/matieres.js), plus un relief fin propre
// aux corps (rides, plis) lu dans l'attribut `aRide` : u, v, couche + force (de 0 à 0,99), neige (0 à 1).
import * as THREE from 'three';
import { habiller, MATIERES } from '../../coeur/matieres.js';
import { RIDES } from './reliefs.js';
import { VISAGE, VISAGE_PARS, VISAGE_CLE } from './lumiere_visage.js';
import { MESURE_PARS, MESURE_SOMMET, MESURE_NORMALE } from './etoffes_mesure.js';
import { uniformesEtoffes, ETOFFE_SOMMET_PARS, ETOFFE_SOMMET, ETOFFE_PARS, ETOFFE_FRAGMENT, ETOFFE_REFLET } from './etoffes.js';

export { MATIERES };
const rides = { value: RIDES };

/**
 * Un nuanceur ne lit que 16 textures, et chaque lampe à ombre en prend une. Au-delà, le programme ne se lie pas et le personnage
 * disparaît (« program not valid »). Si une scène a trop de lampes à ombres, même le temps d'un changement, les moins importantes
 * éclairent sans ombre. À appeler dans onBeforeCompile : la clé du programme, calculée avant, distingue déjà ces cas.
 */
export function bornerOmbres(s, propres = 9) {
  let place = 16 - propres;
  for (const n of ['numDirLightShadows', 'numPointLightShadows', 'numSpotLightShadows']) { const v = Math.min(s[n] || 0, place); if (v < s[n]) { s[n] = v; if (n === 'numSpotLightShadows') s.numSpotLightShadowsWithMaps = Math.min(s.numSpotLightShadowsWithMaps, v); } place -= v; }
}

/**
 * Reflet de l'œil, posé comme le ferait un peintre : un seul point net, du côté de la lumière la plus forte,
 * ramené entre les paupières, et qui s'éteint quand l'œil est à l'ombre.
 */
const source = (n, liste, cone) => /* glsl */`
#if ${n} > 0
  for (int i = 0; i < ${n}; i++) {
    vec3 l = ${liste}[i].position + vViewPosition; float f = dot(${liste}[i].color, vec3(1.0)) / max(dot(l, l), 0.01)${cone};
    if (f > fort) { fort = f; vers = l; }
  }
#endif`;
export const PLUS_FORTE = /* glsl */`
  float fort = 0.0; vec3 vers = vec3(0.0, 1.0, 0.0);
${source('NUM_SPOT_LIGHTS', 'spotLights', ' * step(spotLights[i].coneCos, dot(normalize(l), spotLights[i].direction))')}
${source('NUM_POINT_LIGHTS', 'pointLights', '')}
#if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float f = dot(directionalLights[i].color, vec3(1.0)); if (f > fort) { fort = f; vers = directionalLights[i].direction; } }
#endif
  vec3 recue = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.002)) * PI;`;
const REFLET = /* glsl */`if (vRide.w < -0.5) {${PLUS_FORTE}
  // aRide.xy porte ici la place dans le disque de l'iris (rayon 1) : le reflet y reste, quel que soit le regard.
  vec2 g = vRide.xy, du = dFdx(g), dv = dFdy(g); vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), n = cross(a, b), p = cross(b, n), q = cross(n, a), l = normalize(vers);
  vec2 cote = vec2(dot(l, normalize(p * du.x + q * dv.x)), dot(l, normalize(p * du.y + q * dv.y))); cote /= max(length(cote), 0.25);
  float iris = 1.0 - smoothstep(0.85, 1.05, length(g)), eclat = 1.0 - smoothstep(0.09, 0.19, distance(g, vec2(cote.x * 0.4, cote.y * 0.16 - 0.12))); // les paupières lourdes cachent le haut de l'iris
  reflectedLight.indirectDiffuse *= mix(0.45, 0.85, iris); // l'ombre des paupières ; // l'iris se lit encore dans l'ombre
  reflectedLight.directDiffuse *= 1.0 + 0.9 * iris * clamp(0.4 - dot(g, cote), 0.0, 1.0); // la lumière traverse et rallume le bord opposé
  reflectedLight.directSpecular = min(recue, vec3(60.0)) * eclat * 0.75;
}`;

/** Lampes portées par les passants (ville/lampions.js) : position et force. Elles éclairent les corps, sans ombre ni coût de vraie lampe. */
export const LAMPES = { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 0, 0)) };
/** 1 : en jeu, un corps qui touche presque l'objectif s'efface par une trame au lieu de boucher la vue. 0 : cinématiques et dialogues. */
export const PRES = { value: 0 };
const PRES_GLSL = /* glsl */`if (presObjectif > 0.0 && (vPres < 1.05 || vViewPosition.z < 0.6)) { float t_ = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (t_ > min(smoothstep(0.8, 1.05, vPres), smoothstep(0.3, 0.6, vViewPosition.z))) discard; }`;
/** Distance de l'objectif à l'axe de la personne : elle s'efface tout entière, jamais par le bas de sa robe. */
const PRES_SOMMET = /* glsl */`
{
  #ifdef USE_INSTANCING
    mat4 a_ = modelMatrix * instanceMatrix;
  #else
    mat4 a_ = modelMatrix;
  #endif
  vLui = uClHeros.w * step(distance(a_[3].xz, uClHeros.xz), 0.4); // le héros, reconnu à sa place : sa lumière va à la personne entière, jamais à une zone autour d'elle
  vPres = distance(cameraPosition, vec3(a_[3].x, clamp(cameraPosition.y, a_[3].y, a_[3].y + 1.7 * length(a_[1].xyz)), a_[3].z));
}`;
/** À l'ombre d'un mur, le ciel et le sol éclairent encore les gens : on lit l'étoffe et le visage, jamais une silhouette noire. */
const CIEL = /* glsl */`
#if NUM_HEMI_LIGHTS > 0
  if (uClOrigine.w > 0.5) {
    reflectedLight.indirectDiffuse += diffuseColor.rgb * RECIPROCAL_PI * uClPlein * mix(0.6 + 0.7 * clCiel, 0.5 + 0.5 * sqrt(clCiel), vLui);
    if (vLui > 0.0) { float f_ = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); reflectedLight.directSpecular += uClBord * (vLui * f_ * f_ * (0.55 + 0.45 * dot(normal, viewMatrix[1].xyz))); }
  }
#endif`;
const LAMPE_PARS = 'uniform float presObjectif; flat varying float vPres; flat varying float vLui;\n' + 'uniform vec4 lampesPortees[3];\n' + VISAGE_PARS;
const LAMPE = /* glsl */`for (int i = 0; i < 3; i++) if (lampesPortees[i].w > 0.0) {
  vec3 l = (viewMatrix * vec4(lampesPortees[i].xyz, 1.0)).xyz + vViewPosition; float d2 = dot(l, l);
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.5, 0.19) * lampesPortees[i].w * max(0.0, dot(normal, l) / sqrt(d2) * 0.8 + 0.2) / (d2 + 0.06);
}${VISAGE_CLE}`;

const BRUIT = /* glsl */`float hacher(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruitNeige(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hacher(i), hacher(i + vec3(1, 0, 0)), f.x), mix(hacher(i + vec3(0, 1, 0)), hacher(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hacher(i + vec3(0, 0, 1)), hacher(i + vec3(1, 0, 1)), f.x), mix(hacher(i + vec3(0, 1, 1)), hacher(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
/** Poil ras : la partie décimale de `aMat` (0,1 corps, 0,2 tête et pattes) affine le dessin et couche le relief ; 0,3 : toison, plus serrée et plus creusée ; 0,4 : pelage sans mèches, au contour effiloché (0,45 : contour plein, pour le cou qui couvre la tête) ; sans elle, rien ne change. */
const RAS = /* glsl */`{ float ras_ = aMat - floor(aMat + 0.5); if (ras_ > 0.05) vMatA *= ras_ > 0.42 ? vec4(1.0, 1.3, 2.0, 1.3) : ras_ > 0.35 ? vec4(1.0, 1.3, 1.9, 1.3) : ras_ > 0.25 ? vec4(1.0, 1.7, 1.7, 1.6) : ras_ > 0.15 ? vec4(1.0, 3.6, 0.12, 0.35) : vec4(1.0, 3.6, 0.33, 0.6); }`;
/**
 * Laine et long poil vus à quelques mètres, sans une mèche : des touffes en lumière et en creux, et un contour qui s'effiloche là où
 * la surface tourne. On reconnaît ces corps à leur relief, plus fort que celui de toute autre matière : pas de variable de plus.
 */
const EFFILOCHE = /* glsl */`if (vMatA.z > (vMatA.x < 6.0 ? 3.1 : 2.2) && vMatA.x > 4.5 && vMatC.x < 0.55) {
          vec3 p_ = vMatP * (vMatA.x < 6.0 ? vec3(30.0) : vec3(52.0, 13.0, 52.0)); float t1 = bruitNeige(p_), t2 = bruitNeige(p_ * 2.7 + 5.0), t3 = bruitNeige(p_.zxy * 1.6 + 9.0), touffe = t1 * 0.6 + t2 * 0.4;
          if (dot(normalize(vNormal), normalize(vViewPosition)) < (vMatA.z < (vMatA.x < 6.0 ? 3.3 : 2.34) ? max(0.0, touffe * 0.6 - 0.09) * (1.0 - smoothstep(0.02, 0.14, vMatP.z) * smoothstep(0.5, 0.58, vMatP.y)) * (1.0 - smoothstep(0.35, 0.7, abs(dot(normalize(vMatAxes[2]), normalize(vViewPosition))))) : 0.0)) discard; // plein au garrot, et quand on regarde la bête dans sa longueur : derrière ce contour-là il y a encore son corps ; sans valeur absolue : l'envers du dos opposé ne se voit pas par les trous
          float doux = 1.0 - 0.5 * smoothstep(6.0, 12.0, vViewPosition.z); // plus loin, une masse claire et douce, pas un pelage tacheté
          diffuseColor.rgb *= 0.98 + 0.72 * doux * (touffe - 0.5); normal = normalize(normal + (vec3(t1, t2, t3) - 0.5) * 0.85 * doux);
        }`;
/** Greffe la lecture des rides et des plis. `avant` : retouche propre à un usage (foule). */
function rider(avant) {
  return (s) => {
    bornerOmbres(s); Object.assign(s.uniforms, uniformesEtoffes); s.uniforms.rides = rides; s.uniforms.lampesPortees = LAMPES; s.uniforms.visage = VISAGE; s.uniforms.presObjectif = PRES;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRide; varying vec4 vRide; flat varying float vCouche; flat varying float vPres; flat varying float vLui; uniform vec4 uClHeros;' + MESURE_PARS + ETOFFE_SOMMET_PARS)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + MESURE_SOMMET + MESURE_NORMALE)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCouche = floor(aRide.z + 0.001); vRide = vec4(aRide.xy, aRide.z - vCouche, aRide.w);' + RAS + PRES_SOMMET + ETOFFE_SOMMET);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + LAMPE_PARS + 'uniform highp sampler2DArray rides; varying vec4 vRide; flat varying float vCouche;\n' + BRUIT + ETOFFE_PARS)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + ETOFFE_REFLET)
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
      ${PRES_GLSL}
      {
        if (vMatC.x > 0.9) normal = normalize(mix(normal, matLisse, 0.5)); // grain de peau discret : les rides suffisent
        vec2 du = dFdx(vRide.xy), dv = dFdy(vRide.xy);
        vec4 r = textureGrad(rides, vec3(vRide.xy, vCouche), du, dv);
        vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), n = normalize(cross(a, b)), p = cross(b, n), q = cross(n, a);
        vec3 T = p * du.x + q * dv.x, H = p * du.y + q * dv.y;
        float force = clamp(vRide.z * (vEtoffe.x > 0.5 ? etB[int(mod(vEtoffe.x, 16.0) + 0.5)].w : 1.0), 0.0, 1.0), k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20));
        vec3 e = (T * (r.x * 2.0 - 1.0) + H * (r.y * 2.0 - 1.0)) * k * force;
        normal = normalize(normal + e * 1.35); matLisse = normalize(matLisse + e * 0.9);
        diffuseColor.rgb *= 1.0 - r.z * force * vec3(0.5, 0.62, 0.66);
        // Bras nus, de près : grain, veines à peine en relief, poils couchés vers le poignet. vMatP est la place au repos.
        if (vMatC.x > 0.9 && vRide.z < 0.004 && vRide.x > 0.0005 && vViewPosition.z < 3.0) {
          float pres_ = 1.0 - smoothstep(1.6, 3.0, vViewPosition.z), pas_ = 1.0 - smoothstep(0.0006, 0.002, length(fwidth(vMatP)));
          float g_ = bruitNeige(vMatP * 620.0) * 0.6 + bruitNeige(vMatP * 210.0) * 0.4 - 0.5, v_ = abs(bruitNeige(vMatP * vec3(62.0, 13.0, 62.0)) - 0.5);
          float tour_ = atan(vMatP.z, abs(vMatP.x) - 0.176) * 34.0 + vMatP.y * 55.0 + 2.0 * bruitNeige(vMatP * 70.0), rang_ = floor(tour_), long_ = vMatP.y * 105.0 + 7.0 * fract(sin(rang_ * 12.99) * 437.6);
          float poil_ = smoothstep(0.22, 0.08, abs(fract(tour_) - 0.5)) * smoothstep(0.0, 0.25, fract(long_)) * smoothstep(1.0, 0.6, fract(long_)) * step(0.35, fract(sin(floor(long_) * 7.13 + rang_ * 3.7) * 913.1));
          float veine_ = smoothstep(0.05, 0.0, v_) * vRide.y * pres_, haut_ = g_ * 0.00025 * pas_ + veine_ * 0.0007;
          diffuseColor.rgb *= (1.0 + 0.16 * g_ * pres_ * pas_) * mix(vec3(1.0), vec3(0.88, 0.93, 0.95), veine_ * 0.7) * mix(vec3(1.0), vec3(0.5, 0.45, 0.42), poil_ * vRide.x * pres_ * pas_ * 0.75);
          vec3 c_ = cross(b, normal), d_ = cross(normal, a); float det_ = dot(a, c_);
          normal = normalize(abs(det_) * normal - 0.8 * pres_ * sign(det_) * (dFdx(haut_) * c_ + dFdy(haut_) * d_));
        }
        ${ETOFFE_FRAGMENT}
        ${EFFILOCHE}
        // Neige accrochée aux fibres : des plaques à bord net, plus sèches dans les creux du tissage.
        if (vRide.w < -0.5) roughnessFactor = 0.3;
        else if (vRide.w > 0.01) {
          // Grains à demi fondus, pris entre les fibres ; autour, la laine est mouillée, plus sombre.
          float g1 = bruitNeige(vMatP * 900.0), g2 = bruitNeige(vMatP * 330.0), g3 = bruitNeige(vMatP * 46.0), q = smoothstep(0.6, 1.02, g1 * 0.3 + g2 * 0.46 + g3 * 0.32 + (vRide.w - 0.62) * 0.5 - r.z * force * 0.15);
          diffuseColor.rgb *= 1.0 - 0.38 * smoothstep(0.25, 0.7, vRide.w) * (1.0 - q); roughnessFactor = mix(roughnessFactor, 0.5, 0.5 * smoothstep(0.3, 0.7, vRide.w));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.33, 0.37), q * 0.62); normal = normalize(normal + (vec3(g1, g2, g3) - 0.5) * q * 0.5);
        }
      }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
${LAMPE}
${THREE.ShaderChunk.lights_pars_begin.includes('uClPlein') ? CIEL : '' /* la carte de lumière du jeu : absente dans l'atelier */}
${REFLET}`);
    avant?.(s);
  };
}

export function nouvelleMatiere({ nom = 'personnages', simple = false, avant = null, ...reste } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide, ...reste });
  m.name = nom;
  m.onBeforeCompile = rider(avant);
  m.customProgramCacheKey = () => 'corps-ibn|' + nom;
  return habiller(m, { simple });
}

/** Matériau partagé par tous les personnages et animaux. */
export const MATIERE = nouvelleMatiere();
/** Le même, pour les corps dont le visage a des expressions : un matériau à part évite de changer de programme à chaque corps. */
export const MATIERE_VISAGE = nouvelleMatiere({ nom: 'personnages-visage' });

// ——— Poils : cartes de mèches ———
const L = 256, HAUT = 512, COLONNES = 8;
/** Colonnes de l'image : deux barbes, cheveux, boucles, deux fourrures continues, brin seul, mèches folles. */
export const BANDE = { barbe: 0, barbe2: 1, cheveux: 2, boucles: 3, fourrure: 4, fourrure2: 5, brin: 6, folles: 7, total: COLONNES };
/** De vraies mèches de brins fins, comme au gros plan : chaque brin naît à sa place, rejoint sa mèche et s'effile ; la mèche donne sa clarté. */
function dessinerMeches() {
  const c = document.createElement('canvas'); c.width = L * COLONNES; c.height = HAUT;
  const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = 'round';
  let a = 12345; const r = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  const brins = (k, n, { ondule = 0.03, epais = 2.6, court = 0.55, meches = 7, serre = 0.7, plein = false }) => {
    const M = Array.from({ length: meches }, (_, i) => ({ u: (i + 0.5) / meches, d: (r() - 0.5) * 0.14, ph: r() * 7, l: court + (0.97 - court) * r(), t: 0.72 + 0.4 * r() }));
    g.save(); g.beginPath(); g.rect(L * k, 0, L, HAUT); g.clip();
    for (let i = 0; i < n; i++) {
      const m = M[Math.floor(r() * meches)], fou = r() < 0.07, u0 = plein ? m.u + (r() + r() - 1) * 0.75 / meches : 0.06 + 0.88 * (m.u + (r() + r() - 1) * 0.6 / meches), centre = 1 - (2 * u0 - 1) ** 2;
      const l = HAUT * m.l * (0.7 + 0.3 * r()) * (plein ? 1 : 0.62 + 0.38 * centre), but = plein ? m.u + m.d : 0.5 + (m.u - 0.5) * 0.8 + m.d, j = fou ? 0 : serre * (0.75 + 0.35 * r()), d = (r() - 0.5) * (fou ? 0.3 : 0.05), w = epais * (0.6 + 0.6 * r()), t = Math.min(255, (120 + 110 * r()) * m.t);
      const sol = HAUT * (plein ? 0.3 : 0.2) * r() ** 1.5; // chaque brin naît à sa propre hauteur : pas d'arête à la racine
      g.strokeStyle = `rgb(${t},${t},${t})`; let px = 0, py = HAUT;
      for (let q = 0; q <= 10; q++) {
        const v = q / 10, x = L * (k + u0 + (but - u0) * j * v ** 1.3 + d * v * v + ondule * Math.sin(m.ph + v * 6) * v), y = HAUT - sol - (l - sol) * v;
        if (q) for (const e of plein ? [-L, 0, L] : [0]) { g.lineWidth = Math.max(0.9, w * (1 - v * 0.65)); g.beginPath(); g.moveTo(px + e, py); g.lineTo(x + e, y); g.stroke(); }
        px = x; py = y;
      }
    }
    g.restore();
  };
  brins(0, 52, { ondule: 0.035 }); brins(1, 44, { ondule: 0.05, court: 0.45, meches: 6 });
  brins(2, 62, { ondule: 0.015, court: 0.7, serre: 0.45, meches: 9 }); brins(3, 60, { ondule: 0.09, epais: 3, court: 0.6, serre: 0.85, meches: 5 });
  brins(4, 72, { court: 0.35, meches: 9, plein: true }); brins(5, 52, { ondule: 0.05, court: 0.3, meches: 8, plein: true });
  g.fillStyle = '#d8d8d8'; g.fillRect(L * 6, 0, L, HAUT);
  brins(7, 10, { ondule: 0.06, court: 0.5, serre: 0.2 });
  const s = g.getImageData(0, 0, c.width, HAUT), d = s.data;
  for (let y = 0; y < HAUT; y++) {
    const v = 1 - (y + 0.5) / HAUT, racine = Math.min(1, v / 0.24), fondu = racine * racine * (3 - 2 * racine);
    for (let x = 0; x < c.width; x++) { const i = 4 * (y * c.width + x), al = d[i + 3] / 255, t = al > 0.02 ? d[i] : 170; d[i] = d[i + 1] = d[i + 2] = t; d[i + 3] = 255 * al * fondu; }
  }
  return new Uint8Array(d.buffer);
}
const T = new THREE.DataTexture(dessinerMeches(), L * COLONNES, HAUT, THREE.RGBAFormat);
T.flipY = true; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 8; T.needsUpdate = true;

/**
 * Opacité tramée : le seuil change d'un pixel à l'autre et la couverture partielle passe au multi-échantillonnage.
 * De loin, les brins se perdent dans la moyenne de l'image réduite : on les renforce un peu.
 */
const TRAME = /* glsl */`{
  vec2 tx = vMapUv * vec2(${L * COLONNES}.0, ${HAUT}.0), dx_ = dFdx(tx), dy_ = dFdy(tx);
  vec4 meche = texture2D(map, vMapUv); diffuseColor = vec4(diffuse * vColor.rgb * meche.rgb, meche.a); matTeinte = diffuseColor.rgb; // le dessin des brins suffit : pas de trame par-dessus
  float a_ = diffuseColor.a * (1.0 + 0.16 * max(0.0, 0.5 * log2(max(dot(dx_, dx_), dot(dy_, dy_))))), trame = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (a_ < mix(0.1, 0.4, trame) || trame < efface) discard;
  diffuseColor.a = smoothstep(0.04, 0.8, a_);
}`;
/** Reflet du poil : un trait de lumière en travers des mèches, qui suit la direction du brin (Kajiya et Kay). */
const LUSTRE = /* glsl */`{${PLUS_FORTE}
  vec2 du = dFdx(vMapUv), dv = dFdy(vMapUv); vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), n = cross(a, b), brin = cross(b, n) * du.y + cross(n, a) * dv.y;
  brin /= max(length(brin), 1e-12);
  float t = dot(brin, normalize(normalize(vers) + normalize(vViewPosition))), k = pow(max(0.0, 1.0 - t * t), 34.0);
  reflectedLight.directSpecular += min(recue, vec3(30.0)) * k * (0.012 + 0.32 * diffuseColor.rgb);
}`;
/** `efface` : { value } de 0 à 1, les mèches s'effacent par une trame (voir le fondu du gros plan, heros.js). */
export function matierePoil(nom, efface = { value: 0 }, ciel = '') {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: T, roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.1, alphaToCoverage: true });
  m.name = nom; m.customProgramCacheKey = () => nom;
  // Les deux faces d'une carte reçoivent la même lumière : elle figure une touffe, pas une feuille.
  m.onBeforeCompile = (s) => {
    bornerOmbres(s); s.uniforms.efface = efface; s.uniforms.lampesPortees = LAMPES; s.uniforms.visage = VISAGE; s.uniforms.presObjectif = PRES;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying float vPres; flat varying float vLui; uniform vec4 uClHeros;').replace('#include <begin_vertex>', '#include <begin_vertex>' + PRES_SOMMET);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float efface;\n' + LAMPE_PARS).replace('#include <alphatest_fragment>', PRES_GLSL + TRAME)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LAMPE + ciel + '\n' + (ciel ? LUSTRE.replace('0.012 +', '0.04 +') : LUSTRE));
  };
  return habiller(m, { matiere: MATIERES.poil, simple: true });
}
export const MATIERE_POIL = matierePoil('poils');
/** Poil et laine des bêtes : à l'ombre, le ciel les éclaire comme la peau qu'ils couvrent. */
export const MATIERE_TOISON = matierePoil('poils-toison', undefined, THREE.ShaderChunk.lights_pars_begin.includes('uClPlein') ? CIEL : '');
/** Ombre des poils : mêmes trous que la carte. */
export const OMBRE_POIL = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: T, alphaTest: 0.5, side: THREE.DoubleSide });
// Les poils isolés (sourcils, moustache) sont plus fins que la maille de l'ombre : ils n'en portent pas.
OMBRE_POIL.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `if (vMapUv.x > ${(BANDE.brin / BANDE.total).toFixed(4)} && vMapUv.x < ${((BANDE.brin + 1) / BANDE.total).toFixed(4)}) discard;\n#include <alphatest_fragment>`); };
