shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, depth_draw_never;
// Voile mince des traces : l'alpha de sommet dit l'épaisseur, une photo de grain ronge le bord. CUSTOM0.x : matière.
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

varying vec3 v_teinte;
varying flat int v_mat;

void vertex() {
	v_mat = clamp(int(CUSTOM0.x * 255.0 + 0.5), 0, 25);
	v_teinte = mat_deplier(COLOR.rgb);
	v_reflet = MAT_C[v_mat].y;
	v_lustre = 0.0;
	// Un cheveu au-dessus de ce qu'elle salit
	VERTEX += NORMAL * 0.006;
}

void fragment() {
	vec4 a = MAT_A[v_mat], c = MAT_C[v_mat], couleur, relief;
	vec3 delta;
	float ombre;
	vec2 metres = UV * a.y;
	float grain = texture(mat_reliefs, vec3(metres * 0.9, 13.0)).a * 0.6 + texture(mat_reliefs, vec3(metres * 3.7, 11.0)).a * 0.4;
	float voile = smoothstep(0.30, 0.72, COLOR.a * 0.95 + (grain - 0.5) * 1.1 * min(1.0, COLOR.a * 5.0)) * 0.94;
	if (voile < 0.004) discard;
	mat_lire_uv(metres, VERTEX, a, c, -VERTEX.z, couleur, relief, delta, ombre);
	float r = mat_rugosite(relief, MAT_B[v_mat], ombre);
	ALBEDO = mat_teindre(v_teinte, couleur, a, ombre);
	ALPHA = voile;
	ROUGHNESS = r;
	SPECULAR = 0.5 * sqrt(c.y);
	NORMAL = normalize(NORMAL + delta * a.z);
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, r)
}
