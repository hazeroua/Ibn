// Écrit par ville/outils/three/ecrire_mosquee.mjs à partir de la version Three.js : ne pas corriger à la main.
// Marbres antiques, chaux, jonc, bois peint, stuc : usure, salpêtre, suie des lampes, nattes râpées sous les genoux.
uniform sampler2DArray mqCouleurs : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray mqReliefs : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray mqSculpt : filter_linear_mipmap, repeat_enable;
uniform sampler2D mqSuie : filter_linear, repeat_disable;
uniform sampler2D mqNuage_ : filter_linear_mipmap, repeat_enable;
const float mqSol = 12.000;
varying flat vec4 vMqA;
varying flat vec4 vMqB;
varying flat vec4 vMqC;
varying vec3 vMqP;
varying vec3 vMqN;
varying vec2 vMqUv;
const vec4 mqA[18] = {
	vec4(0.58824, 0.50000, 1.00000, -0.02000),
	vec4(0.76923, 0.50000, 1.00000, -0.02000),
	vec4(1.25000, 0.60000, 1.00000, 0.00000),
	vec4(1.61290, 0.50000, 1.00000, 0.00000),
	vec4(0.66667, 0.50000, 1.00000, 0.00000),
	vec4(0.71429, 0.80000, 1.00000, 0.08000),
	vec4(0.38462, 1.00000, 1.00000, 0.00000),
	vec4(1.17647, 1.10000, 1.00000, 0.00000),
	vec4(0.80000, 1.00000, 1.00000, 0.00000),
	vec4(0.58824, 0.90000, 1.00000, 0.00000),
	vec4(1.61290, 1.15000, 1.00000, 0.00000),
	vec4(0.60976, 1.10000, 1.00000, -0.05000),
	vec4(0.52632, 1.00000, 1.00000, 0.00000),
	vec4(0.32258, 0.90000, 1.00000, 0.02000),
	vec4(1.00000, 0.00000, 0.00000, 0.12000),
	vec4(1.66667, 0.30000, 0.30000, 0.12000),
	vec4(1.66667, 0.40000, 0.30000, 0.20000),
	vec4(1.00000, 0.30000, 0.60000, 0.35000)
};
const vec4 mqB[18] = {
	vec4(1.00000, 0.00000, 0.00000, 0.00000),
	vec4(1.00000, 0.00000, 1.00000, 0.00000),
	vec4(0.90000, 0.00000, 2.00000, 0.00000),
	vec4(1.00000, 0.00000, 3.00000, 0.00000),
	vec4(1.00000, 0.00000, 4.00000, 0.00000),
	vec4(0.80000, 0.00000, 5.00000, 0.00000),
	vec4(0.45000, 0.00000, 6.00000, 1.00000),
	vec4(0.50000, 0.00000, 7.00000, 2.00000),
	vec4(0.70000, 0.00000, 8.00000, 3.00000),
	vec4(0.60000, 0.00000, 9.00000, 3.00000),
	vec4(0.45000, 0.00000, 10.00000, 4.00000),
	vec4(0.80000, 0.00000, 11.00000, 3.00000),
	vec4(0.20000, 0.00000, 12.00000, 4.00000),
	vec4(1.00000, 0.00000, 13.00000, 5.00000),
	vec4(1.00000, 0.00000, 6.00000, 6.00000),
	vec4(1.00000, 1.00000, 6.00000, 6.00000),
	vec4(1.00000, 1.00000, 6.00000, 6.00000),
	vec4(0.25000, 0.00000, 6.00000, 6.00000)
};

float mqH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float mqNuage(vec2 p) { return texture(mqNuage_, p * 0.0625).r; }
void mqLire(vec2 p, vec2 dx, vec2 dy, out vec3 c, out vec4 r) { vec3 q = vec3(p, vMqB.z); c = textureGrad(mqCouleurs, q, dx, dy).rgb; r = textureGrad(mqReliefs, q, dx, dy); }
vec3 mqMatiere(vec3 teinte, out vec3 mqDelta, out float mqRug, out float mqAo, out float mqPoli) {
  mqPoli = 0.0;
  vec3 c, d = vec3(0.0); vec4 r; vec3 n = normalize(vMqN), P = vMqP; float y = P.y - mqSol; vec2 plan;
  #if defined(MQ_UV)
    vec2 q = vMqUv * vMqA.x; mqLire(q, dFdx(q), dFdy(q), c, r); vec3 e1 = dFdx(P), e2 = dFdy(P); vec2 f1 = dFdx(vMqUv), f2 = dFdy(vMqUv); vec3 a = cross(e2, n), b = cross(n, e1), X = a * f1.x + b * f2.x, Y = a * f1.y + b * f2.y; float k = inversesqrt(max(max(dot(X, X), dot(Y, Y)), 1e-20)); d = (X * (r.x * 2.0 - 1.0) - Y * (r.y * 2.0 - 1.0)) * k; plan = P.xz;
  #else
    vec3 p = P * vMqA.x; p.y = y * vMqA.x;
    #if defined(MQ_PIECE)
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
  #if defined(MQ_PIECE)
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
    float rang = (18.25 - P.z) / 1.30, zf = fract(rang + 0.5) - 0.5, genou = exp(-pow((zf + 0.27) * 7.0, 2.0)), front = exp(-pow((zf + 0.62) * 9.0, 2.0)) + exp(-pow((zf - 0.38) * 9.0, 2.0)), pas = 0.45 + 0.55 * cos((P.x + 3.1 * mqH(vec2(floor(rang + 0.5), 2.0))) * 10.47);
    float u_ = clamp((genou + front * 0.55) * pas * smoothstep(0.25, 0.6, gn + 0.12), 0.0, 1.0); c = mix(c, vec3(dot(c, vec3(0.4, 0.45, 0.15))) * vec3(1.24, 1.02, 0.7) * 1.06, u_ * 0.55); mqDelta *= 1.0 - 0.6 * u_; mqRug = max(mqRug, 0.66); c *= mix(0.86, 1.08, mqNuage(P.xz * 1.7 + 11.0));
  }
  if (usure > 4.5 && usure < 5.5) { mqPoli = 0.7; mqRug += 0.18 * (gn - 0.4); c *= 0.75 + 0.4 * gn; }
  // Suie des lampes à huile : elle monte, noircit les arcs, les poutres et le plafond
  vec2 us = vec2((P.x - (-45.20)) / 53.80, (P.z - (-1.20)) / 22.40); float su = texture(mqSuie, us).r * smoothstep(2.9, 5.2, y) * (0.45 + 0.8 * mqNuage(plan * 1.1 + 5.0)); c *= mix(vec3(1.0), vec3(0.34, 0.27, 0.21), clamp(su, 0.0, 0.88));
  return c * mix(1.0, mqAo, 0.8);
}
