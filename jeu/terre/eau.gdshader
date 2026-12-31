shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_never, shadows_disabled, specular_schlick_ggx;
#include "res://ambiance/ambiance.gdshaderinc"
// Mer et lac, au niveau zéro. La profondeur vient de la carte des hauteurs : ni réfraction, ni copie de l'écran.

#include "res://terre/commun.gdshaderinc"

global uniform vec3 ciel_zenith;
global uniform vec3 ciel_milieu;
global uniform vec3 ciel_nuage;
global uniform vec3 ciel_ombre;
global uniform vec4 ciel_reglage;
global uniform vec4 ciel_etat;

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
	float calme = 1.0 - houle * smoothstep(250.0, 420.0, length(xz - vec2(620.0, 40.0)));
	float loin = length(monde - CAMERA_POSITION_WORLD);
	float t = TIME;
	// Deux trains de rides obliques déformés par la houle (src/monde/eau.js).
	vec4 g = texture(carte_bruit, xz * 0.0075 + t * vec2(-0.0022, 0.003));
	vec2 torsion = (g.rg - 0.5) * 0.9;
	vec2 q = xz * 0.055;
	vec2 u = mat2(vec2(0.82, 0.57), vec2(-0.57, 0.82)) * q + torsion;
	vec2 v = mat2(vec2(0.36, -0.93), vec2(0.93, 0.36)) * q * 1.73 - torsion.yx * 1.3;
	vec4 a = texture(carte_bruit, u + t * vec2(0.012, 0.007));
	vec4 b = texture(carte_bruit, v - t * vec2(0.011, -0.013));
	float amplitude = mix(0.40, 0.155, calme) / (1.0 + loin * 0.0045);
	vec2 onde = (a.rg + b.gr - 1.0 + (g.rg - 0.5) * 0.65) * amplitude;
	if (loin < 32.0) {
		vec2 m = texture(carte_bruit, u * 12.7 + b.rg + t * vec2(0.055, -0.031)).rg;
		onde += (m - 0.5) * 0.21 * (1.0 - smoothstep(4.0, 32.0, loin));
	}
	onde *= mix(0.32, 1.0, houle) * smoothstep(0.0, 0.48, fond);
	vec3 n = normalize(vec3(onde.x, 1.0, onde.y));
	vec3 vue = normalize(CAMERA_POSITION_WORLD - monde);
	vec3 reflet = reflect(-vue, n);
	float y = abs(reflet.y);
	vec3 ciel = mix(am_horizon, ciel_milieu, 0.33 + 0.67 * smoothstep(0.0, 0.25, y));
	ciel = mix(ciel, ciel_zenith, smoothstep(0.10, 0.85, y));
	// Les mêmes nuages que dans lumiere/ciel.gdshader, sans les détails sous le pixel.
	vec2 uv = reflet.xz / (y + 0.19) * 0.12 + ciel_etat.xy;
	vec2 nuage = texture(carte_bruit, uv).rg;
	float voile = 0.55 * nuage.r + 0.27 * texture(carte_bruit, uv * 2.3 + (nuage - 0.5) * 0.09 + 0.4).g + 0.09;
	ciel = mix(ciel, mix(ciel_ombre, ciel_nuage, 0.58), smoothstep(1.0, 1.17, voile + ciel_reglage.z) * smoothstep(0.01, 0.16, y));
	float soleil = max(dot(reflet, am_soleil), 0.0);
	ciel = mix(ciel, am_halo, 0.65 * pow(soleil, 5.0) * min(ciel_reglage.w, 1.0));
	float fresnel = 0.035 + 0.72 * pow(1.0 - clamp(dot(n, vue), 0.0, 1.0), 4.0);
	fresnel *= 0.84 + 0.29 * a.g;

	vec3 vase = mix(peu_profond, vec3(0.104, 0.144, 0.071), calme * houle);
	vec3 eau = mix(profond, vec3(0.023, 0.069, 0.058), calme * houle);
	float profondeur = max(0.0, fond + (g.g - 0.5) * 0.42);
	vec3 couleur = mix(vase, eau, smoothstep(0.18, 3.2, profondeur)) * (0.75 + 0.44 * g.r + 0.10 * b.g);
	float vague = sin(fond * 5.5 + t * 0.7 + g.g * 9.0);
	float ecume = (1.0 - smoothstep(0.0, 0.75, fond)) * smoothstep(0.35, 0.95, vague * 0.5 + b.r) * (1.0 - calme);
	float opaque = smoothstep(0.0, 0.68, fond + 0.032 * vague);
	ALBEDO = mix(couleur * (1.0 - fresnel), vec3(0.72, 0.75, 0.74), ecume);
	EMISSION = ciel * fresnel * (1.0 - ecume);
	ALPHA = clamp(opaque + ecume * 0.58, 0.0, 0.98);
	ROUGHNESS = mix(0.16 + 0.14 * smoothstep(25.0, 420.0, loin), 0.68, ecume);
	SPECULAR = 0.35;
	NORMAL = mat3(VIEW_MATRIX) * n;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	// Le reflet diffus du ciel est déjà calculé ci-dessus.
	RADIANCE = vec4(0.0, 0.0, 0.0, 1.0);
}
