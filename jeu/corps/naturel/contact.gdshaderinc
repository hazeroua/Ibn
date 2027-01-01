// Repère du squelette, en mètres, après les os et les formes de l'habit.
// w du coude = rayon de manche, w du bout = rayon de paume.
instance uniform vec4 nat_coude_g = vec4(0.);
instance uniform vec4 nat_coude_d = vec4(0.);
instance uniform vec4 nat_poignet_g = vec4(0.);
instance uniform vec4 nat_poignet_d = vec4(0.);
instance uniform vec4 nat_bout_g = vec4(0.);
instance uniform vec4 nat_bout_d = vec4(0.);
instance uniform vec4 nat_axe = vec4(0.);

instance uniform vec4 nat_genou = vec4(0.);

float nat_enfoncement(vec3 nat_p, vec3 nat_a, vec3 nat_b, float nat_r, vec3 nat_vers) {
	vec3 nat_segment = nat_b - nat_a;
	float nat_u = clamp(dot(nat_p - nat_a, nat_segment) / max(.0001,dot(nat_segment,nat_segment)),0.,1.);
	vec3 nat_ecart = nat_p - (nat_a + nat_segment * nat_u);
	float nat_profond = dot(nat_ecart,nat_vers);
	vec3 nat_lateral = nat_ecart - nat_vers * nat_profond;
	float nat_carre = dot(nat_lateral,nat_lateral);
	float nat_limite = nat_r * nat_r;
	float nat_bord = 1. - smoothstep(nat_limite*.68,nat_limite*1.65,nat_carre);
	float nat_contact = sqrt(max(0.,nat_limite - nat_carre*.64)) - nat_profond;
	return nat_bord * clamp(nat_contact,0.,.086) * smoothstep(-.115,-.045,nat_profond);
}

vec3 nat_recul(vec3 nat_v,vec2 nat_uv,vec2 nat_pli,float nat_bain) {
	// L’appui cousu sur le genou ou le giron inclut déjà la compression.
	if (abs(nat_axe.w) == 2.4) return nat_v;
	if (nat_axe.w == 3. && nat_poignet_g.w > 0.) return nat_v;
	bool nat_manche = nat_uv.x < .382 && nat_uv.y > .556;
	if (abs(nat_axe.w) < .5 || (nat_manche && nat_bain < .75) || nat_bain < .25 || (nat_bain >= .75 && nat_axe.w >= 0.) || nat_v.y > 1.53) return nat_v;
	bool nat_cape = nat_uv.x > .561 || (nat_uv.y > .556 && nat_uv.x > .388);
	vec3 nat_local = nat_v - nat_axe.xyz;
	if (nat_axe.w == 2. && !nat_cape) {
		// Réserver l'épaisseur des deux étoffes sous le manteau.
		float nat_bas = 1. - smoothstep(-.23,.14,nat_local.y);
		nat_v.xz -= nat_local.xz*vec2(.085,.22)*nat_bas;
	}
	if (nat_axe.w > 4.) {
		// Le patron accroupi est symétrique. Le genou le plus haut
		// emporte le pan de son côté avant le contact avec la main.
		vec3 nat_ecart_genou = nat_genou.xyz - nat_axe.xyz;
		float nat_cote = sign(nat_ecart_genou.x);
		float nat_pan = nat_cote > 0. ? nat_pli.y : nat_pli.x;
		nat_v += nat_pan*vec3(nat_cote*.106,nat_ecart_genou.y+.31,nat_ecart_genou.z+.162);
	}
	vec3 nat_dedans = nat_axe.xyz - nat_v;
	nat_dedans.y *= .19;
	// Sur les genoux la pression vient du haut.
	nat_dedans.y -= smoothstep(.16,.34,abs(nat_dedans.z))*.24;
	nat_dedans = normalize(nat_dedans+vec3(0.,-.001,0.));
	if (nat_axe.w < 0.) nat_dedans = vec3(0.,-1.,0.);
	float nat_g = nat_enfoncement(nat_v,nat_coude_g.xyz,nat_poignet_g.xyz,nat_coude_g.w,nat_dedans);
	float nat_d = nat_enfoncement(nat_v,nat_coude_d.xyz,nat_poignet_d.xyz,nat_coude_d.w,nat_dedans);
	nat_g = max(nat_g,nat_enfoncement(nat_v,nat_poignet_g.xyz,nat_bout_g.xyz,nat_bout_g.w,nat_dedans));
	nat_d = max(nat_d,nat_enfoncement(nat_v,nat_poignet_d.xyz,nat_bout_d.xyz,nat_bout_d.w,nat_dedans));
	return nat_v + nat_dedans*max(nat_g,nat_d);
}


// Semelle teintée et fil ciré, sans nouvelle texture.
vec3 nat_cuir(vec2 nat_carte,vec3 nat_ton) {
	float nat_lisere = smoothstep(3.77,3.98,nat_carte.y)*(1.-smoothstep(4.,4.13,nat_carte.y));
	float nat_profil = smoothstep(4.05,4.14,nat_carte.y);
	float nat_fil = 1.-smoothstep(.032,.086,abs(nat_carte.y-3.77));
	float nat_point = smoothstep(.02,.26,sin(427.2566*nat_carte.x));
	float nat_grain = texture(armures,vec3(nat_carte*vec2(13.,.84),0.)).a - .5;
	vec3 nat_brun = mix(nat_ton*(1.+nat_grain*.48),vec3(.044,.018,.009),nat_profil);
	return nat_brun + vec3(.155,.081,.037)*(nat_lisere+nat_point*nat_fil);
}

// Le long de la cuisse, presser vers la hanche et non vers la poitrine.
// La génératrice intérieure de la capsule est tangente aux doigts repliés.
// Le rayon croît à l'approche du côté de la main, puis s'amortit dans le pli.
vec3 nat_flanc(vec3 nat_sommet,vec2 nat_patron) {
	if (nat_axe.w!=3. || nat_poignet_g.w<=0. || nat_sommet.y>1.3 || nat_patron.x<0.) return nat_sommet;
	if (nat_patron.x<.383 && nat_patron.y>.556 && nat_patron.y<.824) return nat_sommet;
	bool nat_est_droite=nat_sommet.x>nat_axe.x;
	vec4 nat_base=nat_est_droite?nat_poignet_d:nat_poignet_g;
	vec4 nat_fin=nat_est_droite?nat_bout_d:nat_bout_g;
	vec3 nat_haut=nat_est_droite?nat_coude_d.xyz:nat_coude_g.xyz;
	float nat_signe=nat_est_droite?1.:-1.;
	vec2 nat_longueur=nat_fin.yz-nat_base.yz;
	float nat_fraction=clamp(dot(nat_sommet.yz-nat_base.yz,nat_longueur)/max(.0001,dot(nat_longueur,nat_longueur)),0.,1.);
	float nat_portee=distance(nat_sommet.yz,nat_base.yz+nat_fraction*nat_longueur);
	float nat_descente=1.-smoothstep(.096,.174,nat_portee);
	float nat_plan=max(nat_base.w,nat_fin.w-.28*nat_sommet.y);
	float nat_route=max(0.,nat_signe*nat_sommet.x-nat_plan);
	vec3 nat_pression=vec3(-nat_signe,0.,0.);
	float nat_manchette=nat_enfoncement(nat_sommet,nat_haut,nat_base.xyz,.046,nat_pression);
	nat_sommet.x-=nat_signe*max(nat_route*nat_descente,nat_manchette);
	return nat_sommet;
}