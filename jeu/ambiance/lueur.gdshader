shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// Fenêtres et lanternes. UV.x : heure du coucher du foyer (0 : lanterne de rue, qui s'allume à la tombée du jour).
#include "res://ambiance/ambiance.gdshaderinc"

varying vec3 v_teinte;
varying float verre_jour;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float h = am_moment, part;
	if (UV.x > 0.0) {
		h = h < 12.0 ? h + 24.0 : h;
		part = max(0.03, max(1.0 - smoothstep(0.0, 0.03, h - 19.5 - UV.x * 6.0), smoothstep(0.0, 0.03, h - 28.0 - UV.x * 2.0)));
	} else {
		float q = fract(sin(dot(floor(w.xz / 4.0 + 0.5), vec2(12.9898, 78.233))) * 43758.5);
		part = h > 12.0 ? smoothstep(0.0, 0.02, h - 17.5 - q * 1.3) : 1.0 - smoothstep(0.0, 0.02, h - 4.8 - q * 1.1);
	}
	verre_jour = UV.x < -0.5 ? 1.0 - part : 0.0;
	v_teinte = COLOR.rgb * COLOR.rgb * 3.0 * part * (0.02 + 1.6 * am_feux);
}

void fragment() {
	ALBEDO = v_teinte;
	if (verre_jour > 0.0) {
		// Verre ambré opaque. Reflet du ciel à incidence rasante, sans copie écran.
		vec3 n_verre = normalize(mat3(INV_VIEW_MATRIX) * NORMAL);
		vec3 vue_verre = mat3(INV_VIEW_MATRIX) * VIEW;
		float jour_verre = 0.32 + 0.68 * max(dot(n_verre, am_soleil), 0.0);
		float bord_verre = pow(1.0 - clamp(abs(dot(n_verre, vue_verre)), 0.0, 1.0), 4.0);
		vec3 reflet_verre = mix(am_terre, am_ciel, 0.5 + 0.5 * reflect(-vue_verre,n_verre).y);
		ALBEDO += verre_jour * (vec3(0.61,0.36,0.15) * jour_verre + reflet_verre * (0.08 + 0.26 * bord_verre));
	}
	FOG = am_voiler((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz, CAMERA_POSITION_WORLD);
}
