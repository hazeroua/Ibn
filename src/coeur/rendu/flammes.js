/**
 * Le feu vu de près et de loin. Les flammes et la fumée sont de vrais fluides, calculés d'avance (outils/elements) et rangés
 * en planches animées : ici on les rejoue sur quelques nappes, en glissant d'une image à la suivante le long du courant.
 * Tout est animé sur la carte graphique ; un appel de dessin par sorte, quel que soit le nombre de foyers.
 * Un foyer : { x, y, z, type: 'brasero' | 'feu' | 'huile' | 'torche', taille = 1, bois?, sol? }
 *   phase : décalage de départ, pour des feux créés un à un ; vent : combien il penche (0 à 1)
 *   bois : false retire bûches, pierres et braises d'un « feu » ; sol : hauteur du terrain sous la flamme (−0,1 m)
 */
import * as THREE from 'three';
import { uVent } from '../brume.js';
import { creerBois } from './bois_feu.js';

const DOSSIER = new URL('../../../ressources/elements/', import.meta.url);
const BRUIT = /* glsl */`
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`;
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Planches : 64 images de `x` × `y` mailles, sur huit colonnes ; `d` : déplacement le plus grand codé, en mailles. */
const MAILLES = { feu: { x: 96, y: 176, d: 16 }, fumee: { x: 96, y: 168, d: 16 } }, planches = {};
function planche(nom) {
  if (planches[nom]) return planches[nom];
  const lire = (s) => { const t = new THREE.TextureLoader().load(new URL(nom + s + '.png', DOSSIER).href); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 1; return { value: t }; };
  return (planches[nom] = { tImages: lire('_a'), tCourant: lire('_b') });
}
/** Lit l'image du moment en suivant le courant : ni saut, ni image double. uv : 0 à 1 dans la case, 0 en bas. */
const lecture = ({ x, y, d }) => /* glsl */`uniform sampler2D tImages, tCourant;
vec2 caseDe(vec2 u, float n) { u = clamp(u, vec2(${(0.8 / x).toFixed(5)}, ${(0.8 / y).toFixed(5)}), vec2(${(1 - 0.8 / x).toFixed(5)}, ${(1 - 0.8 / y).toFixed(5)})); return vec2(mod(n, 8.0) + u.x, 7.0 - floor(n / 8.0) + u.y) / 8.0; }
vec3 rejouer(vec2 u, float image) {
  float a = floor(image), k = image - a, n = mod(a, 64.0), m = mod(a + 1.0, 64.0); vec2 gx = dFdx(u) / 8.0, gy = dFdy(u) / 8.0, e = vec2(${((2 * d) / x).toFixed(5)}, ${((2 * d) / y).toFixed(5)});
  vec2 c0 = (textureGrad(tCourant, caseDe(u, n), gx, gy).rg - 0.50196) * e, c1 = (textureGrad(tCourant, caseDe(u, m), gx, gy).rg - 0.50196) * e;
  return mix(textureGrad(tImages, caseDe(u - c0 * k, n), gx, gy).rgb, textureGrad(tImages, caseDe(u + c1 * (1.0 - k), m), gx, gy).rgb, k);
}`;

/** l, h : largeur et hauteur de la nappe (m) ; éclat ; sorte 1 : mèche ; nappes de flammes, étincelles, fumée (hauteur, force) */
const SORTES = {
  brasero: { l: 0.62, h: 0.95, eclat: 1.2, sorte: 0, nappes: 2, braises: 3, fumee: [2.2, 0.35] },
  feu: { l: 1.2, h: 2.0, eclat: 1.25, sorte: 0, nappes: 3, braises: 7, fumee: [5.2, 0.8] },
  torche: { l: 0.42, h: 0.85, eclat: 1.3, sorte: 0, nappes: 1, braises: 1, fumee: [1.6, 0.4] },
  huile: { l: 0.05, h: 0.085, eclat: 4.5, sorte: 1, nappes: 1, braises: 0, fumee: null },
};
const plus = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
/** Le feu cache un peu ce qui est derrière lui : couleur déjà multipliée, reste laissé au fond. */
const voile = { transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, premultipliedAlpha: true };

