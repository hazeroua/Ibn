/**
 * Hauteurs du sol vu de près, fabriquées une fois par la carte graphique : pavés en assises, dalles, terre et cailloux.
 * Trois images répétables ; r : hauteur (1 = surface foulée), g : tirage de la pierre (0 : terre), b : grain, a : éclats ou fentes.
 *
 *   const { paves, dalles, terre } = lesPierres(renderer);
 *   GLSL_RELIEF : marche du regard dans l'épaisseur et ombre propre, à compléter par `float solCreux(vec2 p)`
 */
import * as THREE from 'three';

/** Côté du motif en mètres. */
export const COTES = { paves: 6, dalles: 8, terre: 5 };
const TAILLE = 2048;

const COMMUN = /* glsl */`
precision highp float; varying vec2 vUv;
vec2 h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030) + 0.137); p += dot(p, p.yx + 33.33); return fract(vec2((p.x + p.y) * p.x, (p.x + p.y) * p.y) * 7.13); }
float h1(vec2 p) { return h2(p + 17.7).x; }
/** Bruit répétable : n cases par côté. */
float br(vec2 u, float n) { vec2 p = u * n, i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(mod(i, n)), h1(mod(i + vec2(1, 0), n)), f.x), mix(h1(mod(i + vec2(0, 1), n)), h1(mod(i + 1.0, n)), f.x), f.y); }
float fb(vec2 u, float n) { return br(u, n) * 0.5 + br(u + 0.37, n * 2.0) * 0.27 + br(u + 0.71, n * 4.0) * 0.15 + br(u + 0.13, n * 8.0) * 0.08; }
/** Voronoï répétable : distance au bord (en cases), case gagnante. */
vec3 vor(vec2 u, float n, float jeu) {
  vec2 p = u * n, i = floor(p), f = p - i, mr = vec2(0), mg = vec2(0); float m = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + 0.5 + jeu * (h2(mod(i + g, n)) - 0.5) - f; float d = dot(r, r); if (d < m) { m = d; mr = r; mg = g; } }
  m = 9.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x, y), r = g + 0.5 + jeu * (h2(mod(i + g, n)) - 0.5) - f; if (dot(mr - r, mr - r) > 1e-5) m = min(m, dot(0.5 * (mr + r), normalize(r - mr))); }
  return vec3(m, mod(i + mg, n));
}`;
const MOTIFS = {
  // Assises inégales : chaque rang a sa hauteur, chaque pierre sa longueur, son arrondi, son niveau et son dévers
  paves: /* glsl */`void main() {
    vec2 u = vUv + (vec2(br(vUv, 9.0), br(vUv + 0.5, 9.0)) - 0.5) * 0.013 + (vec2(br(vUv, 40.0), br(vUv + 0.3, 40.0)) - 0.5) * 0.0032; float NR = 21.0, y = fract(u.y) * NR, j = floor(y);
    float b0 = j + 0.34 * (h1(vec2(mod(j, NR), 3.0)) - 0.5), b1 = j + 1.0 + 0.34 * (h1(vec2(mod(j + 1.0, NR), 3.0)) - 0.5);
    if (y < b0) { j -= 1.0; b1 = b0; b0 = j + 0.34 * (h1(vec2(mod(j, NR), 3.0)) - 0.5); } else if (y > b1) { j += 1.0; b0 = b1; b1 = j + 1.0 + 0.34 * (h1(vec2(mod(j + 1.0, NR), 3.0)) - 0.5); }
    float r = mod(j, NR), NC = 13.0 + floor(5.0 * h1(vec2(r, 8.0))), x = fract(u.x + h1(vec2(r, 5.0))) * NC, i = floor(x);
    #define JX(a) ((a) + 0.55 * (h1(vec2(mod(a, NC), r + 40.0)) - 0.5))
    float a0 = JX(i), a1 = JX(i + 1.0); if (x < a0) { i -= 1.0; a1 = a0; a0 = JX(i); } else if (x > a1) { i += 1.0; a0 = a1; a1 = JX(i + 1.0); }
    vec2 id = vec2(mod(i, NC), r + 70.0), demi = vec2((a1 - a0) / NC, (b1 - b0) / NR) * 3.0, c = vec2((x - (a0 + a1) * 0.5) / NC, (y - (b0 + b1) * 0.5) / NR) * 6.0; // mètres
    vec2 h = h2(id), g = h2(id + 31.0); float ar = mix(0.03, 0.085, g.x), joint = 0.007 + 0.009 * h.y; vec2 q = abs(c) - demi + ar + joint; float e = ar - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0);
    e += (fb(vUv, 64.0) - 0.5) * 0.016; float grain = fb(vUv + 0.2, 90.0), eclat = smoothstep(0.62, 0.8, br(vUv, 30.0) + 0.25 * br(vUv, 120.0));
    float bombe = smoothstep(0.0, 0.03 + 0.03 * g.y, e), haut = 0.70 + 0.26 * h.x + dot(c / demi, h - 0.5) * 0.13 - 0.05 * smoothstep(0.05, 0.13, e) * g.x;
    haut += (grain - 0.5) * 0.09 - eclat * 0.12 * bombe; float fond = 0.10 + 0.12 * fb(vUv, 36.0);
    gl_FragColor = vec4(clamp(mix(fond, haut, bombe), 0.0, 1.0), 0.08 + 0.92 * h.x, grain, eclat);
  }`,
  // Grandes dalles de calcaire, ajustées à la main, creusées au milieu, parfois fendues
  dalles: /* glsl */`void main() {
    vec2 u = vUv + (vec2(br(vUv, 17.0), br(vUv + 0.5, 17.0)) - 0.5) * 0.010 + (vec2(br(vUv, 60.0), br(vUv + 0.3, 60.0)) - 0.5) * 0.0022;
    vec3 v = vor(u * vec2(1.0, 1.0), 12.0, 0.86); vec2 h = h2(v.yz + 5.0), g = h2(v.yz + 61.0); float e = v.x * (8.0 / 12.0) - 0.006 - 0.006 * g.y; e += (fb(vUv, 90.0) - 0.5) * 0.012;
    float grain = fb(vUv + 0.2, 110.0), pique = smoothstep(0.60, 0.78, br(vUv + 0.1, 190.0)) * smoothstep(0.35, 0.7, br(vUv, 14.0));
    vec2 s = normalize(h - 0.5 + 1e-3); float ligne = abs(dot(fract(u * 12.0) - 0.5, s) + 0.16 * (fb(vUv, 40.0) - 0.5) * 4.0 * 0.4 + 0.1 * (g.x - 0.5)), fente = step(0.70, g.x) * smoothstep(0.022, 0.004, ligne);
    float bombe = smoothstep(0.0, 0.026, e), haut = 0.80 + 0.17 * h.x - 0.10 * smoothstep(0.05, 0.28, e) * (0.4 + 0.6 * g.y) + (grain - 0.5) * 0.06 - pique * 0.07;
    haut = mix(haut, 0.42, fente * bombe); gl_FragColor = vec4(clamp(mix(0.12 + 0.12 * fb(vUv, 40.0), haut, bombe), 0.0, 1.0), 0.08 + 0.92 * h.x, grain, max(fente, pique * 0.5));
  }`,
  // Terre : mottes, cailloux de trois tailles à demi enfouis, fentes de retrait
  terre: /* glsl */`
  vec3 semis(vec2 u, float n, float rmin, float rmax, float part) { // hauteur, tirage, ombre de contact
    vec2 p = u * n, i = floor(p), f = p - i; vec3 o = vec3(0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y), c = mod(i + g, n), h = h2(c + n), k = h2(c + n + 9.0); if (k.x > part) continue;
      vec2 d = g + 0.2 + 0.6 * h - f; float a = k.y * 6.28, r = mix(rmin, rmax, h.x * h.x); d = vec2(d.x * cos(a) + d.y * sin(a), (d.y * cos(a) - d.x * sin(a)) * (1.1 + 0.7 * h.y));
      float an = atan(d.y, d.x), q = length(d) / (r * (1.0 + 0.13 * sin(an * 3.0 + a) + 0.09 * sin(an * 5.0 + a * 3.0))); float z = q < 1.0 ? pow(1.0 - q * q, 0.42) : 0.0;
      if (z * r > o.x) o = vec3(z * r, 0.1 + 0.9 * h1(c + n + 21.0), 0); o.z = max(o.z, smoothstep(1.35, 1.0, q));
    } return o;
  }
  void main() {
    vec2 u = vUv; float sol = 0.30 + 0.34 * (fb(u, 16.0) - 0.5) + 0.26 * (fb(u + 0.4, 60.0) - 0.5), grain = fb(u + 0.2, 150.0);
    vec3 v = vor(u + (vec2(br(u, 30.0), br(u + 0.5, 30.0)) - 0.5) * 0.02, 34.0, 0.9); float fente = smoothstep(0.075, 0.02, v.x + (br(u, 60.0) - 0.5) * 0.05);
    vec3 a = semis(u, 17.0, 0.10, 0.30, 0.42), b = semis(u + 0.31, 43.0, 0.12, 0.34, 0.55), c = semis(u + 0.67, 110.0, 0.14, 0.40, 0.75);
    float ha = a.x * 5.0 / 17.0, hb = b.x * 5.0 / 43.0, hc = c.x * 5.0 / 110.0, h = max(ha, max(hb, hc)) / 0.07, id = ha >= hb && ha >= hc ? a.y : hb >= hc ? b.y : c.y;
    float z = sol + (grain - 0.5) * 0.10; bool pierre = h > 0.02; z = pierre ? max(z, sol * 0.8 + h * 0.75 + (grain - 0.5) * 0.05) : z - 0.05 * max(a.z, b.z);
    gl_FragColor = vec4(clamp(z, 0.0, 1.0), pierre && h > 0.05 ? id : 0.0, grain, fente);
  }`,
};

