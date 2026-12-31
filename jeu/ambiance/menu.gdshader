shader_type spatial;
render_mode diffuse_lambert, specular_disabled, cull_disabled, world_vertex_coords;
// Même sol sous les deux faces des brins, jusque dans les joints.
#define DEBRIS
uniform float sol_tunis;
uniform float fin_debris = 15.0;
varying vec3 teinte_menu;
varying float dessus;
#include "res://ambiance/pavage.gdshaderinc"

void vertex() {
	vec3 centre = MODEL_MATRIX[3].xyz;
	float taille = 1.0 - smoothstep(fin_debris * 0.72, fin_debris, distance(centre.xz, CAMERA_POSITION_WORLD.xz));
	vec3 ecart = (VERTEX - centre) * taille;
	// Remplacer le plan tangent de l'ancien semis par la nappe actuelle.
	// Retrouver la hauteur propre au brin avant de l'enfoncer de quelques mm.
	float h = dot(ecart, normalize(MODEL_MATRIX[1].xyz));
	vec2 p = centre.xz + ecart.xz;
	dessus = h - mix(0.002, 0.006, smoothstep(0.004, 0.014, h));
	v_p = vec3(p.x, sol_tunis + hauteur_rue(p), p.y);
	VERTEX = v_p + vec3(0.0, dessus, 0.0);
	// COLOR = racine(nuance / 3) du sommet × racine(teinte) de l'instance.
	// Les deux facteurs sont linéaires. Décoder avant l'interpolation.
	teinte_menu = mat_deplier(COLOR.rgb);
	raccord_nappe = 0.0;
	v_reflet = 0.0;
	v_lustre = 0.0;
}
