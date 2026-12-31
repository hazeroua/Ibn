shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// Fenêtres et lanternes. UV.x : heure du coucher du foyer (0 : lanterne de rue, qui s'allume à la tombée du jour).
#include "res://ambiance/ambiance.gdshaderinc"

varying vec3 v_teinte;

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
	v_teinte = COLOR.rgb * COLOR.rgb * 3.0 * part * (0.02 + 1.6 * am_feux);
}

void fragment() {
	ALBEDO = v_teinte;
	FOG = am_voiler((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz, CAMERA_POSITION_WORLD);
}
