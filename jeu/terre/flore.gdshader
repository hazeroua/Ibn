shader_type spatial;
#define AM_CREUX
render_mode skip_vertex_transform, cull_disabled, diffuse_burley, specular_schlick_ggx;
#define AM_NATIF
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://terre/poussiere.gdshaderinc"
// Tout ce qui pousse et toutes les pierres scannées. Une seule matière par niveau de détail ;
// le passage d'un niveau à l'autre se fait plante par plante, en trame, jamais d'un coup.

uniform sampler2DArray couleurs : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2DArray reliefs : filter_linear_mipmap, repeat_disable;
#include "res://terre/semis.gdshaderinc"
uniform vec3 oeil;
uniform vec4 cible;
// Apparition (début, fin) puis disparition (début, fin), en mètres.
uniform vec4 portee = vec4(-2.0, -1.0, 1000.0, 1010.0);
uniform float vent = 0.5;

varying flat vec3 v_quoi;
varying flat vec2 v_fondu;
varying vec3 v_normale;
varying float v_jour;
varying float v_haut;

float trame(vec2 p) {
	return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715))));
}

void vertex() {
	vec3 pied = MODEL_MATRIX[3].xyz;
	float loin = distance(pied.xz, oeil.xz);
	v_fondu = semis_fondus(portee,vec3(MODEL_MATRIX[0].y,MODEL_MATRIX[1].y,MODEL_MATRIX[2].y),pied,loin);
	float code = floor(COLOR.r * 255.0 + 0.5);
	float genre = floor(code / 16.0);
	v_quoi = vec3(code - genre * 16.0, genre, COLOR.a);
	v_jour = COLOR.b;
	v_haut = VERTEX.y;
	vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	// Seule une partie des rosettes a fleuri. Même choix aux deux niveaux de détail.
	if (genre >= 5.0 && fract(dot(pied.xz, vec2(0.319, 0.783))) > 0.38) {
		p = pied;
	} else if (COLOR.g > 0.0) {
		// De longues rafales traversent le pays ; chaque feuille frémit pour son compte.
		float brin = fract(COLOR.a * 7.13 + pied.x * 0.37);
		float onde = dot(pied.xz, vec2(0.8, 0.6)) * 0.055 - TIME * 1.1;
		float a = (0.4 + 0.4 * sin(onde) + 0.2 * sin(onde * 2.7 + pied.x * 0.1) + 0.22 * sin(TIME * (4.0 + brin * 2.4) + brin * 40.0)) * vent * COLOR.g;
		p += vec3(0.8 * a, -0.15 * a * a, 0.6 * a);
	}
	v_normale = normalize((VIEW_MATRIX * vec4(MODEL_NORMAL_MATRIX * NORMAL, 0.0)).xyz);
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
	NORMAL = v_normale;
	if (v_fondu.x <= 0.0 || v_fondu.y >= 1.0) {
		VERTEX = vec3(0.0);
	}
}

