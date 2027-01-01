shader_type spatial;
render_mode cull_disabled, diffuse_burley;
#define AM_NATIF
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://terre/poussiere.gdshaderinc"

uniform sampler2D carte_bruit : filter_linear_mipmap, repeat_enable;
instance uniform float part_camp = 1.;
varying vec3 ton;
varying vec3 normale;
varying vec3 lieu;

void vertex() {
	// Le fanion seul dépasse les mâts des tentes.
	if (VERTEX.y > 6.0 && VERTEX.x > 10.1) {
		float u = VERTEX.x - 10.0;
		float onde = am_vent.z * 3.8 - u * 3.1;
		VERTEX.z += u * (0.13 * sin(onde) + 0.045 * sin(onde * 1.8)) * am_vent.w;
		VERTEX.y += u * 0.052 * sin(onde + 1.4);
	}
	ton = COLOR.rgb * COLOR.rgb;
	normale = MODEL_NORMAL_MATRIX * NORMAL;
	lieu = VERTEX;
}

void fragment() {
	float grain_camp = fract(52.9829189*fract(dot(floor(FRAGCOORD.xy),vec2(.06711056,.00583715))));
	if ((part_camp<0. ? 1.-grain_camp : grain_camp)>=abs(part_camp)) discard;
	vec3 n = normalize(normale);
	// La face qui regarde l'intérieur de la tente reste dans l'ombre.
	float interieur = step(0.0, -dot(n, mat3(INV_VIEW_MATRIX) * VIEW));
	float sec = smoothstep(0.22, 0.59, ton.r) * (1.0 - smoothstep(0.18, 0.36, ton.b));
	vec3 grain = texture(carte_bruit, UV * mix(vec2(0.91, 0.35), vec2(0.96, 0.12), sec)).rgb - 0.5;
	vec2 fil = abs(fract(UV * 26.0) - 0.5);
	float proche = 1.0 - smoothstep(2.0, 9.0, length(VERTEX));
	float trame = (fil.x + fil.y - 0.5) * 0.31 * proche;
	ALBEDO = ton * (1.0 + grain.r * 0.61 + trame) * (1.0 - interieur * 0.47);
	NORMAL = mat3(VIEW_MATRIX) * normalize(mix(n, -n, interieur) + grain * (0.12 + sec * 0.34));
	ROUGHNESS = 0.9;
	SPECULAR = 0.13;
	AO = (0.48 + 0.52 * smoothstep(0.0, 0.68, lieu.y)) * (1.0 - 0.46 * interieur);
	AM_LUMIERE(NORMAL, ROUGHNESS)
	vec3 dir = mat3(INV_VIEW_MATRIX) * (-VIEW);
	FOG = poussiere_doree(FOG, dir, length(VERTEX), lieu.xz + vec2(620.0, 936.0));
}
