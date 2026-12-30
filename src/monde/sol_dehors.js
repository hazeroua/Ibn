/**
 * Sol de la campagne vu de près : le matériau du grand terrain (coeur/sol.js), greffé sur la nappe.
 *
 * On n'y change pas les couleurs du pays : on y ajoute l'épaisseur. Les sillons, les ornières et les rigoles viennent du vrai
 * petit relief (sol_micro_dehors.js) ; cailloux et mottes ont leur volume et leur ombre ; l'eau dort dans les creux.
 * La greffe se fait par remplacements dans le nuanceur existant ; si l'un d'eux ne trouve plus sa place, un avertissement le dit.
 */
import * as THREE from 'three';
import { NAPPE_SOMMET_PARS, NAPPE_FRAGMENT_PARS, TROU_PARS, TROU, uTrou } from './sol_nappe.js';
import { GLSL_RELIEF, COTES } from './sol_pierres.js';
import { GLSL_EAU_CIEL, uniformesEau } from './sol_eau.js';
import { CARTE } from './sol_micro_ville.js';
import { calme } from '../coeur/relief.js';

// Le rectangle de Tunis, où le sol de campagne s'enfonce sous le pavé. Les autres régions n'en ont pas.
const DX = calme ? -1e4 : (CARTE.nx * CARTE.pas) / 2, DZ = calme ? -1e4 : (CARTE.nz * CARTE.pas) / 2;

/** Le grand terrain s'enfonce sous la nappe. */
export function trouer(m) {
  const avant = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) {
    avant.call(this, s, r); s.uniforms.uSolTrou = uTrou;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TROU_PARS).replace('#include <project_vertex>', TROU + '\n#include <project_vertex>');
  };
  m.customProgramCacheKey = () => 'sol-campagne'; return m;
}

const PARS = /* glsl */`
uniform float uSolCalme; uniform sampler2D uTerre; uniform vec3 uAstre; float solOmbre = 1.0; vec3 solReflet = vec3(0.0); float solEau = 0.0;
float gDens = 0.4, gLisse = 0.0; vec2 gDec = vec2(0.0), gSens = vec2(1.0, 0.0), gDx, gDy; float gNiv = 0.0;
float solHasard(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec4 lireTerre(vec2 p) { vec2 q = vec2(p.x * gSens.x + p.y * gSens.y, p.y * gSens.x - p.x * gSens.y) + gDec; return textureGrad(uTerre, q / ${COTES.terre.toFixed(1)}, gDx, gDy); }
/** Une pierre n'est là que si son tirage passe sous la densité du lieu : le motif ne se répète pas. */
float solCreux(vec2 p) { vec2 q = vec2(p.x * gSens.x + p.y * gSens.y, p.y * gSens.x - p.x * gSens.y) + gDec; vec4 t = textureLod(uTerre, q / ${COTES.terre.toFixed(1)}, gNiv); // niveau de détail choisi une fois : la marche relit souvent
  return mix(t.g > 0.05 && t.g > gDens ? min(t.r, 0.36 + 0.2 * (t.b - 0.5)) : t.r, 0.4, gLisse); }
void solPose(vec2 p) {
  vec2 q = p / 11.0, i = floor(q), f = q - i, mg = vec2(0.0); float a = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = i + g; float d = length(g + vec2(solHasard(c + 0.5), solHasard(c + 7.5)) - f); if (d < a) { a = d; mg = c; } }
  float t = solHasard(mg + 3.0) * 6.283; gSens = vec2(cos(t), sin(t)); gDec = vec2(solHasard(mg + 11.0), solHasard(mg + 13.0)) * 5.0;
}
${GLSL_RELIEF}
${GLSL_EAU_CIEL}`;

