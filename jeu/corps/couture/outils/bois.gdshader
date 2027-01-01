shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
#include "res://ambiance/surface.gdshaderinc"

// Le banc de reportage reçoit le même éclairage indirect que les étals.
varying vec3 banc_local;
void vertex() {
	banc_local = VERTEX;
	v_reflet = 0.18;
	v_lustre = 0.0;
}

void fragment() {
	float banc_fil = banc_local.z * 156.0 + banc_local.y * 286.0 + 1.8 * sin(7.5 * banc_local.x + 57.0 * banc_local.z);
	float banc_grain = 0.97 + 0.08 * sin(banc_fil) + 0.05 * sin(banc_fil * 3.18);
	ALBEDO = vec3(0.242, 0.109, 0.053) * banc_grain;
	ROUGHNESS = 0.89;
	SPECULAR = 0.19;
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
