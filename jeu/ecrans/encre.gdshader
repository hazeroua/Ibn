shader_type canvas_item;
render_mode unshaded;

uniform float depot : hint_range(0.0, 1.0) = 1.0;
uniform vec2 lumiere = vec2(0.36, 0.26);
varying float hauteur;

void vertex() {
	hauteur = VERTEX.y / 1080.0;
}

void fragment() {
	float t = clamp(depot*2.0 - hauteur, 0.0, 1.0);
	float metal = smoothstep(0.28, 0.50, COLOR.r-COLOR.b)*smoothstep(0.44, 0.76, COLOR.g);
	float biais = dot(SCREEN_UV-lumiere, vec2(0.92,0.38));
	float eclat = 1.0-smoothstep(0.0,0.082,abs(biais));
	COLOR.rgb += vec3(0.43,0.38,0.22)*metal*eclat*eclat;
	COLOR.rgb *= 1.0 + 0.65*(1.0-t);
	COLOR.a *= smoothstep(0.0, 0.58, t);
}
