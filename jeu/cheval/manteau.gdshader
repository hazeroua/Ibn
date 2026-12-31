shader_type canvas_item;
render_mode unshaded;
uniform float temps;
uniform float sens;
uniform sampler2D laine : source_color, repeat_enable, filter_linear_mipmap;

// Gros plan du revers bleu nuit, avec son galon de laine et les plis en biais.
void fragment() {
	float x = (UV.x - 0.5) * sens + 0.5;
	float y = UV.y;
	float u = x + 0.18 * y + 0.08 * sin(y * 3.2 + temps * 4.0) + 0.13 - 1.52 * smoothstep(0.03, 0.94, temps);
	float plis = 0.6 + 0.24 * sin(16.0 * u + 2.0 * y) + 0.12 * sin(u * 33.0 - y);
	vec3 drap = vec3(0.145, 0.19, 0.243) * plis;
	float galon = smoothstep(0.003, 0.0, abs(u - 0.046)) + 0.65 * smoothstep(0.002, 0.0, abs(u - 0.054));
	drap += vec3(0.34, 0.245, 0.14) * galon;
	COLOR = vec4(drap * (0.7 + 0.55 * texture(laine, vec2(u, y) * 1.8).r), smoothstep(-0.027, 0.035, u));
}
