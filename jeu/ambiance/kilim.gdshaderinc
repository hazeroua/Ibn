// Une seule lecture filtrée. Le champ se répète tous les 80 cm.
// Le quatrième lé contient trois galons, raccordés en onglet aux angles.
uniform sampler2DArray kilim : source_color, filter_linear_mipmap_anisotropic, repeat_enable;

vec4 metier(vec3 kil_c, float kil_code, vec2 kil_echelle) {
	float kil_chaine = round(kil_c.b * 255.);
	vec2 kil_taille = vec2(mod(kil_chaine,64.),kil_code-32.) * .1 * kil_echelle;
	return vec4(kil_c.rg*kil_taille,kil_taille);
}

vec3 tisser(vec4 kil_piece, float kil_ton, vec2 kil_dx, vec2 kil_dy) {
	vec2 kil_q = kil_piece.xy - kil_piece.zw*.5;
	vec2 kil_bord = kil_piece.zw*.5 - abs(kil_q);
	float kil_galon = min(min(kil_piece.z,kil_piece.w)*.122,.145);
	float kil_rive = min(kil_bord.x,kil_bord.y);
	vec3 kil_uv = vec3(kil_q*1.25,kil_ton);
	vec2 kil_u = kil_dx*1.25, kil_v = kil_dy*1.25;
	if (kil_rive < kil_galon) {
		bool kil_travers = kil_bord.x < kil_bord.y;
		kil_uv = vec3((kil_travers ? kil_q.y : kil_q.x)*1.25,
			(kil_ton+clamp(kil_rive/kil_galon,.01,.99))/3.,3.);
		vec2 kil_pas = vec2(1.25,1./(3.*kil_galon));
		kil_u = (kil_travers ? kil_dx.yx : kil_dx)*kil_pas;
		kil_v = (kil_travers ? kil_dy.yx : kil_dy)*kil_pas;
	}
	return textureGrad(kilim,kil_uv,kil_u,kil_v).rgb;
}
