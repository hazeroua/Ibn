// Nappes de monde/couvert.js. Le sol et les trois étages de graminées
// lisent la même lisière. Loin des pieds, on continue de voir le dessin du pré.
float couvert_du_pre(vec2 p, vec4 sols, vec4 milieu, float altitude, float pente, int culture_ici) {
	float piste = sols.r * 17.0 - 4.0;
	float bord = sols.g * 17.0 - 4.0;
	float mur = max(abs(p.x) - 170.0, abs(p.y) - 150.0);
	float libre = smoothstep(0.10, 0.65, altitude) * smoothstep(5.0, 19.0, mur);
	libre *= (1.0 - sols.a) * (1.0 - smoothstep(0.24, 0.72, max(pente, milieu.g)));
	libre *= 1.0 - smoothstep(0.15, 0.67, milieu.r);
	if (culture_ici != JACHERE) libre *= 1.0 - smoothstep(0.38, 1.65, bord);
	if (libre < 0.001) return 0.0;

	vec2 grand = textureLod(carte_bruit, p * 0.0031, 0.0).rg - 0.5;
	vec2 moyen = textureLod(carte_bruit, p.yx * 0.013 + 0.37 * grand, 0.0).rg - 0.5;
	float fin = textureLod(carte_bruit, p * 0.064, 0.0).g - 0.5;
	float banc = 0.56 + grand.x * 0.83 + moyen.y * 0.94 + fin * 0.42 + 0.27 * (milieu.b - 0.52);
	float nappe = smoothstep(0.25, 0.53, banc + (culture_ici == JACHERE ? 0.09 : 0.0));
	float talus = max(1.0 - smoothstep(1.5, 6.5, piste), smoothstep(-3.9, -0.5, bord));
	nappe = max(nappe, talus * (0.73 + 0.51 * moyen.x));
	libre *= smoothstep(-0.15, 1.08, piste + 0.56 * fin);
	libre *= smoothstep(36.0, 62.0, distance(p, vec2(-180.0, -640.0)));
	libre *= smoothstep(10.0, 20.0, distance(p, vec2(-420.0, 640.0)));
	libre *= smoothstep(13.0, 24.0, distance(p, vec2(374.0, 459.0)));
	// Aire battue des tentes et deux zones déjà rasées par les bêtes.
	if (distance(p, vec2(620.0, 936.0)) < 46.0) {
		float place = min(distance(p, vec2(620.0, 936.0)) - 10.0, distance(p, vec2(604.0, 929.0)) - 7.5);
		place = min(place, distance(p, vec2(632.0, 949.0)) - 7.5);
		libre *= smoothstep(0.0, 4.5, place + fin);
	}
	return libre * clamp(nappe, 0.0, 1.0);
}

// Herbe broutée des deux côtés, jusqu'aux abords de la piste.
float repousse(vec2 p) {
	float pacage = min(distance(p, vec2(641.0, 940.0)), distance(p, vec2(397.0, 96.0)));
	return smoothstep(7.5, 14.0, pacage);
}

// Même proportion de paille et d'herbe verte sous les tiges et sur les trois lots.
vec3 ton_du_pre(vec4 milieu, float grain, float variation) {
	float sec = clamp(0.97 - milieu.a * 0.65 - 0.30 * milieu.b + 0.32 * (grain - 0.5), 0.0, 1.0);
	vec3 vert = mix(vec3(0.085, 0.115, 0.030), vec3(0.17, 0.19, 0.060), variation);
	vec3 orge = mix(vec3(0.34, 0.205, 0.078), vec3(0.56, 0.398, 0.19), variation);
	return mix(vert, orge, sec);
}