void fragment() {
	float t = trame(FRAGCOORD.xy);
	if (t >= v_fondu.x && v_fondu.x < 1.0 || t < v_fondu.y) {
		discard;
	}
	// Même trame à travers toutes les couches de feuilles. Le bois reste plein.
	if (v_quoi.y > 0.5 && -VERTEX.z < 16.0 && cible.w > 0.5) {
		vec3 axe = cible.xyz - oeil;
		float longueur = length(axe);
		vec3 p = mat3(INV_VIEW_MATRIX) * VERTEX;
		vec3 direction = axe / max(longueur, 0.001);
		float profondeur = dot(p, direction);
		float ecart = length(p - direction * profondeur);
		float rayon = 0.55 + 0.14 * max(profondeur, 0.0);
		float voile = 1.0 - smoothstep(rayon, rayon + 0.8, ecart);
		voile *= 1.0 - smoothstep(longueur - 0.45, longueur, profondeur);
		if (longueur > 0.1 && profondeur > 0.0 && t < 0.94 * voile) {
			discard;
		}
	}
	vec3 couleur;
	vec3 r = vec3(0.5, 0.5, 0.8);
	float creux = 1.0;
	float feuille = step(0.5, v_quoi.y);
	float nuance = v_quoi.z - 0.5;
	if (v_quoi.y == 5.0) {
		couleur = vec3(0.91, 0.81, 0.63) * (0.89 + 0.21 * nuance);
	} else if (v_quoi.y > 3.5) {
		couleur = mix(vec3(0.052, 0.075, 0.026), vec3(0.21, 0.27, 0.11), UV.y);
	} else if (v_quoi.y > 2.5) {
		// Roseaux : du vert au pied vers la paille en haut.
		couleur = mix(vec3(0.115, 0.20, 0.045), vec3(0.42, 0.34, 0.14), smoothstep(0.25, 1.0, UV.y + nuance * 0.5)) * (1.0 + nuance * 0.5);
	} else {
		vec3 uv = vec3(UV, v_quoi.x);
		vec4 c = texture(couleurs, uv);
		r = texture(reliefs, uv).rgb;
		couleur = c.rgb;
		if (feuille > 0.5) {
			// La transparence moyenne baisse au loin : on la relève, sinon les arbres se déplument.
			vec2 dx = dFdx(UV) * 1024.0;
			vec2 dy = dFdy(UV) * 1024.0;
			float cran = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
			// Les fines feuilles d'olivier et de pistachier se perdent dès les premiers mipmaps.
			bool menu = v_quoi.x == 4.0 || v_quoi.x == 5.0;
			if (c.a * (1.0 + cran * (menu ? 0.19 : 0.12)) < (menu ? 0.36 : 0.45)) {
				discard;
			}
			couleur *= (1.0 + nuance * 0.35) * mix(vec3(1.0), vec3(1.22, 1.1, 0.72), clamp(nuance, 0.0, 0.5));
		} else {
			creux = c.a;
			if (v_quoi.x == 13.0 || v_quoi.x == 14.0) {
				// Les scans sombres gardent leur grain. Terre au pied, poussière
				// sur les faces tournées vers le ciel, comme dans flore_matiere.js.
				float dessus = max(0.0, (mat3(INV_VIEW_MATRIX) * normalize(v_normale)).y);
				float pied = 1.0 - smoothstep(0.0, 0.24, v_haut);
				float grain = clamp(0.54 + 2.7 * c.g, 0.55, 1.55);
				vec3 poussiere = mix(vec3(0.345, 0.295, 0.232), vec3(0.257, 0.174, 0.106), pied);
				couleur = mix(c.rgb * 1.25, poussiere * grain, 0.42 + 0.23 * dessus + 0.18 * pied);
			} else {
				couleur *= 1.25;
			}
		}
	}
	vec3 n = normalize(v_normale);
	if (v_quoi.y < 2.5) {
		// Repère de l'image reconstruit à l'écran : les maillages n'emportent pas de tangentes.
		vec3 a = dFdx(VERTEX);
		vec3 b = dFdy(VERTEX);
		vec2 u1 = dFdx(UV);
		vec2 u2 = dFdy(UV);
		vec3 xa = cross(b, n);
		vec3 ya = cross(n, a);
		vec3 tx = xa * u1.x + ya * u2.x;
		vec3 ty = xa * u1.y + ya * u2.y;
		float k = inversesqrt(max(max(dot(tx, tx), dot(ty, ty)), 1e-20));
		vec2 e = r.xy * 2.0 - 1.0;
		n = normalize(n + (tx * e.x - ty * e.y) * k * 0.8 * sign(dot(cross(a, b), n) + 1e-9));
	}
	ALBEDO = couleur * mix(0.6 + 0.4 * creux, 1.0, feuille);
	// Le cœur de la couronne et le pied des pierres reçoivent moins de ciel.
	AO = mix(0.7 + 0.3 * creux, 0.35 + 0.65 * v_jour, feuille) * (0.65 + 0.35 * smoothstep(-0.05, 0.35, v_haut));
	AO_LIGHT_AFFECT = 0.35;
	ROUGHNESS = mix(clamp(r.z, 0.5, 1.0), 0.62, feuille);
	SPECULAR = 0.25;
	BACKLIGHT = couleur * vec3(0.95, 1.05, 0.45) * feuille * (0.35 + 0.65 * v_jour) * 0.6;
	NORMAL = n;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	AM_CONTACT(mix(0.6 + 0.4 * creux, 1.0, feuille), AO)
	vec3 dir = mat3(INV_VIEW_MATRIX) * (-VIEW);
	float d = length(VERTEX);
	FOG = poussiere_doree(FOG, dir, d, oeil.xz + dir.xz * d);
}
