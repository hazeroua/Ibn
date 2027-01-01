shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
// Jarres, portes, paniers… : une forme, mille objets. CUSTOM0 : couleur propre et matière ; UV : part de chaque teinte.
// COLOR et INSTANCE_CUSTOM : les deux teintes de l'objet et leur matière.
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

#include "res://ambiance/artisanat.gdshaderinc"
#include "res://ambiance/kilim.gdshaderinc"
varying vec4 v_tissu;
varying flat float v_dessin;
varying flat float v_argile;
varying vec3 v_teinte;
varying vec3 v_p;
varying vec3 v_n;
varying mat3 v_axes;
varying flat int v_mat;
#include "res://principal/projection.gdshaderinc"
uniform bool serie_loin = false;
varying flat float v_presence;

void vertex() {
	// Une seule hauteur pour un pied et son relais, même à la lisière d'un lot.
	bool serie_batie = INSTANCE_CUSTOM.a >= 64.;
	vec3 serie_pied = MODEL_MATRIX[3].xyz;
	if (serie_batie) serie_pied.y -= fract(COLOR.a)*16.;
	float d = distance(serie_pied, MAIN_CAM_INV_VIEW_MATRIX[3].xyz);
	float serie_h = fract(INSTANCE_CUSTOM.a)*16.;
	float serie_relais = min(18.,serie_h*30.)*vue_detail(MODEL_MATRIX[3].xz);
	float serie_part = smoothstep(.80*serie_relais, max(.0001,serie_relais), d);
	v_presence = serie_loin ? serie_part*(serie_batie ? 1. : vue_presence(serie_h,d)) : 1.-serie_part;
	// La projection du soleil est orthogonale. L'ombre s'éteint avant 15 m.
	if (PROJECTION_MATRIX[3].w>.5) v_presence *= 1.-smoothstep(12.,15.,d);
	if (v_presence == 0.0) VERTEX = vec3(0.0);
	float m = CUSTOM0.a;
	v_mat = clamp(int((m > 30.5 ? mod(INSTANCE_CUSTOM.a,64.) : m > 29.5 ? COLOR.a : m) + 0.5), 0, 25);
	v_teinte = max(CUSTOM0.rgb + UV.x * COLOR.rgb + UV.y * INSTANCE_CUSTOM.rgb, vec3(0.0));
	v_p = VERTEX * length(MODEL_MATRIX[0].xyz) + fract(MODEL_MATRIX[3].xyz * 1.37) * 3.0;
	v_n = NORMAL;
	v_axes = mat3(VIEW_MATRIX) * mat3(MODEL_MATRIX) / max(length(MODEL_MATRIX[0].xyz), 1e-4);
	v_tissu = vec4(0.);
	v_dessin = -1.;
	if (m >= 32. && m < 128.) {
		v_tissu = metier(CUSTOM0.rgb,m,vec2(length(MODEL_MATRIX[0].xyz),length(MODEL_MATRIX[2].xyz)));
		v_dessin = floor(round(CUSTOM0.b*255.)/64.);
		v_mat = 5;
	}
	v_argile = abs(m-27.) < .1 ? 1. : 0.;
	if (v_argile > .5) v_mat = 1;
	v_reflet = MAT_C[v_mat].y;
	v_lustre = MAT_B[v_mat].w;
	if (v_argile > .5) {
		v_reflet = .046;
		v_lustre = 0.;
	}
}

void fragment() {
	vec2 fil_x = dFdx(v_tissu.xy), fil_y = dFdy(v_tissu.xy);
	float pas_surface = length(fwidth(v_p));
	if (v_presence < 1.0) {
		float seuil = fract(52.9829189 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711056, 0.00583715))));
		// Motifs complémentaires. Pendant la relève chaque pixel a un propriétaire.
		if ((serie_loin ? seuil : 1.-seuil) >= v_presence) discard;
	}
	if (serie_loin && v_dessin<0.) {
		ALBEDO = v_teinte * (v_argile>.5 ? vec3(.79,.69,.62) : vec3(.94));
		ROUGHNESS = .91;
		SPECULAR = .15;
	} else {
		vec4 a = MAT_A[v_mat], b = MAT_B[v_mat], c = MAT_C[v_mat], couleur, relief;
		vec3 delta;
		float ombre, rude = 0.0, fond = -VERTEX.z;
		mat_lire(v_p, v_n, a, c, fond, couleur, relief, delta, ombre);
		vec3 teinte = mat_teindre(v_teinte, couleur, a, ombre);
		vieillir(teinte, v_p, v_n, 0.0, a, c, couleur, relief, fond, delta, rude);
		float r = min(1.0, mat_rugosite(relief, b, ombre) + rude);
		if (v_mat == 4) {
			teinte = mix(v_teinte,teinte,.17);
			delta *= .11;
		}
		fibres_objet(v_mat,v_p,v_n,fond,pas_surface,teinte,delta);
		if (v_argile > .5) {
			// Argile poreuse. Retenir la clarté sous la panse et la lèvre.
			float dessous = smoothstep(-.76,.49,v_n.y);
			teinte *= mix(.53,.87,dessous)*vec3(1.,.87,.78);
			r = max(r,.84);
		}
		if (v_dessin >= 0.) {
			teinte = tisser(v_tissu,v_dessin,fil_x,fil_y);
			delta *= .16;
			r = .91;
		}
		ALBEDO = teinte;
		METALLIC = b.z;
		ROUGHNESS = r;
		SPECULAR = 0.5 * sqrt(v_reflet);
		NORMAL = normalize(NORMAL + v_axes * delta * a.z);
	}
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
