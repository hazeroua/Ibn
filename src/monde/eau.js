/**
 * Mer et lac (une seule nappe à y = 0) et source de l'oasis.
 * Hauts-fonds turquoise, écume au rivage, reflet du ciel et traînée de soleil scintillante.
 */
import * as THREE from 'three';
import { uBrume, GLSL_BRUME_PARS } from '../coeur/brume.js';
import { textureBruit } from '../coeur/textures.js';
import { LIEUX } from '../coeur/relief.js';
import { REGION } from '../regions/region.js';
import { creerBassins } from './bassins.js';

const VERT = /* glsl */`
varying vec3 vMonde;
varying float vFogDepth;
varying vec3 vBrume;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vMonde = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  vFogDepth = -mvPosition.z; vBrume = mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}`;

const FRAG = /* glsl */`
#define USE_FOG
#define FOG_EXP2
uniform sampler2D uBruit;
#ifdef SOURCE
  uniform vec3 centre;
#else
  uniform sampler2D uHauteurs;
#endif
uniform float temps, force;
uniform vec3 zenith, horizon, soleil, lumiere, dirLumiere;
varying vec3 vMonde;
${GLSL_BRUME_PARS}
void main() {
  vec2 p = vMonde.xz;
  vec3 versOeil = cameraPosition - vMonde;
  float loin = length(versOeil);
  vec3 v = versOeil / loin;
  float t = temps;

  #ifdef SOURCE
    float prof = max(0.0, 1.7 * (1.0 - smoothstep(4.0, 17.5, length(p - centre.xy))));
    float calme = 1.0;
  #else
    vec2 uvH = (p + 2000.0) / 4000.0 + 0.5 / 512.0;
    float dehors = smoothstep(0.0, 260.0, max(abs(p.x), abs(p.y)) - 2000.0);
    float prof = mix(12.0 - texture2D(uHauteurs, uvH).r * 15.94, 12.0, dehors);
    float calme = smoothstep(420.0, 250.0, distance(p, vec2(620.0, 40.0)));
  #endif

  // Deux trains de vaguelettes croisées, plus une houle large en mer
  // Chaque couche est tournée d'un angle à elle et tordue par la houle : l'image de bruit ne se répète pas en damier
  vec4 g = texture2D(uBruit, mat2(0.92, 0.39, -0.39, 0.92) * p * 0.0075 + vec2(-t * 0.0022, t * 0.0030));
  vec2 tord = (g.rg - 0.5) * 0.9, q = p * 0.055, q1 = mat2(0.82, 0.57, -0.57, 0.82) * q + tord, q2 = mat2(0.36, -0.93, 0.93, 0.36) * q * 1.73 - tord.yx * 1.3;
  vec4 a = texture2D(uBruit, q1 + vec2(t * 0.012, t * 0.007));
  vec4 b = texture2D(uBruit, q2 - vec2(t * 0.011, -t * 0.013));
  vec4 g2 = texture2D(uBruit, vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * 0.0021 + t * 0.0012);
  float amp = mix(0.40, 0.13, calme) / (1.0 + loin * 0.0045);
  float houle = 0.8 / (1.0 + loin * 0.004);
  // De près, le vent ride la surface une seconde fois, tout fin
  float fin = smoothstep(20.0, 3.0, loin) * 0.34; vec2 rd = vec2(0.0); if (fin > 0.0) { vec4 m1 = texture2D(uBruit, q1 * 12.7 + (b.rg - 0.5) * 2.2 + vec2(t * 0.055, -t * 0.031)), m2 = texture2D(uBruit, q2 * 14.9 + (a.gr - 0.5) * 2.2 - vec2(t * 0.047, t * 0.066)); rd = vec2(m1.r + m2.g - 1.0, m1.g + m2.r - 1.0) * fin; }
  vec3 n = normalize(vec3(rd.x, 0.0, rd.y) + vec3((a.r + b.g - 1.0) * amp + (g.r - 0.5) * amp * houle, 1.0, (a.g + b.r - 1.0) * amp + (g.g - 0.5) * amp * houle));

  // Le reflet ignore une partie des vaguelettes, sinon la mer se couvre de taches
  vec3 nf = normalize(vec3(n.x * 0.3 + rd.x * 0.6, n.y, n.z * 0.3 + rd.y * 0.6));
  float fres = 0.03 + 0.80 * pow(1.0 - max(dot(nf, v), 0.0), 4.0);
  fres = min(fres, 0.80) * (1.0 + (a.g - 0.5) * 0.28 / (1.0 + loin * 0.012));
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  vec3 teinte;
  vec3 cielR = mix(horizon, zenith, 0.38 + 0.62 * smoothstep(0.02, 0.5, r.y));
  cielR = mix(cielR, soleil, 0.65 * pow(max(dot(r, dirLumiere), 0.0), 5.0) * min(force, 1.0));

  // Couleur propre : sable vu à travers, turquoise, puis bleu profond
  float jour = clamp(dot(horizon, vec3(0.45)) + 0.004, 0.0, 1.0);
  vec3 fond = mix(mix(vec3(0.27, 0.49, 0.43), vec3(0.30, 0.40, 0.29), calme), mix(vec3(0.11, 0.33, 0.38), vec3(0.15, 0.27, 0.23), calme), smoothstep(0.7, 3.2, prof));
  fond = mix(fond, mix(vec3(0.045, 0.19, 0.28), vec3(0.07, 0.17, 0.17), calme), smoothstep(2.5, 9.5, prof));
  vec2 brise = p + n.xz * min(prof, 1.0) * 1.6 - v.xz / max(v.y, 0.25) * min(prof, 1.5) * 0.7; vec4 lit = texture2D(uBruit, brise * 0.33), lit2 = texture2D(uBruit, brise * 1.7); // le fond, brisé par les rides
  fond = mix(vec3(0.60, 0.545, 0.40) * (0.72 + 0.34 * lit.r + 0.22 * lit2.g), fond, smoothstep(0.0, 1.15, prof)); fond *= mix(0.62, 1.0, smoothstep(0.0, 0.10, prof)); // sable mouillé, sombre au bord
  fond = fond * fond;
  fond *= 1.0 + (g2.r - 0.5) * 0.45 + (g.r - 0.5) * 0.22 * houle + (a.r - 0.5) * 0.18 / (1.0 + loin * 0.02);
  vec3 col = mix(fond * jour * mix(vec3(1.0), lumiere, 0.18), cielR, fres);

  // Éclats du soleil : facettes de vaguelettes qui s'allument une à une
  vec3 h = normalize(v + dirLumiere);
  vec2 e = p * mix(0.42, 0.045, smoothstep(30.0, 900.0, loin));
  vec4 ec = texture2D(uBruit, e + vec2(t * 0.021, -t * 0.017));
  vec4 ec2 = texture2D(uBruit, e.yx * 1.31 + vec2(-t * 0.019, t * 0.023));
  vec3 ns = normalize(vec3((ec.r + ec2.g - 1.0) * 0.36, 1.0, (ec.g + ec2.r - 1.0) * 0.36));
  float sp = pow(max(dot(ns, h), 0.0), 320.0);
  float nappe = pow(max(dot(normalize(vec3(0.0, 1.0, 0.0) + (n - vec3(0.0, 1.0, 0.0)) * 0.6), h), 0.0), 70.0);
  col += lumiere * min(force, 3.0) * (smoothstep(0.25, 0.75, sp) * 0.55 + nappe * 0.13);

  // Écume : liseré qui respire, et moutons au large
  float vague = sin(t * 0.75 + (b.r - 0.5) * 5.0 + prof * 5.0) * 0.5 + 0.5;
  #ifdef SOURCE
    float ecume = smoothstep(0.16, 0.03, prof) * 0.35;
  #else
    float front = a.r * 0.8 + b.g * 0.3 + prof * mix(0.62, 2.6, calme) - vague * 0.22, ecume = smoothstep(0.64, 0.55, front) * (0.28 + 0.72 * smoothstep(0.30, 0.54, front)) * mix(0.80, 0.30, calme) * smoothstep(-0.05, 0.12, prof); // la vague qui avance porte l'écume ; derrière elle, il n'en reste qu'un voile
    ecume += (1.0 - calme) * smoothstep(0.70, 0.76, a.g * 0.62 + g.r * 0.42) * 0.30 * smoothstep(3.0, 8.0, prof) * smoothstep(900.0, 200.0, loin);
  #endif
  if (loin < 140.0) { float dentelle = texture2D(uBruit, q1 * 9.1 + rd * 0.5 + tord * 2.0).r * 0.55 + texture2D(uBruit, q2 * 21.0 - t * 0.01).g * 0.45; ecume *= mix(1.0, 0.12 + smoothstep(0.42, 0.60, dentelle) * 1.1, smoothstep(140.0, 30.0, loin)); } // de près, l'écume est une dentelle
  vec3 blancE = mix(vec3(jour), horizon, 0.75) * vec3(0.99, 0.96, 0.90); // l’écume prend la couleur du soir
  col = mix(col, blancE, clamp(ecume, 0.0, 1.0));

  float brF = facteurBrume(teinte);
  col = mix(col, teinte, brF);
  gl_FragColor = vec4(col, max(smoothstep(-0.05, 0.45, prof) * mix(0.72, 1.0, smoothstep(0.3, 2.4, prof)), brF));
}`;

