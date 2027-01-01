shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_disabled;
// Toiles tendues, linge, auvents : le vent les porte, le soleil les traverse. UV.x : liberté du morceau au vent.
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

const int TOILE = 25;
#include "res://ambiance/kilim.gdshaderinc"
varying vec4 v_tissu;
varying flat float v_dessin;
varying vec3 v_teinte;
varying vec3 v_p;
varying vec3 v_n;
varying float v_trame;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_teinte = mat_deplier(COLOR.rgb);
	v_tissu = vec4(0.);
	v_dessin = -1.;
	if (UV.y >= 32. && UV.y < 128.) {
		v_tissu = metier(COLOR.rgb,UV.y,vec2(1.));
		v_dessin = floor(round(COLOR.b*255.)/64.);
	}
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
		float onde = libre * 9.6 - t * (2.15 + souffle) + w.y * 1.6;
		float poids = libre * libre * (1.0 - souffle);
		float amplitude_pli = .052 + .235*souffle;
		float forme_pli = sin(onde) + .22*sin(2.*onde+w.y);
		float pente_pli = cos(onde) + .44*cos(2.*onde+w.y);
		VERTEX.z += libre * amplitude_pli * forme_pli;
		VERTEX.y += libre * .055 * souffle * sin(onde-.86) - .56 * poids;
		VERTEX.x -= .24 * poids + .07 * libre * souffle * (1.0 - cos(onde));
		// Appliquer au plan tangent la même onde qu'au sommet, y compris
		// le raccourcissement du tissu et le poids du bord quand le vent tombe.
		float lx = 1.-.24*libre*(1.-souffle)-.035*souffle*(1.-cos(onde)+9.6*libre*sin(onde));
		float ly = -.112*libre*souffle*sin(onde);
		float hx = .0275*souffle*(sin(onde-.86)+9.6*libre*cos(onde-.86))-.56*libre*(1.-souffle);
		float hy = 1.+.088*libre*souffle*cos(onde-.86);
		float zx = .5*amplitude_pli*(forme_pli+9.6*libre*pente_pli);
		float zy = amplitude_pli*libre*(1.6*pente_pli+.22*cos(2.*onde+w.y));
		vec2 peau = NORMAL.xy - NORMAL.z*vec2(zx,zy);
		NORMAL = normalize(vec3(hy*peau.x-hx*peau.y,lx*peau.y-ly*peau.x,(lx*hy-ly*hx)*NORMAL.z));
	} else VERTEX += UV.x * (f * vec3(0.16 * o, 0.07 * sin(t * 3.1 + w.z * 1.9 + w.x), 0.13 * sin(t * 2.6 + w.x * 1.1 + w.y)) + vec3(am_vent.x * p, 0.25 * p, am_vent.y * p));
	v_n = NORMAL;
}

void fragment() {
	vec2 fil_x = dFdx(v_tissu.xy), fil_y = dFdy(v_tissu.xy);
	vec4 a = MAT_A[TOILE], c = MAT_C[TOILE], couleur, relief;
	vec3 delta;
	float ombre;
	mat_lire(v_p, v_n, a, c, -VERTEX.z, couleur, relief, delta, ombre);
	vec3 n = abs(v_n);
	vec2 plan = n.x > n.y && n.x > n.z ? v_p.zy : n.y > n.z ? v_p.xz : v_p.xy;
	float plis = textureLod(mat_reliefs, vec3(plan * vec2(0.42, 0.06), 13.0), 4.6).a;
	v_trame = clamp(0.5 + (plis - 0.5) * 3.0 + 0.5 * couleur.g, 0.45, 1.5);
	ALBEDO = mat_teindre(v_teinte, couleur, a, 1.0);
	// La teinture sombre conserve sa dominante sur le revers.
	ALBEDO = max(ALBEDO, .38*v_teinte + vec3(.009,.008,.007));
	// Trame seulement tant que deux fils couvrent plus d'un pixel.
	float fil_visible = 1.0 - smoothstep(.0008,.003,length(fwidth(plan)));
	ALBEDO *= 1.0 + .07 * fil_visible * sin(plan.x*1710.0)*sin(plan.y*1430.0);
	if (v_dessin >= 0.) {
		ALBEDO = tisser(v_tissu,v_dessin,fil_x,fil_y);
		delta *= .16;
		v_trame *= .32;
	}
	ROUGHNESS = mat_rugosite(relief, MAT_B[TOILE], 1.0);
	SPECULAR = 0.5 * sqrt(c.y);
	NORMAL = normalize(NORMAL + mat3(VIEW_MATRIX) * delta * a.z * 0.56);
	vec3 am_p = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 am_n = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
	vec3 irr, rad;
	float ciel;
	am_eclairer(am_p, am_n, normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz), ROUGHNESS, irr, rad, ciel);
	// Le ciel filtre encore à l'ombre : dessous, jamais un trou noir ni un gris uni.
	irr += am_ciel * (1.3 * sqrt(max(.12,ciel)) * v_trame * clamp(0.5 - 0.9 * am_n.y, 0.0, 1.0) / PI);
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
