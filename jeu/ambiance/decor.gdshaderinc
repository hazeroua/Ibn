// Objets scannés et objets fabriqués, d'après src/monde/decors/matiere.js.
// CUSTOM0 : couche du scan (0 : matière du jeu, dans l'alpha de COLOR), poussière, suie, neige. UV : celles du scan, ou des mètres.
#include "res://ambiance/surface.gdshaderinc"
#ifndef DECOUPE
#include "res://ambiance/jonc.gdshaderinc"
#include "res://ambiance/kilim.gdshaderinc"
#endif
#include "res://ambiance/matieres.gdshaderinc"

uniform sampler2DArray obj_couleurs : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray obj_reliefs : filter_linear_mipmap_anisotropic, repeat_enable;

varying vec3 v_teinte;
varying vec4 v_p;
varying flat vec4 v_obj;
varying flat int v_mat;

void vertex() {
	v_obj = vec4(floor(CUSTOM0.x * 255.0 + 0.5), CUSTOM0.yzw);
	v_mat = clamp(int(COLOR.a * 255.0 + 0.5), 0, 25);
#ifndef DECOUPE
	if (v_obj.x < .5 && v_mat == 5 && UV.y <= -7.99) {
		float suspendu = clamp(-8.-UV.y,0.,1.);
		float vent_pli = am_vent.z*1.9 + MODEL_MATRIX[3].x + UV.x*4.;
		VERTEX.z += suspendu*(.011+.016*min(am_vent.w,2.))*sin(vent_pli);
		VERTEX.y += .008*suspendu*cos(vent_pli);
		UV.y += 8.;
	}
#endif
	v_teinte = mat_deplier(COLOR.rgb);
	v_p = vec4(VERTEX, NORMAL.y);
	v_reflet = MAT_C[v_mat].y;
	v_lustre = v_obj.x > 0.5 ? 0.0 : MAT_B[v_mat].w;
}

void fragment() {
	vec4 a = MAT_A[v_mat], b = MAT_B[v_mat], c = MAT_C[v_mat], couleur, relief;
	vec3 delta, teinte;
	float ombre = 1.0, metal = b.z, r;
	vec3 q = vec3(UV, v_obj.x - 1.0);
	if (v_obj.x > 0.5) {
		vec4 scan = texture(obj_couleurs, q), creux = texture(obj_reliefs, q);
#ifdef DECOUPE
		if (creux.a < 0.38) {
			discard;
		}
		metal = 0.0;
#else
		metal = creux.a;
#endif
		vec3 dp1 = dFdx(VERTEX), dp2 = dFdy(VERTEX);
		vec2 d1 = dFdx(UV), d2 = dFdy(UV);
		vec3 n = normalize(cross(dp1, dp2)), u = cross(dp2, n), v = cross(n, dp1);
		vec3 T = u * d1.x + v * d2.x, H = u * d1.y + v * d2.y;
		delta = (T * (creux.x * 2.0 - 1.0) - H * (creux.y * 2.0 - 1.0)) * inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20));
		teinte = v_teinte * scan.rgb;
		r = clamp(creux.z, 0.08, 1.0);
	} else {
		mat_lire_uv(UV * a.y, VERTEX, a, c, -VERTEX.z, couleur, relief, delta, ombre);
		teinte = mat_teindre(v_teinte, couleur, a, ombre);
		r = mat_rugosite(relief, b, ombre);
	}
	if (v_obj.y + v_obj.z > 0.0) {
		// Poussière et neige se posent sur ce qui regarde le ciel ; la suie noircit par taches.
		float t = texture(mat_reliefs, vec3(v_p.xz * 0.9 + v_p.y * 0.7, 13.0)).a;
		float t2 = texture(mat_reliefs, vec3(v_p.xy * 2.3 + v_p.z, 11.0)).a;
		float haut = smoothstep(-0.25, 0.85, v_p.w);
		float p = clamp(v_obj.y * (0.25 + 0.75 * haut) * (0.35 + 1.3 * t2), 0.0, 0.92);
		float s = clamp(v_obj.z * (0.3 + 1.5 * t), 0.0, 0.94);
		teinte = mix(teinte, vec3(0.255, 0.205, 0.15) * (0.75 + 0.5 * t2), p);
		teinte = mix(teinte, vec3(0.018, 0.0155, 0.013), s);
		float sale = max(p, s);
		r = mix(r, 0.94, sale * 0.9);
		metal *= 1.0 - sale;
	}
#ifndef DECOUPE
	if (v_obj.x < .5 && v_mat == 4 && UV.x >= 16. && UV.y >= 16.)
		teinte = jonc(UV,length(fwidth(UV)))*(.74+v_teinte.r);
	if (v_obj.x < .5 && v_mat == 4 && UV.x < -24.) {
		teinte = texture(kilim,vec3(UV*1.25,2.)).rgb;
		delta *= .18;
	}
#endif
	ALBEDO = teinte;
	METALLIC = metal;
	ROUGHNESS = r;
	SPECULAR = 0.5 * sqrt(c.y);
	NORMAL = normalize(NORMAL + delta * a.z);
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, r)
}