/** Nappe debout, coupée en bandes pour que le vent puisse la courber. */
function instances(n, champs, materiau, ordre, bandes = 1) {
  const g = new THREE.InstancedBufferGeometry(), p = [], idx = []; for (let j = 0; j <= bandes; j++) p.push(-1, j / bandes, 0, 1, j / bandes, 0); for (let j = 0; j < bandes; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
  for (const [nom, a] of Object.entries(champs)) g.setAttribute(nom, new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n; const o = new THREE.Mesh(g, materiau); o.frustumCulled = false; o.renderOrder = ordre; o.castShadow = o.receiveShadow = false; return o;
}

const flammes = (temps) => new THREE.ShaderMaterial({
  ...voile, uniforms: { temps, ...uVent, ...planche('feu') }, side: THREE.DoubleSide,
  vertexShader: /* glsl */`attribute vec4 lieu, forme; uniform float temps; uniform vec4 uVent; varying vec2 vP; flat varying vec4 vS; varying float vZ; ${BRUIT}
    void main() { // debout, tournée vers l'œil ; elle se couche un peu quand on plonge, pour garder du corps
      float rang = floor(forme.w), meche = step(9.5, rang), g = lieu.w; vec3 c = (modelMatrix * vec4(lieu.xyz, 1.0)).xyz, v = cameraPosition - c; float loin = length(v), e = length(modelMatrix[1].xyz);
      vec3 d = normalize(vec3(v.z, 0.0, -v.x)), av = normalize(vec3(v.x, 0.0, v.z)), h = normalize(mix(vec3(0, 1, 0), normalize(cross(normalize(v), d)), 0.4)); if (h.y < 0.0) h = -h;
      vec2 f = forme.xy * e; float y = position.y;
      if (meche < 0.5 && rang > 0.5) { // petites flammes de côté : ni la même taille, ni le même endroit, et plus rien au loin
        float s = rang < 1.5 ? -1.0 : 1.0; c += (d * s * (0.26 + 0.14 * h1(vec2(g, 3.0))) + av * (rang < 1.5 ? 0.3 : -0.28)) * f.x; f *= vec2(0.72, 0.5 + 0.14 * h1(vec2(g, 7.0))); f *= 1.0 - smoothstep(35.0, 45.0, loin);
      }
      vP = vec2(position.x * (h1(vec2(g, rang)) < 0.5 ? -1.0 : 1.0), y); vS = vec4(g, forme.z, meche, fract(forme.w));
      vec3 p = c + d * position.x * f.x * (1.0 + 0.5 * meche) + h * y * f.y * (1.0 + 0.25 * meche) + normalize(v) * f.x * 0.2 * meche;
      float penche = (1.0 - meche) * fract(forme.w) * y * y * f.y * (0.5 + 0.5 * n2(vec2(temps * 0.7, g))); p.xz += uVent.xy * min(uVent.w, 2.5) * penche * 0.2;
      vec4 mv = viewMatrix * vec4(p, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: /* glsl */`uniform float temps; varying vec2 vP; flat varying vec4 vS; varying float vZ; ${BRUIT} ${lecture(MAILLES.feu)}
    void main() { float g = vS.x, t = temps + g; vec3 c; float voile = 0.0;
      if (vS.z > 0.5) { // mèche d'huile ou de cire : goutte lisse qui respire, sombre à la mèche, bleue au pied
        vec2 p = vec2(vP.x * 1.5, vP.y * 1.25); float s = (n2(vec2(t * 1.1, g)) - 0.5) * 0.5 + (n2(vec2(t * 3.1, g + 9.0)) - 0.5) * 0.12, y = p.y * (1.1 - 0.14 * n2(vec2(t * 1.9, g + 4.0)));
        float x = p.x - s * y * y, l = 0.60 * pow(max(y, 0.0), 0.45) * pow(max(1.0 - y, 0.0), 0.72) + 0.001, d = 1.0 - abs(x) / l; if (d <= 0.0 || y >= 1.0) discard;
        float k = smoothstep(0.0, 0.8, d), corps = smoothstep(0.10, 0.42, y), pied = smoothstep(0.32, 0.0, y), ame = smoothstep(0.4, 0.95, d) * smoothstep(0.42, 0.12, y);
        c = mix(vec3(1.0, 0.27, 0.03), vec3(1.0, 0.66, 0.24), k * smoothstep(1.0, 0.5, y)) * (0.2 + 0.8 * k) * corps * (1.0 - 0.65 * ame) + vec3(0.02, 0.06, 0.30) * pied * (1.0 - 0.5 * k); c *= smoothstep(1.0, 0.82, y); voile = 0.55 * k * corps;
      } else { // vrai fluide : la chaleur donne la couleur, jamais une masse blanche
        vec2 u = vec2(vP.x * 0.5 + 0.5, vP.y); vec3 q = rejouer(u, t * 23.0); float lum = q.r * q.r, suie = q.b * q.b, haut = smoothstep(0.34, 0.86, vP.y);
        // en montant, la langue est rongée par l'air : elle s'effiloche puis s'éteint
        lum *= smoothstep(0.0, 0.22, lum + 0.24 - haut * (0.34 + 0.5 * n2(vec2(vP.x * 5.0 + g, vP.y * 9.0 - t * 2.6)))) * (1.0 - 0.55 * haut); float chaud = clamp(lum * 0.72 + (q.g - 0.36) * 0.75, 0.0, 1.0);
        if (lum + suie < 0.003) discard;
        c = mix(mix(vec3(0.85, 0.105, 0.0), vec3(1.0, 0.33, 0.008), smoothstep(0.02, 0.36, chaud)), vec3(1.0, 0.52, 0.030), smoothstep(0.40, 1.0, chaud)) * (lum * 0.95 + 0.10 * sqrt(lum));
        c += vec3(0.004, 0.022, 0.07) * smoothstep(0.17, 0.02, vP.y) * smoothstep(0.02, 0.3, lum) * (1.0 - 0.7 * smoothstep(0.3, 0.9, lum)); voile = clamp(lum * 1.1 + 0.25 * sqrt(lum) + suie * 0.10, 0.0, 0.92);
      }
      float pres = smoothstep(0.05, 0.5, vZ); gl_FragColor = vec4(c * vS.y * pres, voile * pres); ${FIN} }`,
});

/** Fumée : éclairée d'en bas par le feu, grise ensuite, puis plus rien. */
const fumees = (temps) => new THREE.ShaderMaterial({
  ...voile, uniforms: { temps, ...uVent, ...planche('fumee') }, side: THREE.DoubleSide,
  vertexShader: /* glsl */`attribute vec4 lieu, forme; uniform float temps; uniform vec4 uVent; varying vec2 vP; flat varying vec2 vS; varying float vF; ${BRUIT}
    void main() { vec3 c = (modelMatrix * vec4(lieu.xyz, 1.0)).xyz, v = cameraPosition - c, d = normalize(vec3(v.z, 0.0, -v.x)); float y = position.y, e = length(modelMatrix[1].xyz), g = lieu.w;
      vec3 p = c + d * position.x * forme.x * e + vec3(0.0, y * forme.y * e, 0.0); p.xz += uVent.xy * min(uVent.w, 2.5) * pow(y, 1.6) * forme.y * e * 0.32 * (0.75 + 0.5 * n2(vec2(temps * 0.15, g)));
      vP = vec2(position.x * (h1(vec2(g, 2.0)) < 0.5 ? -0.5 : 0.5) + 0.5, y); vS = vec2(g, forme.z); vec4 mv = viewMatrix * vec4(p, 1.0); vF = smoothstep(0.4, 2.2, -mv.z) * (1.0 - smoothstep(90.0, 160.0, -mv.z)); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: /* glsl */`uniform float temps; varying vec2 vP; flat varying vec2 vS; varying float vF; ${BRUIT} ${lecture(MAILLES.fumee)}
    void main() { float t = temps + vS.x; vec3 q = rejouer(vP, t * 11.0); float s = q.b * q.b, y = vP.y; s *= smoothstep(0.02, 0.2, y) * smoothstep(1.0, 0.55, y) * smoothstep(0.5, 0.36, abs(vP.x - 0.5)) * (0.7 + 0.6 * n2(vP * vec2(5.0, 7.0) - vec2(0.0, t * 0.5))); float a = (1.0 - exp(-2.4 * s)) * vS.y * vF; if (a < 0.003) discard;
      vec3 c = vec3(1.0, 0.40, 0.09) * 0.13 * exp(-y * 9.0) + vec3(0.017, 0.0165, 0.016); gl_FragColor = vec4(c * a, a * 0.6); ${FIN} }`,
});

/** Étincelles : rares, elles montent en tournant et s'éteignent en route. */
const etincelles = (temps) => new THREE.ShaderMaterial({
  ...plus, uniforms: { temps, ...uVent },
  vertexShader: /* glsl */`attribute vec4 lieu, forme; uniform float temps; uniform vec4 uVent; varying vec2 vP; varying float vE; ${BRUIT}
    vec3 vol(float u, float g, float r, float c) { float a = r * 40.0 + u * (5.0 + 6.0 * r), q = forme.x * (0.35 + 1.5 * u); vec3 p = vec3(cos(a) * q, forme.y * (u * 1.25 - u * u * 0.35) * (0.3 + 0.7 * r), sin(a) * q); p.xz += uVent.xy * min(uVent.w, 2.5) * u * u * 0.5 + (vec2(n2(vec2(u * 6.0 + g, c)), n2(vec2(u * 6.0 + g + 31.0, c))) - 0.5) * 0.5 * u; return p; }
    void main() { float g = lieu.w, T = 1.5 + 2.2 * h1(vec2(g, 1.0)), k = temps / T + g, c = floor(k), u = fract(k), r = h1(vec2(c, g)), oui = step(0.62, h1(vec2(g, c + 5.0)));
      vec4 mv = modelViewMatrix * vec4(lieu.xyz + vol(u, g, r, c), 1.0), m2 = modelViewMatrix * vec4(lieu.xyz + vol(u + 0.012, g, r, c), 1.0); vec2 d = m2.xy - mv.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0, 1.0); vP = vec2(position.x, position.y * 2.0 - 1.0);
      float w = forme.z * max(1.0, -mv.z * 0.3) * oui; mv.xy += vec2(d.y, -d.x) * vP.x * w + d * vP.y * (w + l * 0.8 * oui); vE = (1.0 - u) * smoothstep(0.0, 0.06, u); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: /* glsl */`varying vec2 vP; varying float vE; void main() { float k = smoothstep(1.0, 0.1, length(vP)) * vE; if (k < 0.01) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.45, 0.10), vE) * k * 5.0, 1.0); ${FIN} }`,
});

/** @returns {THREE.Group} groupe avec `temps` (uniforme partagé) à faire avancer. bois : bûches, pierres et braises sous chaque « feu » */
export function creerFeux(foyers, temps, { particules = true, bois = particules } = {}) {
  const groupe = new THREE.Group(), A = [], B = [], br = [], b2 = [], vo = [], v2 = []; groupe.name = 'feux';
  foyers.forEach((f, i) => {
    const s = SORTES[f.type ?? 'feu'], e = f.taille ?? 1, g = (i * 7.31 + Math.abs(f.x * 1.7 + f.z * 0.9) + (f.phase ?? 0)) % 61, vent = f.type === 'huile' ? 0 : f.vent ?? (f.type === 'brasero' ? 0.4 : 0.9);
    for (let k = 0; k < s.nappes; k++) { A.push(f.x, f.y - (s.sorte ? 0 : 0.03 * s.h * e), f.z, g + k * 1.13); B.push(s.l * e * 0.5, s.h * e, s.eclat, (s.sorte ? 10 : k) + vent * 0.99); }
    for (let k = 0; k < s.braises; k++) { br.push(f.x, f.y + 0.1 * e, f.z, (i * 13.7 + k * 3.917) % 97); b2.push(s.l * e * 0.16, s.h * e * 1.7, 0.0022 + 0.0022 * ((k * 0.618) % 1), 0); }
    if (s.fumee) { vo.push(f.x, f.y + s.h * e * 0.3, f.z, g * 1.7); v2.push(s.fumee[0] * e * 0.34, s.fumee[0] * e, s.fumee[1], 0); }
  });
  groupe.add(instances(A.length / 4, { lieu: new Float32Array(A), forme: new Float32Array(B) }, flammes(temps), 20, 7));
  if (particules && br.length) groupe.add(instances(br.length / 4, { lieu: new Float32Array(br), forme: new Float32Array(b2) }, etincelles(temps), 21));
  if (particules && vo.length) groupe.add(instances(vo.length / 4, { lieu: new Float32Array(vo), forme: new Float32Array(v2) }, fumees(temps), 19, 8));
  const F = bois ? foyers.filter((f) => (f.type ?? 'feu') === 'feu' && f.bois !== false) : []; if (F.length) groupe.add(creerBois(F, temps));
  groupe.userData.liberer = () => groupe.traverse((o) => { if (!o.isInstancedMesh) o.geometry?.dispose(); o.material?.dispose(); o.isInstancedMesh && o.dispose(); }); // le bois, lui, sert à tous les feux
  return groupe;
}

/** Lit de charbons : croûte noire, cœur qui rougeoie et respire. `foyers` : { x, y, z, rayon } */
export function creerCharbons(foyers, temps, alea) {
  const base = new THREE.IcosahedronGeometry(1, 1), p = base.attributes.position, n = 34, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.78 + 0.34 * Math.abs(Math.sin(v.x * 3.1 + v.y * 5.3 + v.z * 4.1)); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } base.computeVertexNormals();
  const o = new THREE.InstancedMesh(base, new THREE.ShaderMaterial({
    uniforms: { temps },
    vertexShader: /* glsl */`varying vec3 vP, vN, vV; void main() { vec4 m = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = m.xyz; vN = normalize(mat3(instanceMatrix) * normal); vV = cameraPosition - m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: /* glsl */`varying vec3 vP, vN, vV; uniform float temps; ${BRUIT}
      void main() { vec2 q = vP.xz * 34.0 + vP.y * 21.0; float n = n2(q) * 0.55 + n2(q * 2.3 + 4.0) * 0.3 + n2(q * 5.0) * 0.15, r = n2(vP.xz * 5.0 + temps * 0.23) * 0.6 + n2(vP.zx * 11.0 - temps * 0.4) * 0.4;
        float f = smoothstep(0.42, 0.72, n * 0.62 + r * 0.55 - max(vN.y, 0.0) * 0.12), cendre = smoothstep(0.5, 0.8, n) * max(vN.y, 0.0);
        vec3 c = vec3(0.012, 0.009, 0.008) + vec3(0.06, 0.055, 0.052) * cendre + vec3(1.0, 0.11, 0.01) * f * 1.3 + vec3(1.0, 0.36, 0.05) * f * f * f * 2.6; gl_FragColor = vec4(c, 1.0); ${FIN} }`,
  }), foyers.length * n);
  foyers.forEach((f, i) => { for (let k = 0; k < n; k++) { const a = k * 2.39996, r = Math.sqrt((k + 0.3) / n) * f.rayon * 0.92, t = f.rayon * (0.13 + alea() * 0.09); M.compose(v.set(f.x + Math.cos(a) * r, f.y + (1 - (r / f.rayon) ** 2) * f.rayon * 0.22 + alea() * 0.015, f.z + Math.sin(a) * r), q.setFromEuler(e.set(alea() * 6, alea() * 6, alea() * 6)), s.set(t * (0.8 + alea() * 0.5), t * 0.75, t)); o.setMatrixAt(i * n + k, M); } });
  o.frustumCulled = false; o.castShadow = false; o.name = 'charbons'; return o;
}
