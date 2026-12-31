shader_type spatial;
render_mode depth_draw_opaque;
// L'eau des bassins et des puits : sombre au fond, claire au bord du regard. UV2.y = 1 : filet qui tombe.

uniform sampler2DArray reliefs : hint_default_white, filter_linear_mipmap, repeat_enable;
const float SABLE = 11.0;

varying flat float tombe;
varying vec3 ici;

void vertex() {
	tombe = UV2.y;
	ici = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 a = ici.xz * 0.55 + vec2(TIME * 0.021, TIME * 0.013);
	vec2 b = ici.zx * 0.83 - vec2(TIME * 0.017, TIME * 0.024);
	vec2 r = texture(reliefs, vec3(a, SABLE)).rg + texture(reliefs, vec3(b, SABLE)).rg - 1.0;
	float bord = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	ALBEDO = mix(vec3(0.02, 0.055, 0.06), vec3(0.1, 0.16, 0.16), bord);
	NORMAL_MAP = vec3(r * 0.5 + 0.5, 1.0);
	NORMAL_MAP_DEPTH = 0.45;
	ROUGHNESS = 0.06;
	SPECULAR = 0.5;
	ALPHA = mix(0.82, 0.97, bord);
	if (tombe > 0.5) {
		float strie = texture(reliefs, vec3(ici.x * 2.0 + ici.z * 2.0, ici.y * 0.5 + TIME * 0.9, SABLE)).r;
		ALBEDO = vec3(0.62, 0.7, 0.72);
		ROUGHNESS = 0.15;
		ALPHA = clamp(0.2 + strie * 0.6, 0.0, 0.75);
	}
}
