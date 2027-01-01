shader_type spatial;
#define AM_CREUX
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#define AM_HABITE
#include "res://ambiance/surface.gdshaderinc"
// Les habits d'une personne dans une seule surface. UV et UV2.x : point de l'étoffe au repos, en mètres.
// COLOR : creux, zone (par pas de 32), ourlet, force des plis.

#include "res://corps/commun_corps.gdshaderinc"

uniform sampler2D grain : hint_default_white, repeat_enable, filter_linear_mipmap;
instance uniform vec3 robe : source_color = vec3(0.86, 0.80, 0.68);
instance uniform vec3 ceinture : source_color = vec3(0.70, 0.25, 0.12);
instance uniform vec3 manteau : source_color = vec3(0.10, 0.22, 0.46);
instance uniform vec3 coiffe : source_color = vec3(0.90, 0.86, 0.76);
instance uniform vec3 cuir : source_color = vec3(0.52, 0.30, 0.13);
// Couleur du galon et des rayures ; motif : rayures de la robe, rayures du manteau, usure, graine
instance uniform vec3 galon : source_color = vec3(0.80, 0.58, 0.20);
instance uniform vec4 motif = vec4(0.0, 0.0, 0.2, 0.0);

varying vec3 repos;
varying flat float zone;

void vertex() {
	repos = vec3(UV, UV2.x);
	zone = floor(COLOR.g * 255.0 / 32.0 + 0.5);
	v_reflet = 0.25;
	v_lustre = 0.0;
}

void fragment() {
	float g = grain3(grain, repos, zone == 5.0 ? 0.5 : 0.32);
	float s = motif.w * 40.0;
	// Plis longs et mous, puis plis courts : ils creusent la lumière là où la maille ne peut plus
	float plis = bruit3(vec3(repos.x * 26.0, repos.y * 3.2, repos.z * 26.0) + s) * 0.65 + bruit3(vec3(repos.x * 58.0, repos.y * 9.0, repos.z * 58.0) + s) * 0.35;
	float pli = COLOR.a * plis;
	vec3 c = robe;
	float raye = motif.x;
	float rude = 0.86;
	if (zone == 1.0) {
		c = ceinture;
		raye = 0.0;
	} else if (zone == 2.0) {
		c = manteau;
		raye = motif.y;
	} else if (zone == 4.0) {
		c = coiffe;
		raye = 0.0;
	} else if (zone == 5.0) {
		c = cuir;
		raye = 0.0;
		rude = 0.55;
	}
	// Rayures tissées : une large, deux fines
	float b = fract(repos.y / 0.11 + 0.012 * sin(repos.x * 30.0));
	float bande = smoothstep(0.02, 0.04, b) * smoothstep(0.24, 0.22, b) + smoothstep(0.36, 0.375, b) * smoothstep(0.42, 0.405, b) + smoothstep(0.86, 0.875, b) * smoothstep(0.92, 0.905, b);
	c = mix(c, galon, clamp(bande, 0.0, 1.0) * raye);
	// Galon brodé à l'ourlet
	float dent = step(0.5, fract((repos.x + repos.z) * 60.0));
	c = mix(c, galon * (0.8 + 0.25 * dent), smoothstep(0.55, 0.8, COLOR.b) * 0.8);
	// Usure et poussière vers le bas
	float bas = smoothstep(0.55, 0.12, repos.y) * motif.z;
	c = mix(c, vec3(0.42, 0.32, 0.21), bas * (0.35 + 0.4 * plis));
	c *= mix(1.0, g, 0.8) * mix(1.0, 0.72 + 0.42 * plis, COLOR.a);
	ALBEDO = c * mix(0.45, 1.0, COLOR.r) * (FRONT_FACING ? 1.0 : 0.6);
	NORMAL = bosseler(NORMAL, VERTEX, 0.0065 * pli + 0.0006 * g);
	ROUGHNESS = clamp(rude + 0.12 * (1.0 - g), 0.35, 1.0);
	SPECULAR = 0.25;
	RIM = zone == 5.0 ? 0.0 : 0.18;
	RIM_TINT = 0.7;
	AO = COLOR.r * mix(1.0, 0.7 + 0.3 * plis, COLOR.a);
	AO_LIGHT_AFFECT = 0.25;
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	ALBEDO = am_tissu(ALBEDO);
	AM_LUMIERE(NORMAL, ROUGHNESS)
	AM_CONTACT(mix(0.45, 1.0, COLOR.r), AO)
}
