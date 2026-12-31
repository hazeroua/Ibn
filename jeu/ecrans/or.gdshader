shader_type canvas_item;
render_mode unshaded;

// Le déplacement de la lumière suit le geste, même lorsque le temps est arrêté.
uniform vec2 lumiere = vec2(0.36, 0.26);

void fragment() {
	vec3 c = COLOR.rgb;
	float metal = smoothstep(0.18, 0.42, c.r-c.b) * smoothstep(0.46, 0.75, c.g);
	float biais = dot(SCREEN_UV - lumiere, vec2(0.92, 0.38));
	float eclat = 1.0 - smoothstep(0.0, 0.085, abs(biais));
	float doux = 1.0 - smoothstep(0.06, 0.7, length(SCREEN_UV - lumiere));
	float bord = smoothstep(0.28, 0.76, length(SCREEN_UV-vec2(0.5)));
	float pli = 1.0 - smoothstep(0.0, 0.038, abs(UV.x-0.5));
	c *= 0.97 + 0.055*doux - 0.18*bord - 0.13*pli*pli;
	COLOR.rgb = c + vec3(1.0,0.89,0.52)*metal*(0.23*eclat*eclat+0.065*doux);
}
