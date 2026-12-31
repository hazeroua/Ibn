// Même codage que lireCouche dans src/coeur/matieres.js.
// Images linéaires, couleur rangée en racine et divisée par deux.
uniform sampler2DArray mat_couleurs : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray mat_reliefs : filter_linear_mipmap_anisotropic, repeat_enable;

struct Couche {
	vec3 ton;
	float jour;
	vec2 pente;
	float rugosite;
};

Couche lire(vec2 p, float couche, float taille, vec2 dx, vec2 dy) {
	vec2 e = vec2(1.0, -1.0) / taille;
	vec3 uv = vec3(p * e, couche);
	vec4 c = textureGrad(mat_couleurs, uv, dx * e, dy * e);
	vec4 r = textureGrad(mat_reliefs, uv, dx * e, dy * e);
	return Couche(c.rgb * c.rgb * 4.0, c.a, r.xy * 2.0 - 1.0, r.z);
}

vec3 photo(vec2 p, float couche, float taille, vec2 dx, vec2 dy) {
	vec2 e = vec2(1.0, -1.0) / taille;
	vec3 c = textureGrad(mat_couleurs, vec3(p * e, couche), dx * e, dy * e).rgb;
	return c * c * 4.0;
}

// Relief discontinu dans les falaises, maquis en nappes sur les replats et
// dans les creux. Les deux projections obliques ne suivent pas les courbes de niveau.
vec3 montagne(vec3 p, vec3 n, vec3 dx, vec3 dy, float loin, float creux,
		vec4 grand, vec4 moyen, vec4 fin, out vec3 detail) {
	float pente = length(n.xz) / max(n.y, 0.1);
	float haut = smoothstep(44.0, 248.0, p.y + 64.0 * (grand.r - 0.5));
	float falaise = smoothstep(0.35, 0.95, pente + 0.38 * (moyen.r - 0.5) + 0.22 * haut);
	float couvert = grand.g * 0.52 + moyen.r * 0.32 + fin.g * 0.16 + 0.13 * creux;
	float maquis = smoothstep(0.33, 0.66, couvert) * (1.0 - 0.89 * falaise) * (1.0 - 0.65 * haut);
	float axe = smoothstep(-0.2, 0.2, abs(n.x) - abs(n.z));
	vec2 decalage = 9.0 * (grand.rg - 0.5);
	vec2 u = vec2(p.x + p.z * 0.21, p.x * 0.38 - p.y + p.z * 0.12);
	vec2 v = vec2(p.z - p.x * 0.16, -p.z * 0.46 - p.y - p.x * 0.09);
	vec2 ux = vec2(dx.x + dx.z * 0.21, dx.x * 0.38 - dx.y + dx.z * 0.12);
	vec2 uy = vec2(dy.x + dy.z * 0.21, dy.x * 0.38 - dy.y + dy.z * 0.12);
	vec2 vx = vec2(dx.z - dx.x * 0.16, -dx.z * 0.46 - dx.y - dx.x * 0.09);
	vec2 vy = vec2(dy.z - dy.x * 0.16, -dy.z * 0.46 - dy.y - dy.x * 0.09);
	vec3 grain = mix(photo(u + decalage, 10.0, 43.0, ux, uy), photo(v - decalage, 10.0, 53.0, vx, vy), axe);
	vec3 calcaire = mix(vec3(0.235, 0.19, 0.14), vec3(0.43, 0.399, 0.34), grand.r * 0.6 + haut * 0.4);
	calcaire *= mix(vec3(1.0), clamp(grain, vec3(0.35), vec3(1.6)), 0.72);
	float pres = 1.0 - smoothstep(150.0, 600.0, loin);
	detail = vec3(moyen.r - 0.5, 0.0, moyen.g - 0.5) * 0.38;
	if (pres > 0.0) {
		// Base inclinée même sur les pentes douces, sans bascule d'axe.
		Couche a = lire(u, 10.0, 7.0, ux, uy);
		Couche b = lire(v, 10.0, 8.3, vx, vy);
		vec3 relief = mix(vec3(a.pente.x, a.pente.y, 0.0), vec3(0.0, b.pente.y, b.pente.x), axe);
		calcaire *= mix(vec3(1.0), mix(a.ton, b.ton, axe), pres);
		if (loin < 40.0) {
			float pied = 1.0 - smoothstep(14.0, 40.0, loin);
			Couche eboulis = lire(p.xz + (moyen.rg - 0.5) * 0.12, 11.0, 1.25, dx.xz, dy.xz);
			calcaire *= mix(vec3(1.0), eboulis.ton, 0.78 * pied * (1.0 - falaise));
			relief += vec3(eboulis.pente.x, 0.0, -eboulis.pente.y) * pied * (1.0 - falaise);
		}
		detail += relief * pres * 1.25;
	}
	detail -= n * dot(n, detail);
	vec3 vert = mix(vec3(0.054, 0.071, 0.031), vec3(0.148, 0.155, 0.065), fin.r);
	return mix(calcaire, vert, maquis) * (1.0 - 0.28 * max(creux, 0.0) - 0.14 * min(creux, 0.0));
}

// Brume bleutée de plein jour seulement. Même raccord sur les deux maillages.
vec4 air_du_pays(vec4 voile, float d) {
	float frais = smoothstep(400.0, 2200.0, d) * smoothstep(0.12, 0.6, am_soleil.y);
	voile.rgb = mix(voile.rgb, mix(am_horizon, am_ciel, 0.69) * vec3(0.76, 0.88, 1.0), 0.78 * frais);
	voile.a = 1.0 - (1.0 - voile.a) * (1.0 - 0.24 * frais);
	return voile;
}
