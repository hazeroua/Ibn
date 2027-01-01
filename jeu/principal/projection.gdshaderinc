// x : mètres par mètre de hauteur au début du fondu, y : fin relative,
// z : précision demandée, w : densité. Les trois points suivent la chaussée.
uniform vec4 vue_projection = vec4(310.0,1.18,1.0,1.0);
uniform vec4 vue_axe;
uniform vec4 vue_suite;

float vue_segment(vec2 vue_point, vec2 vue_a, vec2 vue_b) {
	vec2 vue_vecteur = vue_b-vue_a;
	vec2 vue_ecart = vue_point-vue_a;
	float vue_u = clamp(dot(vue_ecart,vue_vecteur)/max(.001,dot(vue_vecteur,vue_vecteur)),0.,1.);
	return length(vue_ecart-vue_vecteur*vue_u);
}

float vue_priorite(vec2 vue_pied) {
	if (vue_suite.z<=0.) return 0.;
	float vue_rive = min(vue_segment(vue_pied,vue_axe.xy,vue_axe.zw),
		vue_segment(vue_pied,vue_axe.zw,vue_suite.xy));
	return vue_suite.z*(1.-smoothstep(5.,16.,vue_rive));
}

float vue_portee(float vue_hauteur) {
	return vue_hauteur*vue_projection.x;
}

float vue_presence(float vue_hauteur_objet, float vue_distance_objet) {
	float vue_debut = max(.01,vue_portee(vue_hauteur_objet));
	return 1.-smoothstep(vue_debut,vue_debut*vue_projection.y,vue_distance_objet);
}

float vue_detail(vec2 vue_sol) {
	return vue_projection.z*(1.-.18*vue_suite.z+.63*vue_priorite(vue_sol));
}
