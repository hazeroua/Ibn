shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, fog_disabled;

// Les mèches partagent le temps du montage, y compris pendant une pause.
uniform float instant_feu;
uniform bool volutes;
varying flat vec3 feu_forme;

void vertex() {
	feu_forme = INSTANCE_CUSTOM.xyz;
	// Dresser la flamme autour de sa mèche. Garder la verticale du monde
	// même dans la plongée sur la main. Le reste du carré reçoit la fumée.
	vec3 feu_droite = normalize(vec3(INV_VIEW_MATRIX[0].x,0.0,INV_VIEW_MATRIX[0].z));
	vec3 feu_point = MODEL_MATRIX[3].xyz + INSTANCE_CUSTOM.w *
		(feu_droite*((UV.x-0.5)*2.1)+vec3(0.,2.05-2.85*UV.y,0.));
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(feu_point,1.);
}

void fragment() {
	vec2 feu_p = vec2((UV.x-0.5)*2.1,2.05-2.85*UV.y);
	float feu_t = instant_feu+feu_forme.x;
	float feu_vif = sin(5.01*feu_t)+0.61*sin(10.34*feu_t)+0.26*sin(19.7*feu_t);
	float feu_y = feu_p.y/(0.91+0.12*feu_vif);
	float feu_s = 11.0*feu_y-7.9*feu_t;
	float feu_flanc = sin(feu_s+sin(feu_s*0.52+feu_t));
	float feu_vent = 0.13*sin(feu_t*3.1)+0.075*feu_flanc;
	float feu_x = (feu_p.x-feu_vent*feu_y)/feu_forme.y;
	float feu_pli = sin(36.0*feu_x+1.9*feu_s+2.6*feu_flanc);
	// Cœur de la mèche et deux langues plus courtes qui se détachent.
	float feu_bord = abs(feu_x)*4.7+0.075*feu_pli;
	float feu_arc = max(0.,feu_y+0.052*feu_flanc);
	float feu_d = feu_bord+feu_arc*feu_arc+0.84*(1.0-smoothstep(-0.02,0.2,feu_y));
	if (feu_forme.z>0.0) {
		float feu_langue = abs(abs(feu_x+0.038*feu_flanc)-0.165)*9.4;
		feu_d = min(feu_d,feu_langue+1.5*feu_arc+0.22*feu_pli);
	}
	float feu_coeur = (1.0-smoothstep(0.61,1.04,feu_d))*smoothstep(-0.06,0.08,feu_y);
	vec3 feu_ton = mix(vec3(5.1,2.12,0.45),vec3(2.48,0.28,0.012),smoothstep(0.08,0.9,feu_d));
	feu_ton = mix(feu_ton,vec3(1.48,0.105,0.006),smoothstep(0.44,1.05,feu_y));
	// Diffusion locale dans l'air chargé, sans passe plein écran.
	vec2 feu_ecart = (feu_p-vec2(0.,0.27))*vec2(1.,0.83);
	float feu_r = length(feu_ecart);
	float feu_voile = (0.32*exp(-7.3*feu_r)+0.047*exp(-3.2*feu_r))*(1.0-smoothstep(0.65,1.0,feu_r));
	float feu_fumee = 0.0;
	if (volutes && feu_forme.z>0.0 && feu_y>0.4) {
		float feu_roule = 7.0*feu_p.y-1.6*feu_t;
		float feu_trace = feu_p.x-0.13*feu_p.y*sin(feu_roule+sin(feu_roule*0.7));
		float feu_fil = 0.5+0.5*sin(26.0*feu_trace+feu_roule*1.6+sin(feu_roule*2.7));
		feu_fumee = 0.09*feu_forme.z*feu_fil*(1.0-smoothstep(0.,0.32*feu_p.y,abs(feu_trace)))
			*smoothstep(0.4,0.8,feu_y)*(1.0-smoothstep(0.79,2.02,feu_p.y));
	}
	float feu_alpha = min(1.0,feu_coeur+feu_voile+feu_fumee);
	ALBEDO = (feu_ton*feu_coeur + vec3(1.28,0.29,0.036)*feu_voile + vec3(0.34,0.145,0.064)*feu_fumee)/max(feu_alpha,0.0001);
	ALPHA = feu_alpha;
}
