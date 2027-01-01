// Microrelief de la chaux, en utilisant les canaux déjà en mémoire.
// La rotation et la déformation par la patine dissocient les deux échelles.
void grain_enduit(vec3 end_p, vec3 end_n, vec4 end_r, float end_pixel,
		inout vec3 end_ton, inout vec3 end_delta) {
	float end_poids = 1.0-smoothstep(.002,.006,end_pixel);
	if (end_poids <= 0.) return;
	vec3 end_u = abs(end_n.x) > abs(end_n.z) ? vec3(0.,0.,1.) : vec3(1.,0.,0.);
	vec2 end_q = vec2(dot(end_u,end_p),end_p.y);
	vec2 end_uv = mat2(vec2(2.83,1.91),vec2(-1.91,2.83))*end_q + end_r.rg*.073;
	float end_lod = max(0.,log2(max(.01,end_pixel*860.)));
	vec4 end_sable = textureLod(mat_reliefs,vec3(end_uv,11.),end_lod);
	vec2 end_nuance = end_sable.rg-.5;
	float end_trait = abs(fract(dot(end_q,vec2(1.73,.54))+.38*end_r.a+.14*end_r.g+.024*end_sable.a)-.5);
	float end_casse = smoothstep(.56,.68,end_r.a)*(1.-smoothstep(.0008,.005+end_pixel,end_trait));
	end_ton *= 1.+(.16*(end_sable.a-.5)-.28*end_casse)*end_poids;
	end_delta += (end_nuance.x*end_u+vec3(0.,end_nuance.y,0.))*.39*end_poids;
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
