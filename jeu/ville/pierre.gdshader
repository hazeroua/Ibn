shader_type spatial;
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

uniform vec4 taille; // rayon, sommet, eau, rayon de vasque
uniform float carreaux;
varying vec3 local_p;
varying vec3 normale_p;

void vertex() {
	local_p = VERTEX;
	normale_p = NORMAL;
	v_reflet = 0.52;
	v_lustre = 0.0;
}

void fragment() {
	vec3 monde = local_p + MODEL_MATRIX[3].xyz;
	float loin = distance(CAMERA_POSITION_WORLD, MODEL_MATRIX[3].xyz);
	float fin = 1.0 - smoothstep(11.0,15.0,loin);
	vec3 face = normalize(normale_p);
	vec3 variation = vec3(0.0);
	vec3 pierre = vec3(0.47,0.351,0.222);
	float rugueux = 0.79;
	float haut = taille.y-local_p.y;
	float poli = smoothstep(0.50,0.98,face.y);
	float mouille = 0.0;
	float email = 0.0;
	if (fin > 0.0) {
		vec4 couleur, relief;
		float occlusion;
		mat_lire(monde,face,MAT_A[22],MAT_C[22],-VERTEX.z,couleur,relief,variation,occlusion);
		float grain = relief.a;
		vec3 calcaire = mat_teindre(vec3(0.52,0.392,0.249),couleur,MAT_A[22],occlusion);
		pierre = mix(pierre,calcaire*clamp(2.0*grain,0.7,1.34),fin);
		rugueux = mix(rugueux,mat_rugosite(relief,MAT_B[22],occlusion),fin);
		variation *= fin*MAT_A[22].z;
		float bruit = texture(mat_reliefs,vec3(local_p.xz*0.86+local_p.y*0.31,11.0)).a;
		float tache = bruit*0.64+grain*0.36;
		float tour = UV.x*carreaux;
		float joint = abs(fract(tour*0.25+0.023*(bruit-0.5))-0.5);
		float jointure = 1.0-smoothstep(0.001,0.011+fwidth(tour)*0.14,joint);
		if (UV.y < 0.5) {
			float dedans = step(0.1,-dot(face.xz,local_p.xz));
			mouille = max(dedans*(1.0-smoothstep(0.0,0.15,local_p.y-taille.z-tache*0.06)),
				max(1.0-smoothstep(0.04,0.22,local_p.y-0.09*(bruit-0.5)),0.71*smoothstep(0.54,0.69,tache+0.05*poli)));
			pierre *= 1.0-fin*((0.43+0.28*grain)*jointure+0.23*dedans+0.27*smoothstep(0.57,0.67,tache)*(1.0-poli));
			// Étoiles à huit pointes, émaux irréguliers et filet de cobalt.
			vec2 motif = vec2(tour,(haut-0.123)/0.146);
			vec2 uv = abs(fract(motif)-0.5);
			float forme = min(max(uv.x,uv.y),dot(uv,vec2(0.7071)));
			float aa = clamp(fwidth(tour)*0.55,0.012,0.28);
			float etoile = 1.0-smoothstep(0.30-aa,0.30+aa,forme);
			vec3 pigment = mix(vec3(0.018,0.145,0.098),vec3(0.021,0.061,0.165),mod(floor(tour),2.0));
			vec3 zellige = mix(vec3(0.69,0.61,0.45),pigment,etoile);
			zellige *= 1.0-0.55*(1.0-smoothstep(0.0,aa,abs(forme-0.31)));
			zellige = mix(zellige,vec3(0.024,0.07,0.14),smoothstep(0.41,0.49,uv.y));
			email = fin*(1.0-dedans)*(1.0-smoothstep(0.48,0.52,abs(motif.y-0.5)))*smoothstep(0.20,0.38,tache);
			pierre = mix(pierre,zellige*(0.52+0.88*grain),email);
		} else if (UV.y > 2.5) {
			mouille = smoothstep(0.36,0.63,tache);
			pierre *= 1.0-fin*(0.23+0.38*jointure);
		} else {
			mouille = 1.0-smoothstep(0.0,0.21,local_p.y-taille.z);
			if (UV.y > 1.5) mouille = smoothstep(0.72,0.94,length(local_p.xz)/taille.w);
			float trace = smoothstep(0.49,0.61,bruit+0.12*(grain-0.5));
			mouille = max(mouille,0.58*trace);
			pierre *= 1.0-fin*(0.19-0.19*face.y+0.14*trace);
		}
		mouille *= fin;
		pierre = mix(pierre,vec3(0.069,0.093,0.031),mouille*smoothstep(0.49,0.63,tache)*0.74);
	}
	float lustre = max(mouille,email);
	ALBEDO = pierre*(1.0-0.36*mouille);
	ROUGHNESS = mix(mix(clamp(rugueux,0.57,0.98),0.42,poli*fin),0.29,lustre);
	NORMAL = normalize(NORMAL+mat3(VIEW_MATRIX)*variation*(1.1-lustre*0.51-0.22*poli));
	position_nuage = monde.xz;
	vec3 irr, rad;
	float ciel;
	am_eclairer(monde,face,normalize(CAMERA_POSITION_WORLD-monde),ROUGHNESS,irr,rad,ciel);
	IRRADIANCE = vec4(irr,1.0);
	RADIANCE = vec4(rad,1.0);
	FOG = am_voiler(monde,CAMERA_POSITION_WORLD);
}