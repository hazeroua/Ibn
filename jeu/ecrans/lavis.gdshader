shader_type canvas_item;
render_mode unshaded;

// Uniquement sur les lieux nouvellement découverts. La couleur se dépose
// par touches du bas vers le haut, sans échantillonnage supplémentaire.
varying float depot;

void vertex() {
	depot = COLOR.a;
	COLOR.a = 1.;
}

void fragment() {
	vec2 p = fract(UV*vec2(5.,8.));
	float seuil = 0.12 + 0.76*(1.-p.y) + 0.05*sin(17.*p.x+4.*p.y)
		+ 0.02*sin(61.*p.x-18.*p.y);
	COLOR.a *= smoothstep(seuil-0.085,seuil+0.085,depot);
}
