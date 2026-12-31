shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
// Les murs et ce qui y tient. COLOR : couleur rangée en racine ; alpha : matière, plus 128 pour un mur qui vieillit.
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"
#include "res://ambiance/rempart.gdshaderinc"

varying vec3 v_teinte;
varying vec3 v_p;
varying vec3 v_n;
varying flat int v_mat;
varying flat float v_mur;

void vertex() {
	int code = int(COLOR.a * 255.0 + 0.5);
	v_mur = code >= 128 ? 1.0 : 0.0;
	v_mat = min(code % 128, 25);
	v_teinte = mat_deplier(COLOR.rgb);
	v_p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz - vec3(0.0, 12.0, 0.0);
	v_n = NORMAL;
	v_reflet = MAT_C[v_mat].y;
	v_lustre = MAT_B[v_mat].w;
}

void fragment() {
	vec4 a = MAT_A[v_mat], b = MAT_B[v_mat], c = MAT_C[v_mat], couleur, relief;
	vec3 delta;
	float ombre, rude = 0.0, fond = -VERTEX.z;
	mat_lire(v_p, v_n, a, c, fond, couleur, relief, delta, ombre);
	vec3 teinte = mat_teindre(v_teinte, couleur, a, ombre);
	vieillir(teinte, v_p, v_n, v_mur, a, c, couleur, relief, fond, delta, rude);
	// Pisé de l'enceinte seulement. Conserver les portes, la frise et les maisons.
	vec2 dehors = abs(v_p.xz) - vec2(170.0, 150.0);
	if (v_mat == 23 && v_mur > 0.5 && max(dehors.x, dehors.y) > 2.0 && abs(v_n.y) < 0.6) {
		patine_rempart(v_p, v_n, dehors, relief, teinte, delta, rude);
	}
	float r = min(1.0, mat_rugosite(relief, b, ombre) + rude);
	// L'eau des bassins : tout vient du reflet
	bool eau = b.x < 0.001 && abs(b.y - 0.07) < 0.002 && v_n.y > 0.9;
	if (eau) {
		teinte = vec3(0.013, 0.021, 0.017);
		vec2 q = v_p.xz;
		float t = am_vent.z;
		delta = vec3(cos(q.x * 21.0 + q.y * 9.0 + t * 1.9) + 0.6 * cos(q.x * 43.0 - q.y * 31.0 - t * 2.7), 0.0, cos(q.y * 23.0 - q.x * 8.0 + t * 1.6) + 0.6 * cos(q.y * 39.0 + q.x * 27.0 + t * 3.1)) * 0.016;
		a.z = 1.0;
	}
	ALBEDO = teinte;
	METALLIC = b.z;
	ROUGHNESS = r;
	SPECULAR = 0.5 * sqrt(c.y);
	NORMAL = normalize(NORMAL + mat3(VIEW_MATRIX) * delta * a.z);
	position_nuage = v_p.xz;
	vec3 vue = normalize(CAMERA_POSITION_WORLD - v_p - vec3(0.0, 12.0, 0.0));
	vec3 n = normalize(mat3(INV_VIEW_MATRIX) * NORMAL);
	vec3 irr, rad;
	float ciel;
	am_eclairer(v_p + vec3(0.0, 12.0, 0.0), n, vue, r, irr, rad, ciel);
	IRRADIANCE = vec4(irr, 1.0);
	RADIANCE = vec4(rad, 1.0);
	FOG = am_voiler(v_p + vec3(0.0, 12.0, 0.0), CAMERA_POSITION_WORLD);
	if (eau) {
		// src/coeur/matieres.js, EAU. Le ciel visible dépend des murs autour du bassin.
		n = normalize(vec3(delta.x, 1.0, delta.z));
		vec3 d = reflect(-vue, n);
		float f = 0.025 + 0.975 * pow(1.0 - max(dot(vue, n), 0.0), 5.0);
		EMISSION = mix(am_terre * 0.35 * ciel, am_ciel * 0.75 * (0.25 + 0.75 * ciel), smoothstep(0.05, 0.45, d.y)) * f;
	}
}
