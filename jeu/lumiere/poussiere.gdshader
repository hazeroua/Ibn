shader_type fog;
// AIR de src/coeur/rendu/nuanceurs.js. Godot intègre la lumière le long du rayon
// et teste les ombres dans chaque cellule, y compris les ajours du toit.
uniform vec4 regard; // œil dans le monde, densité par mètre
uniform vec4 astre; // direction de la lumière, amincissement en hauteur
uniform float souk = 0.0;

float grain(vec3 p) {
	p = fract(p * vec3(0.1031, 0.11369, 0.13787));
	p += dot(p, p.yzx + 19.19);
	return fract((p.x + p.y) * p.z);
}

float poussiere(vec3 p) {
	vec3 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(grain(i), grain(i + vec3(1,0,0)), f.x),
				   mix(grain(i + vec3(0,1,0)), grain(i + vec3(1,1,0)), f.x), f.y),
			   mix(mix(grain(i + vec3(0,0,1)), grain(i + vec3(1,0,1)), f.x),
				   mix(grain(i + vec3(0,1,1)), grain(i + vec3(1,1,1)), f.x), f.y), f.z);
}

void fog() {
	vec3 v = WORLD_POSITION - regard.xyz;
	float t = length(v);
	float c = clamp(dot(v, astre.xyz) / max(t, 0.001), 0.0, 1.0);
	float phase = 0.16 + 0.5 * c * c + 1.1 * pow(c, 12.0);
	float n = poussiere(WORLD_POSITION * 0.55 + vec3(TIME * 0.05, -TIME * 0.03, 0.0));
	float haut = exp(-max(WORLD_POSITION.y - 12.0, 0.0) * astre.w);
	DENSITY = regard.w * smoothstep(0.8, 6.5, t) * haut * (0.55 + 0.9 * n);
	// Dans l'axe du souk à 11 h, la phase vaut seulement 0,16 vers le nord.
	// Garder les rais lisibles de profil, colorés par la poussière de chaux.
	vec3 or_pale = vec3(1.0, 0.87, 0.66) * min(1.0, 0.38 + phase);
	ALBEDO = mix(vec3(phase / 1.76), or_pale, souk);
}
