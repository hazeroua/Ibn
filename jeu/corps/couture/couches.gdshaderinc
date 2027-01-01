// Repère du squelette après mélange des poses. Les extrémités, rayons
// et la pression de la main sont communs au lecteur d'animations.
#include "res://corps/naturel/contact.gdshaderinc"
instance uniform vec4 cou_haut_g = vec4(0.);
instance uniform vec4 cou_haut_d = vec4(0.);
instance uniform vec4 cou_bas_g = vec4(0.);
instance uniform vec4 cou_bas_d = vec4(0.);

vec3 cou_manche(vec3 cou_p,vec4 cou_el,vec4 cou_po) {
	vec3 cou_segment=cou_po.xyz-cou_el.xyz;
	float cou_fraction=clamp(dot(cou_p-cou_el.xyz,cou_segment)/max(.001,dot(cou_segment,cou_segment)),0.,1.);
	vec3 cou_d=cou_p-cou_el.xyz-cou_fraction*cou_segment;
	float cou_r=length(cou_d);
	float cou_min=mix(cou_el.w,.041,cou_fraction);
	return cou_p+cou_d*max(0.,cou_min/max(.001,cou_r)-1.);
}

// La demi-capsule du genou prolonge le support de la cuisse. Le lé glisse
// vers l'extérieur selon la pente du giron, sans écarter les deux jambes.
vec3 cou_cuisse(vec3 cou_p, vec4 cou_h, vec4 cou_k, float cou_plus, float cou_face) {
	vec3 cou_u=cou_k.xyz-cou_h.xyz;
	float cou_t=clamp(dot(cou_p-cou_h.xyz,cou_u)/max(.0001,dot(cou_u,cou_u)),0.,1.);
	vec3 cou_n=cou_face*normalize(vec3(0.,-cou_u.z,cou_u.y)+vec3(0.,0.,-.000001));
	vec3 cou_d=cou_p-mix(cou_h.xyz,cou_k.xyz,cou_t);
	float cou_z=dot(cou_d,cou_n);
	float cou_r=mix(cou_h.w,cou_k.w,cou_t)+cou_plus;
	// La toile est tendue entre les genoux écartés. Prolonger la portée
	// latérale sur les triangles qui relient le tablier aux deux coutures.
	float cou_large=smoothstep(.10,.214,abs(cou_u.x))*smoothstep(.27,.65,cou_t);
	cou_large=max(cou_large,.83*smoothstep(.65,.94,cou_t));
	if (nat_axe.w < -2.5) cou_large=max(cou_large,1.31*smoothstep(.57,.90,cou_t));
	if (cou_face<0.) cou_large=max(cou_large,1.59*smoothstep(.28,.80,cou_t)*smoothstep(.086,.154,abs(cou_u.x)));
	float cou_x2=max(0.,dot(cou_d,cou_d)-cou_z*cou_z)*mix(.83,.37,cou_large);
	float cou_lim=sqrt(max(0.,cou_r*cou_r-cou_x2*.64));
	float cou_bord=1.-smoothstep(.76,1.56,cou_x2/(cou_r*cou_r));
	// Le flanc retombe de part et d'autre d'une cuisse horizontale.
	// Sur un banc le tibia part vers le bas et n'appuie plus sur le pan.
	float cou_pose=step(0.,cou_face)*step(nat_axe.w,-.5)*step(-2.5,nat_axe.w)*smoothstep(.115,.046,abs(cou_u.y))*smoothstep(.148,.09,abs(cou_u.x));
	cou_bord*=1.-cou_pose*smoothstep(.031,.094,abs(cou_d.x));
	return cou_p+cou_n*(cou_bord*clamp(cou_lim-cou_z,0.,.131)*smoothstep(-.178,-.083,cou_z));
}

vec3 cou_habiller(vec3 cou_v,vec2 cou_type,vec2 cou_carte,float cou_teinte) {
	if (abs(nat_axe.w)<.5 || cou_carte.x<0.) return cou_v;
	if (cou_type.x==0.) {
		// Robes longues sans seroual. Leur jupe et leurs manches
		// utilisent les mêmes capsules de contact de proximité.
		if (cou_carte.x<=0.) return cou_v;
		if (cou_carte.x<.383 && cou_carte.y>.556 && cou_carte.y<.824) cou_type=vec2(2.,0.);
		else cou_type=vec2(2.,-1.);
	}
	if (cou_type.x<1.5 || cou_type.x>5.5) return cou_v;
	if (cou_type.x==2. && cou_type.y==0.) {
		// La capsule porte la manche jusqu'à l'avant-dernier rang.
		// Le poignet cousu suit les os en bloc. Projeter séparément
		// ses trois lèvres sur le même rayon retournerait la doublure.
		if (cou_carte.y>=.8125 && cou_carte.y<.824) return cou_v;
		if (cou_carte.y>.55 || cou_v.y<nat_axe.y+.21) {
			cou_v=cou_manche(cou_v,nat_coude_g,nat_poignet_g);
			cou_v=cou_manche(cou_v,nat_coude_d,nat_poignet_d);
		}
		return cou_v;
	}
	if (cou_haut_g.w>.001 && abs(cou_type.y)>=1. && cou_type.x<3.5) {
		if (abs(cou_type.y)==2. && nat_axe.w>0.) {
			// Le flanc passe sur la face externe de la jambe écartée.
			bool cou_droite=cou_v.x>nat_axe.x;
			vec3 cou_b=cou_droite ? cou_haut_d.xyz : cou_haut_g.xyz;
			vec3 cou_a=(cou_droite ? cou_bas_d.xyz : cou_bas_g.xyz)-cou_b;
			float cou_l=clamp(dot(cou_v-cou_b,cou_a)/max(.001,dot(cou_a,cou_a)),0.,1.);
			float cou_s=cou_droite ? 1. : -1.;
			float cou_ecart=cou_s*(cou_v.x-cou_b.x-cou_l*cou_a.x);
			cou_v.x+=cou_s*clamp(.131-cou_ecart,0.,.108)*smoothstep(.067,.153,abs(cou_a.x))*smoothstep(.24,.57,cou_l);
		}
		float cou_plus=cou_type.x==3. ? .022 : (cou_type.y==-1. ? .012 : 0.);
		// Le dos résiste dans l'autre sens. Les points communs du flanc
		// (fil -2) suivent la même normale que le devant.
		float cou_face=cou_type.y==-1. ? -1. : 1.;
		if (cou_face<0.) {
			float cou_ouverture=cou_v.x<nat_axe.x ? cou_bas_g.x-cou_haut_g.x : cou_bas_d.x-cou_haut_d.x;
			cou_plus+=.028*smoothstep(.11,.18,abs(cou_ouverture));
		}
		cou_v=cou_cuisse(cou_v,cou_haut_g,cou_bas_g,cou_plus,cou_face);
		cou_v=cou_cuisse(cou_v,cou_haut_d,cou_bas_d,cou_plus,cou_face);
	}
	// Dernier appui. La paume comprime la laine, pas le pantalon entier.
	vec3 cou_retour=nat_recul(cou_v,cou_carte,vec2(0.),cou_teinte)-cou_v;
	float cou_course=length(cou_retour);
	float cou_max=.009+.056*smoothstep(.04,.085,cou_course);
	return cou_v+cou_retour*min(1.,cou_max/max(.0001,cou_course));
}