const DEBUT = /* glsl */`vec2 p0 = vMonde.xz, pdx = dFdx(p0), pdy = dFdy(p0), p = p0; vec4 fin = solLireFin(p0); vec2 pente0 = solPente(p0); float solZ = 1.0, solLoin = length(vViewPosition), solPres = uSolCalme * (1.0 - smoothstep(4.5, 7.5, solLoin)); vec3 solVue = normalize(cameraPosition - vMonde);
if (solLoin < 46.0) solPose(p0 + (texture2D(uBruit, p0 * 0.11).rg - 0.5) * 3.0); gDx = vec2(pdx.x * gSens.x + pdx.y * gSens.y, pdx.y * gSens.x - pdx.x * gSens.y) / ${COTES.terre.toFixed(1)}; gDy = vec2(pdy.x * gSens.x + pdy.y * gSens.y, pdy.y * gSens.x - pdy.x * gSens.y) / ${COTES.terre.toFixed(1)}; gNiv = 0.25 * log2(max(dot(gDx, gDx) * dot(gDy, gDy), 1e-24)) + 11.0;
{ vec4 d = texture2D(uBruit, p0 * 0.023); gLisse = clamp(max(vMatiere.y * 0.92, vMatiere.z * 0.8), 0.0, 1.0); gDens = clamp(0.02 + 1.15 * d.r + 0.35 * (texture2D(uBruit, p0 * 0.17).g - 0.5) + 0.25 * fin.g, 0.05, 1.0) * (1.0 - gLisse); }
if (solPres > 0.01 && matDetail > 0.5) { p = solPercer(p0, solVue, 0.055 * solPres, solLoin < 4.0 ? 7 : 5, solZ); if (uAstre.y > 0.02) solOmbre = mix(1.0, solOmbrer(p, solZ, uAstre, 0.055), solPres); }`;

const FIN = /* glsl */`{ // ce que porte le petit relief
  vec4 t = lireTerre(p); float net = 1.0 - smoothstep(18.0, 45.0, loin), pierre = step(0.05, t.g) * step(t.g, gDens) * net * (1.0 - gLisse), e = 0.012 + 0.004 * loin, tir = fract(t.g * 13.7);
  vec2 dh = vec2(0.0); float ici = mix(t.g > 0.05 && t.g > gDens ? min(t.r, 0.36 + 0.2 * (t.b - 0.5)) : t.r, 0.4, gLisse); if (net > 0.0) { float h0 = solCreux(p); dh = vec2(solCreux(p + vec2(e, 0.0)) - h0, solCreux(p + vec2(0.0, e)) - h0) * 0.055 / e; }
  // Terre remuée ou tassée, crêtes sèches, creux humides
  sol = mix(sol, sol * vec3(0.76, 0.71, 0.66) + vec3(0.022, 0.014, 0.008), fin.g * 0.75 * (1.0 - sel)); sol *= 1.0 + clamp(fin.r * 4.2, -0.42, 0.24); sol *= 0.80 + 0.42 * t.b; sol *= 1.0 - 0.30 * t.a * net * (1.0 - gLisse) * (1.0 - pierre) * smoothstep(0.52, 0.72, b1.b * 0.5 + b2.b * 0.3 + 0.35 * fin.g + smoothstep(-0.05, -0.01, fin.b) * 0.4);
  vec3 cail = mix(vec3(0.46, 0.40, 0.32), vec3(0.30, 0.26, 0.215), smoothstep(0.25, 0.7, tir)); cail = mix(cail, vec3(0.45, 0.31, 0.215), step(0.84, tir)); cail = mix(cail, sol * 1.3, 0.42); cail *= (0.66 + 0.45 * t.b) * mix(0.85, 1.1, b2.r); sol = mix(sol, mix(cail, sol, 0.28), pierre * 0.9);
  sol *= mix(1.0, 0.62 + 0.38 * smoothstep(0.08, 0.5, ici), net * (1.0 - gLisse));
  vec3 dur = mix(vec3(0.255, 0.205, 0.155) * (0.7 + 0.6 * b3.g), vec3(0.44, 0.38, 0.30) * (0.8 + 0.4 * b3.r), smoothstep(0.02, 0.3, tr.a)); dur = mix(dur, vec3(0.86, 0.825, 0.785), sel); sol = mix(sol, dur, fin.a * 0.8);
  gDetail += vec3(-dh.x, 0.0, -dh.y) * net * 1.1;
  float nivE = fin.b + (b3.g - 0.5) * 0.012, mouille = smoothstep(-0.03, 0.0, nivE); solEau = smoothstep(0.0, 0.006, nivE);
  sol *= mix(vec3(1.0), vec3(0.52, 0.48, 0.44), mouille); sol = mix(sol, vec3(0.105, 0.078, 0.048), solEau * 0.8); dn *= 1.0 - solEau; gDetail *= 1.0 - solEau; pente0 *= 1.0 - solEau;
  if (mouille > 0.02) { vec2 r = solRide(p0); vec3 nE = normalize(vec3(r.x * solEau - dh.x * 0.6 * (1.0 - solEau), 1.0, r.y * solEau - dh.y * 0.6 * (1.0 - solEau))); solReflet = solCiel(reflect(-solVue, nE)) * (0.02 + 0.98 * pow(1.0 - clamp(dot(nE, solVue), 0.0, 1.0), 5.0)) * max(solEau, 0.18 * mouille); solOmbre = mix(solOmbre, 1.0, solEau); }
}
gDetail += vec3(-pente0.x, 0.0, -pente0.y) * 1.7;
gDetail += vec3(dn.x, 0.0, -dn.y) * 1.25;`;

