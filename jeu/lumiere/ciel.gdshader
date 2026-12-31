shader_type sky;
render_mode disable_fog;
// Dégradé, halo, nuages, étoiles, soleil et lune. Les couleurs viennent de jour.gd par des variables globales :
// elles changent à chaque instant sans obliger le moteur à recalculer les reflets. `reflets` seul les redemande.

global uniform vec3 ciel_haut;
global uniform vec3 ciel_horizon;
global uniform vec3 ciel_sol;
global uniform vec3 ciel_lueur;
global uniform vec3 ciel_nuage;
global uniform vec3 ciel_disque;
global uniform vec3 ciel_soleil;
global uniform vec3 ciel_lune;
// x, y : dérive des nuages ; z : étoiles ; w : voile devant l'astre
global uniform vec4 ciel_etat;

uniform sampler2D nuages : repeat_enable, filter_linear_mipmap;
uniform float reflets = 0.0;

float hasard(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yxz + 33.33);
	return fract((p.x + p.y) * p.z);
}

float etoile(vec3 d) {
	vec3 c = floor(d * 90.0);
	float h = hasard(c);
	if (h < 0.965) {
		return 0.0;
	}
	vec3 ou = c + 0.3 + 0.4 * vec3(hasard(c + 7.0), hasard(c + 13.0), hasard(c + 29.0));
	float loin = length(cross(d, ou / 90.0));
	return (1.0 - smoothstep(0.0004, 0.0021, loin)) * (0.25 + 0.75 * fract(h * 911.0));
}

void sky() {
	vec3 d = EYEDIR;
	float y = max(d.y, 0.0);
	float bas = pow(1.0 - y, 5.0);
	vec3 c = mix(ciel_haut, ciel_horizon, bas);
	float s = max(dot(d, ciel_soleil), 0.0);
	c += ciel_lueur * (pow(s, 5.0) * 0.35 * (0.35 + 0.65 * bas) + pow(s, 60.0) * 0.6);

	float couvert = 0.0;
	if (d.y > 0.015) {
		vec2 uv = d.xz / (d.y + 0.16) * 0.11 + ciel_etat.xy;
		float gros = texture(nuages, uv).r;
		float n = gros * 0.7 + texture(nuages, uv * 3.1 + 0.37).r * 0.3;
		couvert = smoothstep(0.54, 0.78, n) * smoothstep(0.015, 0.16, d.y) * 0.88;
		// Côté de l'astre plus clair : une seconde lecture, un pas vers lui.
		float vers = texture(nuages, uv + ciel_soleil.xz * 0.018).r;
		float clair = clamp(0.62 + (gros - vers) * 2.6, 0.0, 1.0);
		vec3 dessous = mix(ciel_haut, ciel_nuage, 0.45);
		vec3 teinte = mix(dessous, ciel_nuage, clair) + ciel_lueur * pow(s, 9.0) * 0.5;
		if (ciel_etat.z > 0.01 && !AT_CUBEMAP_PASS) {
			c += vec3(0.75, 0.85, 1.0) * etoile(d) * ciel_etat.z * smoothstep(0.02, 0.3, d.y) * 0.55;
		}
		c = mix(c, teinte, couvert);
	}

	if (AT_CUBEMAP_PASS) {
		// D'en bas remonte la couleur de la terre : c'est elle qui réchauffe les murs à l'ombre.
		c = mix(c, ciel_sol, 1.0 - smoothstep(-0.18, 0.02, d.y));
		c += vec3(reflets * 1e-7);
	} else {
		float libre = (1.0 - couvert) * (1.0 - 0.9 * ciel_etat.w);
		float bord = length(d - ciel_soleil);
		c += ciel_disque * (1.0 - smoothstep(0.0095, 0.0125, bord)) * libre;
		float r = length(d - ciel_lune);
		if (ciel_etat.z > 0.01 && r < 0.2) {
			float disque = 1.0 - smoothstep(0.0170, 0.0185, r);
			float taches = 0.72 + 0.45 * texture(nuages, (d.xy - ciel_lune.xy) * 9.0 + 0.21).r;
			vec3 lune = vec3(0.80, 0.86, 1.0) * (disque * taches * 0.9 + 0.045 * exp(-r * 26.0));
			c += lune * ciel_etat.z * (1.0 - couvert * 0.8) * smoothstep(-0.02, 0.05, d.y);
		}
		// Un grain imperceptible contre les bandes dans les dégradés.
		c *= 1.0 + (hasard(vec3(FRAGCOORD.xy, 3.0)) - 0.5) * 0.012;
	}
	COLOR = c;
}
