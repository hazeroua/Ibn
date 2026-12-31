shader_type spatial;
render_mode cull_disabled, diffuse_lambert;
uniform float temps;
varying flat vec3 teinte;
varying flat float goutte;

void vertex() {
	float t = clamp(temps - INSTANCE_CUSTOM.x, 0.0, 0.66);
	goutte = step(0.0, INSTANCE_CUSTOM.y);
	vec3 v = -MODEL_MATRIX[2].xyz * INSTANCE_CUSTOM.w;
	vec3 centre = MODEL_MATRIX[3].xyz + v * t;
	float chute = t * (v.y - 7.0 * t);
	centre.y -= 7.0 * t * t;
	float taille = abs(INSTANCE_CUSTOM.y) * smoothstep(-0.03, 0.035, chute);
	vec2 q = VERTEX.xy * vec2(1.0, 0.8 + goutte * abs(v.y - 14.0 * t) * 0.58);
	float a = (1.0 - goutte) * (INSTANCE_CUSTOM.z * 6.28 + t * 9.0) - 0.24 * v.x;
	q = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))) * q;
	MODELVIEW_MATRIX = mat4(1.0);
	VERTEX = (VIEW_MATRIX * vec4(centre, 1.0)).xyz + vec3(q * taille, 0.0);
	teinte = mix(COLOR.rgb * 0.43, vec3(0.54, 0.74, 0.83), goutte) * (0.6 + INSTANCE_CUSTOM.z * 0.6);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	if (dot(p,p) + (1.0 - goutte) * (0.25 * abs(p.x) + 0.3 * sin(p.x * 6.0) * p.y) > 1.0) { discard; }
	NORMAL = normalize(vec3(p.x, -p.y, 0.72));
	ALBEDO = teinte;
	ROUGHNESS = mix(0.96, 0.16, goutte);
	SPECULAR = 0.6 * goutte;
	EMISSION = teinte * goutte * 0.23;
}
