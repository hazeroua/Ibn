shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// La flamme et le halo d'une lampe, toujours face au regard. Toutes les lampes du monde en un seul dessin.

global uniform float ciel_lampes;
uniform vec3 teinte : source_color = vec3(1.0, 0.69, 0.40);
uniform float huile = 0.0;
uniform vec4 enceinte;
varying float eclat;

void vertex() {
	float phase = float(INSTANCE_ID % 61) * 1.7;
	float vacille = 0.92 + 0.05 * sin(TIME * 7.0 + phase) + 0.03 * sin(TIME * 17.3 + phase * 2.3);
	vec4 v = VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0);
	float loin = length(v.xyz);
	eclat = ciel_lampes * vacille * (1.0 - smoothstep(220.0, 420.0, loin));
	vec2 foyer = MODEL_MATRIX[3].xz;
	if (huile > 0.0 && all(greaterThan(foyer, enceinte.xy)) && all(lessThan(foyer, enceinte.zw))) {
		// Petite flamme de mèche sous le verre, sans disque blanc.
		VERTEX.xy *= mix(vec2(1.0), vec2(0.48, 0.75), huile);
		eclat *= 1.0 - 0.55 * huile;
	}
	// Un peu vers le regard, pour que le mur ne coupe pas le halo.
	v.xyz -= normalize(v.xyz) * min(0.25, loin * 0.3);
	v.xy += VERTEX.xy * (0.9 + loin * 0.012) * step(0.001, eclat);
	POSITION = PROJECTION_MATRIX * v;
}

void fragment() {
	float r = length(UV - 0.5) * 2.0;
	float doux = max(1.0 - r, 0.0);
	ALBEDO = teinte * eclat * (0.16 * doux * doux * doux + 3.5 * (1.0 - smoothstep(0.03, 0.11, r)));
}
