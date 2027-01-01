shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;

float relief_damas(float i) {
	return fract(sin(53.78*i+42.15)*743.94);
}

void fragment() {
	vec2 nuit_p = (UV-vec2(0.5))*vec2(26.0,-14.0);
	float nuit_x = nuit_p.x;
	float nuit_y = nuit_p.y;
	float nuit_brume = exp(-1.04*abs(nuit_y-0.31));
	vec3 nuit_ciel = mix(vec3(0.004,0.011,0.038),vec3(0.074,0.143,0.226),nuit_brume);
	float nuit_loin = 0.51+0.12*sin(2.4*nuit_x)+0.085*relief_damas(floor(nuit_x*6.0));
	nuit_ciel = mix(vec3(0.029,0.055,0.10),nuit_ciel,smoothstep(nuit_loin-0.028,nuit_loin+0.028,nuit_y));
	float nuit_travee = nuit_x*0.68+0.28;
	float nuit_tour = step(abs(fract(nuit_travee)-0.5),0.108);
	float nuit_haut = 0.265+0.036*sin(nuit_x*3.1)+nuit_tour*(0.205+0.11*relief_damas(floor(nuit_travee)));
	nuit_haut += 0.055*step(0.49,fract(nuit_x*9.6));
	vec3 nuit_mur = vec3(0.004,0.009,0.021)+vec3(0.009,0.014,0.024)*smoothstep(-0.5,0.43,nuit_y);
	vec3 nuit_ton = mix(nuit_mur,nuit_ciel,smoothstep(nuit_haut-0.009,nuit_haut+0.009,nuit_y));
	float nuit_rang = nuit_x*2.35;
	float nuit_graine = relief_damas(floor(nuit_rang));
	vec2 nuit_delta = vec2((fract(nuit_rang)-0.18-0.63*nuit_graine)/2.35,nuit_y+0.18-0.35*nuit_graine);
	float nuit_feu = smoothstep(0.23,0.46,nuit_graine)*(0.86+0.14*sin(4.0*TIME+67.0*nuit_graine));
	nuit_ton *= vec3(0.31,0.26,0.23);
	nuit_ton += vec3(1.0,0.37,0.085)*nuit_feu*(1.12*exp(-2400.0*dot(nuit_delta,nuit_delta))+0.056*exp(-22.0*length(nuit_delta)));
	ALBEDO = nuit_ton;
}
