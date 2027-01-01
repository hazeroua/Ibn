shader_type spatial;
#define AM_CREUX
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
#define AM_HABITE
#define AM_PEAU
#include "res://ambiance/surface.gdshaderinc"
// La chair : peau, yeux, barbe et cheveux dans une seule surface. UV et UV2.x : place sur le visage de référence, en mètres.
// COLOR : creux, densité de barbe, hauteur du brin, nature. CUSTOM0 à 3 : écarts des expressions, en centimètres, repère du sommet.

#include "res://corps/commun_corps.gdshaderinc"

uniform sampler2D grain : hint_default_white, repeat_enable, filter_linear_mipmap;
instance uniform vec3 teint : source_color = vec3(0.60, 0.40, 0.28);
instance uniform vec3 poil : source_color = vec3(0.05, 0.035, 0.025);
instance uniform vec3 iris : source_color = vec3(0.23, 0.12, 0.05);
// clignement en plus, bouche ouverte, troisième et quatrième écarts (sourire et sourcils, ou traits du visage)
instance uniform vec4 expression = vec4(0.0);
// âge (0 à 1), ombre de barbe (0 à 1), graine, sourcils (épaisseur)
instance uniform vec4 signes = vec4(0.1, 0.2, 0.0, 1.0);

varying vec3 repos;
varying flat float nature;

float clin(float graine) {
	float t = TIME / (3.1 + 1.9 * graine) + graine * 37.0;
	float k = fract(t + 0.35 * hasard3(vec3(floor(t), graine * 91.0, 3.0)));
	return smoothstep(0.0, 0.016, k) * (1.0 - smoothstep(0.022, 0.05, k));
}

void vertex() {
	repos = vec3(UV, UV2.x);
	nature = floor(COLOR.a * 255.0 / 64.0 + 0.5);
	v_reflet = nature == 1.0 ? 1.0 : 0.7;
	v_lustre = 0.0;
	if (nature != 1.0) {
		float b = clamp(expression.x + clin(signes.z), 0.0, 1.0);
		vec3 d = CUSTOM0.xyz * b + CUSTOM1.xyz * expression.y + CUSTOM2.xyz * expression.z + CUSTOM3.xyz * expression.w;
		// À mi-course, la paupière passe devant le globe au lieu de le couper
		d.z += 0.12 * sin(b * PI) * step(0.02, length(CUSTOM0.xyz));
		VERTEX += 0.01 * (TANGENT * d.x + BINORMAL * d.y + NORMAL * d.z);
	}
}

vec3 peindre_oeil(vec2 p, out float brille) {
	float r = length(p);
	float a = atan(p.y, p.x);
	float fibres = bruit3(vec3(a * 9.0, r * 7.0, 1.0)) * 0.6 + bruit3(vec3(a * 23.0, r * 4.0, 5.0)) * 0.4;
	vec3 c = iris * (0.55 + 1.1 * fibres) * mix(1.5, 0.75, smoothstep(0.16, 0.40, r));
	c *= 1.0 - 0.75 * smoothstep(0.34, 0.415, r);
	c *= smoothstep(0.135, 0.165, r);
	vec3 blanc = vec3(0.74, 0.70, 0.65) - vec3(0.02, 0.12, 0.13) * smoothstep(0.55, 1.0, abs(p.x));
	blanc *= mix(1.0, 0.82, bruit3(vec3(p * 14.0, 2.0)) * 0.5);
	c = mix(c, blanc, smoothstep(0.40, 0.445, r));
	// La paupière du haut fait de l'ombre sur le globe
	c *= mix(1.0, 0.42, smoothstep(0.12, 0.52, p.y));
	brille = 1.0 - smoothstep(0.42, 0.6, r) * 0.5;
	return c;
}

