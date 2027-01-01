shader_type spatial;
// Crins : chaque mèche est découpée en brins de longueurs inégales, plus lâches vers la pointe.
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#define AM_HABITE
#define AM_NATIF
#include "res://ambiance/ambiance.gdshaderinc"

uniform float brins = 13.0;

float hasard(float x) {
	return fract(sin(x * 127.1) * 43758.5453);
}

void fragment() {
	float tirage = UV2.x * 91.0;
	float t = UV.y;
	// Les brins ondulent un peu et se resserrent en pointe.
	float x = UV.x * brins + 0.35 * sin(t * 9.0 + tirage);
	float brin = floor(x);
	float f = abs(fract(x) - 0.5) * 2.0;
	float h = hasard(brin + tirage);
	float fin = 0.62 + 0.38 * h - 0.3 * pow(abs(UV.x - 0.5) * 2.0, 2.0);
	float large = mix(1.05, 0.25, smoothstep(0.35, 1.0, t / max(fin, 0.05)));
	// Au loin, on ne découpe plus que la silhouette : les brins fins scintilleraient.
	float pres = 1.0 - smoothstep(5.0, 14.0, -VERTEX.z);
	// Les brins plus fins qu'un pixel se regroupent dans la mèche.
	float detail = pres * (1.0 - smoothstep(0.38, 1.1, fwidth(x)));
	ALPHA = step(t, fin) * mix(1.0, step(f, large), detail);
	ALPHA_SCISSOR_THRESHOLD = 0.5;
	vec3 teinte = pow(COLOR.rgb, vec3(2.2));
	ALBEDO = teinte * mix(1.06, 0.83 + 0.78 * h - 0.32 * f, detail);
	AO = COLOR.a;
	AO_LIGHT_AFFECT = 0.35;
	ROUGHNESS = 0.48 + 0.12 * t;
	SPECULAR = 0.28;
	RIM = 0.17;
	RIM_TINT = 0.65;
	BACKLIGHT = teinte * 0.4;
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
