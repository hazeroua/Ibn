shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
// Un seul voile par feu encore tiède, sans particules ni lumière mobile.
varying float cendre_phase;
void vertex() {
	vec3 cendre_pied = MODEL_MATRIX[3].xyz;
	cendre_phase = dot(cendre_pied.xz, vec2(.37, .82));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], vec4(0.,1.,0.,0.), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}
void fragment() {
	float cendre_y = 1.0 - UV.y;
	float cendre_t = TIME * .9 + cendre_phase;
	float cendre_x = UV.x - .5 - cendre_y * (.18 + .09 * sin(11.0 * cendre_y - cendre_t));
	float cendre_d = abs(cendre_x) / (.043 + .27 * cendre_y);
	float cendre_tour = .74 + .18 * sin(22.0 * cendre_y - 2.0 * cendre_t + 12.0 * UV.x)
		+ .08 * sin(39.0 * cendre_y - 3.0 * cendre_t - 26.0 * UV.x);
	float cendre_flamme = 1.0 - smoothstep(.015,.10+.035*sin(cendre_t*7.0),cendre_y);
	ALBEDO = mix(vec3(.32,.28,.24),vec3(3.1,.64,.06),cendre_flamme);
	ALPHA = (1.0-smoothstep(.04,1.0,cendre_d))*cendre_tour*(.45+.55*cendre_flamme)*(1.0-smoothstep(.1,1.0,cendre_y));
}
