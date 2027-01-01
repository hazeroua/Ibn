// Petits plans d'eau. Coordonnées métriques, sans lecture de l'écran.
// Le reflet dépend du ciel courant, y compris au crépuscule.
void eau_de_puisage(vec2 bassin_plan, float bassin_distance, vec3 bassin_vue, float bassin_bord,
		out vec3 bassin_normale, out vec3 bassin_fond, out vec3 bassin_image) {
	vec2 bassin_pente = vec2(0.);
	float bassin_trait = 0.;
	if (bassin_distance<16.) {
		float bassin_temps = am_vent.z;
		vec2 bassin_phase = bassin_plan*vec2(17.,21.)+bassin_plan.yx*9.;
		bassin_pente = .018*sin(bassin_phase+bassin_temps*1.6)+.012*cos(bassin_phase.yx*2.7-bassin_temps);
		bassin_pente *= 1.-smoothstep(8.,16.,bassin_distance);
		// Réseau d'ondes croisées, très léger au fond et filtré à distance.
		vec2 bassin_croise = bassin_phase*vec2(1.7,1.9)+bassin_pente.yx*28.;
		float bassin_pli = sin(bassin_croise.x+bassin_temps)+cos(bassin_croise.y-bassin_temps*.74);
		float bassin_crete = 1.-smoothstep(.0,.22,abs(bassin_pli));
		bassin_trait = (.55*sin(bassin_phase.x+2.*sin(bassin_phase.y)+bassin_temps)
			+1.9*bassin_crete-.23)*(1.-smoothstep(3.,7.,bassin_distance));
	}
	bassin_normale = normalize(vec3(bassin_pente.x,1.,bassin_pente.y));
	float bassin_angle = clamp(dot(bassin_vue,bassin_normale),0.,1.);
	vec3 bassin_rayon = reflect(-bassin_vue,bassin_normale);
	float bassin_eclat = .08+.64*pow(1.-bassin_angle,4.);
	bassin_image = mix(am_horizon*.53,am_ciel*.51,smoothstep(.15,.83,bassin_rayon.y))*
		bassin_eclat*(.44+.56*bassin_bord);
	bassin_fond = mix(vec3(.026,.058,.052),vec3(.076,.175,.149),bassin_bord)
		*(.94+.08*bassin_trait)*(1.-bassin_eclat);
}
