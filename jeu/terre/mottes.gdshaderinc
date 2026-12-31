// Premier plan de src/monde/sol_dehors.js. Hauteur, identité du caillou,
// grain et fentes de retrait sont précalculés par outils/mottes.mjs.
uniform sampler2D carte_mottes : filter_linear_mipmap_anisotropic, repeat_enable;
uniform int qualite_sol = 2;
const float EPAISSEUR = 0.055;

float tirage_sol(vec2 p) {
	p = fract(p * vec2(0.1031, 0.1030));
	p += dot(p, p.yx + 33.33);
	return fract((p.x + p.y) * p.x);
}

// Changer l'angle et l'origine du motif de cinq mètres par petites zones.
mat2 orientation_sol(vec2 p, out vec2 decalage) {
	vec2 q = p / 11.0;
	vec2 cellule = floor(q);
	vec2 gagnante = cellule;
	float minimum = 9.0;
	for (int j = -1; j <= 1; j++) {
		for (int i = -1; i <= 1; i++) {
			vec2 c = cellule + vec2(float(i), float(j));
			vec2 d = c + vec2(tirage_sol(c + 0.5), tirage_sol(c + 7.5)) - q;
			if (dot(d, d) < minimum) {
				minimum = dot(d, d);
				gagnante = c;
			}
		}
	}
	float a = tirage_sol(gagnante + 3.0) * 6.2831853;
	decalage = vec2(tirage_sol(gagnante + 11.0), tirage_sol(gagnante + 13.0));
	return mat2(vec2(cos(a), -sin(a)), vec2(sin(a), cos(a))) * 0.2;
}

float niveau_motte(vec2 uv, float niveau, float densite) {
	vec3 t = textureLod(carte_mottes, uv, niveau).rgb;
	return t.g > densite ? min(t.r, 0.36 + 0.2 * (t.b - 0.5)) : t.r;
}

// Marcher jusqu'à la première intersection puis interpoler les deux
// derniers échantillons. Le rayon solaire repart de cette même hauteur.
vec2 percer(vec2 uv, mat2 axes, vec3 vue, float niveau, float densite, float pres, float loin, out float ombre) {
	vec2 avance = -vue.xz / max(vue.y, 0.16) * (EPAISSEUR * pres);
	vec2 rayon = axes * avance;
	int pas = qualite_sol == 1 ? 4 : (loin < 4.0 ? 7 : 5);
	float t = 0.0;
	float ecart = 1.0 - niveau_motte(uv, niveau, densite);
	for (int i = 1; i <= pas; i++) {
		float u = float(i) / float(pas);
		float h = niveau_motte(uv + rayon * u, niveau, densite) - (1.0 - u);
		if (h >= 0.0) {
			t = mix(t, u, clamp(ecart / max(ecart + h, 0.0001), 0.0, 1.0));
			break;
		}
		ecart = -h;
		t = u;
	}
	ombre = 1.0;
	if (qualite_sol >= 2 && am_soleil.y > 0.02 && t > 0.015) {
		vec2 lumiere = axes * am_soleil.xz * (EPAISSEUR / max(am_soleil.y, 0.2));
		float obstacle = 0.0;
		for (int i = 1; i <= 5; i++) {
			float h = float(i) * 0.2 * t;
			float z = niveau_motte(uv + rayon * t + lumiere * h, niveau, densite);
			obstacle = max(obstacle, (z - (1.0 - t + h)) * (1.15 - float(i) * 0.1));
		}
		ombre = 1.0 - pres * smoothstep(0.02, 0.17, obstacle);
	}
	return avance * t;
}

vec2 surface_mottes(vec2 p, vec2 dx, vec2 dy, vec3 vue, float loin, float poids, float use,
		out vec4 matiere, out vec2 pente, out float ombre) {
	vec2 decalage;
	mat2 axes = mat2(vec2(0.2, 0.0), vec2(0.0, 0.2));
	decalage = vec2(0.0);
	if (qualite_sol > 0) axes = orientation_sol(p + (textureGrad(carte_bruit, p * 0.11, dx * 0.11, dy * 0.11).rg - 0.5) * 3.0, decalage);
	vec2 uv = axes * p + decalage;
	vec2 gx = axes * dx, gy = axes * dy;
	float niveau = max(0.0, 0.25 * log2(max(dot(gx, gx) * dot(gy, gy), 1e-24)) + 11.0);
	float densite = clamp(0.02 + 1.15 * textureLod(carte_bruit, p * 0.023, 0.0).r
		+ 0.35 * (textureLod(carte_bruit, p * 0.17, 0.0).g - 0.5) + 0.25 * use, 0.05, 1.0);
	float pres = (1.0 - smoothstep(4.5, 7.5, loin)) * poids;
	ombre = 1.0;
	vec2 dec = vec2(0.0);
	if (qualite_sol > 0 && pres > 0.01) {
		dec = percer(uv, axes, vue, niveau, densite, pres, loin, ombre);
		uv += axes * dec;
	}
	vec4 t = textureGrad(carte_mottes, uv, gx, gy);
	float e = 0.012 + 0.004 * loin;
	float h = niveau_motte(uv, niveau, densite);
	vec2 voisin = vec2(niveau_motte(uv + axes[0] * e, niveau, densite), niveau_motte(uv + axes[1] * e, niveau, densite));
	pente = (h - voisin) * (1.1 * EPAISSEUR * poids / e);
	matiere = vec4(h, t.g > densite ? 0.0 : t.g, t.ba);
	return p + dec;
}

vec3 teinter_mottes(vec3 sol, vec4 t, float poids, float use, vec4 grand, vec4 moyen) {
	float pierre = smoothstep(0.05, 0.105, t.g);
	float tir = fract(t.g * 13.7);
	float sec = smoothstep(0.46, 0.72, grand.b * 0.5 + moyen.b * 0.3 + 0.35 * use);
	vec3 couleur = sol * (0.80 + 0.42 * t.b) * (1.0 - 0.30 * t.a * sec);
	vec3 caillou = mix(vec3(0.46, 0.40, 0.32), vec3(0.30, 0.26, 0.215), smoothstep(0.25, 0.7, tir));
	caillou = mix(caillou, vec3(0.45, 0.31, 0.215), step(0.84, tir));
	caillou = mix(caillou, sol * 1.3, 0.42) * (0.66 + 0.45 * t.b) * mix(0.85, 1.1, moyen.r);
	couleur = mix(couleur, caillou, pierre * 0.648);
	couleur *= 0.62 + 0.38 * smoothstep(0.08, 0.5, t.r);
	return mix(sol, couleur, poids);
}
