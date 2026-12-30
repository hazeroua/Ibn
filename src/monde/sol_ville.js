/**
 * Sol de Tunis : pavés, dalles et terre battue, avec leur épaisseur, leur ombre et leurs flaques.
 *
 * De près, la nappe (sol_nappe.js) porte le vrai relief des rues (sol_micro_ville.js) et le regard entre dans les joints
 * (sol_pierres.js). Plus loin, une plaque simple prend le relais avec les mêmes couleurs. Une carte (un point tous les
 * 50 cm) dit la distance au mur, la part et la sorte de pavage, et l'usure : rien n'a l'air posé sur le sol.
 *
 *   const sol = creerSolVille(solides, ctx, lampes);   solides : boîtes de collision ; lampes : { x, y, z, force }
 */
import * as THREE from 'three';
import { uniformesMatieres, GLSL_COUCHES } from '../coeur/matieres.js';
import { SOL } from './batiments/plan.js';
import { CARTE, brancherVille, aplanir, lesDistances, pave, genre, usureVille, placerRegards } from './sol_micro_ville.js';
import { NAPPE_SOMMET_PARS, NAPPE_FRAGMENT_PARS, TROU_PARS, TROU, uTrou } from './sol_nappe.js';
import { lesPierres, GLSL_RELIEF, COTES } from './sol_pierres.js';
import { GLSL_EAU, uniformesEau, creerRefletsVille } from './sol_eau.js';
import { GLSL_TOILES, dessinerToiles } from './abri_toiles.js';

const { x0: X0, z0: Z0, pas: PAS, nx: NX, nz: NZ, portee: PORTEE } = CARTE, LX = NX * PAS, LZ = NZ * PAS;

