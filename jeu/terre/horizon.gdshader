shader_type spatial;
render_mode diffuse_burley, specular_disabled;
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://terre/commun.gdshaderinc"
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
	ALBEDO = mix(plaine, pierre, COLOR.r);
	NORMAL = mat3(VIEW_MATRIX) * normalize(n + detail * COLOR.r);
	ROUGHNESS = 0.95;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	FOG = air_du_pays(am_voiler(monde, CAMERA_POSITION_WORLD), loin);
}
