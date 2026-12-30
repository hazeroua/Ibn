/**
 * L'eau des fontaines de Tunis : presque incolore au bord, olive et un peu trouble au fond ; la couleur vient surtout du ciel et des
 * murs qui s'y reflètent (sol_eau.js). Au fond : pierre pâle, mousse, dépôt, ombres de la vasque et de la margelle, filets de soleil.
 * De la vasque tombent des filets en arc, qui s'amincissent et se cassent en gouttes. Trois appels de dessin par fontaine, de près seulement ;
 * aucune image, aucune mémoire à part : tout est calculé.
 *
 *   const bassins = creerBassins(ctx);   bassins.maj()
 */
import * as THREE from 'three';
import { GLSL_EAU_CIEL, uniformesEau } from './sol_eau.js';

/** y : niveau de l'eau ; r : rayon du dedans ; fond : profondeur ; bord : margelle au-dessus de l'eau ; murs : hauteur (sinus) des façades autour ; vasque : { y, r } d'où tombent les filets. */
export const BASSINS = [
  { x: 30, z: -14, y: 12.4, r: 2.1, fond: 0.42, bord: 0.25, murs: 0.24, vasque: { y: 13.47, r: 0.95 }, filets: 11 },
  { x: 68.2, z: 57, y: 12.36, r: 0.83, fond: 0.34, bord: 0.14, murs: 0.62, vasque: { y: 12.985, r: 0.385 }, filets: 5 },
];
const BRUIT = /* glsl */`
float bH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bH(i), bH(i + vec2(1, 0)), f.x), mix(bH(i + vec2(0, 1)), bH(i + vec2(1, 1)), f.x), f.y); }
/** Portée du filet n° i, en mètres : aucun ne tombe au même endroit. */
float portee(float i) { return 0.11 + 0.09 * bH(vec2(i, 5.0)); }`;
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

