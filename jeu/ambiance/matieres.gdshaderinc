// Les matières de la version Three.js : mêmes photos, mêmes réglages, même usure.
// Écrit par ville/outils/three/ecrire_matieres.mjs d'après src/coeur/matieres.js et matieres_bati.js : ne pas corriger ici.
uniform sampler2DArray mat_couleurs : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray mat_reliefs : filter_linear_mipmap_anisotropic, repeat_enable;

// couche, 1 / taille du motif, relief, contraste
const vec4 MAT_A[26] = {
	vec4(0.0, 0.625, 1.1, 1.1),
	vec4(1.0, 0.55556, 1.0, 1.4),
	vec4(2.0, 0.41667, 1.2, 1.0),
	vec4(3.0, 0.45455, 1.1, 0.85),
	vec4(4.0, 1.81818, 1.3, 0.75),
	vec4(5.0, 3.125, 1.7, 1.5),
	vec4(6.0, 1.66667, 1.5, 1.1),
	vec4(7.0, 2.0, 1.6, 1.3),
	vec4(8.0, 0.90909, 1.1, 1.0),
	vec4(9.0, 0.76923, 2.0, 1.5),
	vec4(10.0, 0.2, 1.2, 0.8),
	vec4(11.0, 0.625, 1.0, 1.0),
	vec4(12.0, 0.625, 1.0, 1.0),
	vec4(13.0, 0.5, 1.1, 1.0),
	vec4(14.0, 1.11111, 1.3, 1.0),
	vec4(15.0, 0.5, 1.1, 0.9),
	vec4(16.0, 11.76471, 0.42, 0.8),
	vec4(17.0, 2.0, 0.55, 1.0),
	vec4(18.0, 8.33333, 1.2, 1.2),
	vec4(16.0, 5.0, 0.0, 0.0),
	vec4(11.0, 1.11111, 0.7, 0.5),
	vec4(7.0, 2.5, 0.3, 0.5),
	vec4(11.0, 0.90909, 0.75, 0.7),
	vec4(13.0, 0.58824, 1.5, 1.35),
	vec4(1.0, 0.55556, 0.5, 0.5),
	vec4(5.0, 3.84615, 1.5, 1.1)
};
// rugosité x, rugosité +, métal, lustre
const vec4 MAT_B[26] = {
	vec4(1.0, 0.0, 0.0, 0.0),
	vec4(1.0, 0.2, 0.0, 0.0),
	vec4(1.0, 0.0, 0.0, 0.0),
	vec4(1.0, 0.3, 0.0, 0.0),
	vec4(0.6, 0.4, 0.0, 0.55),
	vec4(0.6, 0.4, 0.0, 0.6),
	vec4(0.85, -0.12, 0.0, 0.0),
	vec4(0.9, 0.0, 0.0, 0.35),
	vec4(0.9, -0.05, 0.0, 0.0),
	vec4(0.74, -0.03, 0.0, 0.0),
	vec4(1.0, 0.0, 0.0, 0.0),
	vec4(1.0, 0.0, 0.0, 0.0),
	vec4(0.8, 0.0, 0.0, 0.0),
	vec4(1.0, 0.1, 0.0, 0.0),
	vec4(1.0, 0.1, 0.0, 0.0),
	vec4(1.0, -0.1, 0.0, 0.0),
	vec4(0.85, 0.02, 0.0, 0.0),
	vec4(0.95, 0.0, 1.0, 0.0),
	vec4(0.8, 0.1, 0.0, 0.8),
	vec4(0.0, 0.07, 0.0, 0.0),
	vec4(0.2, 0.42, 0.0, 0.0),
	vec4(0.2, 0.26, 0.0, 0.0),
	vec4(0.9, -0.05, 0.0, 0.0),
	vec4(1.0, 0.1, 0.0, 0.0),
	vec4(0.3, 0.08, 0.0, 0.0),
	vec4(0.6, 0.4, 0.0, 0.45)
};
// peau, reflet, usure, neige (2 : toile tendue)
const vec4 MAT_C[26] = {
	vec4(0.0, 0.5, 0.5, 0.0),
	vec4(0.0, 0.5, 0.45, 0.0),
	vec4(0.0, 0.6, 0.4, 0.0),
	vec4(0.0, 0.6, 0.35, 0.0),
	vec4(0.0, 0.25, 0.4, 0.0),
	vec4(0.0, 0.3, 0.45, 0.0),
	vec4(0.0, 0.9, 0.5, 0.0),
	vec4(0.0, 0.8, 0.3, 0.0),
	vec4(0.0, 0.8, 0.4, 0.0),
	vec4(0.0, 0.9, 0.5, 0.0),
	vec4(0.0, 0.5, 0.35, 0.0),
	vec4(0.0, 0.4, 0.4, 0.0),
	vec4(0.0, 0.8, 0.4, 0.0),
	vec4(0.0, 0.4, 0.5, 0.0),
	vec4(0.0, 0.5, 0.35, 0.0),
	vec4(0.0, 0.7, 0.4, 0.0),
	vec4(1.0, 0.75, 0.12, 0.0),
	vec4(0.0, 1.0, 0.4, 0.0),
	vec4(0.0, 0.5, 0.2, 0.0),
	vec4(0.35, 1.0, 0.0, 0.0),
	vec4(0.3, 0.7, 0.15, 1.0),
	vec4(0.45, 1.0, 0.25, 0.0),
	vec4(0.0, 0.6, 0.35, 0.0),
	vec4(0.0, 0.3, 0.4, 0.0),
	vec4(0.0, 0.95, 0.2, 0.0),
	vec4(0.0, 0.3, 0.45, 2.0)
};