let pretes = null, matieres = null;
const matiere = (nom) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: COMMUN + MOTIFS[nom] });
/** À appeler le plus tôt possible : la carte graphique prépare ses calculs pendant que le relief se construit. */
export function annoncerPierres(renderer) {
  if (matieres) return; matieres = {}; const scene = new THREE.Scene(), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), c = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), avant = renderer.getRenderTarget();
  for (const nom in MOTIFS) scene.add(new THREE.Mesh(g, (matieres[nom] = matiere(nom)))); renderer.setRenderTarget(c); renderer.compile(scene, new THREE.OrthographicCamera()); renderer.setRenderTarget(avant); c.dispose(); g.dispose();
}
export function lesPierres(renderer) {
  if (pretes) return pretes;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const scene = new THREE.Scene(), oeil = new THREE.OrthographicCamera(), o = new THREE.Mesh(g); o.frustumCulled = false; scene.add(o); pretes = {};
  const avant = renderer.getRenderTarget();
  for (const nom in MOTIFS) {
    const c = new THREE.WebGLRenderTarget(TAILLE, TAILLE, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, colorSpace: THREE.NoColorSpace });
    o.material = matieres?.[nom] ?? matiere(nom);
    renderer.setRenderTarget(c); renderer.render(scene, oeil); o.material.dispose(); pretes[nom] = c.texture;
  }
  renderer.setRenderTarget(avant); g.dispose();
  return pretes;
}

