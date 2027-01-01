shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, fog_disabled, shadows_disabled;
#include "res://lumiere/pluie/couvert.gdshaderinc"
global uniform vec3 am_horizon;
global uniform vec3 am_ciel;
uniform sampler2D profondeur_av : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler2D flaques_av : filter_linear, repeat_disable;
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

bool bassin_av(vec3 point_av) {
	for (int b_av=0;b_av<nb_bassins;b_av++) {
		vec4 eau_av = eaux_av[b_av];
		if (abs(point_av.y-eau_av.y)>.025) continue;
		vec2 relatif_av = abs(point_av.xz-eau_av.xz);
		float bord_av = eau_av.w<0. ? max(relatif_av.x,relatif_av.y) : length(relatif_av);
		if (bord_av<abs(eau_av.w)) return true;
	}
	return false;
}

// L'eau du sol seule diffuse au bord de l'abri. Comparer les hauteurs
// avant le filtrage, sinon un toit très haut élargirait la zone sèche.
// Noyau quadratique continu sur trois cases, centré sur le texel courant.
float sol_expose_av(vec2 coord_av, float niveau_av) {
	vec2 grille_av = vec2(textureSize(av_toits,0));
	vec2 case_sol_av = floor(coord_av*grille_av);
	vec2 part_av = fract(coord_av*grille_av);
	vec2 gauche_av = .5*(1.-part_av)*(1.-part_av);
	vec2 droite_av = .5*part_av*part_av;
	vec2 milieu_av = 1.-gauche_av-droite_av;
	vec3 wx_av = vec3(gauche_av.x,milieu_av.x,droite_av.x);
	vec3 wy_av = vec3(gauche_av.y,milieu_av.y,droite_av.y);
	float libre_sol_av = 0.;
	for (int ligne_av=0;ligne_av<3;ligne_av++) {
		for (int col_av=0;col_av<3;col_av++) {
			vec2 uv_sol_av = (case_sol_av+vec2(float(col_av),float(ligne_av))-.5)/grille_av;
			float toit_sol_av = textureLod(av_toits,uv_sol_av,0.).r*31.875;
			libre_sol_av += wx_av[col_av]*wy_av[ligne_av]*step(toit_sol_av,niveau_av+.28);
		}
	}
	return smoothstep(.16,1.,libre_sol_av);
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
	// Voiles irréguliers dans l'air. La profondeur épargne les façades proches.
	float angle_av = atan(dir_av.z,dir_av.x)*38.+TIME*.34;
	float bandes = .85+.08*sin(angle_av*2.)+.07*sin(5.*angle_av+.6*sin(3.*angle_av));
	float brume = (1.-exp(-.012*max(0.,d-5.)))*.46*etat_av.x*bandes;
	brume *= 1.-smoothstep(.06,.68,dir_av.y);
	vec3 lumiere_av = am_horizon*vec3(.54,.65,.76)+am_ciel*.12;
	float ombre = .0;
	float reflet = .0;
	if (d<48. && horizontal>.34) {
		float plafond_av = av_plafond(p.xz);
		vec2 lieu_av = av_coord(p.xz);
		bool ville_av = min(lieu_av.x,lieu_av.y)>0. && max(lieu_av.x,lieu_av.y)<1.;
		float sol_av = ville_av ? 1.-smoothstep(.12,.29,abs(p.y-av_echelle.x)) : 1.;
		float dessus = 1.-smoothstep(.26,.65,abs(plafond_av-p.y));
		float libre_av = step(plafond_av-.28,p.y);
		if (ville_av && sol_av>.0 && d<26.) {
			float doux_av = sol_expose_av(lieu_av,p.y-av_echelle.x);
			libre_av = mix(libre_av,doux_av,sol_av*(1.-smoothstep(18.,26.,d)));
		}
		float film = libre_av*max(sol_av,dessus)*smoothstep(.34,.83,horizontal)*(1.-smoothstep(26.,48.,d));
		ombre = etat_av.y*film*.52;
		if (ville_av && d<15. && horizontal>.85 && libre_av>.5 && sol_av<.5 && bassin_av(p)) {
			ombre = .12*etat_av.x;
			if (etat_av.w>=1.) {
				float cercles = impact_av(p.xz*1.72)+.53*impact_av(p.zx*2.44+5.33);
				ombre += etat_av.x*.45*impact_av(p.xz*1.72+vec2(.01,.014));
				reflet = etat_av.x*cercles;
			}
		} else if (film>.001 && sol_av>.01 && ville_av && d<21.) {
			// Même canal que lire_fin dans nappe.gdshaderinc, positif dans les creux.
			vec2 taille_av = vec2(textureSize(flaques_av,0));
			vec2 uv_av = (lieu_av*(taille_av-1.)+.5)/taille_av;
			float h_av = (textureLod(flaques_av,uv_av,0.).b*255.-128.)/2048.;
			// La microtopographie disjoint les flaques entre deux pavés.
			float micro_av = .004*sin(11.*p.x+sin(7.*p.z))+.004*sin(8.*p.z-2.7*p.x);
			float nappe_av = smoothstep(-.006,.006,h_av+micro_av+.011*etat_av.z)*etat_av.z;
			float rasant_av = pow(1.-abs(dir_av.y),3.);
			float miroir_av = 1.;
			if (etat_av.w>=2. && nappe_av>.02) {
				// Les bords de toit interrompent le reflet du ciel.
				vec3 echantillon_av = p+reflect(dir_av,vec3(0.,1.,0.))*(6.+micro_av*91.);
				float mur_av = av_plafond(echantillon_av.xz);
				miroir_av = mix(.23,1.,smoothstep(-.45,.16,echantillon_av.y-mur_av));
			}
			reflet = (.019+.34*rasant_av)*nappe_av*miroir_av;
			if (etat_av.w>=1. && etat_av.x>.01 && d<13.) {
				float saut = impact_av(mat2(vec2(1.62,1.14),vec2(-1.14,1.62))*p.xz);
				reflet += etat_av.x*saut*(.019+.42*nappe_av)*(1.-smoothstep(8.,13.,d));
			}
			reflet *= film*(1.-smoothstep(14.,21.,d));
		}
	}
	float somme = min(.91,ombre+reflet+brume);
	ALBEDO = (lumiere_av*brume+(am_ciel*.39+am_horizon*.74)*reflet)/max(.0001,somme);
	ALPHA = somme;
}
