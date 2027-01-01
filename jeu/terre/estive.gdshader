shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
#define AM_NATIF
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://terre/poussiere.gdshaderinc"

#include "res://terre/air.gdshaderinc"
#include "res://principal/projection.gdshaderinc"
uniform float hauteur_bete = 1.2;
uniform int espece;
uniform vec3 visiteur = vec3(0.0, -500.0, 0.0);
instance uniform float fondu = 0.0;
instance uniform vec3 garde = vec3(0.0); // assis, rebond au trot, regard
instance uniform vec4 avant_g;
instance uniform vec4 avant_d;
instance uniform vec4 arriere_g;
instance uniform vec4 arriere_d;

varying vec3 repos;
varying vec3 peinture;
varying flat int partie;
varying vec4 pelage; // encolure, tête, membre, queue
varying float distance_lot;
varying float paupiere;

mat2 tourner(float angle) {
	float c = cos(angle), s = sin(angle);
	return mat2(vec2(c,s),vec2(-s,c));
}

// Deux hauteurs de terrain par pied, avant et après le pas, en millimètres.
float sol_pied(float paire, bool droite, float avance) {
	float code = mod(floor(paire / (droite ? 4096.0 : 1.0)),4096.0);
	return (mix(mod(code,64.0), floor(code/64.0), avance)-32.0)*0.001;
}

// Deux paires d'octets exactes par pose. Poids communs à toute la peau.
vec4 deplier(vec2 code) {
	return vec4(mod(code.x,256.0), floor(code.x/256.0), mod(code.y,256.0), floor(code.y/256.0))/255.0;
}

// La normale de la pose assise tient dans les octets hauts des poids.
vec3 normale_assise(vec2 code) {
	vec2 xy = floor(code/65536.0)*(2.0/255.0)-1.0;
	vec3 axe = vec3(xy,1.0-abs(xy.x)-abs(xy.y));
	axe.xy -= sign(xy)*max(-axe.z,0.0);
	return normalize(axe);
}

// Bruit lisse dans le repère au repos. Ni projection UV ni texture.
// Deux étages décalés l'un par rapport à l'autre pour casser le quadrillage.
vec4 grains(vec4 cle) {
	vec4 h = fract(cle*0.1031);
	h *= h+33.33;
	return fract(h*(h+h));
}
float touche(vec3 p) {
	vec3 i = floor(p);
	vec3 u = fract(p);
	u *= u*(3.0-2.0*u);
	vec4 coin = dot(i,vec3(1.0,57.0,113.0))+vec4(0.0,1.0,57.0,58.0);
	vec4 a = mix(grains(coin),grains(coin+113.0),u.z);
	vec2 b = mix(a.xz,a.yw,u.x);
	return mix(b.x,b.y,u.y);
}