function carte() {
  const d = new Uint8Array(NX * NZ * 4), dist = lesDistances();
  for (let k = 0, o = 0; k < NZ; k++) for (let i = 0; i < NX; i++, o++) {
    d[o * 4] = Math.max(0, Math.min(1, (dist[o] + 0.5) / (PORTEE + 0.5))) * 255; d[o * 4 + 1] = pave[o] * 255; d[o * 4 + 2] = genre[o] ? 255 : 0;
    d[o * 4 + 3] = Math.max(0, Math.min(1, usureVille(X0 + (i + 0.5) * PAS, Z0 + (k + 0.5) * PAS))) * 255;
  }
  const t = new THREE.DataTexture(d, NX, NZ, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const PARS = /* glsl */`
${GLSL_TOILES}
uniform sampler2D uCarte; uniform sampler2D uPaves; uniform sampler2D uDalles; uniform vec3 uAstre;
vec2 solN = vec2(0.0); float solR = 1.0, solOmbre = 1.0, solEau = 0.0, solMouille = 0.0; vec3 solReflet = vec3(0.0);
${GLSL_COUCHES}
vec4 lireCarte(vec2 p) { return texture(uCarte, (p - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${LX.toFixed(1)}, ${LZ.toFixed(1)})); }
// Réglages du point courant, lus par la marche dans l'épaisseur
float gDalle = 0.0, gTerre = 0.0; vec2 gDec = vec2(0.0), gSens = vec2(1.0, 0.0), gDx, gDy; float gNiv = 0.0;
vec2 tourner(vec2 p) { return vec2(p.x * gSens.x + p.y * gSens.y, p.y * gSens.x - p.x * gSens.y) + gDec; }
vec4 lirePierre(vec2 p) { vec2 q = tourner(p); return gDalle > 0.5 ? textureGrad(uDalles, q / ${COTES.dalles.toFixed(1)}, gDx / ${COTES.dalles.toFixed(1)}, gDy / ${COTES.dalles.toFixed(1)}) : textureGrad(uPaves, q / ${COTES.paves.toFixed(1)}, gDx / ${COTES.paves.toFixed(1)}, gDy / ${COTES.paves.toFixed(1)}); }
/** Hauteur seule, au niveau de détail du point : la marche la lit dix fois. */
float solCreux(vec2 p) { vec2 q = tourner(p); return max(gDalle > 0.5 ? textureLod(uDalles, q / ${COTES.dalles.toFixed(1)}, gNiv - ${Math.log2(COTES.dalles).toFixed(3)}).r : textureLod(uPaves, q / ${COTES.paves.toFixed(1)}, gNiv - ${Math.log2(COTES.paves).toFixed(3)}).r, gTerre); }
${GLSL_RELIEF}
float hasard(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
/** Chaque chantier de paveur (une quinzaine de mètres) a sa pose ; la terre remplit leurs raccords. Renvoie la distance au raccord. */
float chantier(vec2 p) {
  vec2 q = p / 14.0, i = floor(q), f = q - i, mg = vec2(0.0); float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = i + g; float d = length(g + vec2(hasard(c + 0.5), hasard(c + 7.5)) - f); if (d < a) { b = a; a = d; mg = c; } else if (d < b) b = d; }
  float t = floor(hasard(mg + 3.0) * 4.0) * 1.5708 + (hasard(mg + 5.0) - 0.5) * 0.5; gSens = vec2(cos(t), sin(t)); gDec = vec2(hasard(mg + 11.0), hasard(mg + 13.0)) * 40.0;
  return (b - a) * 7.0;
}
/** Grandes plages lisses, sans grain : l'eau ne suit pas les taches de la pierre. */
float plage(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(hasard(i + 40.0), hasard(i + vec2(41.0, 40.0)), f.x), mix(hasard(i + vec2(40.0, 41.0)), hasard(i + 41.0), f.x), f.y); }
float boite(vec2 p, vec4 r, float f) { vec2 d = max(r.xy - p, p - r.zw); return 1.0 - smoothstep(-f, f, max(d.x, d.y)); }`;

const COULEUR = /* glsl */`{
  vec2 p = vSolP.xz, dx = dFdx(p), dy = dFdy(p); float bordV = min(min(p.x - ${X0.toFixed(1)}, ${(X0 + LX).toFixed(1)} - p.x), min(p.y - ${Z0.toFixed(1)}, ${(Z0 + LZ).toFixed(1)} - p.y));
  float grand = nuance(p * 0.037, 13.0, 3.2, dx * 0.037, dy * 0.037), moyen = nuance(p * 0.19 + 0.3, 11.0, 2.8, dx * 0.19, dy * 0.19), petit = nuance(p * 0.61 + 0.7, 13.0, 3.0, dx * 0.61, dy * 0.61);
  if (bordV < 0.6 + 2.2 * moyen) discard; // aux portes, la rue s'effiloche dans la terre
  vec4 k = lireCarte(p); float mur = max(k.r * ${(PORTEE + 0.5).toFixed(1)} - 0.5, 0.0), usure = k.a, loin = length(vViewPosition);
  #ifdef SOL_NAPPE
    vec4 fin = solLireFin(p); vec2 pente = solPente(p);
  #else
    vec4 fin = vec4(0.0, 0.0, -1.0, 0.0); vec2 pente = vec2(0.0);
  #endif
  vec3 vue = normalize(cameraPosition - vSolP);
  float raccord = chantier(p); gDx = vec2(dx.x * gSens.x + dx.y * gSens.y, dx.y * gSens.x - dx.x * gSens.y); gDy = vec2(dy.x * gSens.x + dy.y * gSens.y, dy.y * gSens.x - dy.x * gSens.y); gNiv = 0.25 * log2(max(dot(dx, dx) * dot(dy, dy), 1e-24)) + 11.0; // entre le grand et le petit côté du point ; images de 2048
  float bloc = smoothstep(0.35, 0.65, fin.a + (moyen - 0.5) * 0.5 + (petit - 0.5) * 0.35); gDalle = max(step(0.5, k.b + (petit - 0.5) * 0.2), step(0.5, bloc));
  // Niveau de la terre entre les pierres : haute au pied des murs et dans les trous, balayée là où l'on marche
  gTerre = 0.30 + 0.62 * exp(-mur * 3.0) + (moyen - 0.5) * 0.62 + (grand - 0.5) * 0.42 - usure * 0.20 + (0.95 - k.g) * 1.35 + 0.55 * exp(-raccord * 5.0);
  gTerre += gDalle * (1.0 - bloc) * (0.16 + 0.55 * smoothstep(0.55, 0.85, moyen * 0.6 + grand * 0.5)); gTerre = max(gTerre * (1.0 - 0.85 * bloc), fin.g * (0.72 + 0.6 * petit)); gTerre = clamp(gTerre + (petit - 0.5) * 0.12, 0.0, 1.3);
  float terreSeule = smoothstep(0.96, 1.08, gTerre); gTerre = min(gTerre, 1.0);
  float pres = 1.0 - smoothstep(6.0, 9.5, loin), z = 1.0, epais = 0.052; vec2 q = p;
  #ifdef SOL_NAPPE
    if (pres > 0.01 && matDetail > 0.5 && terreSeule < 0.99) { q = solPercer(p, vue, epais * pres, loin < 4.0 ? 10 : 7, z); if (uAstre.y > 0.02) solOmbre = mix(1.0, solOmbrer(q, z, uAstre, epais), pres); }
  #endif
  vec4 pi = lirePierre(q); float hz = max(pi.r, gTerre), estTerre = smoothstep(-0.05, 0.03, gTerre - pi.r);
  float netete = 1.0 - smoothstep(16.0, 42.0, loin), e = 0.011 + 0.004 * loin;
  vec2 dh = vec2(0.0); if (netete > 0.0) { float h0 = solCreux(q); dh = vec2(solCreux(q + vec2(e, 0.0)) - h0, solCreux(q + vec2(0.0, e)) - h0) * epais / e; } // deux voisins suffisent
  // Terre
  float serre = 1.0 - smoothstep(17.0, 26.0, loin); Couche terre = lireCouche(q, 13.0, 2.3, dx, dy), gravier = Couche(vec3(1.0), 1.0, vec2(0.0), 0.8), pr = gravier; // au loin, la photo réduite n’est plus que sa moyenne
  if (serre > 0.0) { gravier = lireCouche(q.yx + 3.7, 11.0, 1.55, dx.yx, dy.yx); gravier.c = mix(vec3(1.0), gravier.c, serre); gravier.n *= serre; }
  float g = smoothstep(0.35, 0.7, moyen * 0.6 + grand * 0.4 + 0.25 * exp(-mur * 2.0));
  vec3 ct = mix(vec3(0.300, 0.215, 0.140) * mix(vec3(1.0), terre.c, 1.25), vec3(0.335, 0.258, 0.180) * mix(vec3(1.0), gravier.c, 1.15), g) * (0.82 + 0.34 * petit);
  // Pierre : trois calcaires, chaque pavé le sien, lustré au milieu de la rue
  float id = pi.g, id2 = fract(id * 7.31 + 0.13); vec2 qi = q + id * 9.0; Couche pg = lireCouche(qi, 2.0, 1.9, dx, dy); if (serre > 0.0) { pr = lireCouche(qi.yx, 10.0, 1.9, dx.yx, dy.yx); pr.c = mix(vec3(1.0), pr.c, serre); }
  vec3 cp = mix(vec3(0.415, 0.352, 0.268), vec3(0.335, 0.305, 0.262), smoothstep(0.30, 0.75, id)); cp = mix(cp, vec3(0.425, 0.312, 0.232), smoothstep(0.80, 0.9, id2) * netete); cp *= mix(1.0, 0.76 + 0.46 * id2, netete);
  cp *= mix(vec3(1.0), pg.c, 0.34) * mix(vec3(1.0), pr.c, 0.24) * (0.86 + 0.28 * grand); cp *= 1.0 - 0.25 * pi.a; cp = mix(cp, vec3(0.50, 0.435, 0.335) * mix(vec3(1.0), pg.c, 0.6), bloc * 0.55);
  cp = mix(cp, cp * vec3(1.13, 1.09, 1.02), usure * smoothstep(0.7, 0.95, pi.r)); cp = mix(cp, ct, (0.22 + 0.45 * gDalle * smoothstep(0.35, 0.8, moyen)) * (1.0 - 0.7 * usure) * (0.4 + petit)); cp *= 1.0 - gDalle * 0.30 * smoothstep(0.5, 0.9, grand * 0.7 + petit * 0.4); // poussière qui voile, crasse des passages
  vec3 c = mix(cp, ct, estTerre); solR = mix(clamp(pg.r * 0.5 + 0.38 - 0.24 * usure, 0.34, 1.0), 0.96, estTerre);
  c *= mix(1.0, smoothstep(-0.25, 0.62, hz - gTerre * 0.25) * 0.55 + 0.45, netete * (1.0 - terreSeule)); // les joints ne voient pas le ciel
  solN = vec2(-dh.x, -dh.y) * netete + mix(vec2(pg.n.x, -pg.n.y) * 0.26, vec2(mix(terre.n, gravier.n, g).x, -mix(terre.n, gravier.n, g).y) * 0.85, estTerre) - pente * 1.25;
  // Quartiers : cendre des forgerons, bains renversés des teinturiers, tan des tanneurs, graisse du souk
  float forge = boite(p, vec4(-165.0, -110.0, -63.0, -93.0), 5.0), teint = boite(p, vec4(-165.0, -77.0, -58.0, -44.0), 5.0), tan_ = boite(p, vec4(-68.0, -145.0, -47.0, -52.0), 4.0), souk_ = boite(p, vec4(24.0, 24.0, 36.5, 88.0), 1.5);
  float tache = max(teint, max(tan_, souk_)) > 0.001 ? smoothstep(0.60, 0.78, nuance(p * 0.33 + 0.51, 11.0, 3.2, dx * 0.33, dy * 0.33)) : 0.0, goutte = smoothstep(0.70, 0.84, nuance(p * 0.83 + 0.2, 13.0, 3.2, dx * 0.83, dy * 0.83));
  c *= 1.0 - 0.55 * forge * smoothstep(0.35, 0.7, moyen * 0.5 + petit * 0.5) * vec3(0.95, 1.0, 1.05);
  vec3 bain = hasard(floor(p / 4.3)) < 0.5 ? vec3(0.30, 0.42, 0.72) : hasard(floor(p / 4.3) + 4.0) < 0.6 ? vec3(0.78, 0.34, 0.26) : vec3(0.86, 0.66, 0.26); c = mix(c, c * bain * 1.15, teint * max(tache, goutte * 0.8) * 0.85);
  c = mix(c, c * vec3(0.62, 0.46, 0.34), tan_ * tache * 0.8); c *= 1.0 - 0.42 * max(goutte * 0.55, souk_ * tache); solR = mix(solR, 0.42, souk_ * tache * 0.6);
  // Pied des murs : ombre de contact, humidité
  c *= 1.0 - 0.46 * exp(-mur * 4.6) - 0.15 * exp(-mur * 1.2);
  // Balai : des arcs dans la poussière, devant les portes
  if (estTerre * netete > 0.01) { vec2 b = p / 2.7, i = floor(b); vec2 o = (i + 0.5 + 0.5 * (vec2(hasard(i), hasard(i + 3.0)) - 0.5)) * 2.7; float r = length(p - o); c *= 1.0 + 0.10 * sin(r * 62.0 + 5.0 * petit) * smoothstep(1.25, 0.8, r) * smoothstep(0.35, 0.6, r) * step(0.62, hasard(i + 9.0)) * estTerre * netete; }
  // Eau et boue
  float nivE = fin.b + ((petit - 0.5) * 0.026 + (moyen - 0.5) * 0.022) * smoothstep(0.05, 0.0, abs(fin.b)); /* rive déchiquetée */ float pluieM = 0.0;
  if (max(uMeteo.x, uMeteo.z) > 0.01) { // après la pluie : la rue noircit à ciel ouvert, l'eau se rassemble dans les creux et les joints
    lireClarte(-vViewPosition, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); float ciel_ = smoothstep(0.10, 0.30, clCiel) * (1.0 - smoothstep(0.9, 2.1, abriToile(p) + (moyen - 0.5) * 0.9 + (petit - 0.5) * 0.5)); /* même entre deux murs il pleut ; sous une toile, non */ float bas_ = plage(p * 0.31) * 0.62 + plage(p * 0.83 + 7.0) * 0.30 + plage(p * 2.3 + 3.0) * 0.08; pluieM = ciel_ * smoothstep(0.0, 1.0, uMeteo.x * 1.9 - 0.9 * (1.0 - bas_)); // ça sèche par grandes plages douces, les creux en dernier
    nivE = max(nivE, mix(-0.075, clamp((bas_ - 0.76 + 0.24 * uMeteo.z) * 0.16, -0.05, 0.035), ciel_ * smoothstep(0.0, 0.10, uMeteo.z))); // le niveau baisse : la flaque rétrécit par ses bords
    if (uMeteo.y > 0.02 && ciel_ > 0.01) { // il pleut : l'eau remplit les joints, puis descend en filet au milieu de la rue
      vec2 pm = vec2(lireCarte(p + vec2(0.6, 0.0)).r - lireCarte(p - vec2(0.6, 0.0)).r, lireCarte(p + vec2(0.0, 0.6)).r - lireCarte(p - vec2(0.0, 0.6)).r) * ${((PORTEE + 0.5) / 1.2).toFixed(3)}; float milieu = (1.0 - smoothstep(0.12, 0.55, length(pm) + (moyen - 0.5) * 0.35)) * smoothstep(0.8, 1.4, mur) * smoothstep(${(PORTEE - 0.05).toFixed(2)}, ${(PORTEE - 0.4).toFixed(2)}, mur);
      nivE = max(nivE, ciel_ * min(1.0, uMeteo.y * 1.6) * (0.0034 + 0.0075 * milieu) - 0.02 * (1.0 - ciel_)); }
  }
  solMouille = max(pluieM, smoothstep(-0.030, -0.002, nivE + 0.006 * (1.0 - hz))); solEau = smoothstep(0.0, 0.007, nivE - max(hz - 0.35, 0.0) * 0.006);
  c *= mix(vec3(1.0), vec3(0.50, 0.47, 0.44), solMouille); solR = mix(solR, 0.24, solMouille * 0.9); solN *= 1.0 - 0.45 * pluieM; // un film d'eau arrondit le grain
  if (solEau > 0.01) {
    vec3 trouble = mix(vec3(0.150, 0.124, 0.086), bain * 0.12, teint * 0.75); c = mix(c, mix(c * 1.18, trouble, smoothstep(0.004, 0.06, nivE) * 0.45), solEau); solN = mix(solN, vec2(0.0), solEau); solR = mix(solR, 0.08, solEau); solOmbre = mix(solOmbre, 1.0, solEau);
  }
  float mat_ = max(solEau, solMouille * (0.22 + 0.68 * pluieM) * (1.0 - estTerre * 0.35));
  if (mat_ > 0.02) { // rides et reflets : seulement là où c’est mouillé
    vec2 ride = solRide(p) * mix(0.18, 1.0, smoothstep(13.0, 3.5, loin)); /* au loin, des rides si fines dessinent des rayures */ vec3 nE = normalize(vec3(ride.x * solEau + solN.x * 0.5 * (1.0 - solEau), 1.0, ride.y * solEau + solN.y * 0.5 * (1.0 - solEau)));
    float fr = 0.06 + 0.94 * pow(1.0 - clamp(dot(nE, vue), 0.0, 1.0), mix(5.0, 3.2, pluieM)); solReflet = solMiroir(vSolP, reflect(-vue, nE), k.r) * fr * mat_; solEau = max(solEau, 0.0); }
  diffuseColor.rgb = max(c, vec3(0.004));
}`;

/** Prépare un matériau de la ville ; `nappe` : uniformes du maillage fin, ou nul pour la plaque lointaine. */
function creerMateriau(uniformes, nappe) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); if (nappe) m.defines = { ...m.defines, SOL_NAPPE: '' };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformes, nappe ?? { uSolTrou: uTrou });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (nappe ? NAPPE_SOMMET_PARS : `varying vec3 vSolP; ${TROU_PARS}`))
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', nappe ? `vec3 transformed = solSommet(); vSolP = transformed; if (max(abs(transformed.x) - ${(LX / 2).toFixed(1)}, abs(transformed.z) - ${(LZ / 2).toFixed(1)}) > 1.0) transformed.y -= 1.0;` : `#include <begin_vertex>\nvSolP = (modelMatrix * vec4(position, 1.0)).xyz; { vec3 w = vSolP; if (max(abs(w.x - uSolTrou.x), abs(w.z - uSolTrou.y)) < uSolTrou.z) transformed.y -= 3.0; }`);
    const lumieres = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', '$&\n\t\tdirectLight.color *= solOmbre;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (nappe ? NAPPE_FRAGMENT_PARS : 'varying vec3 vSolP;') + PARS + GLSL_EAU)
      .replace('#include <color_fragment>', COULEUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = solR;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mat3(viewMatrix) * vec3(matDetail > 0.5 ? solN.x : 0.0, 1.0, matDetail > 0.5 ? solN.y : 0.0));')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = mix(0.6, 1.0, solEau); material.specularColor *= mix(0.6, 1.0, solEau); material.specularColorBlended = material.specularColor;')
      .replace('#include <lights_fragment_begin>', lumieres)
      .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight * (1.0 - 0.6 * solEau) + solReflet, vec3(60.0));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'sol-ville' + (nappe ? '-nappe' : '');
  return m;
}