void fragment() {
	if (nature == 1.0) {
		float brille;
		ALBEDO = peindre_oeil(repos.xy, brille);
		ROUGHNESS = mix(0.22, 0.05, brille);
		SPECULAR = 0.6;
		// Le petit point de lumière qui rend un regard vivant
		vec2 eclat = repos.xy - vec2(-0.13, 0.17);
		EMISSION = vec3(0.10) * smoothstep(0.075, 0.03, length(eclat));
	} else if (nature >= 2.0) {
		float h = COLOR.b;
		vec3 q = repos * vec3(1050.0, 380.0, 1050.0);
		float u = hasard3(floor(q + vec3(0.0, 0.0, 0.5)));
		if (u > COLOR.g * (1.12 - 0.75 * h)) {
			discard;
		}
		ALBEDO = mix(poil, vec3(0.55, 0.53, 0.50), 0.0) * (0.55 + 0.9 * u) * mix(0.5, 1.15, h);
		ROUGHNESS = 0.62;
		SPECULAR = 0.3;
		AO = COLOR.r;
	} else {
		float x = repos.x;
		float y = repos.y;
		float a = abs(x);
		float age = signes.x;
		float visage = smoothstep(1.49, 1.52, y) * smoothstep(0.0, 0.03, repos.z) * step(a, 0.1);
		float g = grain3(grain, repos, 0.085);
		float tache = bruit3(repos * 46.0 + signes.z * 50.0);
		vec3 c = teint * mix(1.0, g, 0.55) * (0.93 + 0.14 * tache);
		// Le sang sous la peau : nez, pommettes, oreilles, bouts des doigts
		float rouge = visage * (0.55 * exp(-pow(a / 0.017, 2.0) - pow((y - 1.603) / 0.015, 2.0)) + 0.42 * exp(-pow((a - 0.045) / 0.019, 2.0) - pow((y - 1.608) / 0.016, 2.0)));
		rouge += 0.4 * smoothstep(0.074, 0.082, a) * smoothstep(1.58, 1.6, y) * smoothstep(1.69, 1.67, y);
		c = mix(c, c * vec3(1.16, 0.80, 0.74), rouge);
		// Autour des yeux, la peau est plus mince et plus sombre
		vec2 e = vec2(a - 0.0298, y - 1.642);
		float cerne = visage * exp(-pow(e.x / 0.017, 2.0) - pow((e.y + 0.009) / 0.008, 2.0));
		c *= mix(vec3(1.0), vec3(0.78, 0.68, 0.70), cerne * (0.35 + 0.4 * age));
		// Lèvres
		float lv = length(vec2(a / 0.0245, (y - (1.5748 + 0.0012 * cos(a * 260.0))) / 0.0092));
		float levre = visage * smoothstep(1.1, 0.82, lv);
		c = mix(c, c * vec3(0.94, 0.62, 0.60), levre);
		c *= 1.0 - 0.55 * visage * smoothstep(0.0011, 0.0003, abs(y - 1.5749)) * smoothstep(0.027, 0.02, a);
		// Sourcils, poil à poil : arqués, plus fins vers la tempe
		float t = clamp((a - 0.011) / 0.043, 0.0, 1.0);
		float ligne = 1.6605 + 0.0088 * sin(t * 2.25) - 0.0035 * t * t;
		float epais = mix(0.0048, 0.0018, t) * signes.w;
		float brin = 0.45 + 0.75 * bruit3(vec3(a * 900.0 - (y - ligne) * 700.0, y * 420.0, signes.z));
		float sourcil = visage * smoothstep(epais, epais * 0.35, abs(y - ligne)) * smoothstep(0.009, 0.014, a) * smoothstep(0.057, 0.050, a) * brin;
		c = mix(c, poil * 1.15, clamp(sourcil, 0.0, 0.92));
		// Bord des paupières : l'ombre des cils
		float bord = length(e / vec2(0.0162, 0.0066));
		c = mix(c, poil, visage * 0.72 * smoothstep(0.22, 0.05, abs(bord - 1.0)) * smoothstep(-0.004, 0.002, e.y + 0.001));
		// Barbe rasée : une ombre ponctuée
		float ras = COLOR.g * signes.y;
		c = mix(c, mix(poil, c, 0.35), ras * (0.35 + 0.65 * hasard3(floor(repos * 1500.0))) * 0.8);
		// Rides du front et des yeux
		float rides = age * visage * (smoothstep(1.672, 1.685, y) * smoothstep(1.72, 1.705, y) * sin(y * 900.0 + 2.0 * sin(x * 60.0)) + smoothstep(0.047, 0.055, a) * smoothstep(0.02, 0.008, abs(y - 1.64)) * sin((y - 1.64) * 1500.0 + a * 200.0));
		c *= 1.0 - 0.10 * max(0.0, rides);
		ALBEDO = c * mix(vec3(0.62, 0.48, 0.44), vec3(1.0), smoothstep(0.15, 0.95, COLOR.r));
		NORMAL = bosseler(NORMAL, VERTEX, 0.00022 * g + 0.0003 * rides);
		float gras = visage * (0.6 * exp(-pow(a / 0.02, 2.0) - pow((y - 1.61) / 0.03, 2.0)) + 0.4 * exp(-pow(a / 0.045, 2.0) - pow((y - 1.69) / 0.02, 2.0)));
		ROUGHNESS = clamp(0.62 - 0.14 * gras - 0.20 * levre + 0.10 * (g - 1.0), 0.3, 0.9);
		SPECULAR = 0.42;
		AO = COLOR.r;
		AO_LIGHT_AFFECT = 0.35;
		BACKLIGHT = teint * vec3(0.30, 0.09, 0.05);
	}
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	AM_TEINT(nature == 0.0)
	AM_CONTACT(nature == 0.0 ? mix(0.51, 1.0, smoothstep(0.15, 0.95, COLOR.r)) : 1.0, AO)
}
