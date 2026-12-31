// Le soleil se couche à l'ouest (-X). Les altitudes sont des sinus.
// On conserve le dégradé habituel de l'aube, même au ras de l'horizon.
float heure_du_soir() {
	float h = ciel_soleil.y;
	return smoothstep(0.0, 0.6, -ciel_soleil.x) * (1.0 - smoothstep(0.07, 0.34, h))
		* smoothstep(-0.355, -0.162, h);
}

vec3 crepuscule(vec3 fond, vec3 horizon, float y, float cs, float soir) {
	float h = ciel_soleil.y;
	float tard = smoothstep(-0.033, 0.218, -h);
	float ouest = smoothstep(-0.74, 0.99, cs);
	float est = 1.0 - smoothstep(-1.0, -0.11, cs);
	// La lueur se resserre autour du point de disparition de l'astre.
	float hauteur = (0.105 + 0.095*ouest) * (1.0 - 0.58*tard);
	vec3 dore = mix(vec3(0.77, 0.342, 0.185), vec3(1.48, 0.72, 0.199), ouest);
	vec3 corail = mix(vec3(0.49, 0.218, 0.224), vec3(1.04, 0.223, 0.097), ouest);
	vec3 mauve = mix(vec3(0.174, 0.164, 0.31), vec3(0.347, 0.151, 0.25), ouest);
	vec3 bleu = mix(vec3(0.026, 0.073, 0.196), vec3(0.005, 0.016, 0.063), tard);
	dore = mix(dore, vec3(0.102, 0.137, 0.249) + vec3(0.502, 0.102, 0.0)*ouest, tard);
	corail = mix(corail, vec3(0.074, 0.092, 0.21) + vec3(0.292, 0.04, 0.0)*ouest, tard);
	mauve = mix(mauve, vec3(0.028, 0.054, 0.156), tard);
	vec3 ciel = mix(dore, corail, smoothstep(0.0, hauteur, y));
	ciel = mix(ciel, mauve, smoothstep(hauteur*0.43, hauteur+0.155, y));
	ciel = mix(ciel, bleu, smoothstep(hauteur, hauteur+0.35, y));
	// Ombre de la Terre surmontée de la ceinture de Vénus, côté opposé.
	float limite = 0.065 - 1.02*h;
	float bord = y - limite;
	float arche = est*smoothstep(-0.088, 0.026, -h);
	ciel = mix(ciel, mix(vec3(0.103, 0.137, 0.255), bleu, tard*0.76),
		arche*(1.0 - smoothstep(-0.06, 0.055, bord)));
	ciel += vec3(0.27, 0.056, 0.078)*arche*(1.0-tard)*exp(-230.0*(bord-0.045)*(bord-0.045));
	ciel = mix(horizon, ciel, smoothstep(0.0, 0.085, y));
	return mix(fond, ciel, soir);
}

// Le bas entre dans l'ombre avant les enclumes et les cirrus.
// x dose l'incandescence et y la part du ciel diffus du soir.
vec2 feu_du_soir(float soir, float cs) {
	float ouest = smoothstep(-0.89, 0.98, cs);
	float feu = (0.23 + 0.77*ouest) * (1.0 - 0.54*abs(ciel_etat.z));
	return vec2(feu * soir, soir);
}

vec3 embraser(vec3 couleur, vec2 feu, float haut, float dessous, float bord) {
	if (feu.y <= 0.0) return couleur;
	float h = ciel_soleil.y;
	float soleil = smoothstep(-0.18 - haut*0.09, -0.012 - haut*0.11, h);
	vec3 braise = mix(vec3(1.03, 0.119, 0.049), vec3(1.47, 0.52, 0.112),
		smoothstep(-0.081, 0.095, h) * (0.32 + 0.68*bord));
	vec3 ombre = mix(vec3(0.026, 0.041, 0.105), vec3(0.172, 0.118, 0.199),
		smoothstep(-0.19, 0.07, h));
	return mix(couleur, ombre*(0.68 + 0.43*bord), feu.y)
		+ braise * feu.x * soleil * (0.12 + 0.57*dessous + 0.83*bord);
}
