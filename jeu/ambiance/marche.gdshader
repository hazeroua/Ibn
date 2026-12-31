shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_schlick_ggx;
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

// Une surface par échoppe, avec les photos communes à la ville.
// Codes 26 et 27 : toile rayée et kilim, dépliés sur toute leur longueur.
varying flat int genre;
varying vec3 teinte;

void vertex() {
	genre = int(COLOR.a * 255.0 + 0.5);
	teinte = mat_deplier(COLOR.rgb);
	v_lustre = genre >= 26 ? 0.48 : 0.0;
	v_reflet = genre == 17 ? 0.95 : 0.36;
}

float filet(float d, float largeur, float aa) {
	return 1.0 - smoothstep(largeur - aa, largeur + aa, abs(d));
}

vec3 teindre(vec2 uv, vec3 base, vec2 aa) {
	vec3 lin = vec3(0.69, 0.535, 0.335);
	if (genre == 26) {
		float d = abs(fract(uv.x) - 0.5);
		float clair = filet(d, 0.21, aa.x);
		float lisere = filet(d - 0.29, 0.026, aa.x);
		float ourlet = filet(uv.y - 0.97, 0.009, aa.y) + filet(uv.y - 0.03, 0.009, aa.y);
		return mix(base, lin, max(clair, 0.84 * lisere)) * (1.0 - 0.48 * ourlet);
	}
	// Trois médaillons à redents, frise de losanges en bordure, double lisière.
	vec2 p = abs(uv - 0.5);
	float bord = min(0.5 - p.x, 1.85 * (0.5 - p.y));
	float a = max(aa.x, aa.y * 1.85);
	float d = p.x + 0.61 * abs(fract(uv.y * 3.0) - 0.5);
	d += 0.011 * sin(p.x * 126.0) * sin(p.y * 237.0);
	float frise = abs(fract((uv.x + uv.y * 1.83) * 9.0) - 0.5) * 0.083 + abs(bord - 0.09);
	vec3 fond = mix(base, vec3(0.025, 0.058, 0.065), filet(d, 0.23, a));
	float or_ = max(filet(d - 0.23, 0.024, a), filet(d, 0.082, a));
	or_ = max(or_, max(filet(frise, 0.028, a), filet(abs(bord - 0.09) - 0.055, 0.009, a)));
	return mix(fond, lin, or_ * 0.82);
}

void fragment() {
	int mat = genre >= 26 ? 4 : genre;
	vec4 a = MAT_A[mat], b = MAT_B[mat], c = MAT_C[mat], photo, relief;
	vec2 metres = genre == 26 ? UV * vec2(0.86, 4.0) : (genre == 27 ? UV * vec2(1.1, 2.0) : UV);
	vec3 delta;
	float ombre;
	mat_lire_uv(metres * a.y, VERTEX, a, c, -VERTEX.z, photo, relief, delta, ombre);
	vec2 aa = clamp(fwidth(UV) * 0.52, vec2(0.0001), vec2(0.14));
	vec3 ton = genre >= 26 ? teindre(UV, teinte, aa) : teinte;
	ALBEDO = mat_teindre(ton, photo, a, ombre);
	NORMAL = normalize(NORMAL + delta * a.z);
	METALLIC = b.z;
	ROUGHNESS = mat_rugosite(relief, b, ombre);
	SPECULAR = 0.34;
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