/** Une couleur est rangée en racine, divisée par trois : fine dans les ombres. */
vec3 mat_deplier(vec3 c) { return c * c * 3.0; }

/** De loin, le grain fin se fond dans sa moyenne : on relit la même photo, plus grande. */
float mat_grain_moyen(vec2 u, vec2 gx, vec2 gy, vec4 matA, vec4 matC, float profondeur, inout vec4 c, inout vec4 r, out vec4 m) {
	m = vec4(0.5);
	if (matC.x > 0.3 || matA.x > 17.5) return 0.0;
	if (matC.w > 1.5) {
		m = textureLod(mat_reliefs, vec3(u * vec2(0.42, 0.06) / matA.y, 13.0), 4.6);
		m.xy = clamp((m.xy - 0.5) * 3.2 + 0.5, 0.0, 1.0);
		return 1.1;
	}
	float lod = 0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)) * 262144.0, 1e-9));
	float w = smoothstep(0.6, 3.0, lod) * (1.0 - smoothstep(24.0, 50.0, profondeur));
	if (w < 0.03) return 0.0;
	float s = clamp(0.7 / matA.y, 0.2, 0.55);
	m = textureLod(mat_reliefs, vec3(mat2(vec2(0.93, 0.36), vec2(-0.36, 0.93)) * s * u + 0.31, matA.x), max(0.0, lod + log2(s) - 0.7));
	c.rgb *= mix(1.0, clamp(m.a * 2.0, 0.6, 1.45), w * 0.75 * min(matA.w, 1.2));
	r.z = clamp(r.z - (m.a - 0.5) * 0.7 * w, 0.05, 1.0);
	return w;
}

