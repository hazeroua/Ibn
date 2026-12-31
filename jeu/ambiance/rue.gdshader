shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
#include "res://ambiance/pavage.gdshaderinc"

void vertex() {
	vec2 avant = -INV_VIEW_MATRIX[2].xz;
	vec2 cible = CAMERA_POSITION_WORLD.xz + avant * (3.0 / max(length(avant), 1.0 / 1.4));
	float raccord;
	VERTEX = sommet_rue(VERTEX, cible, niveau, raccord);
	raccord_nappe = raccord;
	v_p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_reflet = 0.6;
	v_lustre = 0.0;
}
