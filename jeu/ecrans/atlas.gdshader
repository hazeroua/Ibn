shader_type canvas_item;
render_mode unshaded;

// Les deux peintures occupent une même feuille. Le dégradé aux bords
// évite de lire la peinture voisine dans les niveaux de détail.
uniform bool ville;

void fragment() {
	vec2 taille = ville ? vec2(2240.,1792.) : vec2(2240.,1552.);
	vec2 uv = (UV / TEXTURE_PIXEL_SIZE - vec2(0.,ville ? 1552. : 0.)) / taille;
	vec2 bord = abs(uv*2.-1.);
	COLOR.a *= 1.-smoothstep(0.94,0.997,max(bord.x,bord.y));

	// L'or traverse la lumière oblique pendant le dépliage et la lecture.
	vec3 c = COLOR.rgb;
	float or_fin = smoothstep(0.31,0.62,c.r-c.b)*smoothstep(0.43,0.72,c.g);
	float biais = dot(SCREEN_UV,vec2(0.97,0.37))-0.57;
	float reflet = 1.-smoothstep(0.,0.105,abs(biais));
	vec2 pli = fract(SCREEN_UV*vec2(4.,2.)+0.5)-0.5;
	vec2 creux = (vec2(0.032)*sign(pli)-0.026)*(1.-smoothstep(vec2(0.),vec2(0.067),abs(pli)));
	COLOR.rgb = c*(1.+creux.x+creux.y)+vec3(1.,0.92,0.57)*or_fin*reflet*reflet*0.32;
}
