shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_disabled;
// Toiles tendues, linge, auvents : le vent les porte, le soleil les traverse. UV.x : liberté du morceau au vent.
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

const int TOILE = 25;
varying vec3 v_teinte;
varying vec3 v_p;
varying vec3 v_n;
varying float v_trame;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_teinte = mat_deplier(COLOR.rgb);
	v_p = w;
	v_n = NORMAL;
	float t = am_vent.z;
	float o = sin(t * 2.1 + w.x * 0.9 + w.z * 1.3) + 0.5 * sin(t * 4.7 + w.x * 2.1 - w.y * 1.7);
	float f = 0.35 + 0.65 * min(am_vent.w, 3.2);
	float p = 0.22 * clamp(am_vent.w - 0.8, 0.0, 2.0) * (0.7 + 0.3 * o);
	// Les bannières codent la distance à la hampe par -1-u.
	if (UV.x < -0.5) {
		float libre = clamp(-1.0 - UV.x,0.0,1.0);
		float souffle = smoothstep(0.06,1.65,am_vent.w);
		float onde = libre * 8.3 - t * (2.1 + souffle) + w.z * 1.7 + w.y * 1.6;
		float poids = libre * libre * (1.0 - souffle);
		VERTEX.z += libre * (0.03 + 0.15 * souffle) * (sin(onde) + .26*sin(2.4*onde+w.y));
		VERTEX.y += libre * .055 * souffle * sin(onde-.86) - .56 * poids;
		VERTEX.x -= .24 * poids + .07 * libre * souffle * (1.0 - cos(onde));
		NORMAL.x += NORMAL.z * libre * (.14 + .55 * souffle) * cos(onde);
		NORMAL = normalize(NORMAL);
	} else VERTEX += UV.x * (f * vec3(0.16 * o, 0.07 * sin(t * 3.1 + w.z * 1.9 + w.x), 0.13 * sin(t * 2.6 + w.x * 1.1 + w.y)) + vec3(am_vent.x * p, 0.25 * p, am_vent.y * p));
}

void fragment() {
	vec4 a = MAT_A[TOILE], c = MAT_C[TOILE], couleur, relief;
	vec3 delta;
	float ombre;
	mat_lire(v_p, v_n, a, c, -VERTEX.z, couleur, relief, delta, ombre);
	vec3 n = abs(v_n);
	vec2 plan = n.x > n.y && n.x > n.z ? v_p.zy : n.y > n.z ? v_p.xz : v_p.xy;
	float plis = textureLod(mat_reliefs, vec3(plan * vec2(0.42, 0.06), 13.0), 4.6).a;
	v_trame = clamp(0.5 + (plis - 0.5) * 3.0 + 0.5 * couleur.g, 0.45, 1.5);
	ALBEDO = mat_teindre(v_teinte, couleur, a, 1.0);
	// Trame seulement tant que deux fils couvrent plus d'un pixel.
	float fil_visible = 1.0 - smoothstep(.0008,.003,length(fwidth(plan)));
	ALBEDO *= 1.0 + .07 * fil_visible * sin(plan.x*1710.0)*sin(plan.y*1430.0);
	ROUGHNESS = mat_rugosite(relief, MAT_B[TOILE], 1.0);
	SPECULAR = 0.5 * sqrt(c.y);
	NORMAL = normalize(NORMAL + mat3(VIEW_MATRIX) * delta * a.z * 0.56);
	vec3 am_p = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 am_n = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
	vec3 irr, rad;
	float ciel;
	am_eclairer(am_p, am_n, normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz), ROUGHNESS, irr, rad, ciel);
	// Le ciel filtre encore à l'ombre : dessous, jamais un trou noir ni un gris uni.
	irr += am_ciel * (1.3 * sqrt(ciel) * v_trame * clamp(0.5 - 0.9 * am_n.y, 0.0, 1.0) / PI);
	IRRADIANCE = vec4(irr, 1.0);
	RADIANCE = vec4(rad, 1.0);
	FOG = am_voiler(am_p, CAMERA_POSITION_WORLD);
}

/** Le soleil traverse la toile : sa couleur se resserre, les plis se lisent par en dessous. */
void light() {
	float nl = dot(NORMAL, LIGHT);
	if (LIGHT_IS_DIRECTIONAL) {
#ifdef AM_ANCIEN
		DIFFUSE_LIGHT += am_retour(v_p.xz, nl, ATTENUATION) * v_trame;
#else
		AM_REBOND
#endif
	}
	vec3 serre = ALBEDO / max(max(ALBEDO.r, max(ALBEDO.g, ALBEDO.b)), 0.02);
	DIFFUSE_LIGHT += LIGHT_COLOR * ATTENUATION / PI * (vec3(max(nl, 0.0)) + mix(vec3(1.0), serre, 0.6) * (max(-nl, 0.0) * v_trame * 0.34));
}
