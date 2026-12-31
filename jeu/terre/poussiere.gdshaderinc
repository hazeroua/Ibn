// Diffusion vers l'astre bas. L'épaisseur augmente entre deux rangées
// d'arbres, puis rejoint la brume du monde. Aucun volume ni passe de plus.
// `vers_astre` : ne pas l’appeler comme un réglage de l’herbe, le moteur prendrait ce réglage à la place.
vec4 poussiere_doree(vec4 voile, vec3 vue, float d, vec2 lieu) {
	float jour = smoothstep(-0.025, 0.12, ciel_soleil.y) * (1.0 - smoothstep(0.20, 0.72, ciel_soleil.y));
	float devant = max(0.0, dot(vue, ciel_soleil));
	float vers_astre = devant * devant * devant;
	float pays = smoothstep(0.0, 32.0, max(abs(lieu.x) - 172.0, abs(lieu.y) - 152.0));
	float profondeur = smoothstep(5.0, 85.0, d) * (1.0 - smoothstep(200.0, 620.0, d));
	float epaisseur = profondeur * pays * jour * (0.048 + 0.19 * vers_astre) * (1.0 - ciel_voile * 0.68);
	vec3 lumiere = mix(am_horizon, am_halo, 0.32 + 0.56 * vers_astre);
	float a = voile.a + (1.0 - voile.a) * epaisseur;
	return vec4(mix(voile.rgb, lumiere, epaisseur / max(a, 0.0001)), a);
}