void vertex() {
	float graine = INSTANCE_CUSTOM.x;
	bool chien = espece == 2;
	bool chevre = espece == 1;
	float t = am_vent.z * (0.82 + 0.35*graine) + graine*53.0;
	float alerte = smoothstep(2.4,5.7,distance(MODEL_MATRIX[3].xyz,visiteur));
	float repas = sin(t*0.54) + 0.38*sin(t*0.97);
	float b = chien ? 0.0 : smoothstep(-0.68,0.22,repas)*alerte;
	partie = int(max(CUSTOM0.w,0.0)+0.5);
	float d = distance(MAIN_CAM_INV_VIEW_MATRIX[3].xyz,MODEL_MATRIX[3].xyz);
	distance_lot = d;
	// Seul le maillage proche (code positif ou nul) se replie aussi par
	// individu. Le fondu du lot achève la transition avant la relève CPU.
	float fusion = CUSTOM0.w>=0.0 ? max(fondu,smoothstep(7.5,10.0,d)) : fondu;
	vec4 codes = chien ? mod(CUSTOM3,65536.0) : CUSTOM3;
	vec4 poids = mix(deplier(codes.xy),deplier(codes.zw),fusion);
	pelage = poids;
	vec3 p = mix(VERTEX,CUSTOM0.xyz,fusion);
	vec3 n = normalize(mix(NORMAL,CUSTOM1.xyz,fusion));
	repos = p;
	if (espece==0 && partie!=6 && d<7.5) {
		// Gonfler les mèches en repère de repos, avant les rotations.
		// La jonction reste continue car tous les sommets utilisent les mêmes poids.
		float etoile = (1.-poids.y)*(1.-poids.w)*smoothstep(.21,.36,p.y);
		float raccord = max(poids.x*(1.-poids.x),poids.z*(1.-poids.z))*4.;
		float moutonne = touche(p*vec3(19.,15.,20.)+vec3(graine*6.,1.,0.));
		float bourre = .016*smoothstep(.22,.82,moutonne)-.003+.009*raccord;
		float laine_pres = etoile*(1.-smoothstep(4.,7.5,d));
		p += n*bourre*laine_pres;
		p.y -= laine_pres*(.005+.009*moutonne)*max(0.,1.-n.y*n.y);
	}
	vec3 ton = mix(COLOR.rgb,CUSTOM2.rgb,fusion);
	bool village = INSTANCE_CUSTOM.y<2.0;
	float race = fract(graine*17.73);
	float assis = garde.x;
	bool agneau = espece==0 && length(MODEL_MATRIX[1].xyz)<0.85;
	float temps_pas = mod(t,21.0);
	float avance = smoothstep(0.18,1.52,temps_pas)-smoothstep(10.98,12.32,temps_pas);
	float pas = chien ? 0.0 : 0.125*avance;
	float souffle = 0.012*sin(2.47*t) + 0.006*sin(1.71*t);
	paupiere = 1.0-smoothstep(0.01,0.115,abs(mod(t,4.7+graine)-0.22));

	float tronc = (1.0-poids.x)*(1.0-poids.w)*(1.0-poids.z);
	p.x *= 1.0+tronc*(souffle+(chien?0.0:0.10*(race-0.5)));
	if (agneau) {
		p.x *= 1.0-0.13*tronc+0.14*poids.y;
		p.y += tronc*0.14*(0.62-p.y);
		p.yz += poids.y*(p.yz-vec2(0.895,0.435))*vec2(0.09,-0.02);
	}
	if (chien && assis>0.0) {
		vec2 assise = partie==6 ? VERTEX.yz+vec2(0.012,-0.093) : UV;
		p.yz = mix(p.yz,mix(assise,vec2(CUSTOM1.w,CUSTOM2.a),fusion),assis);
		vec3 repliee = mix(normale_assise(CUSTOM3.xy),normale_assise(CUSTOM3.zw),fusion);
		n = normalize(mix(n,repliee,assis));
	}
	if (poids.z>0.0) {
		bool avant = repos.z>0.0;
		bool droite = repos.x>0.0;
		float cote = droite ? 1.0 : -1.0;
		float pied = poids.z*(1.0-smoothstep(0.075,chien?0.459:0.466,repos.y));
		float pli = poids.z*smoothstep(0.08,0.19,repos.y)*(1.0-smoothstep(0.25,0.39,repos.y));
		if (chien) {
			vec4 but = avant ? (droite ? avant_d : avant_g) : (droite ? arriere_d : arriere_g);
			vec2 centre = vec2(0.091*cote,(avant?0.248:-0.279)-cote*(avant?0.034:0.039));
			vec2 ecart = repos.xz-centre;
			p.xz += pied*(but.xz+tourner(but.w)*ecart-ecart);
			p.y += pied*(but.y-garde.y);
			p.z += (avant?1.0:-1.0)*pli*(0.48*max(but.y,0.0)+0.32*abs(but.z))*(1.0-assis);
			if (!avant) p.z -= assis*pied*0.177;
		} else {
			float delai = (avant?0.32:0.0) + (droite?0.67:0.0);
			float phase = smoothstep(delai,delai+0.56,temps_pas)-smoothstep(10.8+delai,11.36+delai,temps_pas);
			float lever = 4.0*phase*(1.0-phase);
			float sol = village ? 0.0 : sol_pied(avant?INSTANCE_CUSTOM.y:INSTANCE_CUSTOM.z,droite,phase);
			p.z += pied*(0.125*phase-pas) + (avant?0.037:-0.034)*pli*lever;
			p.y += pied*(sol+0.067*lever);
		}
	}
	if (poids.w>0.0) {
		float bout = smoothstep(0.34,chien?0.78:0.54,-repos.z);
		if (espece==0) bout = 1.0-smoothstep(0.34,0.61,repos.y);
		float fouet = sin(t*(chien?8.2:5.7))*smoothstep(-0.36,0.74,sin(t*1.14));
		p.x += poids.w*bout*(fouet*(chien?0.145:0.062)+assis*0.24);
	}
	if (poids.x>0.0) {
		vec2 pivot = chien ? vec2(0.797,0.348)+assis*vec2(0.012,-0.093) : vec2(0.895,0.435);
		vec2 base = chien ? vec2(0.52,0.29-0.085*assis) : vec2(0.54,0.235);
		float axe = dot(repos.yz-base,normalize(pivot-base));
		float cou = max(poids.y,poids.x*smoothstep(-0.06,chien?0.29:0.36,axe));
		float oreille = smoothstep(0.094,chien?0.128:0.19,abs(repos.x))*poids.y;
		oreille *= 1.0-smoothstep(0.94,1.0,repos.y);
		float tic = sin(17.0*t+sign(p.x))*smoothstep(0.72,0.94,sin(2.2*t+sign(p.x)));
		p.yz += oreille*(chien?vec2(0.011,0.007):vec2(0.029,0.019))*tic;
		float macher = sin(t*7.7+0.26*sin(t*4.2));
		// La joue se déplace pendant la rumination, les lèvres restent jointes.
		if (!chien) {
			vec2 profil = tourner(chevre?-0.48:-0.56)*(repos.yz-pivot);
			float joue = poids.y*smoothstep(0.05,0.135,profil.y)*(1.0-smoothstep(-0.064,-0.008,profil.x));
			p.xy += joue*vec2(0.0045*cos(7.7*t),0.0025*macher);
		}
		float angle = 1.88*b;
		float hoche = 0.042*sin(t*1.64)*(1.0-b) + 0.018*b*macher;
		float penche = (chevre?0.63:0.54)*b+hoche;
		vec2 decalage = vec2(0.005*b,0.045*b);
		vec2 arrivee = base+tourner(angle)*(pivot-base)+decalage;
		vec2 face = arrivee+tourner(penche)*(p.yz-pivot);
		// L'attache suit le menton. La pointe de la barbiche reste pendante.
		if (chevre) {
			vec2 attache = vec2(0.754,0.558);
			float barbe = (1.0-smoothstep(0.70,0.757,repos.y))*smoothstep(0.49,0.54,repos.z);
			face += barbe*(tourner(-0.08+0.09*sin(t*2.9)+1.32*b)-tourner(penche))*(repos.yz-attache);
		}
		vec2 nuque = base+tourner(angle)*(p.yz-base)+decalage;
		p.yz = mix(p.yz,nuque,cou);
		p.yz = mix(p.yz,face,poids.y);
		n.yz = tourner(mix(cou*angle,penche,poids.y))*n.yz;
		float regard = (chien?poids.x:cou)*((0.23-0.15*b)*sin(t*1.34)+0.11*sin(t*0.57)*(1.0-b)+garde.z);
		mat2 tour = tourner(regard);
		p.xz = tour*(p.xz-vec2(0.0,base.y))+vec2(0.0,base.y);
		n.xz = tour*n.xz;
	}
	p.z += pas;
	p.y += garde.y;
	if (village) ton *= INSTANCE_CUSTOM.yzw;
	else {
		float robe = INSTANCE_CUSTOM.w;
		float masque = max(poids.y,poids.z*(1.0-smoothstep(0.21,0.39,repos.y)));
		vec3 dos = mix(vec3(0.64,0.51,0.39),vec3(1.07,1.06,1.04),robe);
		vec3 visage = mix(vec3(0.32,0.33,0.41),vec3(1.42,1.08,0.82),race);
		if (chevre) {
			dos = mix(vec3(0.19,0.21,0.26),vec3(1.92,1.67,1.42),robe);
			visage *= 0.66+0.95*robe;
		}
		if (chien) visage = vec3(0.96,0.97,0.99);
		if (agneau) dos = vec3(1.06,1.04,1.01);
		ton *= mix(dos,visage,masque);
	}
	peinture = ton;
	VERTEX = p;
	NORMAL = n;
}