/** Projection sur les deux axes dominants. P : mètres ; delta : écart de normale, même repère que P. */
void mat_lire(vec3 P, vec3 N, vec4 matA, vec4 matC, float profondeur, out vec4 c, out vec4 r, out vec3 delta, out float ombre) {
	vec3 p = P * matA.y, dx = dFdx(p), dy = dFdy(p), n = abs(N);
	ivec3 ma = n.x > n.y && n.x > n.z ? ivec3(0, 1, 2) : n.y > n.z ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
	ivec3 mi = n.x < n.y && n.x < n.z ? ivec3(0, 1, 2) : n.y < n.z ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
	ivec3 me = ivec3(3) - mi - ma;
	ivec2 ua = ma.x == 0 ? ivec2(2, 1) : ma.x == 1 ? ivec2(0, 2) : ivec2(0, 1);
	ivec2 ue = me.x == 0 ? ivec2(2, 1) : me.x == 1 ? ivec2(0, 2) : ivec2(0, 1);
	vec3 qa = vec3(p[ua.x], p[ua.y], matA.x);
	vec2 w = clamp((vec2(n[ma.x], n[me.x]) - 0.5773) / 0.4227, 0.0, 1.0);
	w = pow(w, vec2(0.25)) + vec2(1e-3, 0.0);
	w /= w.x + w.y;
	vec2 xa = vec2(dx[ua.x], dx[ua.y]), ya = vec2(dy[ua.x], dy[ua.y]);
	c = textureGrad(mat_couleurs, qa, xa, ya);
	r = textureGrad(mat_reliefs, qa, xa, ya);
	delta = vec3(0.0);
	delta[ua.x] += (r.x * 2.0 - 1.0) * w.x;
	delta[ua.y] += (r.y * 2.0 - 1.0) * w.x;
	if (w.y > 0.04) {
		vec3 qe = vec3(p[ue.x] + 0.37, p[ue.y] + 0.61, matA.x);
		vec2 xe = vec2(dx[ue.x], dx[ue.y]), ye = vec2(dy[ue.x], dy[ue.y]);
		vec4 c2 = textureGrad(mat_couleurs, qe, xe, ye), r2 = textureGrad(mat_reliefs, qe, xe, ye);
		c = mix(c, c2, w.y);
		r = mix(r, r2, w.y);
		delta[ue.x] += (r2.x * 2.0 - 1.0) * w.y;
		delta[ue.y] += (r2.y * 2.0 - 1.0) * w.y;
	}
	vec4 m;
	float g = mat_grain_moyen(qa.xy, xa, ya, matA, matC, profondeur, c, r, m);
	delta[ua.x] += (m.x * 2.0 - 1.0) * g;
	delta[ua.y] += (m.y * 2.0 - 1.0) * g;
	ombre = textureLod(mat_reliefs, vec3(vec2(p[ua.x], p[ua.y]) * 0.137, 13.0), 2.0).a * 2.0;
	ombre = clamp(1.0 + (ombre * ombre - 1.0) * matC.z * 2.6, 0.45, 1.4);
}

/** Avec dépliage compté en mètres. V : position dans le repère de la caméra ; delta : même repère. */
void mat_lire_uv(vec2 uv, vec3 V, vec4 matA, vec4 matC, float profondeur, out vec4 c, out vec4 r, out vec3 delta, out float ombre) {
	vec3 q = vec3(uv, matA.x);
	c = texture(mat_couleurs, q);
	r = texture(mat_reliefs, q);
	vec3 dp1 = dFdx(V), dp2 = dFdy(V);
	vec2 d1 = dFdx(uv), d2 = dFdy(uv);
	vec3 n = normalize(cross(dp1, dp2)), a = cross(dp2, n), b = cross(n, dp1);
	vec3 T = a * d1.x + b * d2.x, H = a * d1.y + b * d2.y;
	float k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20));
	delta = (T * (r.x * 2.0 - 1.0) + H * (r.y * 2.0 - 1.0)) * k;
	vec4 m;
	float g = mat_grain_moyen(uv, d1, d2, matA, matC, profondeur, c, r, m);
	delta += (T * (m.x * 2.0 - 1.0) + H * (m.y * 2.0 - 1.0)) * (k * g);
	ombre = textureLod(mat_reliefs, vec3(uv * 0.137, 13.0), 2.0).a * 2.0;
	ombre = clamp(1.0 + (ombre * ombre - 1.0) * matC.z * 2.6, 0.45, 1.4);
}

/** La photo module la teinte autour d'elle-même. */
vec3 mat_teindre(vec3 teinte, vec4 c, vec4 matA, float ombre) {
	return teinte * max(vec3(0.0), 1.0 + (c.rgb * c.rgb * 4.0 - 1.0) * matA.w) * mix(1.0, c.a, 0.75) * ombre;
}
float mat_rugosite(vec4 r, vec4 matB, float ombre) { return clamp(r.z * matB.x + matB.y + (1.0 - ombre) * 0.1, 0.05, 1.0); }

