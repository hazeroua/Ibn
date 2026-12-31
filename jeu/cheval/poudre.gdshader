shader_type spatial;
render_mode cull_disabled, depth_draw_never, diffuse_lambert;
global uniform vec3 am_soleil;
global uniform vec3 am_halo;
uniform float temps;
varying flat float graine;
varying flat float densite;

void vertex() {
	float t = clamp(temps - INSTANCE_CUSTOM.x, 0.0, 1.32);
	graine = INSTANCE_CUSTOM.z * 6.28;
	float u = min(1.0, t / (0.88 + 0.43 * INSTANCE_CUSTOM.z));
	vec3 centre = MODEL_MATRIX[3].xyz - MODEL_MATRIX[2].xyz * INSTANCE_CUSTOM.w * (t - t*t*0.32);
	float r = INSTANCE_CUSTOM.y * (0.15 + u * (1.8 - u));
	densite = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.16, 1.0, u));
	MODELVIEW_MATRIX = mat4(1.0);
	VERTEX = (VIEW_MATRIX * vec4(centre, 1.0)).xyz + vec3(VERTEX.xy * vec2(1.22, 0.92) * r * step(0.001, densite), 0.);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float pli = sin(p.x * 8.0 + graine) * sin(p.y * 10.0 - graine);
	float voile = 1.0 - smoothstep(0.0, 1.0, dot(p,p) + 0.13 * pli);
	float contre = max(0.0, dot(-VIEW, mat3(VIEW_MATRIX) * am_soleil));
	ALBEDO = COLOR.rgb;
	NORMAL = normalize(vec3(0.32 * p.x, 0.7 - 0.3 * p.y, 0.8));
	ROUGHNESS = 1.;
	SPECULAR = 0.;
	EMISSION = COLOR.rgb * am_halo * (0.14 + 0.65 * pow(contre,4.0)) * smoothstep(-0.05, 0.16, am_soleil.y);
	ALPHA = COLOR.a * densite * voile * (0.78 + 0.18 * pli) * smoothstep(0.45, 1.8, -VERTEX.z);
}
