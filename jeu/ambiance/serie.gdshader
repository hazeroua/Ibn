shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
// Jarres, portes, paniers… : une forme, mille objets. CUSTOM0 : couleur propre et matière ; UV : part de chaque teinte.
// COLOR et INSTANCE_CUSTOM : les deux teintes de l'objet et leur matière.
#include "res://ambiance/surface.gdshaderinc"

varying vec3 v_teinte;
varying vec3 v_p;
varying vec3 v_n;
varying mat3 v_axes;
varying flat int v_mat;

void vertex() {
	float m = CUSTOM0.a;
	v_mat = clamp(int((m > 30.5 ? INSTANCE_CUSTOM.a : m > 29.5 ? COLOR.a : m) + 0.5), 0, 25);
	v_teinte = max(CUSTOM0.rgb + UV.x * COLOR.rgb + UV.y * INSTANCE_CUSTOM.rgb, vec3(0.0));
	v_p = VERTEX * length(MODEL_MATRIX[0].xyz) + fract(MODEL_MATRIX[3].xyz * 1.37) * 3.0;
	v_n = NORMAL;
	v_axes = mat3(VIEW_MATRIX) * mat3(MODEL_MATRIX) / max(length(MODEL_MATRIX[0].xyz), 1e-4);
	v_reflet = MAT_C[v_mat].y;
	v_lustre = MAT_B[v_mat].w;
}

void fragment() {
	vec4 a = MAT_A[v_mat], b = MAT_B[v_mat], c = MAT_C[v_mat], couleur, relief;
	vec3 delta;
	float ombre, rude = 0.0, fond = -VERTEX.z;
	mat_lire(v_p, v_n, a, c, fond, couleur, relief, delta, ombre);
	vec3 teinte = mat_teindre(v_teinte, couleur, a, ombre);
	vieillir(teinte, v_p, v_n, 0.0, a, c, couleur, relief, fond, delta, rude);
	float r = min(1.0, mat_rugosite(relief, b, ombre) + rude);
	ALBEDO = teinte;
	METALLIC = b.z;
	ROUGHNESS = r;
	SPECULAR = 0.5 * sqrt(c.y);
	NORMAL = normalize(NORMAL + v_axes * delta * a.z);
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, r)
}
