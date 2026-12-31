shader_type spatial;
render_mode diffuse_burley, specular_disabled;
#include "res://ambiance/ambiance.gdshaderinc"
uniform sampler2D carte_bruit : filter_linear_mipmap, repeat_enable;
#include "res://terre/paysage.gdshaderinc"

varying vec3 monde;
varying vec3 normale;

void vertex() {
	monde = VERTEX;
	normale = NORMAL;
	// Garder les angles apparents au-delà du plan lointain de la caméra (4,5 km).
	// La brume et la matière continuent à se calculer à la distance réelle.
	vec3 rayon = monde - CAMERA_POSITION_WORLD;
	float d = length(rayon);
	float au_dela = max(d - 3300.0, 0.0);
	VERTEX = CAMERA_POSITION_WORLD + rayon * ((d - au_dela + au_dela / (1.0 + au_dela / 1150.0)) / max(d, 1.0));
}

void fragment() {
	vec2 p = monde.xz;
	vec4 grand = texture(carte_bruit, p * 0.0061);
	vec4 moyen = texture(carte_bruit, p.yx * 0.037 + 0.31 + (grand.rg - 0.5) * 0.9);
	vec4 fin = texture(carte_bruit, p * 0.21 + (moyen.rg - 0.5) * 0.7);
	vec3 n = normalize(normale);
	vec3 detail;
	float loin = distance(monde, CAMERA_POSITION_WORLD);
	vec3 pierre = montagne(monde, n, dFdx(monde), dFdy(monde), loin, COLOR.b * 2.0 - 1.0, grand, moyen, fin, detail);
	vec3 plaine = mix(vec3(0.23, 0.20, 0.102), vec3(0.40, 0.295, 0.19), COLOR.g) * (0.8 + grand.g * 0.4);
	// Maquis dans les combes et sur les faces fraîches, ocre sur les adrets.
	float vert = smoothstep(0.27, 0.73, grand.g + 0.34 * n.z + 0.22 * (COLOR.b - 0.5));
	vec3 versant = mix(vec3(0.32, 0.205, 0.098), vec3(0.079, 0.118, 0.043), vert);
	float recul = smoothstep(2020.0, 2690.0, max(abs(p.x), abs(p.y)));
	pierre = mix(pierre, versant * (0.72 + 0.48 * moyen.r), recul * 0.76);
	ALBEDO = mix(plaine, pierre, COLOR.r);
	NORMAL = mat3(VIEW_MATRIX) * normalize(n + detail * COLOR.r * (1.0 - 0.86 * recul));
	ROUGHNESS = 0.95;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	vec4 voile = air_du_pays(am_voiler(monde, CAMERA_POSITION_WORLD), loin);
	float bleu = smoothstep(2100.0, 5600.0, loin) * smoothstep(0.07, 0.5, am_soleil.y);
	voile.rgb = mix(voile.rgb, mix(am_horizon, am_ciel, 0.72) * vec3(0.63, 0.79, 0.98), bleu * 0.68);
	voile.a += (1.0 - voile.a) * bleu * 0.39;
	FOG = voile;
}
