// Outils communs à la peau et à l'étoffe. Le point au repos (en mètres) sert de coordonnée : aucune couture de texture.

float hasard3(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

float bruit3(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = mix(mix(hasard3(i), hasard3(i + vec3(1, 0, 0)), f.x), mix(hasard3(i + vec3(0, 1, 0)), hasard3(i + vec3(1, 1, 0)), f.x), f.y);
	float b = mix(mix(hasard3(i + vec3(0, 0, 1)), hasard3(i + vec3(1, 0, 1)), f.x), mix(hasard3(i + vec3(0, 1, 1)), hasard3(i + vec3(1, 1, 1)), f.x), f.y);
	return mix(a, b, f.z);
}

// Grain d'une photographie projetée des trois côtés ; 1 en moyenne.
float grain3(sampler2D image, vec3 p, float taille) {
	vec3 n = abs(normalize(cross(dFdx(p), dFdy(p)) + vec3(1e-9)));
	n = pow(n, vec3(4.0));
	n /= n.x + n.y + n.z;
	vec3 q = p / taille;
	return (texture(image, q.zy).g * n.x + texture(image, q.xz).g * n.y + texture(image, q.xy).g * n.z) / 0.6;
}

// Relief tiré d'une hauteur en mètres, sans tangente.
vec3 bosseler(vec3 n, vec3 vue, float h) {
	vec3 dx = dFdx(vue);
	vec3 dy = dFdy(vue);
	vec3 a = cross(dy, n);
	vec3 b = cross(n, dx);
	float d = dot(dx, a);
	return normalize(abs(d) * n - sign(d) * (dFdx(h) * a + dFdy(h) * b));
}
