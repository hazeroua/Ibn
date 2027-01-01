// Microrelief de la chaux, en utilisant les canaux déjà en mémoire.
// La rotation et la déformation par la patine dissocient les deux échelles.
void grain_enduit(vec3 end_p, vec3 end_n, vec4 end_r, float end_pixel,
		inout vec3 end_ton, inout vec3 end_delta) {
	float end_poids = 1.-smoothstep(.0022,.006,end_pixel);
	if (end_poids <= 0.) return;
	vec3 end_u = abs(end_n.x) > abs(end_n.z) ? vec3(0.,0.,1.) : vec3(1.,0.,0.);
	vec3 end_v = abs(end_n.y) > .72 ? vec3(end_u.z,0.,end_u.x) : vec3(0.,1.,0.);
	vec2 end_q = vec2(dot(end_u,end_p),dot(end_v,end_p));
	// Deux lectures de la même planche, tournées dans des sens opposés.
	// La première donne les trous de taloche, la seconde le sable fin.
	vec2 end_uv = mat2(vec2(.81,.57),vec2(-.57,.81))*end_q + end_r.rg*.051;
	float end_lod = max(0.,log2(max(.01,end_pixel*512.)));
	vec4 end_crepi = textureLod(mat_reliefs,vec3(end_uv,11.),end_lod);
	vec2 end_zoom = mat2(vec2(2.36,-1.3),vec2(1.3,2.36))*end_q+.016*end_crepi.rg;
	vec4 end_sable = textureLod(mat_reliefs,vec3(end_zoom,2.),end_lod+1.04);
	vec2 end_nuance = (end_sable.rg-.5)*.64+(end_crepi.rg-.5)*.47;
	float end_pore = smoothstep(.10,.29,length(end_nuance));
	float end_trait = abs(fract(dot(end_q,vec2(1.73,.54))+.38*end_r.a+.14*end_r.g+.024*end_crepi.a)-.5);
	float end_casse = smoothstep(.56,.68,end_r.a)*(1.-smoothstep(.0008,.005+end_pixel,end_trait));
	float end_pied = (1.-smoothstep(.04,.31+.24*end_crepi.a,end_p.y))*(1.-abs(end_n.y));
	float end_grain = dot(end_nuance,vec2(.51,-.39))-.17*end_pore-.28*end_casse;
	end_ton *= 1.+end_poids*(end_grain-vec3(.17,.23,.27)*end_pied);
	end_delta += (end_nuance.x*end_u+end_nuance.y*end_v)*.87*end_poids;
}

// Mesures en mètres. Filtrage progressif avant que la maille ne scintille.
void fibres_objet(int art_code, vec3 art_p, vec3 art_n, float art_d, float art_pixel,
		inout vec3 art_ton, inout vec3 art_delta) {
	if (art_d > 5.0) return;
	vec2 art_plan = abs(art_n.y) > 0.72 ? art_p.xz :
		(abs(art_n.x) > abs(art_n.z) ? art_p.zy : art_p.xy);
	float art_pres = (1.0 - smoothstep(2.4,5.0,art_d)) * (1.0-smoothstep(.003,.007,art_pixel));
	if (art_code == 4) {
		// Éclisses de 9 mm et montants tous les 16 mm. Le passage dessus
		// puis dessous alterne au rang suivant. Bord roulé en biais.
		vec2 art_uv = art_plan / vec2(.016,.009);
		float art_ond = sin(PI*art_uv.x)*sin(PI*art_uv.y);
		float art_lien = cos(6.28318*art_uv.y + .58*art_ond);
		float art_tors = sin((art_plan.x + .68*art_plan.y)*570.0);
		float art_ourlet = smoothstep(.44,.84,abs(art_n.y));
		float art_fil = mix(.14*art_ond + .13*art_lien,.21*art_tors,art_ourlet);
		art_ton *= 1.0 + art_fil*art_pres;
		art_delta += vec3(.14*art_ond,.37*art_fil,.09*art_ond)*art_pres;
	} else if (art_code == 5) {
		float art_fin = 1.0-smoothstep(.001,.0035,art_pixel);
		vec2 art_fil = sin(art_plan*vec2(1510.,1740.));
		art_ton *= 1.0+.14*art_fin*art_fil.x*art_fil.y;
	} else if (art_code == 1) {
		float art_strie = sin(art_p.y*790.+.7*sin(art_p.x*19.+art_p.z*8.));
		art_ton *= 1.0+.038*art_strie*art_pres;
		art_delta.y += .055*art_strie*art_pres;
	}
}
