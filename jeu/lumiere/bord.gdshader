shader_type canvas_item;
render_mode blend_mul, unshaded;
// Le bord de l'image un peu plus sombre, et un grain de pellicule qu'on ne remarque pas. Mêmes forces que Three.js.
uniform float vignette = 0.18;
uniform float grain = 0.013;

void fragment() {
	vec2 v = (UV - 0.5) * vec2(1.0, 0.82);
	float bord = 1.0 - vignette * smoothstep(0.08, 0.5, dot(v, v) * 1.7);
	vec2 g = FRAGCOORD.xy + floor(TIME * 24.0) * vec2(37.0, 17.0);
	vec3 q = fract(g.xyx * 0.1031);
	q += dot(q, q.yzx + 33.33);
	float n = fract((q.x + q.y) * q.z) + fract((q.y + q.z) * q.x) - 1.0;
	COLOR = vec4(vec3(pow(bord, 1.0 / 2.2) * (1.0 + n * grain)), 1.0);
}