const GREFFES = [
  ['vec2 p = vMonde.xz, pdx = dFdx(p), pdy = dFdy(p);', DEBUT],
  // Même phase que le relief : le clair tombe sur la crête du sillon
  ['float u = dot(p, vec2(-sens.y, sens.x)) + (b2.r - 0.5) * 1.1 + (b1.r - 0.5) * 3.0, long_ = dot(p, sens);', 'float u = dot(p0, vec2(-sens.y, sens.x)), long_ = dot(p0, sens), uS = u + 0.55 * sin(long_ * 0.031 + u * 0.011) + 0.16 * sin(long_ * 0.137 + u * 0.05);'],
  ['float s = u / 0.78 + (b3.r - 0.5) * 0.35,', 'float s = uS / 0.78,'],
  ['(dot(p, vec2(-sens.y, sens.x)) + (b3.r - 0.5) * 0.25) / 3.2', 'u / 3.2'],
  ['if (dalle > 0.01) {', 'dalle *= 1.0 - max(us.y, us.z); if (dalle > 0.01) {'], // la roche n'affleure pas dans une terre cultivée
  ['float bosse = mieux * (', 'float bosse = 0.0 * mieux * ('],
  ['float orniere =', 'float orniere = 0.0 *'],
  ['if (tr.b < 0.97) {', 'if (tr.b < 0.97 && od < 9.0) {'], // passé la berge, l'oued ne change plus rien
  ['gDetail += vec3(dn.x, 0.0, -dn.y) * 1.8;', FIN],
];

/** Greffe un matériau de `creerMateriauSol` sur la nappe. */
export function creerMateriauDehors(m, nappe, terre, astre) {
  const avant = m.onBeforeCompile; m.polygonOffset = false;
  m.onBeforeCompile = function (s, r) {
    avant.call(this, s, r); Object.assign(s.uniforms, nappe, uniformesEau, { uTerre: { value: terre }, uAstre: { value: astre } });
    const mettre = (quoi, de, a) => { if (!s[quoi].includes(de)) console.warn('Sol : greffe introuvable —', de.slice(0, 60)); s[quoi] = s[quoi].replace(de, a); };
    mettre('vertexShader', 'attribute vec4 couleur; attribute vec4 matiere;', `vec4 couleur, matiere; uniform sampler2D uSolCouleur; uniform sampler2D uSolPoids;\n${NAPPE_SOMMET_PARS}`);
    mettre('vertexShader', '#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    mettre('vertexShader', '#include <begin_vertex>', `vec3 transformed = solSommet(); vSolP = transformed; { vec2 u = ((transformed.xz + 2000.0) / 3.90625 + 0.5) / 64.0; couleur = textureLod(uSolCouleur, u, 0.0); matiere = textureLod(uSolPoids, u, 0.0); }`);
    mettre('vertexShader', 'vMonde = position; vNMonde = normal;', `vMonde = transformed; vNMonde = vec3(0.0, 1.0, 0.0); if (max(abs(transformed.x) - ${DX.toFixed(1)}, abs(transformed.z) - ${DZ.toFixed(1)}) < -5.0) transformed.y -= 1.0;`);
    for (const [de, a] of GREFFES) mettre('fragmentShader', de, a);
    // Les fonctions viennent après GLSL_COUCHES, dont elles se servent
    mettre('fragmentShader', 'vec3 gNormale = vec3(0.0, 1.0, 0.0), gDetail = vec3(0.0);', `vec3 gNormale = vec3(0.0, 1.0, 0.0), gDetail = vec3(0.0);\n${NAPPE_FRAGMENT_PARS}${PARS}`);
    mettre('fragmentShader', '#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', '$&\n\t\tdirectLight.color *= solOmbre;'));
    mettre('fragmentShader', '#include <opaque_fragment>', 'outgoingLight = outgoingLight * (1.0 - 0.6 * solEau) + solReflet;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'sol-campagne-nappe'; return m;
}
