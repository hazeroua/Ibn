shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_never, shadows_disabled, specular_schlick_ggx;
#include "res://ambiance/ambiance.gdshaderinc"
// Mer et lac, au niveau zéro. La profondeur vient de la carte des hauteurs : ni réfraction, ni copie de l'écran.

#include "res://terre/commun.gdshaderinc"

uniform float niveau = 0.0;
uniform vec3 peu_profond : source_color = vec3(0.36, 0.63, 0.58);
uniform vec3 profond : source_color = vec3(0.05, 0.23, 0.33);
// 1 : la mer et sa houle ; 0 : une source immobile.
uniform float houle = 1.0;

varying vec3 monde;

void vertex() {
	monde = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 xz = monde.xz;
	bool dehors = max(abs(xz.x), abs(xz.y)) > DEMI;
	float fond = dehors ? 20.0 : niveau - hauteur_sol(xz);
	if (fond < -0.6) {
		discard;
	}
	// Le lac est plus calme que la mer.
	float force = houle * mix(0.35, 1.0, smoothstep(230.0, 420.0, length(xz - vec2(620.0, 40.0))));
	float loin = length(monde - CAMERA_POSITION_WORLD);
	vec4 a = texture(carte_bruit, xz / 23.0 + vec2(TIME * 0.018, TIME * 0.007));
	vec4 b = texture(carte_bruit, xz.yx / 7.3 + vec2(-TIME * 0.031, TIME * 0.022));
	vec4 c = texture(carte_bruit, xz / 160.0 + vec2(TIME * 0.004));
	vec2 onde = (a.rg - 0.5) * 0.55 + (b.gb - 0.5) * 0.4 * (1.0 - smoothstep(40.0, 260.0, loin));
	vec3 n = normalize(vec3(onde.x * (0.12 + 0.5 * force), 1.0, onde.y * (0.12 + 0.5 * force)));

	float p = clamp(fond / 3.2, 0.0, 1.0);
	vec3 couleur = mix(peu_profond, profond, 1.0 - pow(1.0 - p, 2.2)) * (0.85 + 0.3 * c.r);
	float opaque = smoothstep(-0.03, 0.9, fond) * 0.62 + smoothstep(0.6, 3.0, fond) * 0.33;
	// Écume : un liseré qui avance et recule sur la plage.
	float vague = sin(fond * 5.5 + TIME * 0.7 + c.g * 9.0);
	float ecume = smoothstep(0.75, 0.0, fond) * smoothstep(0.35, 0.95, vague * 0.5 + b.r) * force;
	ecume += smoothstep(0.09, 0.0, abs(fond - 0.05 - 0.05 * vague)) * 0.5 * force;
	couleur = mix(couleur, vec3(0.86, 0.88, 0.84), clamp(ecume, 0.0, 0.85));
	ALBEDO = couleur;
	ALPHA = clamp(max(opaque, ecume), 0.0, 0.96);
	ROUGHNESS = mix(0.12, 0.6, clamp(ecume, 0.0, 1.0)) + 0.12 * smoothstep(100.0, 1200.0, loin);
	SPECULAR = 0.5;
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
