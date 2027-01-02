vec3 jonc(vec2 kil_j, float kil_pixel) {
	// Deux fréquences croisées en produit formaient un damier sombre.
	// Garder les brins parallèles, avec une légère irrégularité du tressage.
	float kil_fil = 1.-smoothstep(.001,.004,kil_pixel);
	float kil_lien = sin(kil_j.y*736.+.45*sin(kil_j.x*67.));
	float kil_rayure = abs(fract(kil_j.y*5.)-.5);
	vec3 kil_brun = mix(vec3(.172,.069,.023),vec3(.049,.021,.014),
		1.-smoothstep(.025,.037+kil_pixel,kil_rayure));
	return kil_brun*(1.+kil_fil*.085*kil_lien);
}
