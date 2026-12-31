shader_type spatial;
render_mode diffuse_lambert, cull_disabled, shadows_disabled;
// Paille, gravier, noyaux, tessons… ce qui traîne dans les rues (src/monde/sol_menus.js). COLOR : couleurs rangées en racine.
#include "res://ambiance/ambiance.gdshaderinc"

void fragment() {
	ALBEDO = COLOR.rgb * COLOR.rgb * 3.0;
	ROUGHNESS = 1.0;
	SPECULAR = 0.1;
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
	AM_LUMIERE(NORMAL, 1.0)
}
