shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "res://ambiance/ambiance.gdshaderinc"
uniform sampler2D carte_bruit : filter_linear_mipmap, repeat_enable;
#include "res://terre/air.gdshaderinc"

uniform float distance_arbres = 740.0;
varying flat float distance_pied;

void vertex() {
	distance_pied = distance(VERTEX.xz, CAMERA_POSITION_WORLD.xz);
	float fin = distance_arbres * 2.8;
	if (distance_pied <= distance_arbres - 5.0 || distance_pied >= fin) {
		VERTEX = CAMERA_POSITION_WORLD - INV_VIEW_MATRIX[2].xyz;
	} else {
		VERTEX += INV_VIEW_MATRIX[0].xyz * ((UV.x * 2.0 - 1.0) * UV2.x);
		VERTEX.y += mix(-1.3, UV2.y, UV.y);
	}
	NORMAL = vec3(0.0, 1.0, 0.0);
}

void fragment() {
	float t = fract(52.9829189 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711056, 0.00583715))));
	float fin = distance_arbres * 2.8;
	if (t >= smoothstep(distance_arbres - 5.0, distance_arbres, distance_pied) || t < smoothstep(fin * 0.8, fin, distance_pied)) discard;
	vec2 p = (UV - vec2(0.5, 0.65)) * vec2(2.0, 2.9);
	float bruit = textureLod(carte_bruit, UV * 0.9 + COLOR.rg, 0.0).r;
	float bord = length(p) + 0.55 * (bruit - 0.5);
	bool tronc = abs(p.x) < 0.12 && p.y < 0.0;
	if (bord > 0.92 && !tronc) discard;
	vec3 feuille = mix(vec3(0.042, 0.060, 0.022), vec3(0.123, 0.142, 0.069), COLOR.b);
	ALBEDO = bord > 0.92 ? vec3(0.063, 0.039, 0.022) : feuille * (0.32 + bruit * 0.62 + UV.y * 0.57);
	ROUGHNESS = 1.0;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	FOG = air_du_pays(FOG, distance_pied);
}
