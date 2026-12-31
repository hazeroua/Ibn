shader_type canvas_item;
render_mode unshaded;

uniform sampler2D bois : source_color, filter_linear_mipmap, repeat_disable;
uniform vec2 cadre;
uniform vec2 livre;
uniform bool pause;

// Seul le bois nu s'allonge. La lampe, le calame et l'encrier gardent leurs proportions.
vec2 table(vec2 p) {
	vec2 exces = max(vec2(0.0), cadre - vec2(1920.0,1080.0));
	vec2 cote = abs(p);
	vec2 milieu = vec2(540.0,260.0);
	vec2 q = min(cote/(milieu+exces*0.5), vec2(1.0))*milieu
		+ max(cote-milieu-exces*0.5, vec2(0.0));
	return vec2(0.5) + sign(p)*q/vec2(1920.0,1080.0);
}

void fragment() {
	vec2 p = (SCREEN_UV-vec2(0.5))*cadre;
	if (pause) {
		vec2 ecart = vec2(cadre.x*0.5-livre.x-p.x, abs(p.y)-livre.y*0.5);
		float bord = length(max(ecart, vec2(0.0)));
		COLOR = vec4(0.075,0.038,0.012,0.46*exp(-bord/26.0)
			+ 0.13*(1.0-smoothstep(0.0,460.0,bord)));
	} else {
		vec2 coin = abs(p-vec2(9.0,17.0))-livre*0.5;
		float distance_bord = length(max(coin,vec2(0.0)));
		float ombre = 1.0-0.8*exp(-distance_bord/26.0);
		COLOR = vec4(texture(bois, table(p)).rgb * ombre,1.0);
	}
}