/**
 * Marche du regard dans l'épaisseur. `solCreux(p)` : hauteur de 0 à 1 au point p ; epais : épaisseur en mètres.
 * Renvoie le point réellement vu ; `z` reçoit sa hauteur.
 */
export const GLSL_RELIEF = /* glsl */`
vec2 solPercer(vec2 p, vec3 vue, float epais, int pas, out float z) {
  vec2 dv = -vue.xz / max(vue.y, 0.16) * epais; float d = 1.0 / float(pas), t = 0.0, h = solCreux(p), h0 = h, t0 = 0.0;
  for (int i = 0; i < pas; i++) { if (h >= 1.0 - t) break; h0 = h; t0 = t; t += d; h = solCreux(p + dv * t); }
  float a = (1.0 - t0) - h0, b = h - (1.0 - t); t = t > 0.0 ? mix(t0, t, clamp(a / max(a + b, 1e-4), 0.0, 1.0)) : 0.0; z = 1.0 - t; return p + dv * t;
}
float solOmbrer(vec2 p, float z, vec3 astre, float epais) {
  if (z > 0.985) return 1.0; /* dessus de pierre : rien au-dessus de lui */ vec2 dl = astre.xz / max(astre.y, 0.2) * epais; float o = 0.0;
  for (int i = 1; i <= 5; i++) { float t = float(i) * 0.2 * (1.0 - z); o = max(o, (solCreux(p + dl * t) - z - t) * (1.15 - 0.1 * float(i))); }
  return 1.0 - smoothstep(0.02, 0.17, o);
}`;
