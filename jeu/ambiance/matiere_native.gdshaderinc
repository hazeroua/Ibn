// Matières de Matieres.creer et paille. Les couleurs de sommet sont en sRGB.
// La référence de plein jour de ces maillages était l'ambiance de l'environnement.
#define AM_NATIF
#define AM_STANDARD
#include "res://ambiance/ambiance.gdshaderinc"
uniform sampler2D motif_pays : source_color, filter_linear_mipmap, repeat_enable;
uniform vec3 pigment_pays = vec3(1.0);
uniform float rugueux_pays = 1.0;
#ifndef AM_DECOUPE
uniform sampler2D relief_pays : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D pores_pays : filter_linear_mipmap, repeat_enable;
uniform float metal_pays = 0.0;
uniform float taille_pays = 1.0;
uniform bool projeter_pays = false;
varying vec3 pays_axe;
varying vec3 pays_point;

vec3 pays_lire(sampler2D pays_source, vec2 pays_uv) {
	if (!projeter_pays) return texture(pays_source, pays_uv).rgb;
	vec3 pays_poids = pow(abs(pays_axe), vec3(4.0));
	pays_poids /= max(dot(pays_poids, vec3(1.0)), 0.0001);
	return texture(pays_source, pays_point.xy).rgb * pays_poids.z
		+ texture(pays_source, pays_point.xz).rgb * pays_poids.y
		+ texture(pays_source, pays_point.zy*vec2(-1.0,1.0)).rgb * pays_poids.x;
}
#endif

void vertex() {
	COLOR.rgb = mix(COLOR.rgb / 12.92, pow((COLOR.rgb + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045),COLOR.rgb));
#ifndef AM_DECOUPE
	pays_axe = MODEL_NORMAL_MATRIX * NORMAL;
	pays_point = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz * taille_pays * vec3(1.0,-1.0,1.0);
#endif
}

void fragment() {
#ifdef AM_DECOUPE
	vec4 pays_tige = texture(motif_pays, UV);
	ALPHA = pays_tige.a;
	ALPHA_SCISSOR_THRESHOLD = 0.49;
	ALBEDO = COLOR.rgb * pigment_pays * pays_tige.rgb;
	ROUGHNESS = rugueux_pays;
#else
	vec2 pays_coord = UV * taille_pays;
	ALBEDO = COLOR.rgb * pigment_pays * pays_lire(motif_pays, pays_coord);
	vec3 pays_creux = pays_lire(pores_pays, pays_coord);
	AO = pays_creux.r;
	ROUGHNESS = rugueux_pays * pays_creux.g;
	METALLIC = metal_pays;
	vec2 pays_delta = pays_lire(relief_pays, pays_coord).xy * 2.0 - 1.0;
	vec3 pays_u = TANGENT;
	vec3 pays_v = BINORMAL;
	if (projeter_pays) {
		vec3 pays_base = abs(pays_axe.y) < 0.95 ? vec3(0.0,1.0,0.0) : vec3(0.0,0.0,1.0);
		pays_u = normalize(cross(mat3(VIEW_MATRIX)*pays_base, NORMAL));
		pays_v = cross(NORMAL, pays_u);
	}
	NORMAL = normalize(NORMAL * sqrt(max(0.0,1.0-dot(pays_delta,pays_delta))) + pays_u*pays_delta.x + pays_v*pays_delta.y);
#endif
	AM_LUMIERE(NORMAL, ROUGHNESS)
	// Pas de reflet du ciel sur les matériaux standard du jeu.
	RADIANCE = vec4(0.0,0.0,0.0,1.0);
}