const nappe = (b) => new THREE.ShaderMaterial({
  uniforms: { ...uniformesEau, uB: { value: new THREE.Vector4(b.x, b.z, b.r, b.fond) }, uV: { value: new THREE.Vector4(b.vasque.r, b.filets, b.vasque.y - b.y, b.bord) }, uMurs: { value: b.murs } },
  vertexShader: 'varying vec3 vM; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vM = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */`uniform vec4 uB, uV; uniform float uMurs; varying vec3 vM; ${BRUIT} ${GLSL_EAU_CIEL}
    /** Un réseau de mailles qui bougent : là où elles se touchent, les rides rassemblent la lumière. */
    float maille(vec2 p, float t) { vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), h = vec2(bH(i + g), bH(i + g + 17.0)); float d = length(g + 0.5 + 0.42 * sin(t * (0.6 + 0.5 * h.yx) + 6.2832 * h) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
    vec3 fondDe(vec2 q) { // vieilles dalles pâles, usées : le joint se devine, la mousse et le dépôt en mangent la moitié
      vec2 d = q - uB.xy, g = d * 2.3 + 0.55 * vec2(bN(q * 1.7), bN(q * 1.7 + 9.0)); g.x += 0.5 * floor(mod(g.y, 2.0)) + 0.35 * bH(vec2(floor(g.y), 2.0)); vec2 j = min(fract(g), 1.0 - fract(g)); float r = length(d), grain = bN(q * 23.0) * 0.6 + bN(q * 61.0) * 0.4, id = bH(floor(g));
      vec3 c = mix(vec3(0.50, 0.45, 0.345), vec3(0.42, 0.395, 0.315), id) * (0.78 + 0.4 * grain); c *= mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 0.085, min(j.x, j.y) + 0.03 * grain), smoothstep(0.3, 0.6, bN(q * 2.9 + 4.0)));
      float vase = smoothstep(0.38, 0.80, bN(q * 2.3) * 0.55 + bN(q * 7.0) * 0.3 + 0.32 * smoothstep(0.55, 1.0, r / uB.z)), mousse = smoothstep(0.52, 0.80, bN(q * 4.1 + 30.0) * 0.6 + grain * 0.25 + 0.22 * smoothstep(0.75, 1.0, r / uB.z));
      c = mix(c, vec3(0.215, 0.185, 0.115) * (0.8 + 0.4 * grain), vase * 0.62); return mix(c, vec3(0.105, 0.125, 0.048) * (0.7 + 0.6 * grain), mousse * 0.7); }
    /** Le soleil touche-t-il ce point ? h : hauteur sous l'eau. La vasque et la margelle font leur ombre, adoucie par les rides. */
    float soleilA(vec2 q, float h) { vec3 l = uEauAstre; if (l.y < 0.03) return 0.0; vec2 s = l.xz / l.y; float v = length(q + s * (uV.z + h * 0.6) - uB.xy), m = length(q + s * (uV.w + h * 0.6) - uB.xy); return smoothstep(-0.05, 0.06, v - uV.x) * smoothstep(0.05, -0.06, m - uB.z); }
    void main() { vec2 p = vM.xz, d = p - uB.xy; float r = length(d); vec3 v = cameraPosition - vM; float loin = length(v); v /= loin; float t = uEauTemps, net = 1.0 - smoothstep(14.0, 40.0, loin);
      vec2 s = solRide(p) * 1.1 + rondsDePluie(p, t) * 0.8; float bulles = 0.0, a = atan(d.y, d.x), pas = 6.2832 / uV.y, k0 = floor((a - 0.3) / pas + 0.5);
      for (int k = -1; k <= 1; k++) { // rides et écume autour de chaque filet
        float i = mod(k0 + float(k), uV.y), q = (k0 + float(k)) * pas + 0.3; vec2 c = d - vec2(cos(q), sin(q)) * (uV.x - 0.02 + portee(i)); float m = length(c); if (m > 1.0) continue; float w = atan(c.y, c.x), force = (0.6 + 0.6 * bH(vec2(i, 9.0))) * smoothstep(1.0, 0.7, m);
        m *= 1.0 + 0.22 * sin(w * 3.0 + i * 2.0 + t * 1.3) * smoothstep(0.02, 0.10, m); s += c / max(m, 0.02) * force * (sin(m * 62.0 - t * 15.0 + q * 3.0) * 0.14 * exp(-m * 7.5) + sin(m * 23.0 - t * 7.0 + q) * 0.05 * exp(-m * 2.2));
        bulles += force * smoothstep(0.085, 0.0, m) * smoothstep(0.42, 0.62, bN(c * 70.0 + vec2(t * 5.0, -t * 3.0)) + 0.12 * sin(w * 5.0 + t * 9.0)); }
      s *= net; vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
      vec3 dedans = refract(-v, n, 0.752); float pente = max(-dedans.y, 0.3); vec2 f = p + dedans.xz / pente * uB.w; float rf = length(f - uB.xy), h = uB.w; vec3 fond;
      if (rf > uB.z) { h = uB.w * clamp((uB.z - r) / max(rf - r, 0.02), 0.0, 1.0); f = p + (f - p) * (h / uB.w); vec2 k = vec2(atan(f.y - uB.y, f.x - uB.x) * 7.0, h * 9.0); fond = mix(vec3(0.44, 0.40, 0.31), vec3(0.12, 0.135, 0.06), 0.35 + 0.5 * bN(k * vec2(1.0, 0.7))) * (0.75 + 0.4 * bN(k * 6.0)); } else fond = fondDe(f) * (1.0 - 0.3 * smoothstep(uB.z - 0.25, uB.z, rf)); // la paroi, puis le fond
      float chemin = h / pente, sol = soleilA(f, h), reseau = 0.0; if (sol > 0.01 && net > 0.01) { vec2 c = f * 3.1 + 0.5 * vec2(bN(f * 1.3 + t * 0.1), bN(f * 1.3 + 7.0)) + s * 1.5; reseau = pow(1.0 - smoothstep(0.0, 0.46, maille(c, t)), 2.0) + 0.55 * pow(1.0 - smoothstep(0.0, 0.30, maille(c * 1.7 + 5.0, t * 1.3)), 2.0); }
      vec3 ciel = uEauMilieu * 0.30 + uEauHorizon * 0.34; ciel = mix(ciel, vec3(dot(ciel, vec3(0.3, 0.55, 0.15))) * vec3(1.08, 1.0, 0.86), 0.65) + uEauMur * 0.30; // la pierre d'autour réchauffe l'ombre
      vec3 jour = ciel + uEauSoleil * sol * (0.115 + 0.065 * reseau * net * (0.25 + 1.1 * bN(f * 1.9 + t * 0.08)) * (1.0 - smoothstep(0.35, 0.92, rf / uB.z))), clair = ciel + uEauSoleil * 0.06 * sol; vec3 passe = exp(-chemin * vec3(0.62, 0.50, 0.95)); vec3 c = fond * jour * passe + clair * vec3(0.135, 0.130, 0.062) * (1.0 - exp(-chemin * 0.9)); // eau un peu trouble
      vec3 rr = reflect(-v, n); rr.y = abs(rr.y); float haut = uMurs * (0.72 + 0.5 * bN(vec2(atan(rr.z, rr.x) * 3.0, 1.0))), fr = 0.022 + 0.978 * pow(1.0 - max(dot(n, v), 0.0), 5.0); vec3 vu = mix(uEauMur * (1.5 + 1.2 * rr.y), solCiel(rr), smoothstep(haut - 0.05, haut + 0.05, rr.y)); vu = mix(vu, vec3(dot(vu, vec3(0.3, 0.55, 0.15))) * vec3(1.03, 1.0, 0.92), 0.5);
      c = mix(c, vu, min(fr * 1.25, 0.92)) + solLampes(vM, rr) * (0.04 + fr); c *= 1.0 - 0.45 * smoothstep(uB.z - 0.035, uB.z, r);
      c = mix(c, ciel + uEauSoleil * 0.12 * soleilA(p, 0.0), min(bulles, 1.0) * 0.5);
      if (r > uB.z * 0.72 - 0.05) for (int i = 0; i < 7; i++) { // quelques feuilles d'olivier, poussées vers le bord par les filets
        float g = float(i) + uB.x, w = g * 2.4 + 0.25 * sin(t * 0.05 + g) + t * 0.006, e = uB.z * (0.72 + 0.22 * bH(vec2(g, 1.0))); vec2 q = d - vec2(cos(w), sin(w)) * e; w = g * 1.7 + 0.3 * sin(t * 0.11 + g); q = vec2(q.x * cos(w) + q.y * sin(w), q.y * cos(w) - q.x * sin(w)); float l = 0.030 + 0.012 * bH(vec2(g, 4.0)), y = abs(q.x) / l; if (y > 1.0) continue;
        float o = 1.0 - smoothstep(0.85, 1.0, abs(q.y) / (0.0075 * (1.0 - y * y) + 0.0006)); vec3 feuille = mix(vec3(0.20, 0.19, 0.075), vec3(0.27, 0.165, 0.065), bH(vec2(g, 6.0))) * (0.85 + 0.3 * step(0.0, q.y)); c = mix(c, feuille * (ciel + uEauSoleil * 0.20 * soleilA(p, 0.0)), o); }
      gl_FragColor = vec4(c, 1.0); ${FIN} }`,
});

/** La pierre mouillée au-dessus de l'eau : sombre au ras, limite irrégulière. */
const mouille = () => new THREE.ShaderMaterial({
  uniforms: uniformesEau, transparent: true, depthWrite: false, side: THREE.BackSide,
  vertexShader: 'varying vec3 vP; void main() { vP = position; vP.y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`varying vec3 vP; uniform float uEauTemps; ${BRUIT} void main() { float a = atan(vP.z, vP.x) * 6.0, h = 0.30 + 0.45 * bN(vec2(a, 3.0)) + 0.18 * bN(vec2(a * 4.0, 7.0)) + 0.03 * sin(uEauTemps * 1.6 + a); gl_FragColor = vec4(0.035, 0.034, 0.018, 0.62 * smoothstep(h, h - 0.32, vP.y)); }`,
});

const filets = () => new THREE.ShaderMaterial({
  uniforms: { ...uniformesEau }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: /* glsl */`attribute vec4 lieu, forme; uniform float uEauTemps; varying vec3 vP; varying vec2 vG; ${BRUIT}
    void main() { float t = uEauTemps, g = lieu.w; vec3 p = lieu.xyz, u = vec3(cos(forme.x), 0.0, sin(forme.x)), v = normalize(cameraPosition - p), s = normalize(vec3(v.z, 0.0, -v.x)); vG = vec2(g, bH(vec2(forme.z, 9.0))); float k = position.y, loin = distance(cameraPosition, p);
      if (forme.w < 0.5) { // k : temps de chute. L'eau quitte le bord à plat, puis la pesanteur la prend
        p += u * portee(forme.z) * k + vec3(0.0, 0.010 - forme.y * k * k, 0.0); p += (s * sin(k * 9.0 - t * 5.0 + g) + u * sin(k * 7.0 - t * 4.1 + g * 2.0)) * 0.004 * k * k;
        p += s * position.x * (0.0035 + 0.0085 * vG.y) * (1.0 - 0.62 * k) * max(1.0, loin * 0.16); vP = vec3(position.x, k, 0.0); }
      else { float x = t * 2.3 + g, c = floor(x), q = (x - c) * 0.42, w = bH(vec2(c, g)) * 6.2832, e = 0.35 + 0.6 * bH(vec2(g, c)); p += u * portee(forme.z) + vec3(cos(w), 0.0, sin(w)) * e * q * 0.6 + vec3(0.0, max(0.0, 2.4 * e * q - 4.9 * q * q), 0.0) + (s * position.x + vec3(0.0, 1.0, 0.0) * (k * 2.0 - 1.0)) * (0.0022 + 0.003 * bH(vec2(c, g + 3.0))); vP = vec3(position.x, k * 2.0 - 1.0, 1.0); }
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec2 vG; ${BRUIT} ${GLSL_EAU_CIEL}
    void main() { float a, eclat = 0.0; if (vP.z > 0.5) { float r = length(vP.xy); if (r > 1.0) discard; a = 0.5 * (1.0 - r * 0.6); eclat = 0.4; } else {
        float k = vP.y, bord = 1.0 - vP.x * vP.x, y = k * 11.0 - uEauTemps * 5.2 + vG.x * 3.0, flot = bN(vec2(vG.x, y)) * 0.65 + bN(vec2(vG.x + 7.0, y * 2.7)) * 0.35, casse = smoothstep(0.45, 1.0, k + 0.35 * (1.0 - vG.y)); // filet plein en haut, chapelet de gouttes en bas
        a = bord * (0.20 + 0.34 * flot) * mix(1.0, smoothstep(0.44, 0.60, flot) * 1.5, casse); eclat = smoothstep(0.55, 0.85, flot) * smoothstep(0.1, 0.7, vP.x * 0.5 + 0.5); }
      if (a < 0.01) discard; vec3 ciel = uEauMilieu * 0.40 + uEauHorizon * 0.45 + uEauMur * 0.4; ciel = mix(ciel, vec3(dot(ciel, vec3(0.3, 0.55, 0.15))), 0.5); gl_FragColor = vec4(ciel + uEauSoleil * 0.16 * eclat + vec3(1.0, 0.55, 0.22) * 0.05 * uEauLampes[0].w, a); ${FIN} }`,
});

export function creerBassins(ctx) {
  const groupe = new THREE.Group(), lots = []; groupe.name = 'bassins'; ctx.scene.add(groupe); const bande = new THREE.PlaneGeometry(2, 1, 1, 12).translate(0, 0.5, 0), mf = filets(), mm = mouille();
  for (const b of BASSINS) {
    const g = new THREE.Group(), eau = new THREE.Mesh(new THREE.CircleGeometry(b.r - 0.012, 96).rotateX(-Math.PI / 2), nappe(b)); eau.position.set(b.x, b.y + 0.014, b.z); eau.renderOrder = 1; eau.name = 'eau du bassin'; g.add(eau);
    const h = b.bord * 0.62, bague = new THREE.Mesh(new THREE.CylinderGeometry(b.r - 0.018, b.r - 0.016, h, 96, 1, true), mm); bague.position.set(b.x, b.y + 0.014 + h / 2, b.z); bague.renderOrder = 2; bague.name = 'pierre mouillée'; g.add(bague);
    const n = b.filets * 7, L = new Float32Array(n * 4), F = new Float32Array(n * 4), chute = b.vasque.y - b.y;
    for (let i = 0; i < n; i++) { const k = i % b.filets, a = (k * Math.PI * 2) / b.filets + 0.3, filet = i < b.filets, r = b.vasque.r - 0.02; L.set([b.x + Math.cos(a) * r, filet ? b.vasque.y : b.y + 0.02, b.z + Math.sin(a) * r, i * 1.713], i * 4); F.set([a, chute, k, filet ? 0 : 1], i * 4); }
    const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', bande.attributes.position); G.setIndex(bande.index); G.setAttribute('lieu', new THREE.InstancedBufferAttribute(L, 4)); G.setAttribute('forme', new THREE.InstancedBufferAttribute(F, 4)); G.instanceCount = n;
    const o = new THREE.Mesh(G, mf); o.frustumCulled = false; o.renderOrder = 4; o.name = 'filets d’eau'; g.add(o); groupe.add(g); lots.push({ b, g, o, bague });
  }
  return { groupe, maj() { const p = ctx.camera.position; for (let i = 0; i < lots.length; i++) { const l = lots[i], d = Math.hypot(p.x - l.b.x, p.z - l.b.z); l.g.visible = d < 90; l.o.visible = l.bague.visible = d < 28; } } };
}
