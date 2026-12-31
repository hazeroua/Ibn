shader_type spatial;
#include "res://ambiance/surface.gdshaderinc"
uniform sampler2DArray patine : filter_linear_mipmap, repeat_enable;
uniform vec4 bassin; // demi-largeur intérieure, rayon de coupe, lobes, horizon
uniform bool carre;
varying vec3 ici;
varying float proche;

void vertex() {
	ici = VERTEX;
	proche = 1.0-smoothstep(11.0,15.0,distance(CAMERA_POSITION_WORLD,MODEL_MATRIX[3].xyz));
	v_reflet = 1.0;
	v_lustre = 0.0;
}

void fragment() {
	vec3 monde = MODEL_MATRIX[3].xyz+ici;
	vec3 regard = normalize(CAMERA_POSITION_WORLD-monde);
	vec2 p = ici.xz;
	vec3 fond = vec3(0.103,0.187,0.155);
	vec2 pente = vec2(0.0);
	float mousse = 0.0;
	float reflet = 0.0;
	float t = am_vent.z;
	if (proche>0.0) {
		bool haut = UV.y>0.5;
		float r = length(p);
		float bord = haut ? bassin.y*0.86-r : bassin.x-(carre?max(abs(p.x),abs(p.y)):r);
		pente = 0.011*sin(p*vec2(12.0,17.0)+p.yx*6.0+t*1.3)+0.005*cos(p.yx*vec2(34.0,29.0)-p*7.0-t*2.1);
		// Un seul point de chute par secteur. Même portée que le ruban.
		float pas = TAU/bassin.z;
		float k = mod(floor(atan(p.y,p.x)/pas+0.5),bassin.z);
		vec2 axe = vec2(cos(k*pas),sin(k*pas));
		vec2 d = haut ? p : p-axe*bassin.y*(1.46+0.12*sin(k*2.4));
		float rayon = length(d);
		float onde = rayon*57.0-t*10.8+(haut?0.0:k);
		float force = (1.0-smoothstep(0.02,bassin.y*0.43,rayon))*(haut?0.27:1.0);
		pente += d/max(0.003,rayon)*force*(0.092*cos(onde)+0.048*sin(onde*1.65));
		float grain = texture(patine,vec3(p*1.45+pente*0.13,2.0)).a;
		if (!haut && rayon<0.125) {
			vec2 ecume = d*29.0+vec2(sin(t*4.0+k),cos(t*3.1))*0.37;
			float bulles = length(fract(ecume+grain*0.42)-0.5);
			float bouillon = 1.0-smoothstep(0.012,0.102,rayon+0.048*(grain-0.5)+0.009*sin(onde));
			mousse = bouillon*(0.17+0.81*smoothstep(0.13,0.34,bulles)*smoothstep(0.31,0.57,grain+0.12*sin(onde)));
		}
		float crete = max(0.0,sin(onde));
		mousse += force*pow(crete,10.0)*0.19;
		vec2 q = p-regard.xz*min(max(bord,0.0),haut?0.04:0.23)+pente*0.16;
		vec2 grille = q*2.73;
		vec2 dalle = abs(fract(grille)-0.5);
		float largeur = min(0.08,0.45*fwidth(grille.x)+0.45*fwidth(grille.y));
		float joint = smoothstep(0.482-largeur,0.50+largeur,max(dalle.x,dalle.y));
		float depot = texture(patine,vec3(q*0.54,11.0)).a;
		float teinte = fract(52.982*fract(dot(floor(grille),vec2(0.06711,0.00584))));
		float rive = 1.0-smoothstep(0.0,0.46,bord);
		vec3 pierre = mix(vec3(0.135,0.247,0.205),vec3(0.42,0.39,0.248),haut?0.75:rive);
		pierre *= mix(vec3(0.84,0.90,0.93),vec3(1.19,1.10,1.01),teinte);
		float use = smoothstep(0.43,0.56,depot*0.65+grain*0.35);
		pierre = mix(pierre,vec3(0.35,0.39,0.29),joint*(1.0-use)*0.41);
		pierre *= (0.62+0.73*grain)*(0.55+0.45*smoothstep(0.0,0.09,bord));
		pierre *= haut?1.0:mix(0.42,1.0,smoothstep(0.4,1.18,r/bassin.y));
		pierre = mix(pierre,vec3(0.069,0.106,0.046),0.65*smoothstep(0.52,0.69,depot+0.12*rive+0.038*joint));
		// Deux feuilles d'olivier au fil du bord.
		if (!haut) {
			vec2 feuille = p-bassin.x*vec2(-0.38,0.73)-0.013*sin(t*0.7+p);
			vec2 autre = feuille-vec2(0.068,0.12);
			float olive = min(length(feuille*vec2(17.0,76.0)),length(vec2(autre.x+autre.y,autre.x-autre.y)*vec2(68.0,15.0)));
			pierre = mix(pierre,vec3(0.17,0.146,0.042),1.0-smoothstep(0.76,1.03,olive));
		}
		fond = mix(fond,mix(pierre,vec3(0.78,0.84,0.75),mousse),proche);
		pente *= proche;
	}
	vec3 n = normalize(vec3(pente.x,1.0,pente.y));
	vec3 rayon_vue = reflect(-regard,n);
	float incidence = 1.0-clamp(dot(regard,n),0.0,1.0);
	reflet = (0.085+0.71*incidence*incidence*incidence)*(1.0-0.72*mousse);
	vec3 irr, rad;
	float ciel;
	am_eclairer(monde,n,regard,0.19,irr,rad,ciel);
	vec3 miroir = rad;
	if (proche>0.0) {
		// Ouverture du ciel et lanternes dans les volumes déjà calculés pour la ville.
		vec3 u = (monde+rayon_vue*6.0-AM_ORIGINE)*AM_ECHELLE;
		vec3 facade = textureLod(am_volume_a,u,0.0).rgb;
		float ouverture = facade.r;
		float altitude = rayon_vue.y+0.42*(ouverture-0.73);
		float toit = smoothstep(bassin.w-0.048,bassin.w+0.052,altitude);
		float soleil = max(0.0,dot(rayon_vue,am_soleil));
		vec3 mur = (am_terre+am_ciel*0.31+am_rebond*(0.24+facade.g*facade.g))*vec3(0.53,0.395,0.246)*(0.26+ouverture);
		vec3 bord_ciel = am_horizon*0.58+am_ciel*0.37+am_halo*pow(soleil,6.0)*0.34;
		vec3 azur = mix(bord_ciel,am_ciel*vec3(0.32,0.44,0.61),smoothstep(0.10,0.78,rayon_vue.y));
		vec3 paysage = mix(mur,azur,toit);
		if (am_feux>0.0) {
			vec4 feu = textureLod(am_volume_feux,u,0.0);
			paysage += AM_LANTERNE*am_feux*feu.a*feu.a*AM_FORCE_MAX;
		}
		miroir = mix(rad,paysage,proche);
	}
	ALBEDO = fond*(1.0-reflet);
	ROUGHNESS = 0.15+0.21*mousse;
	NORMAL = mat3(VIEW_MATRIX)*n;
	position_nuage = monde.xz;
	IRRADIANCE = vec4(irr,1.0);
	RADIANCE = vec4(0.0,0.0,0.0,1.0);
	EMISSION = miroir*reflet;
	FOG = am_voiler(monde,CAMERA_POSITION_WORLD);
}