export function creerSolVille(solides, ctx, lampes = []) {
  brancherVille(solides); ctx.terrain.menus?.percer(placerRegards());
  const t = ctx.terrain, pierres = lesPierres(ctx.renderer), reflets = creerRefletsVille(ctx, lampes);
  const uniformes = { ...uniformesMatieres, ...uniformesEau, ...dessinerToiles(), uCarte: { value: carte() }, uPaves: { value: pierres.paves }, uDalles: { value: pierres.dalles }, uAstre: { value: ctx.ciel?.directionLumiere ?? new THREE.Vector3(0, 1, 0) } };
  t.nappe.habiller(creerMateriau(uniformes, t.nappe.uniformes), 'ville'); t.nappe.oublier();
  // Plaque lointaine : quatre mètres de maille, pour s'enfoncer sans trou sous la nappe
  const o = new THREE.Mesh(new THREE.PlaneGeometry(LX, LZ, LX / 4, LZ / 4).rotateX(-Math.PI / 2), creerMateriau(uniformes, null));
  o.position.set(X0 + LX / 2, SOL + 0.03, Z0 + LZ / 2); o.receiveShadow = true; o.renderOrder = 4; o.name = 'sol-ville'; o.matrixAutoUpdate = false; o.updateMatrix();
  // Les décors arrivent après : ce qu'ils ont posé à plat garde un sol plat. On le lit une fois, dès qu'ils sont là.
  let fait = false;
  t.nappe.avant = () => reflets.maj();
  o.userData.accueillir = (decors) => {
    if (fait || !decors) return; fait = true;
    for (const l of decors.ville?.lots ?? []) {
      const S = l.S, c = Math.cos(S.a ?? 0), s = Math.sin(S.a ?? 0), poser = (x, z, r) => aplanir(S.x + x * c + z * s, S.z - x * s + z * c, r);
      for (const [, x, z, q = {}] of S.objets) poser(x, z, Math.min(0.5, 0.16 * (q.t ?? 1) + 0.06)); // un cercle par objet : entre eux, la rue garde son relief
      for (const [f, ...p] of S.traces ?? []) if (f === 'tache') poser(p[0], p[1], p[2] * 1.05);
    }
    if (ctx.vegetation?.arbres) t.enraciner(ctx.vegetation.arbres); else t.oublier();
  };
  return o;
}
