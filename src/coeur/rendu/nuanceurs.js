/** Nuanceurs plein écran de la chaîne d'image. Un triangle, des coordonnées `vUv` de 0 à 1. */

export const SOMMET = /* glsl */`varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const PROFONDEUR = /* glsl */`
uniform highp sampler2D tProf; uniform vec4 optique; // tan x, tan y, proche, lointain
float distanceDe(float d) { return optique.z * optique.w / (optique.w - d * (optique.w - optique.z)); }
float distanceA(vec2 uv) { return distanceDe(textureLod(tProf, uv, 0.0).r); }
vec3 lieu(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * optique.xy * z, -z); }
float hachage(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`;

/** Demi-résolution : lumière portée par la fumée et la poussière (rgb), occlusion ambiante (a). */
export const AIR = /* glsl */`
varying vec2 vUv; ${PROFONDEUR}
uniform vec2 pixel; uniform float rayon, temps, densite, avecOcclusion;
uniform vec4 lampes[4]; uniform vec3 couleurs[4];
uniform vec4 raisHaut[2]; uniform vec4 raisBas[2]; uniform vec3 raisCouleur[2]; uniform mat4 versMonde;
uniform highp sampler2DShadow tOmbre; uniform mat4 versOmbre; uniform vec4 soleil; uniform vec3 soleilCouleur; uniform vec4 contact; uniform vec2 soleilPoussiere; // direction et densité ; hauteur du sol, amincissement
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fumee(vec3 monde) { monde.y -= temps * 0.11; monde.x += temps * 0.03; float a = n3(monde * 0.9) * 0.62 + n3(monde * 2.3 + 7.0) * 0.38; return 0.35 + 1.5 * smoothstep(0.25, 0.8, a); }
void main() {
  float z = distanceA(vUv), ao = 1.0; vec3 P = lieu(vUv, z);
  float bruit = hachage(gl_FragCoord.xy);
  if (avecOcclusion > 0.5 && z < 90.0) {
    float zg = distanceA(vUv - vec2(pixel.x, 0.0)), zd = distanceA(vUv + vec2(pixel.x, 0.0)), zb = distanceA(vUv - vec2(0.0, pixel.y)), zh = distanceA(vUv + vec2(0.0, pixel.y));
    vec3 dx = abs(zd - z) < abs(z - zg) ? lieu(vUv + vec2(pixel.x, 0.0), zd) - P : P - lieu(vUv - vec2(pixel.x, 0.0), zg);
    vec3 dy = abs(zh - z) < abs(z - zb) ? lieu(vUv + vec2(0.0, pixel.y), zh) - P : P - lieu(vUv - vec2(0.0, pixel.y), zb);
    vec3 N = normalize(cross(dx, dy)); vec2 s = vec2(0.0); float a = bruit * 6.2832, ratio = optique.y / optique.x, seuil = 0.10 + 0.002 * z;
    // Deux échelles : le creux d'une pièce ou d'un dessous d'étal (rayon), et le contact d'un pied ou d'une jarre (le quart)
    for (int i = 0; i < 10; i++) {
      bool pres = i > 5; float k = pres ? float(i - 6) / 4.0 : float(i) / 6.0, rm = pres ? rayon * 0.24 : rayon, r = k + bruit * (pres ? 0.25 : 0.167); r = pres ? r : r * sqrt(r); a += 2.39996;
      vec2 u = vUv + vec2(cos(a) * ratio, sin(a)) * (r * min(rm / (z * optique.y * 2.0), 0.24) + pixel.y); float q = distanceA(u); vec3 v = lieu(u, q) - P; float d2 = dot(v, v);
      float o = max(0.0, dot(v, N) / sqrt(d2 + 1e-5) - seuil) * max(0.0, 1.0 - d2 / (rm * rm)); if (pres) s.y += o; else s.x += o;
    }
    ao = 0.2 + 0.8 * (1.0 - min(s.x * 0.58, 0.84)) * (1.0 - min(s.y * 1.0, 0.82)); ao = mix(ao, 1.0, smoothstep(50.0, 90.0, z));
    // Contact au soleil : la carte d'ombre a des mailles de 8 cm et décolle des pieds. On remonte les derniers centimètres vers le soleil, à l'écran.
    if (contact.w > 0.0 && dot(N, contact.xyz) > 0.04) {
      vec4 o = versOmbre * vec4(P + N * 0.09, 1.0); float jour = min(o.x, o.y) < 0.0 || max(o.x, o.y) > 1.0 ? 1.0 : texture(tOmbre, vec3(o.xy, o.z - 0.0008));
      ao = mix(ao, 1.0 - 0.9 * smoothstep(0.06, 0.7, 1.0 - ao), 0.7 * jour); // en plein soleil, un creux léger ne se voit pas : le ciel n'y compte presque plus
      if (jour > 0.05 && z < 20.0) for (int i = 0; i < 5; i++) {
        float t = 0.34 * (float(i) + 0.15 + bruit) / 5.0; vec3 p = P + N * (0.006 + 0.0016 * z) + contact.xyz * t; float q = distanceA(p.xy / (-p.z * optique.xy) * 0.5 + 0.5), e = -p.z - q;
        if (e > 0.004 + 0.0015 * z && e < 0.22) { ao *= 1.0 - contact.w * jour * (1.0 - 0.75 * t / 0.34) * (1.0 - smoothstep(13.0, 20.0, z)); break; }
      }
    }
  }
  vec3 D = normalize(P), air = vec3(0.0); float loin = min(length(P), 60.0);
  if (densite > 0.0) {
    for (int i = 0; i < 4; i++) { // diffusion simple autour d'une source ponctuelle : intégrale exacte le long du rayon
      if (lampes[i].w <= 0.0) continue;
      vec3 L = lampes[i].xyz; float b = dot(L, D), h = sqrt(max(dot(L, L) - b * b, 0.0) + 0.02);
      float I = (atan((loin - b) / h) + atan(b / h)) / h; vec3 m = (versMonde * vec4(D * clamp(b, 0.3, loin), 1.0)).xyz;
      float face = max(0.0, dot(normalize(L), D)), avant = 0.1 + 1.5 * pow(face, 9.0); // la poussière renvoie surtout vers l'avant : elle luit quand on regarde vers le feu
      air += couleurs[i] * I * avant * smoothstep(lampes[i].w, 0.0, h) * mix(1.0, fumee(m), 0.3);
    }
    air *= densite * 0.08;
    for (int k = 0; k < 2; k++) { // rai de lune : on marche dans le cylindre qui le contient
      if (raisHaut[k].w <= 0.0) continue;
      vec3 H = raisHaut[k].xyz, X = raisBas[k].xyz - H; float l = length(X); X /= l; float RM = max(raisHaut[k].w, raisBas[k].w) * 1.15;
      vec3 dp = D - X * dot(D, X), op = -H - X * dot(-H, X); float a2 = dot(dp, dp), b2 = dot(dp, op), c2 = dot(op, op) - RM * RM, q = b2 * b2 - a2 * c2;
      if (q <= 0.0 || a2 < 1e-5) continue; q = sqrt(q); float t0 = max((-b2 - q) / a2, 0.0), t1 = min((-b2 + q) / a2, loin); if (t1 <= t0) continue;
      float pas = (t1 - t0) / 7.0, S = 0.0;
      for (int i = 0; i < 7; i++) {
        vec3 p = D * (t0 + (float(i) + bruit) * pas), hp = p - H; float u = dot(hp, X) / l; if (u < 0.0 || u > 1.0) continue;
        float r = length(hp - X * u * l) / mix(raisHaut[k].w, raisBas[k].w, u);
        S += smoothstep(1.0, 0.35, r) * mix(1.0, 0.45, u) * smoothstep(0.0, 0.03, u) * fumee((versMonde * vec4(p, 1.0)).xyz);
      }
      air += raisCouleur[k] * S * pas * densite;
    }
  }
  if (soleil.w > 0.0) { // poussière au soleil : on marche dans la carte d'ombre, donc chaque trou du toit fait son rai
    float fin = min(length(P), 55.0), S = 0.0, avant = 0.0, grain = 0.5;
    for (int i = 0; i < 14; i++) {
      float u = (float(i) + bruit) / 14.0, t = fin * u * sqrt(u), dt = t - avant; avant = t;
      vec3 p = D * t; vec4 o = versOmbre * vec4(p, 1.0); if (min(o.x, o.y) < 0.0 || max(o.x, max(o.y, o.z)) > 1.0) continue;
      vec3 m = (versMonde * vec4(p, 1.0)).xyz; if ((i & 1) == 0 || i == 1) grain = n3(m * 0.55 + vec3(temps * 0.05, -temps * 0.03, 0.0)); // le nuage est bien plus large que deux pas
      S += texture(tOmbre, vec3(o.xy, o.z - 0.0012)) * dt * smoothstep(0.8, 6.5, t) * exp(-max(m.y - soleilPoussiere.x, 0.0) * soleilPoussiere.y) * (0.55 + 0.9 * grain);
    }
    float c = max(dot(D, soleil.xyz), 0.0); air += soleilCouleur * S * soleil.w * (0.16 + 0.5 * c * c + 1.1 * pow(c, 12.0));
  }
  gl_FragColor = vec4(min(air, vec3(20.0)), ao);
}`;

/** Lisse le motif de bruit 4 x 4 sans traverser les bords. */
export const LISSER = /* glsl */`
varying vec2 vUv; ${PROFONDEUR}
uniform sampler2D tAir; uniform vec2 pixel;
void main() {
  float z = distanceA(vUv), W = 0.0; vec4 s = vec4(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { vec2 u = vUv + (vec2(float(i), float(j)) - 1.5) * pixel; float w = exp(-abs(distanceA(u) - z) / (0.03 * z + 0.02)) + 1e-4; s += textureLod(tAir, u, 0.0) * w; W += w; }
  gl_FragColor = s / W;
}`;

/** Éclat : réduction à treize lectures, la première pondérée contre le scintillement. */
export const REDUIRE = /* glsl */`
varying vec2 vUv; uniform sampler2D tImage; uniform vec2 pixel; uniform float premier, seuil;
vec3 L(float x, float y) { vec3 c = textureLod(tImage, vUv + vec2(x, y) * pixel, 0.0).rgb; if (premier > 0.5) { c = min(c, vec3(60.0)); float l = max(c.r, max(c.g, c.b)); c *= max(0.0, l - seuil) / max(l, 1e-4); c /= 1.0 + max(c.r, max(c.g, c.b)) * 0.08; } return c; }
void main() {
  vec3 c = L(0.0, 0.0) * 0.125; c += (L(-2.0, 2.0) + L(2.0, 2.0) + L(-2.0, -2.0) + L(2.0, -2.0)) * 0.03125;
  c += (L(0.0, 2.0) + L(-2.0, 0.0) + L(2.0, 0.0) + L(0.0, -2.0)) * 0.0625; c += (L(-1.0, 1.0) + L(1.0, 1.0) + L(-1.0, -1.0) + L(1.0, -1.0)) * 0.125;
  gl_FragColor = vec4(c, 1.0);
}`;
export const AGRANDIR = /* glsl */`
varying vec2 vUv; uniform sampler2D tImage; uniform vec2 pixel; uniform float force;
vec3 L(float x, float y) { return textureLod(tImage, vUv + vec2(x, y) * pixel, 0.0).rgb; }
void main() { gl_FragColor = vec4((L(0.0, 0.0) * 4.0 + (L(-1.0, 0.0) + L(1.0, 0.0) + L(0.0, -1.0) + L(0.0, 1.0)) * 2.0 + L(-1.0, -1.0) + L(1.0, -1.0) + L(-1.0, 1.0) + L(1.0, 1.0)) / 16.0 * force, 1.0); }`;

/** Mise au point : à `foyer` mètres, ou toute seule sur ce qui occupe le centre du cadre (foyer <= 0). */
const FLOU_PARS = /* glsl */`uniform float foyer, ouverture, flouMax; flat varying float vFoyer;
float cercle(float z) { return clamp(ouverture * (z - vFoyer) / max(z * vFoyer, 1e-3), -flouMax, flouMax); }`;
export const SOMMET_FLOU = /* glsl */`varying vec2 vUv; flat varying float vFoyer; uniform float foyer; ${PROFONDEUR}
void main() {
  vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); vFoyer = foyer;
  if (foyer <= 0.0) { float s = 0.0, W = 0.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { float z = distanceA(vec2(0.5 + float(i) * 0.012, 0.52 + float(j) * 0.02)), w = 1.0 / (1.0 + float(i * i + j * j)); s += w / z; W += w; } vFoyer = W / s; }
}`;
/** Demi-résolution : couleur et cercle de confusion signé (négatif devant la mise au point), en pixels d'écran. */
export const FLOU_PREPARER = /* glsl */`varying vec2 vUv; ${PROFONDEUR} ${FLOU_PARS} uniform sampler2D tImage; uniform vec2 pixel;
void main() {
  vec4 s = vec4(0.0); float W = 0.0, c = cercle(distanceA(vUv));
  for (int i = 0; i < 4; i++) { vec2 u = vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * pixel; vec3 k = min(textureLod(tImage, u, 0.0).rgb, vec3(40.0)); float w = 1.0 / (1.0 + max(k.r, max(k.g, k.b)) * 0.25); s.rgb += k * w; W += w; c = min(c, cercle(distanceA(u))); }
  gl_FragColor = vec4(s.rgb / W, c);
}`;
/** Chaque voisin s'étale selon son propre cercle ; l'arrière-plan ne déborde pas sur le sujet net. */
export const FLOU = /* glsl */`varying vec2 vUv; uniform sampler2D tFlou; uniform vec2 pixel; uniform float flouMax;
float hachage(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec4 c = textureLod(tFlou, vUv, 0.0); float a = hachage(gl_FragCoord.xy) * 6.2832, moi = abs(c.a); vec3 s = c.rgb; float W = 1.0, devant = c.a < -1.0 ? 1.0 : 0.0;
  for (int i = 0; i < 28; i++) {
    a += 2.39996; float r = sqrt((float(i) + 0.5) / 28.0) * flouMax; vec4 q = textureLod(tFlou, vUv + vec2(cos(a), sin(a)) * r * pixel, 0.0);
    float k = q.a > c.a ? min(abs(q.a), moi * 2.0) : abs(q.a), w = smoothstep(r - 1.5, r + 1.5, k); if (q.a < -1.0) { w *= min(1.0, flouMax * flouMax / (q.a * q.a) * 0.5); devant += w; }
    s += q.rgb * w; W += w;
  }
  gl_FragColor = vec4(s / W, max(smoothstep(0.7, 2.4, moi), clamp(devant / 7.0, 0.0, 1.0)));
}`;

/** Un seul point : la lumière moyenne que voit l'œil, plus attentif au centre ; il s'éblouit vite et s'habitue lentement au noir. */
export const MESURER = /* glsl */`varying vec2 vUv; uniform sampler2D tImage, tAvant; uniform float duree;
void main() {
  float s = 0.0, W = 0.0;
  for (int j = 0; j < 12; j++) for (int i = 0; i < 16; i++) {
    vec2 u = (vec2(float(i), float(j)) + 0.5) / vec2(16.0, 12.0), c = u - vec2(0.5, 0.45); float w = 0.25 + exp(-dot(c, c) * 7.0);
    s += w * log(clamp(dot(textureLod(tImage, u, 0.0).rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0015, 6.0)); W += w;
  }
  float l = exp(s / W), a = texelFetch(tAvant, ivec2(0), 0).r;
  gl_FragColor = vec4(duree < 0.0 ? l : a + (l - a) * (1.0 - exp(-duree * (l > a ? 2.8 : 1.1))), 0.0, 0.0, 1.0);
}`;

/** Image finale : assemble, expose, étalonne. */
export const FINAL = /* glsl */`varying vec2 vUv; ${PROFONDEUR}
uniform sampler2D tImage, tAir, tEclat, tFlou, tRegard; uniform vec4 regard; uniform vec2 pixel; uniform float exposition, contraste, noir, saturation, eclat, occlusion, grain, vignette, temps, avecAir, avecFlou; uniform vec3 ombres, lumieres;
#ifndef saturate
#define saturate(a) clamp(a, 0.0, 1.0)
#endif
/** Courbe AgX (T. Sobotka) : les feux pâlissent en montant au lieu de virer au jaune fluo. */
vec3 filmer(vec3 c) {
  c = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956) * c;
  c = mat3(0.856627153, 0.137318973, 0.111898213, 0.095121241, 0.761241991, 0.076799419, 0.048251606, 0.101439036, 0.811302368) * c;
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0); vec3 a = c * c, b = a * a;
  c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + 0.4298 * a + 0.1191 * c - 0.00232;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = pow(max(c, 0.0), vec3(contraste)) * pow(0.5, 1.0 - contraste); c = max(vec3(0.0), l + (c - l) * 1.06);
  c = mat3(1.127100582, -0.141329763, -0.141329763, -0.110606643, 1.157823702, -0.110606643, -0.016493939, -0.016493939, 1.251936407) * c;
  c = pow(max(c, 0.0), vec3(2.2));
  return saturate(mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187) * c);
}
void main() {
  float pose = exposition; if (regard.x > 0.0) pose *= clamp(pow(regard.y / max(texelFetch(tRegard, ivec2(0), 0).r * exposition, 1e-4), regard.x), regard.z, regard.w);
  vec3 c = textureLod(tImage, vUv, 0.0).rgb, air = vec3(0.0); float creux = 1.0;
  if (avecAir > 0.5) { // agrandi en respectant les contours
    float z = distanceA(vUv), W = 0.0; vec4 s = vec4(0.0);
    for (int i = 0; i < 4; i++) { vec2 u = vUv + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * pixel; float w = exp(-abs(distanceA(u) - z) / (0.02 * z + 0.02)) + 1e-3; s += textureLod(tAir, u, 0.0) * w; W += w; }
    s /= W; float l = dot(c, vec3(0.3, 0.59, 0.11)) * pose;
    creux = 1.0 - occlusion * (1.0 - s.a) * mix(1.0, 0.45, smoothstep(0.7, 2.2, l)); air = s.rgb; // près d'une flamme, presque plus rien
  }
  if (avecFlou > 0.5) { vec4 f = vec4(0.0); for (int i = 0; i < 4; i++) f += 0.25 * textureLod(tFlou, vUv + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * pixel * 1.3, 0.0); c = mix(c, f.rgb, f.a); }
  c = c * pow(vec3(creux), vec3(0.88, 1.0, 1.08)) + air; // après le flou : la fumée voile aussi les lointains flous
  c += textureLod(tEclat, vUv, 0.0).rgb * eclat;
  vec2 v = (vUv - 0.5) * vec2(1.0, 0.82); c *= 1.0 - vignette * smoothstep(0.08, 0.5, dot(v, v) * 1.7);
  c = filmer(max(c, 0.0) * pose);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(ombres, lumieres, smoothstep(0.0, 0.32, l));
  l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(vec3(0.0), l + (c - l) * saturation * mix(0.42, 1.0, smoothstep(0.0, 0.11, l))); // l'œil perd les couleurs dans le noir
  c *= 1.0 - (1.0 - smoothstep(0.0, 0.12, l)) * noir / (l + noir); // sur la lumière, pas canal par canal : les noirs ne rougissent pas
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  vec2 g = gl_FragCoord.xy + floor(temps * 24.0) * vec2(37.0, 17.0); vec3 q = fract(vec3(g.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); float n = fract((q.x + q.y) * q.z) + fract((q.y + q.z) * q.x) - 1.0;
  l = dot(c, vec3(0.3, 0.59, 0.11)); c += n * grain * (0.35 + 0.65 * smoothstep(0.0, 0.25, l)) * (1.0 - 0.6 * smoothstep(0.4, 1.0, l));
  gl_FragColor = vec4(c, 1.0);
}`;

/** Anticrénelage par l'image (FXAA abrégé), pour les niveaux 0 et 1. */
export const CONTOURS = /* glsl */`varying vec2 vUv; uniform sampler2D tImage; uniform vec2 pixel;
float Y(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
void main() {
  vec3 m = texture2D(tImage, vUv).rgb; float a = Y(texture2D(tImage, vUv + vec2(-1.0, -1.0) * pixel).rgb), b = Y(texture2D(tImage, vUv + vec2(1.0, -1.0) * pixel).rgb), c = Y(texture2D(tImage, vUv + vec2(-1.0, 1.0) * pixel).rgb), d = Y(texture2D(tImage, vUv + vec2(1.0, 1.0) * pixel).rgb), e = Y(m);
  float mi = min(e, min(min(a, b), min(c, d))), ma = max(e, max(max(a, b), max(c, d))); if (ma - mi < max(0.02, ma * 0.1)) { gl_FragColor = vec4(m, 1.0); return; }
  vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03, 0.008)), -8.0, 8.0) * pixel;
  vec3 A = 0.5 * (texture2D(tImage, vUv - dir / 6.0).rgb + texture2D(tImage, vUv + dir / 6.0).rgb), B = A * 0.5 + 0.25 * (texture2D(tImage, vUv - dir * 0.5).rgb + texture2D(tImage, vUv + dir * 0.5).rgb); float l = Y(B);
  gl_FragColor = vec4(l < mi || l > ma ? A : B, 1.0);
}`;
