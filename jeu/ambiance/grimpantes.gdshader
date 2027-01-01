shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
#include "res://ambiance/ambiance.gdshaderinc"
uniform sampler2D feuilles : source_color, filter_linear_mipmap_anisotropic, repeat_disable;

void vertex() {
	vec3 base = MODEL_MATRIX[3].xyz;
	float t = am_vent.z;
	float onde = dot(base.xz, am_vent.xy) * 0.055 - t * 1.15;
	float rafale = 0.55 + 0.45 * sin(onde) + 0.25 * sin(onde * 2.7 + base.x * 0.1);
	float fremir = sin(t * 5.2 + base.x * 1.7 + base.z * 2.3 + VERTEX.y * 2.0) * 0.22;
	float a = (rafale + fremir) * am_vent.w * COLOR.a;
	VERTEX += transpose(mat3(MODEL_MATRIX)) * vec3(am_vent.x * a, -0.18 * a * a, am_vent.y * a) / length(MODEL_MATRIX[1].xyz);
}

void fragment() {
	vec4 feuille = texture(feuilles, UV);
	ALBEDO = COLOR.rgb * feuille.rgb * 1.75;
	ALPHA = feuille.a;
	ALPHA_SCISSOR_THRESHOLD = 0.42;
	ROUGHNESS = 1.0;
	AM_LUMIERE(NORMAL, 1.0)
}

void light() {
	DIFFUSE_LIGHT += LIGHT_COLOR * ATTENUATION * max(dot(NORMAL, LIGHT), 0.0) / PI;
	if (LIGHT_IS_DIRECTIONAL) {
#ifndef AM_ANCIEN
		AM_REBOND
#endif
		float cj = max(dot(-VIEW, LIGHT), 0.0);
		DIFFUSE_LIGHT += LIGHT_COLOR * cj * cj * cj * 0.3 * (1.0 - am_feux) * (0.45 + 0.55 * (1.0 - abs(NORMAL.z))) * 0.55;
	}
}