void fragment() {
	float presence_bete = vue_presence(hauteur_bete,distance_lot);
	if (presence_bete<1. && fract(52.9829189*fract(dot(floor(FRAGCOORD.xy),vec2(.06711056,.00583715))))>=presence_bete) discard;
	vec3 ton = peinture;
	vec3 n = normalize(NORMAL);
	float detail = 1.0-smoothstep(5.5,10.0,distance_lot);
	float long_poils = (1.0-pelage.y)*(1.0-pelage.z*(1.0-smoothstep(0.21,0.39,repos.y)));
	ROUGHNESS = espece==0 ? 0.89 : 0.98;
	SPECULAR = espece==0 ? 0.17 : 0.045;
	AO = mix(0.38,1.0,smoothstep(0.016,0.35,repos.y));
	AO_LIGHT_AFFECT = 0.38;
	if (partie==6) {
		vec2 e = UV;
		float iris = 1.0-smoothstep(0.66,0.93,length(e));
		vec2 axe = espece==2 ? vec2(0.53,0.58) : vec2(0.68,0.24);
		float pupille = 1.0-smoothstep(0.82,1.04,length(e/axe));
		ton = mix(vec3(0.019,0.011,0.008),vec3(0.195,0.082,0.026)*(0.83-0.52*e.y),iris);
		ton = mix(ton,vec3(0.003),pupille);
		ton += vec3(0.81,0.8,0.71)*(1.0-smoothstep(0.045,0.147,length(e-vec2(0.24,0.34))));
		float ferme = smoothstep(0.84,1.0,abs(e.y)+paupiere*1.04);
		ton = mix(ton,peinture,ferme);
		ROUGHNESS = mix(0.075,0.84,ferme);
		SPECULAR = 0.58;
	} else if (detail>0.0) {
		bool chien = espece==2;
		float relief = 0.0;
		if (espece==0 && long_poils>0.01) {
			// Laine courte : grosses boucles, replis plus fins et creux chauds.
			vec3 p = repos*14.0;
			float masse = touche(p);
			vec3 pli = p.yzx*2.35+p.zxy*0.83+vec3(2.1,-1.7,1.4)*masse;
			float boucle = touche(pli);
			float pointe = touche(pli.zxy*2.4+1.6*boucle);
			float creux = smoothstep(0.13,0.77,abs(masse*1.52+boucle*0.68-1.10));
			float laine = detail*long_poils;
			float fibre = 1.-smoothstep(.0012,.004,length(fwidth(repos)));
			float meche = fibre > .0 ? touche(repos*vec3(106.,52.,111.)+vec3(2.6*boucle,masse,2.*pointe)) : .5;
			float pointe_fine = smoothstep(.3,.76,meche)*fibre;
			float gorge = smoothstep(.48,.79,creux+.22*meche);
			ton *= 1.+laine*(.15*(pointe_fine-.5*fibre)-.13*gorge);
			ton *= mix(vec3(1.0),vec3(0.85,0.70,0.56),creux*laine);
			ton *= 1.0+laine*(0.14*(pointe-0.5)+0.12*(boucle-0.5));
			relief = laine*(0.009*(1.0-creux)+0.0053*boucle+0.0026*pointe+.0024*pointe_fine-.003*gorge);
		} else if (espece!=0 && long_poils>0.01) {
			// Pinceaux couchés sur le dos, verticaux au col et sous la queue.
			// Origine à mi-flanc pour éviter d'étirer le grain aux articulations.
			float hauteur = repos.y-0.49;
			float couche = smoothstep(-0.45,-0.23,repos.z)*(1.0-smoothstep(0.12,0.36,repos.z));
			float inclinaison = 0.26+0.38*couche;
			vec3 q = vec3(repos.x,hauteur+0.41*repos.z,repos.z-inclinaison*hauteur);
			float nappe = touche(q*vec3(19.0,5.0,26.0));
			float brin = touche(q*vec3(94.0,12.0,103.0)+1.52*nappe);
			float brosse = (nappe-0.5)+0.78*(brin-0.5);
			float force = detail*long_poils;
			float creux_poil = 1.0-smoothstep(-0.57,0.21,brosse);
			ton *= mix(vec3(1.0),vec3(0.92,0.81,0.69),force*creux_poil);
			ton *= 1.0+force*(0.29*brosse+0.08*smoothstep(0.4,0.67,repos.y));
			relief = force*0.00125*brosse;
		}
		if (long_poils<0.98 && repos.y>0.06) {
			float ras = touche(repos*vec3(139.0,98.0,144.0))-0.5;
			ton *= 1.0+0.12*detail*(1.0-long_poils)*ras;
			relief += 0.00055*detail*(1.0-long_poils)*ras;
		}
		if (chien && pelage.y>0.01) {
			float x = abs(repos.x);
			vec3 ecart = vec3(x,repos.yz)-vec3(0.06,0.82,0.42);
			float orbite = length(ecart/vec3(0.037,0.031,0.036));
			float sourcil = length((ecart-vec3(0.0,0.031,-0.012))/vec3(0.049,0.019,0.044));
			float masque = detail*pelage.y;
			ton *= 1.0+masque*(0.32*(1.0-smoothstep(0.2,1.0,sourcil))-0.74*(1.0-smoothstep(0.25,1.0,orbite)));
			// Truffe arrondie, naseaux légèrement obliques. Bouche close.
			float nez = smoothstep(0.532,0.544,repos.z)*smoothstep(0.730,0.743,repos.y+0.006-8.0*x*x);
			vec2 narine = vec2(x-0.021,repos.y-0.763-0.39*(x-0.021));
			float trou = 1.0-smoothstep(0.5,1.1,length(narine/vec2(0.011,0.007)));
			ton = mix(ton,vec3(0.025,0.019,0.020)*(1.0-0.93*trou),nez*masque);
			ROUGHNESS -= 0.26*nez*masque;
			relief -= 0.002*nez*trou*masque;
		} else if (pelage.y>0.01) {
			vec2 pivot = vec2(0.895,0.435);
			vec2 profil = tourner((espece==1?-0.48:-0.56))*(repos.yz-pivot);
			float x = abs(repos.x)*(espece==1?1.19:1.0);
			vec3 face = vec3(x,profil);
			vec3 centre = vec3(0.081,0.023,0.082);
			vec3 ecart = face-centre;
			float orbite = length(ecart/vec3(0.047,0.036,0.047));
			float arcade = length((ecart-vec3(0.0,0.032,-0.009))/vec3(0.05,0.022,0.049));
			ton *= 1.0+detail*(0.26*(1.0-smoothstep(0.2,1.0,arcade))-0.66*(1.0-smoothstep(0.36,1.0,orbite)));
			float bout = 0.233;
			float nez = smoothstep(bout-0.023,bout-0.006,face.z)*smoothstep(-0.047,-0.031,face.y);
			vec2 narine = vec2(x-0.024,face.y+0.019);
			narine.y -= 0.46*narine.x;
			float trou = 1.0-smoothstep(0.58,1.12,length(narine/vec2(0.013,0.008)));
			float masque = detail*pelage.y;
			ton = mix(ton,vec3(0.026,0.018,0.016)*(1.0-0.94*trou),nez*masque);
			ROUGHNESS -= 0.44*nez*masque;
			relief -= 0.004*nez*trou*masque;
			// La commissure remonte vers la joue. La lèvre inférieure reste solidaire.
			float trait = face.y+0.055-0.013*smoothstep(0.15,0.235,face.z)
				-0.007*(1.0-smoothstep(0.105,0.15,face.z));
			float ligne = (1.0-smoothstep(0.001,0.004,abs(trait)))*smoothstep(0.09,0.143,face.z);
			ton *= 1.0-0.86*ligne*masque;
			relief -= 0.0015*ligne*masque;
		}
		if (repos.y<0.064) {
			float centre = espece==0?0.117:(espece==1?0.096:0.091);
			float x = abs(abs(repos.x)-centre);
			if (chien) x = min(x,abs(x-0.024));
			float doigts = chien ? smoothstep(-0.002,0.028,repos.z-(repos.z>0.0?0.248:-0.279)+sign(repos.x)*(repos.z>0.0?0.034:0.039)) : 1.0;
			float separation = doigts*(1.0-smoothstep(0.001,0.004,x))*(1.0-smoothstep(0.026,0.057,repos.y));
			ton *= 1.0-detail*0.56*separation;
			relief -= 0.002*separation;
		}
		// Gradient surfacique en repère caméra, y compris sur le cou animé.
		vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX);
		vec3 a = cross(dy,n), b = cross(n,dx);
		float det = dot(dx,a);
		vec3 pente = (dFdx(relief)*a+dFdy(relief)*b)*sign(det)/max(abs(det),0.00000001);
		n = normalize(n-pente*inversesqrt(1.0+3.0*dot(pente,pente)));
	}
	NORMAL = n;
	ALBEDO = ton;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	vec3 dir = mat3(INV_VIEW_MATRIX)*(-VIEW);
	float loin = length(VERTEX);
	FOG = air_du_pays(poussiere_doree(FOG,dir,loin,CAMERA_POSITION_WORLD.xz+dir.xz*loin),loin);
}

