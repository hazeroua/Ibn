// Repère équatorial : point vernal (AD 0 h), AD 6 h, pôle.
// L'est est +X et le nord -Z. Le pôle culmine à 36,8° sur Tunis.
uniform sampler2D poussiere : filter_linear_mipmap, repeat_enable;
uniform sampler2D etoiles : filter_nearest, repeat_disable;

vec3 equateur(vec3 d, float angle) {
	float s = sin(angle), c = cos(angle);
	float m = dot(d.yz, vec2(0.8007, 0.5991));
	float pole = dot(d.yz, vec2(0.5991, -0.8007));
	vec3 v = vec3(c*m - s*d.x, s*m + c*d.x, pole);
	// Précession moyenne de 1347 à J2000, rotation autour du pôle de l'écliptique.
	vec3 axe = vec3(0.0, -0.3978, 0.9175);
	return v * 0.9874 + cross(axe, v) * 0.1582 + axe * (dot(axe, v) * 0.0126);
}

vec3 constellation(vec3 v, float pixel, float temps, float hauteur) {
	vec2 p = v.xy / dot(abs(v), vec3(1.0));
	if (v.z < 0.0) p = (1.0 - abs(p.yx)) * sign(p);
	vec2 uv = (p * 0.5 + 0.5) * 512.0;
	vec4 astre = textureLod(etoiles, uv / 512.0, 0.0);
	if (astre.b == 0.0) return vec3(0.0);
	vec2 q = (floor(uv) + 0.5 + (astre.rg - 0.5) * 5.0) / 256.0 - 1.0;
	vec3 centre = vec3(q, 1.0 - abs(q.x) - abs(q.y));
	centre.xy -= sign(q) * max(0.0, -centre.z);
	vec3 ecart = normalize(centre) - v;
	float f = astre.b;
	// Intégrer le disque sur le pixel, y compris avant mise à l'échelle.
	float vive = smoothstep(0.43, 0.85, f);
	float taille = 0.00042 + 0.00041*f + 0.00048*vive;
	float largeur = taille*taille + 0.24*pixel*pixel;
	float r = dot(ecart, ecart) / largeur;
	if (r > 9.0 + 48.0*vive) return vec3(0.0);
	float eclat = (0.068 + f*f*0.68 + vive*1.52) * taille*taille / largeur;
	float bas = 1.0 - smoothstep(0.02, 0.37, hauteur);
	float phase = dot(centre, vec3(1741.0, 922.0, 2317.0));
	float scintille = 1.0 + 0.105*bas*sin(temps*(2.1 + 3.2*astre.a) + phase);
	vec3 teinte = mix(vec3(0.69, 0.82, 1.0), vec3(1.0), smoothstep(0.04, 0.48, astre.a));
	teinte = mix(teinte, vec3(1.0, 0.74, 0.53), smoothstep(0.52, 1.0, astre.a));
	return teinte * scintille * eclat * (exp(-0.74*r) + 0.046*vive*exp(-0.081*r));
}

vec3 galaxie(vec3 v, float pixel) {
	float b = dot(v, vec3(-0.86767, -0.19808, 0.45598));
	if (abs(b) >= 0.34) return vec3(0.0);
	float centre = dot(v, vec3(-0.05488, -0.87344, -0.48384));
	float bras = dot(v, vec3(0.49411, -0.44483, 0.74698));
	vec2 uv = vec2(atan(bras, centre) / TAU, b / 0.68) + 0.5;
	float densite = textureLod(poussiere, uv, max(0.0, log2(326.0*pixel))).r;
	vec3 teinte = mix(vec3(0.009, 0.012, 0.019), vec3(0.023, 0.020, 0.021),
		smoothstep(0.58, 1.0, centre) * densite);
	return teinte * densite * (0.53 + 0.85*densite);
}

// Normale de la sphère au point visé. Le terminateur fait face au soleil,
// y compris au dernier quartier. La lumière cendrée garde le limbe lisible.
vec3 disque_lunaire(vec3 ciel, vec3 d, float cl, float pixel, float vis) {
	if (cl < 0.9998 || vis < 0.001) return ciel;
	vec3 plan = (d - cl*ciel_lune) / 0.0105;
	float r = length(plan);
	vec3 normale = plan - ciel_lune * sqrt(max(0.0, 1.0 - r*r));
	float incidence = dot(normale, ciel_soleil);
	vec3 est = normalize(cross(ciel_lune, vec3(0.0, 1.0, 0.0)));
	vec2 cratere = vec2(dot(plan, est), dot(plan, cross(est, ciel_lune)));
	vec2 mers = textureLod(bruit, cratere * 0.094 + 0.39, 0.0).rg;
	float sol = 0.65 + 0.42*mers.r + 0.16*mers.g;
	float lisere = pixel * 51.0;
	float phase = smoothstep(-0.055, 0.085, incidence) * (0.57 + 0.52*max(0.0, incidence));
	vec3 face = vec3(0.021, 0.029, 0.042) + vec3(1.18, 1.12, 0.99) * phase;
	return mix(ciel, 0.12*ciel + sol*face, vis*(1.0 - smoothstep(1.0-lisere, 1.0+lisere, r)));
}
