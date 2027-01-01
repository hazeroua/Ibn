shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
#define AM_NATIF
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://terre/paysage.gdshaderinc"

uniform sampler2D carte_bruit : filter_linear_mipmap, repeat_enable;
uniform float couche = 3.0;
uniform bool arcade = false;
varying vec3 monde;
varying vec3 local;
varying vec3 axe;
varying vec3 face;
varying vec3 ton;
varying flat vec2 decalage;

void vertex() {
	monde = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	local = VERTEX;
	axe = normalize(MODEL_MATRIX[0].xyz);
	face = NORMAL;
	// Les couleurs de Trousse sont en sRGB.
	ton = COLOR.rgb * (COLOR.rgb * (0.305306 * COLOR.rgb + 0.682171) + 0.012523);
	decalage = fract(MODEL_MATRIX[3].xz * vec2(0.1371, 0.3817) + MODEL_MATRIX[3].y * 0.19);
}

void fragment() {
	vec3 n = normalize(mat3(INV_VIEW_MATRIX) * NORMAL);
	vec3 u = abs(face.x) > abs(face.z) ? cross(axe, vec3(0.0, 1.0, 0.0)) : axe;
	if (abs(face.y) > 0.85) u = axe;
	vec3 v = normalize(cross(n, u));
	if (v.y < 0.0) v = -v;
	vec2 p = vec2(dot(monde, u), dot(monde, v));
	bool dessous = arcade && face.y < -0.01;
	if (dessous) {
		// Même déroulé de la naissance à la clef sur toute la voûte.
		u = cross(axe, vec3(0.0, 1.0, 0.0));
		v = normalize(cross(n, u));
		p = vec2(local.z, atan(max(local.y, 0.0), local.x) * 3.5);
	}
	vec2 dx = dFdx(p), dy = dFdy(p);
	float loin = length(VERTEX);
	vec2 q = p + decalage * 13.0;
	vec4 grand = texture(carte_bruit, q * vec2(0.046, 0.029));
	vec4 pluie = texture(carte_bruit, q * vec2(0.36, 0.019) + grand.rg * 0.05);
	Couche pierre = lire(q + 0.08 * (grand.rg - 0.5), couche, 2.85, dx, dy);
	vec3 blocs = photo(p + grand.rg * 1.4, 2.0, 10.7, dx, dy);
	float usure = smoothstep(0.35, 0.72, 0.54 * grand.g + 0.32 * pluie.r + 0.14 * pierre.jour);
	vec3 c = ton * mix(vec3(1.0), pierre.ton, mix(0.62, 0.29, usure));
	c *= mix(vec3(1.0), blocs, 0.15 + 0.40 * usure);
	c *= mix(vec3(0.79, 0.72, 0.64), vec3(1.16, 1.13, 1.08), grand.r);
	float filet = smoothstep(0.53, 0.86, pluie.g + 0.16 * (grand.r - 0.5));
	c *= 1.0 - 0.28 * filet * (1.0 - abs(n.y));

	// Joints décalés. Aux arches, les claveaux rayonnent autour du cintre.
	float rayon = length(local.xy);
	vec2 assise = p + 0.027 * (pluie.rg - 0.5);
	float rang = floor(assise.y / 0.37);
	vec2 motif = vec2(assise.x + fract(rang * 0.618) * 0.57, assise.y);
	vec2 pas = vec2(0.78 + 0.18 * fract(rang * 0.363), 0.37);
	if (arcade && abs(face.z) > 0.9 && rayon < 4.12) {
		motif = vec2(atan(max(local.y, 0.0), local.x) * 3.5, rayon - 3.5);
		pas = vec2(3.5 * PI / 23.0, 0.62);
	}
	vec2 bord = (fract(motif / pas + 0.5) - 0.5) * pas;
	float manque = smoothstep(0.47, 0.85, pluie.r * 0.50 + grand.r * 0.33 + (1.0 - pierre.jour) * 0.44);
	float largeur = 0.012 + manque * 0.065;
	float net = 1.0 - smoothstep(0.026, 0.19, max(length(dx), length(dy)));
	vec2 joints = 1.0 - smoothstep(vec2(0.0), vec2(largeur + 0.014), abs(bord));
	float joint = max(joints.x, joints.y) * net;
	c *= 1.0 - joint * (0.21 + 0.41 * manque);
	c = mix(c, vec3(0.223, 0.165, 0.109) * blocs, manque * (0.28 + 0.33 * joint));
	vec2 pente = pierre.pente * (0.95 - 0.42 * usure) - sign(bord) * joints * net * 0.32;
	n = normalize(n + u * pente.x + v * pente.y);
	ALBEDO = c;
	ROUGHNESS = clamp(pierre.rugosite + 0.18, 0.68, 1.0);
	SPECULAR = 0.21;
	AO = 0.72 + 0.28 * pierre.jour;
	NORMAL = mat3(VIEW_MATRIX) * n;
	// Ciel et rebond du sol, y compris sous les arches et sur les piles à l'ombre.
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
