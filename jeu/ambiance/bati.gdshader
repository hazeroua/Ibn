shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
// Les murs et ce qui y tient. COLOR : couleur rangée en racine ; alpha : matière, plus 128 pour un mur qui vieillit.
#define AM_MACONNERIE
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"
#include "res://ambiance/rempart.gdshaderinc"

// Valeurs consultables par les outils historiques. Le rendu lit am_cle comme tous les objets.
uniform float poussiere_souk = 0.0;
uniform bool rais_simples = false;
#include "res://ambiance/artisanat.gdshaderinc"
#include "res://ambiance/kilim.gdshaderinc"
varying vec4 v_tissu;
varying flat float v_dessin;
varying vec3 v_teinte;
varying vec3 v_p;
varying vec3 v_n;
varying flat int v_mat;
varying flat float v_mur;
#include "res://ambiance/eau_cuve.gdshaderinc"
varying flat float v_cuve;

void vertex() {
	int code = int(COLOR.a * 255.0 + 0.5);
	v_mur = code >= 128 ? 1.0 : 0.0;
	v_mat = min(code % 128, 25);
	v_cuve = code%128==26 ? 1. : 0.;
	v_teinte = mat_deplier(COLOR.rgb);
	v_p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz - vec3(0.0, 12.0, 0.0);
	v_n = NORMAL;
	v_tissu = vec4(0.);
	v_dessin = -1.;
	if (float(code) >= 32. && float(code) < 128.) {
		v_tissu = metier(COLOR.rgb,float(code),vec2(1.));
		v_dessin = floor(round(COLOR.b*255.)/64.);
		v_mat = 5;
	}
	v_reflet = MAT_C[v_mat].y;
	v_lustre = MAT_B[v_mat].w;
}

void fragment() {
	vec2 fil_x = dFdx(v_tissu.xy), fil_y = dFdy(v_tissu.xy);
	float pas_surface = length(fwidth(v_p));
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
	if (v_mat == 4) {
		teinte = mix(v_teinte,teinte,.17);
		delta *= .11;
	}
	if (v_mur > .5 && fond < 5. && (v_mat<=3 || v_mat==23))
		grain_enduit(v_p,v_n,relief,pas_surface,teinte,delta);
	if (v_mur < .5) fibres_objet(v_mat,v_p,v_n,fond,pas_surface,teinte,delta);
	if (v_dessin >= 0.) {
		teinte = tisser(v_tissu,v_dessin,fil_x,fil_y);
		delta *= .16;
		r = .91;
	}
	ALBEDO = teinte;
	METALLIC = b.z;
	ROUGHNESS = r;
	SPECULAR = 0.5 * sqrt(c.y);
	NORMAL = normalize(NORMAL + mat3(VIEW_MATRIX) * delta * a.z);
	position_nuage = v_p.xz;
	vec3 vue = normalize(CAMERA_POSITION_WORLD - v_p - vec3(0.0, 12.0, 0.0));
	vec3 n = normalize(mat3(INV_VIEW_MATRIX) * NORMAL);
	if (v_cuve>.5) {
		vec3 onde_cuve, fond_cuve, reflet_cuve;
		eau_de_puisage(v_p.xz,fond,vue,1.,onde_cuve,fond_cuve,reflet_cuve);
		n = onde_cuve;
		NORMAL = mat3(VIEW_MATRIX)*n;
		r = .19;
		ROUGHNESS = r;
		METALLIC = 0.;
		SPECULAR = .23;
		ALBEDO = fond_cuve;
		EMISSION = reflet_cuve;
	}
	vec3 irr, rad;
	float ciel;
	am_eclairer(v_p + vec3(0.0, 12.0, 0.0), n, vue, r, irr, rad, ciel);
	AM_CIEL_DIRECT(ciel, irr, n)
	IRRADIANCE = vec4(irr, 1.0);
	RADIANCE = vec4(rad, 1.0);
	FOG = am_voiler((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz, CAMERA_POSITION_WORLD);
}
