shader_type spatial;
render_mode diffuse_lambert, specular_disabled, cull_disabled;
// Paille, gravier, noyaux, tessons… ce qui traîne dans les rues (src/monde/sol_menus.js). COLOR : couleurs rangées en racine.
#include "res://ambiance/ambiance.gdshaderinc"

// sol_menus.js : la poignée entière se résorbe entre 17 et 22 m.
void vertex() {
	VERTEX *= 1.0 - smoothstep(17.0, 22.0, distance(MODEL_MATRIX[3].xz, CAMERA_POSITION_WORLD.xz));
}

void fragment() {
	ALBEDO = COLOR.rgb * COLOR.rgb * 3.0;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	// Les deux faces d'un brin gardent la normale du dessus.
	AM_LUMIERE(NORMAL, 1.0)
}