export function creerEau(ctx) {
  const pal = ctx.ciel.palette;
  const communs = {
    ...uBrume,
    fogColor: { value: new THREE.Vector3() }, fogDensity: { value: 0.0003 }, fogNear: { value: 0 }, fogFar: { value: 1 },
    uBruit: { value: textureBruit() }, temps: { value: 0 }, force: { value: 1 },
    zenith: { value: pal.milieu }, horizon: { value: pal.horizon }, soleil: { value: pal.soleil },
    lumiere: { value: pal.lumiere }, dirLumiere: { value: ctx.ciel.directionSoleil.clone() },
  };
  communs.fogColor.value = pal.horizon;
  const materiau = (uniforms, defines) => new THREE.ShaderMaterial({
    uniforms, defines, vertexShader: VERT, fragmentShader: FRAG, transparent: true, toneMapped: false, fog: false,
  });

  const mer = new THREE.Mesh(
    new THREE.PlaneGeometry(18000, 18000, 24, 24).rotateX(-Math.PI / 2),
    materiau({ ...communs, uHauteurs: { value: ctx.terrain.textureHauteurs } }, {}),
  );
  mer.frustumCulled = false;
  mer.renderOrder = 1;
  mer.name = 'mer';

  const s = LIEUX.oasis.source;
  const source = new THREE.Mesh(
    new THREE.CircleGeometry(s.r + 5, 40).rotateX(-Math.PI / 2),
    materiau({ ...communs, centre: { value: new THREE.Vector3(s.x, s.z, s.r) } }, { SOURCE: 1 }),
  );
  source.position.set(s.x, s.y, s.z);
  source.renderOrder = 1;
  source.name = 'source';
  ctx.scene.add(mer, source);

  const bassins = REGION === 'ifriqiya' ? creerBassins(ctx) : null;
  return {
    mer, source, bassins,
    maj(dt) {
      bassins?.maj();
      communs.temps.value += dt;
      communs.force.value = ctx.ciel.palette.force * (ctx.ciel.nuit > 0.9 ? 0.45 : 0.55);
      communs.fogDensity.value = ctx.scene.fog.density;
      communs.dirLumiere.value.copy(ctx.ciel.nuit > 0.9 ? ctx.ciel.directionLune : ctx.ciel.directionSoleil);
      source.visible = ctx.camera.position.distanceTo(source.position) < 700;
    },
  };
}
