shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, fog_disabled, shadows_disabled;
#include "res://lumiere/pluie/couvert.gdshaderinc"
global uniform vec3 am_horizon;
global uniform vec3 am_ciel;
uniform sampler2D profondeur_av : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler2D relief_av : filter_linear, repeat_disable;
uniform sampler2D bruit_av : filter_linear, repeat_enable;
uniform vec2 terrain_av; // échelle du relief commun et altitude de repli
uniform bool abris_av;
uniform int nb_bassins;
uniform vec4 eaux_av[12];
uniform vec4 etat_av; // intensité, mouillage, eau accumulée, qualité

void vertex() {
	POSITION = vec4(VERTEX.xy,1.,1.);
}

float grain_av(vec2 q) {
	vec3 b = fract(q.xyx*vec3(.1031,.103,.0973));
	b += dot(b,b.yzx+33.33);
	return fract((b.x+b.y)*b.z);
}

// Un impact décentré par cellule. Les deux anneaux se perdent en s'élargissant.
float impact_av(vec2 q) {
	vec2 case_av = floor(q);
	float germe = grain_av(case_av);
	float age = fract(TIME*(1.9+germe)+germe*13.);
	float frein = 1.-smoothstep(.22,.98,age);
	vec2 centre_av = vec2(germe,grain_av(case_av.yx+12.))*.44+.28;
	float rayon = length(fract(q)-centre_av);
	float onde = abs(rayon-age*(.175+.1*germe));
	frein *= smoothstep(.015,.1,age)*(.35+.65*germe);
	return frein*((1.-smoothstep(.002,.027,onde))+.45*(1.-smoothstep(.001,.014,abs(onde-.036))));
}

vec4 bassin_av(vec3 point_av) {
	for (int b_av=0;b_av<nb_bassins;b_av++) {
		vec4 eau_av = eaux_av[b_av];
		if (abs(point_av.y-eau_av.y)>.025) continue;
		vec2 relatif_av = abs(point_av.xz-eau_av.xz);
		float bord_av = eau_av.w<0. ? max(relatif_av.x,relatif_av.y) : length(relatif_av);
		if (bord_av<abs(eau_av.w)) return eau_av;
	}
	return vec4(0.);
}

void fragment() {
	float z_av = textureLod(profondeur_av,SCREEN_UV,0.).x;
	vec4 vue_av = INV_PROJECTION_MATRIX*vec4(SCREEN_UV*2.-1.,z_av,1.);
	vec3 vue = vue_av.xyz/max(.00001,vue_av.w);
	vec3 rayon_av = mat3(INV_VIEW_MATRIX)*vue;
	float d = length(vue);
	vec3 p = CAMERA_POSITION_WORLD+rayon_av;
	vec3 dir_av = normalize(rayon_av);
	vec3 plan_av = cross(dFdx(rayon_av),dFdy(rayon_av));
	float horizontal = abs(plan_av.y)/max(1e-10,length(plan_av));
	// Voile gris dans l'air. La profondeur épargne les façades proches.
	float brume = (1.-exp(-.012*max(0.,d-5.)))*.40*etat_av.x;
	brume *= 1.-smoothstep(.06,.68,dir_av.y);
	vec3 lumiere_av = am_horizon*vec3(.54,.65,.76)+am_ciel*.12;
	float ombre = .0;
	float reflet = .0;
	if (d<48.) {
		// Tout ce qui écrit la profondeur reçoit le même film, y compris les
		// tiges verticales. La pente module le ruissellement et les reflets.
		vec4 bassin = horizontal>.8 ? bassin_av(p) : vec4(0.);
		float libre_av = abris_av ? av_exposition(bassin.w!=0. ? bassin.xyz : p) : 1.;
		float film = libre_av*(1.-smoothstep(26.,48.,d));
		ombre = etat_av.y*film*mix(.17,.43,smoothstep(.15,.83,horizontal));
		if (bassin.w!=0.) {
			float pluie_av = etat_av.x*libre_av*(1.-smoothstep(11.,16.,d));
			ombre = .12*pluie_av;
			reflet = .034*pluie_av;
			if (etat_av.w>=1.) {
				float cercles = impact_av(p.xz*1.72)+.53*impact_av(p.zx*2.44+5.33);
				ombre += pluie_av*.14*impact_av(p.xz*1.72+vec2(.01,.014));
				reflet += pluie_av*.23*cercles;
			}
		} else if (film>0. && horizontal>.8 && d<21.) {
			float sol_av = terrain_av.x>0. ? textureLod(relief_av,p.xz*terrain_av.x+.5,0.).r : terrain_av.y;
			float ecart_av = p.y-sol_av;
			float sol_proche_av = 1.-smoothstep(.07,.22,abs(ecart_av));
			vec2 bruit_sol_av = textureLod(bruit_av,p.xz*.196,0.).rg-.48;
			float micro_av = .017*bruit_sol_av.g;
			// La pente du terrain retient l'eau dans les points bas. Une
			// terrasse aussi garde de petites mares, discontinues et moins profondes.
			float creux_av = -.0125-.095*ecart_av*sol_proche_av+.052*bruit_sol_av.r;
			float nappe_av = smoothstep(-.006,.006,creux_av+micro_av+.011*etat_av.z)*etat_av.z*mix(.48,1.,sol_proche_av);
			float rasant_av = pow(1.-abs(dir_av.y),3.);
			float miroir_av = 1.;
			if (abris_av && etat_av.w>=2. && nappe_av>0.) {
				vec3 echantillon_av = p+reflect(dir_av,vec3(0.,1.,0.))*(6.+micro_av*91.);
				float mur_av = av_plafond(echantillon_av.xz);
				miroir_av = mix(.23,1.,smoothstep(-.45,.16,echantillon_av.y-mur_av));
			}
			reflet = (.035+.19*rasant_av)*nappe_av*miroir_av;
			if (etat_av.w>=1. && etat_av.x>0. && d<13.) {
				float saut = impact_av(mat2(vec2(1.62,1.14),vec2(-1.14,1.62))*p.xz);
				reflet += etat_av.x*saut*(.014+.16*nappe_av)*(1.-smoothstep(8.,13.,d));
			}
			reflet *= film*smoothstep(.8,.96,horizontal)*(1.-smoothstep(14.,21.,d));
		}
	}
	float somme = min(.91,ombre+reflet+brume);
	ALBEDO = (lumiere_av*brume+(am_ciel*.39+am_horizon*.74)*reflet)/max(.0001,somme);
	ALPHA = somme;
}
