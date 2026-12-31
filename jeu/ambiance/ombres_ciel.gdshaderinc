// Grands groupes de nuages vus du dessous et projetés sur les champs.
// Même advection sur les deux plans. Éviter les sinusoïdes trop régulières
// en déformant la nappe avant de superposer les deux échelles.
float am_amas(vec2 p) {
	vec2 q = p * 0.016;
	q += 0.75 * sin(q.yx * 0.83 + 1.3);
	return sin(q.x) * sin(q.y * 1.13 + 0.7) + 0.45 * sin(q.x * 1.63 + 1.0) * sin(q.y * 0.71);
}

// Même perspective dans le ciel et les flaques. Le pied se déplace
// en bloc, les courants ascendants soulèvent et dévient chaque tête.
vec2 am_tours(vec3 d, float azimut, float hauteur, float temps, vec3 soleil) {
	float cycle = 0.009*temps + 3.3*soleil.x - 1.7*soleil.y;
	float rang = azimut - 0.215 + 0.051*d.z + 0.063*soleil.x;
	rang += 0.017*sin(cycle*0.59 + 1.6*d.x);
	float a = rang*TAU;
	float t = max(0.0, d.y/hauteur - 0.12);
	float pousse = 0.14*sin(9.0*a + cycle) + 0.073*sin(21.0*a - cycle*0.72);
	return vec2(rang + 0.017*t*sin(cycle + 4.0*a), d.y/hauteur + t*pousse);
}