// Le vieillissement des murs, mot pour mot
/** a : valeur lue autour de 0,5 ; k : contraste. */
float batiN(float a, float k) { return clamp((a - 0.5) * k + 0.5, 0.0, 1.0); }
void vieillir(inout vec3 teinte, vec3 P, vec3 N, float mur, vec4 matA, vec4 matC, vec4 matC_, vec4 matR_, float profondeur, inout vec3 matDelta, inout float batiRug) {
  vec3 an = abs(N); bool surX = an.x > an.z; float couche = matA.x;
  vec2 q = vec2(surX ? P.z : P.x, P.y), hq = an.y > 0.75 ? P.xz : q; float debout = 1.0 - smoothstep(0.45, 0.8, an.y);
  vec2 dx = dFdx(hq), dy = dFdy(hq);
  float grand = batiN(textureGrad(mat_reliefs, vec3(hq * 0.043, 13.0), dx * 0.043, dy * 0.043).a, 3.4);
  float moyen = batiN(textureGrad(mat_reliefs, vec3(hq * 0.23 + 0.37, 11.0), dx * 0.23, dy * 0.23).a, 2.6);
  float loin = smoothstep(26.0, 70.0, profondeur);
  if (mur > 0.5) {
    teinte *= mix(vec3(0.80, 0.78, 0.76), vec3(1.16, 1.15, 1.12), grand * 0.7 + moyen * 0.3);
    float h = P.y;
    // Enduit écaillé : par plaques, plus souvent au pied et aux angles usés
    if (couche < 1.5 && debout > 0.3) {
      float fin = textureGrad(mat_reliefs, vec3(q * 0.9 + 0.11, 11.0), dx * 0.9, dy * 0.9).a;
      float m = grand * 0.52 + moyen * 0.36 + (fin - 0.5) * 0.9 + 0.17 * exp(-h * 0.75) + 0.015, plaque = smoothstep(0.615, 0.640, m);
      float bord = smoothstep(0.575, 0.618, m) * (1.0 - plaque);
      teinte *= 1.0 + 0.10 * bord; // lèvre soulevée, plus claire
      if (plaque > 0.0) {
        vec2 u = q / 2.3 + 0.19; vec3 c = textureGrad(mat_couleurs, vec3(u, 2.0), dx / 2.3, dy / 2.3).rgb; vec4 r = textureGrad(mat_reliefs, vec3(u, 2.0), dx / 2.3, dy / 2.3);
        c = c * c * 4.0; float profond = smoothstep(0.640, 0.70, m);
        vec3 dessous = vec3(0.36, 0.265, 0.185) * mix(vec3(1.0), c, 0.45 + 0.55 * profond) * mix(0.62, 1.0, smoothstep(0.0, 0.5, profond + 0.15));
        teinte = mix(teinte, dessous, plaque);
        vec3 d = vec3(0.0); d[surX ? 2 : 0] = r.x * 2.0 - 1.0; d.y = r.y * 2.0 - 1.0;
        matDelta = mix(matDelta, d * 1.1, plaque); batiRug = plaque * 0.2;
      }
    }
    // Pisé : banchées d'une coudée et demie, lits de cailloux, érosion entre deux coffrages
    if (couche > 12.5 && couche < 13.5 && debout > 0.3) {
      float l = h / 0.86 + (moyen - 0.5) * 0.10 + (grand - 0.5) * 0.12, i = floor(l), f = l - i, tirage = fract(sin(i * 91.7) * 437.5);
      teinte *= 0.95 + 0.10 * tirage; teinte *= 1.0 - 0.30 * (1.0 - smoothstep(0.0, 0.05, min(f, 1.0 - f))) * smoothstep(0.42, 0.75, moyen * 0.6 + grand * 0.4);
      vec2 u = q / 1.9; vec3 c = textureGrad(mat_couleurs, vec3(u, 2.0), dx / 1.9, dy / 1.9).rgb; float use = smoothstep(0.50, 0.66, grand * 0.6 + moyen * 0.4 + 0.16 * exp(-h * 0.5));
      teinte *= mix(vec3(1.0), clamp(c * c * 4.0, 0.35, 1.7), use * 0.7);
    }
    if (couche < 1.5) teinte *= mix(vec3(1.0), vec3(0.80, 0.735, 0.65), (1.0 - smoothstep(0.9, 1.9, h + moyen * 0.5)) * (0.35 + 0.5 * grand) * debout); // hauteur d'épaule : frottée, grasse
    // Coulures : la pluie entraîne la poussière des toits
    float filet = batiN(textureGrad(mat_reliefs, vec3(q.x * 0.47, q.y * 0.028 + 0.2, 11.0), vec2(dx.x * 0.47, dx.y * 0.028), vec2(dy.x * 0.47, dy.y * 0.028)).a, 3.0);
    teinte *= 1.0 - debout * 0.34 * smoothstep(0.56, 0.86, filet) * smoothstep(0.35, 0.75, grand + 0.2);
    // Pied du mur : éclaboussures de terre, puis une ligne d'humidité irrégulière
    float boue = exp(-h * 2.3) * (0.55 + 0.9 * moyen), humide = 1.0 - smoothstep(0.35 + grand * 0.9, 0.75 + grand * 1.1, h);
    teinte = mix(teinte, vec3(0.255, 0.185, 0.125) * (0.7 + 0.6 * moyen), clamp(boue, 0.0, 0.88) * debout);
    teinte *= 1.0 - 0.24 * humide * debout;
    if (an.y > 0.75) teinte = mix(teinte, vec3(0.30, 0.235, 0.17), 0.35 * moyen * step(0.0, N.y)); // poussière posée sur les dessus
  } else {
    if (abs(matC.y - 0.95) < 0.02) {
      vec2 c = hq / 0.15, i = floor(c), f = c - i - 0.5; float w = max(length(dx), length(dy)) / 0.15, h = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5), h2 = fract(h * 91.7);
      float et = min(max(abs(f.x), abs(f.y)) - 0.325, (abs(f.x) + abs(f.y)) * 0.7071 - 0.325), a = max(w * 0.7, 0.008);
      vec3 creme = vec3(0.46, 0.395, 0.29), etoile = h < 0.6 ? teinte : h < 0.82 ? vec3(0.30, 0.165, 0.065) : vec3(0.045, 0.05, 0.055);
      vec3 carreau = mix(etoile * (0.7 + 0.6 * h2), creme * (0.80 + 0.3 * h2), smoothstep(-a, a, et));
      float joint = 1.0 - smoothstep(0.014, 0.014 + a * 2.0, abs(et)), manque = smoothstep(0.60, 0.64, moyen * 0.62 + (h2 - 0.5) * 0.42 + grand * 0.22);
      vec3 mortier = vec3(0.27, 0.215, 0.155) * (0.7 + 0.6 * moyen);
      carreau = mix(carreau, mortier, max(joint * 0.75, manque)); batiRug = max(joint, manque) * 0.5;
      vec3 flou = mix(teinte * 0.6 + vec3(0.03, 0.02, 0.01), creme, 0.45);
      teinte = mix(carreau, flou, smoothstep(0.25, 0.8, w));
      teinte *= 0.86 + 0.2 * grand;
    }
    if (couche > 7.5 && couche < 8.5) { // bois : la peinture passe et s'écaille
      float usure = smoothstep(0.50, 0.66, moyen * 0.6 + matR_.a * 0.4);
      teinte = mix(teinte, vec3(0.23, 0.17, 0.115) * (0.5 + matC_.g), usure * 0.7);
    }
    teinte *= mix(0.86, 1.08, moyen);
    teinte = mix(teinte, vec3(0.255, 0.185, 0.125), 0.42 * exp(-max(P.y, 0.0) * 6.0) * (0.4 + moyen) * debout);
  }
}
