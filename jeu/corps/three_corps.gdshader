shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#define AM_A_DIRECT
#define AM_HABITE
#define AM_PEAU
#include "res://ambiance/ambiance.gdshaderinc"
varying vec2 position_nuage;
varying flat float v_reflet;
varying vec3 matiere_directe;
varying vec2 cornee;

// UV = matière, pièce. UV2 = abscisse sur le patron, étoffe + usure.
// CUSTOM0 = coordonnées avant habillage par les os, liberté du bord.
uniform sampler2DArray tissages : repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2DArray sillons : repeat_disable, filter_linear_mipmap;
instance uniform vec4 mimique = vec4(0.0);
instance uniform vec4 taille = vec4(0.0, 0.96, 0.0, 0.0);
instance uniform vec4 genou_g = vec4(-0.09, 0.49, 0.0, 0.0);
instance uniform vec4 genou_d = vec4(0.09, 0.49, 0.0, 0.0);
instance uniform vec4 pied_g = vec4(-0.09, 0.085, 0.0, 0.0);
instance uniform vec4 pied_d = vec4(0.09, 0.085, 0.0, 1.0);
instance uniform vec4 milieu_a;
instance uniform vec4 milieu_b;
instance uniform vec4 ourlet_a;
instance uniform vec4 ourlet_b;
instance uniform vec4 manches;
instance uniform vec4 nuque;
instance uniform vec4 retombee;
instance uniform vec4 effacement = vec4(0.0);
// Repère de la tête après le regard. Le canal w porte le clignement.
instance uniform vec4 paupiere = vec4(0.0);
instance uniform vec4 arriere = vec4(0.0, 0.0, 1.0, 1.0);


// Un seul jeu de paramètres par meneur et par rang.
uniform bool groupe = false;
uniform vec4 rang_taille;
#define TAILLE_POSE (groupe ? rang_taille : taille)
uniform vec4 rang_genou_g;
#define GENOU_G_POSE (groupe ? rang_genou_g : genou_g)
uniform vec4 rang_genou_d;
#define GENOU_D_POSE (groupe ? rang_genou_d : genou_d)
uniform vec4 rang_pied_g;
#define PIED_G_POSE (groupe ? rang_pied_g : pied_g)
uniform vec4 rang_pied_d;
#define PIED_D_POSE (groupe ? rang_pied_d : pied_d)

varying vec3 patron;
varying flat float proximite;
varying flat float premier_plan;
varying float usure;
varying float fibre;
varying float tension;
varying vec2 carte;

float rayon(vec4 a, vec4 b, int i) {
	return i < 4 ? a[i] : b[i - 4];
}

float couronne(vec4 a, vec4 b, float direction) {
	int i = int(floor(direction)) % 8;
	return mix(rayon(a, b, i), rayon(a, b, (i + 1) % 8), fract(direction));
}

#include "res://corps/patron_plie.gdshaderinc"

// Le tissu repose sur le segment joignant les jambes, arrondi à ses extrémités.
// La contrainte s'applique aussi entre deux ressorts et au loin, après le vent.
vec3 draper(vec3 p, vec3 r, float piece, vec2 vent, float temps) {
	float y = r.y;
	float chute = clamp((0.955 - y) / 0.465, 0.0, 1.0);
	float bas = clamp((0.49 - y) / 0.405, 0.0, 1.0);
	float cape = float(piece == 5.0 || piece == 8.0);
	vec2 axe = normalize(r.xz + vec2(0.0, 0.0001));
	vec2 travers = vec2(-axe.y, axe.x);
	float angle = atan(axe.y, axe.x);
	float direction = (angle + PI * 2.0) * (4.0 / PI);
	vec3 g = mix(GENOU_G_POSE.xyz, PIED_G_POSE.xyz, bas);
	vec3 d = mix(GENOU_D_POSE.xyz, PIED_D_POSE.xyz, bas);
	vec2 gauche = g.xz - TAILLE_POSE.xz;
	vec2 droite = d.xz - TAILLE_POSE.xz;
	float a = dot(gauche, axe);
	float b = dot(droite, axe);
	float cote = smoothstep(-0.092, 0.092, a - b);
	float contact = max(a, b) + mix(0.091, 0.078, bas) + 0.028 * cape + 0.02 * float(piece == 10.0);
	float ecart = abs(g.z - d.z);
	float train = (0.008 + 0.012 * bas + 0.006 * cape) * GENOU_D_POSE.w;
	float libre = dot(vec2(PIED_G_POSE.w * 0.029, train), axe);
	// La carte graphique calcule seule la traîne lointaine à partir des appuis réels.
	float retard = libre + (0.018 + 0.026 * bas) * sin(temps * 1.9 - bas + angle) * min(ecart, 0.75);
	if (TAILLE_POSE.w > 0.0) {
		float milieu = couronne(milieu_a, milieu_b, direction);
		float bord = couronne(ourlet_a, ourlet_b, direction);
		retard = mix(retard, mix(milieu, bord, bas), TAILLE_POSE.w);
	}
	float pli = sin(9.0 * angle + 3.4 * y + (g.z - d.z) * 2.1 + 0.45 * sin(temps + 2.0 * angle));
	float flottant = 0.42 + 0.58 * bas + 0.26 * cape;
	float voulu = length(r.xz) + retard + flottant * (dot(vent, axe) + pli * (0.004 + 0.011 * ecart));
	// Conserver la surépaisseur de la couche extérieure même lorsque
	// les deux étoffes sont tendues sur le même genou.
	float rayon_final = max(voulu, contact);
	if (piece == 10.0 || cape > 0.0) {
		rayon_final = max(rayon_final, mix(0.213, 0.228, bas) + retard + 0.014 * cape);
	}
	float tendu = smoothstep(0.0, 0.105, contact - length(r.xz) + 0.035);
	// La tangente accompagne le genou sans tirer l'autre pan en sens inverse.
	float glisse = dot(mix(droite, gauche, cote), travers) * tendu * 0.82;
	vec2 tour = axe * rayon_final + travers * glisse;
	// Les bords libres du burnous s'écartent sur la cuisse qui avance.
	// Le panneau central, lui, traîne dans le dos.
	if (piece == 5.0) {
		float bord = smoothstep(-0.88, 0.25, -axe.y);
		float lance = max(0.0, mix(d.z - g.z, g.z - d.z, step(0.0, r.x)));
		tour.x += axe.x * bord * (0.047 * ecart + 0.052 * lance);
		tour.y += max(0.0, axe.y) * (0.012 * GENOU_D_POSE.w + 0.008 * sin(temps * 2.4 - 3.2 * y));
	}
	float hauteur = mix(d.y, g.y, cote);
	float releve = max(0.0, 0.4 - (TAILLE_POSE.y - mix(GENOU_D_POSE.y, GENOU_G_POSE.y, cote))) * 0.19;
	float niveau = y + (hauteur - mix(0.49, 0.085, bas)) + releve * (1.0 - bas);
	niveau += (0.015 * pli + 0.07 * ecart) * bas + 0.12 * max(0.0, rayon_final - 0.23);
	// Le fond de la robe se tasse en position assise.
	niveau = max(mix(-0.95, 0.014, PIED_D_POSE.w), niveau);
	return mix(p, vec3(TAILLE_POSE.x + tour.x, niveau, TAILLE_POSE.z + tour.y), chute);
}

void vertex() {
	patron = CUSTOM0.xyz;
	float genre = round(UV.x);
	v_reflet = genre == 19.0 || genre == 17.0 ? 1.0 : (genre == 16.0 ? 0.39 : 0.25);
	float libre = CUSTOM0.w;
	float piece = round(UV.y);
	float y = patron.y;
	float distance_corps = distance(MODEL_MATRIX[3].xyz, MAIN_CAM_INV_VIEW_MATRIX[3].xyz);
	proximite = 1.0 - smoothstep(7.5, 8.0, distance_corps);
	premier_plan = 1.0-smoothstep(2.5,3.0,distance_corps);

	fibre = floor(UV2.y);
	usure = fract(UV2.y) * 2.0;
	tension = 0.0;
	float pli = mix(0.044*mimique.z - 0.079*mimique.w,1.0,paupiere.w);
	bool peau = genre == 16.0 && piece == 0.0;
	// La phase de marche initiale identifie le passant même à l'arrêt.
	// Le héros (phase nulle) garde son bleu et sa carnation de référence.
	if (COLOR.a < 0.9 && GENOU_G_POSE.w > 0.0) {
		float nuance = fract(GENOU_G_POSE.w * 19.71) - 0.5;
		float valeur = fract(GENOU_G_POSE.w * 7.23) - 0.5;
		if (genre == 16.0) {
			COLOR.rgb *= 1.0+0.19*valeur+nuance*vec3(0.042,-0.021,-0.077);
		} else if (genre == 5.0) {
			// Teintures différentes pour deux coupons du même patron.
			float bain = piece == 7.0 || piece == 8.0 ? -nuance : nuance;
			COLOR.rgb *= 1.0 + 0.41 * valeur + bain * vec3(0.59, 0.11, -0.53);
		}
	}
	carte = vec2(0.0);
	if (peau && UV.y>0.05 && y>1.54 && patron.z < -0.045 && distance_corps>7.0) {
		// Des taches de valeur sur la maille fermée remplacent les globes.
		float x = abs(patron.x);
		float arcade = 1.0-smoothstep(0.006,0.023,length(vec2(x-0.031,1.35*(y-1.647))));
		float bouche = (1.0-smoothstep(0.012,0.028,x))*(1.0-smoothstep(0.001,0.009,abs(y-1.573)));
		COLOR.rgb *= 1.0 - smoothstep(7.0,8.0,distance_corps)*(0.58*arcade+0.43*bouche);
	}
	if (peau && proximite > 0.0 && UV.y > 0.05) {
		carte = vec2(0.5 + atan(-patron.x, -patron.z + 0.000001) / 3.4, (patron.y - 1.452) / 0.3);
		v_reflet = 0.4;

	}
	if (proximite > 0.0 && ((peau && UV.y > 0.05) || genre == 18.0)) {
		vec3 droite = cross(paupiere.xyz, arriere.xyz);
		vec3 geste = peau ? vec3(UV2, libre) * pli : vec3(0.0);
		vec4 a = CUSTOM1 * 255.0 - 128.0;
		vec4 b = CUSTOM2 * 255.0 - 128.0;
		vec4 c = CUSTOM3 * 255.0 - 128.0;
		geste += a.xyz * (0.00029 * mimique.x) + 0.00009 *
			(vec3(a.w, b.xy) * mimique.y + vec3(b.zw, c.x) * mimique.z + c.yzw * mimique.w);
		VERTEX += mat3(droite, paupiere.xyz, arriere.xyz) * geste * proximite;
	} else if (genre == 19.0 && UV.y > 0.05) {
		float code = patron.x < 0.0 ? effacement.z : effacement.w;
		float haut = round(code/4096.0);
		vec2 regard = vec2(code - haut*4096.0,haut)*(12.25/2048.0);
		float delta = libre * pli * proximite;
		carte = UV2 + vec2(0.0,delta) - regard;
		VERTEX += paupiere.xyz * (0.001*delta);
		patron.y *= 1.0-pli;
		v_reflet = 0.28;
	} else if (genre == 21.0) {
		COLOR.rgb *= smoothstep(0.39,0.64,mimique.x);
	}
	// Rejeter les bords du burnous derrière les avant-bras. Tourner
	// autour du tronc préserve la longueur du pan et libère les deux poignets.
	if (piece == 5.0 && y > 0.36 && y < 1.46) {
		float ampleur = smoothstep(0.36, 0.86, y) * (1.0-smoothstep(1.07, 1.36, y));
		float a = sign(patron.x) * ampleur * clamp((0.26-patron.z)*2.55,0.0,1.08);
		vec2 pan = mat2(vec2(cos(a),sin(a)),vec2(-sin(a),cos(a))) * patron.xz;
		VERTEX.xz += pan - patron.xz;
		patron.xz = pan;
		float galbe = smoothstep(1.05, 1.18, y) * (1.0-smoothstep(1.34, 1.46, y));
		VERTEX.x += 0.041 * sign(patron.x) * smoothstep(0.14, 0.25, abs(patron.x)) * galbe;
	}
	if (piece == 5.0 && COLOR.b > 1.15 * COLOR.r) {
		COLOR.rgb = max(COLOR.rgb, vec3(0.018, 0.029, 0.040)) * arriere.w;
	}
	float flexion_tissu = part_pliee(TAILLE_POSE.xyz,GENOU_G_POSE.xyz,GENOU_D_POSE.xyz,PIED_D_POSE.w);
	if (piece == 9.0 && flexion_tissu > 0.0) {
		VERTEX = mix(VERTEX,pied_plie(VERTEX,patron,GENOU_G_POSE.xyz,GENOU_D_POSE.xyz,PIED_G_POSE.xyz,PIED_D_POSE.xyz,genre),flexion_tissu);
		float jambes_croisees = en_tailleur(TAILLE_POSE.xyz,GENOU_G_POSE.xyz,GENOU_D_POSE.xyz,PIED_D_POSE.w);
		if (jambes_croisees > 0.0) {
			VERTEX = dessous_tailleur(VERTEX,jambes_croisees);
		}
	}
	if (piece > 0.0 && piece != 9.0) {
		vec3 tissu_initial = VERTEX;
		float temps = am_vent.z + GENOU_G_POSE.w * 5.31;
		vec2 souffle = (vec3(am_vent.x, 0.0, am_vent.y) * mat3(MODEL_MATRIX)).xz;
		float brise = sin(temps * 3.2 + y * 5.0) + 0.45 * sin(temps * 5.3 - y * 8.0);
		vec2 vent = souffle * (0.004 + 0.019 * am_vent.w) * (0.6 + brise);
		float pres = TAILLE_POSE.w;
		float pas = GENOU_G_POSE.z - GENOU_D_POSE.z;
		tension = pas * sign(patron.x) + 0.42 * PIED_G_POSE.w;
		if (y < 0.955 && (piece == 1.0 || piece == 5.0 || piece == 8.0 || piece == 4.0 || piece == 10.0)) {
			if (flexion_tissu < 1.0) { VERTEX = draper(VERTEX, patron, piece, vent, temps); }
		} else if (piece == 2.0) {
			float main = step(0.0, patron.x);
			float manche = (1.0 - smoothstep(0.90, 1.37, y)) * (0.35 + min(0.65, libre * 3.0));
			vec2 bras = mix(manches.xy, manches.zw, main);
			VERTEX.xz += manche * (vent * 0.45 + mix(vec2(0.0, 0.036 * tension), bras, pres));
			VERTEX.y += manche * (pres * mix(retombee.x, retombee.y, main) + 0.005 * brise);
			VERTEX += NORMAL * (0.004 * sin(y * 51.0 + tension * 5.0) * manche);
		} else if ((piece == 7.0 && libre > 0.0) || (piece == 5.0 && libre < 0.0)) {
			float pan = float(piece == 7.0);
			float poids = abs(libre);
			vec2 tirage = mix(nuque.xy, nuque.zw, pan);
			vec2 vol = vent * (0.45 + 1.3 * pan) + vec2(0.013 * brise, 0.009 * GENOU_D_POSE.w) * (0.5 + pan);
			vol += mix(vec2(0.03 * PIED_G_POSE.w, 0.0), tirage, pres);
			VERTEX.xz += vec2(vol.x, max(-0.006, vol.y)) * poids;
			VERTEX.y += (pres * mix(retombee.z, retombee.w, pan) + 0.9 * dot(vol, vol)) * poids;
		} else {
			VERTEX.xz += vent * libre;
		}
		if (flexion_tissu > 0.0) {
			if (y < 1.015 && (piece == 1.0 || piece == 5.0 || piece == 8.0 || piece == 4.0 || piece == 10.0)) {
				vec3 appui_tissu = pan_plie(tissu_initial,patron,TAILLE_POSE.xyz,GENOU_G_POSE.xyz,GENOU_D_POSE.xyz,PIED_G_POSE.xyz,PIED_D_POSE.xyz,piece,libre,PIED_D_POSE.w);
				VERTEX = mix(VERTEX,appui_tissu,flexion_tissu);
				float dessus_tissu = smoothstep(0.52,0.65,y)*(1.0-smoothstep(0.87,1.015,y))*smoothstep(-0.02,0.13,-patron.z);
				NORMAL = normalize(mix(NORMAL,vec3(0.0,1.0,-0.16),0.74*flexion_tissu*dessus_tissu));
				float pli_croise = en_tailleur(TAILLE_POSE.xyz,GENOU_G_POSE.xyz,GENOU_D_POSE.xyz,PIED_D_POSE.w);
				if (pli_croise > 0.0 && piece != 4.0) {
					NORMAL = normale_tailleur(NORMAL,patron,TAILLE_POSE.xyz,GENOU_G_POSE.xyz,GENOU_D_POSE.xyz,PIED_G_POSE.xyz,PIED_D_POSE.xyz,piece,libre,pli_croise);
				}
			} else if (piece == 2.0 && y < 0.982) {
				VERTEX = mix(VERTEX,manche_pliee(tissu_initial,NORMAL,patron),flexion_tissu);
			} else if (piece == 6.0) {
				VERTEX = mix(VERTEX,noeud_plie(tissu_initial,patron),flexion_tissu);
			}
		}
	}
}

// Coordonnées sur la cornée en millimètres. La pénombre reste sous le bord libre.
vec3 oeil(vec3 pigment, float pas, float cote) {
	float px = clamp(pas*510.0,0.14,1.6);
	float r = length(carte);
	float coin = smoothstep(7.0,12.8,abs(cote));
	vec3 blanc = mix(vec3(0.22,0.20,0.17),vec3(0.12,0.055,0.033),coin) * patron.z;
	vec3 iris = pigment * (0.065+0.935*smoothstep(2.35-px,2.35+px,r));
	iris *= (1.0-0.77*smoothstep(4.6,5.8,r))*(0.68+0.38*smoothstep(-1.0,3.8,-carte.y));
	return mix(iris,blanc,smoothstep(5.92-px,5.92+px,r)) *
		(0.57+0.43*smoothstep(0.0,2.1,patron.y))*(1.0-0.5*coin);
}

void fragment() {
	float masque = IN_SHADOW_PASS ? effacement.y : effacement.x;
	if (masque > 0.0) {
		float seuil = fract(52.9829189 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711056, 0.00583715))));
		if (seuil < masque) discard;
	}
	ALBEDO = COLOR.rgb;
	float genre = round(UV.x);
	float piece = round(UV.y);
	if (dot(NORMAL, VIEW) < 0.0) NORMAL = -NORMAL;
	vec3 dx = dFdx(VERTEX);
	vec3 dy = dFdy(VERTEX);
	float pas = max(length(dx), length(dy));
	vec2 pas_u = dFdx(carte);
	vec2 pas_v = dFdy(carte);
	ROUGHNESS = genre == 17.0 ? 0.43 : genre == 6.0 ? 0.65 : 0.84;
	SPECULAR = genre == 17.0 ? 0.5 : 0.25;
	METALLIC = genre == 17.0 ? 0.76 : 0.0;
	if (proximite > 0.0) {
		// Occlusion douce dans le patron : elle reste attachée au tissu et à la peau.
		float y = patron.y;
		float x = abs(patron.x);
		float cou = (1.0 - smoothstep(0.014, 0.093, abs(y - 1.495))) *
			(1.0 - smoothstep(0.048, 0.135, length(patron.xz)));
		float aisselle = (1.0 - smoothstep(0.012, 0.075, abs(x - 0.157))) *
			(1.0 - smoothstep(0.025, 0.16, abs(y - 1.265))) *
			(1.0 - smoothstep(0.04, 0.138, abs(patron.z)));
		float taille_ombre = float(piece == 1.0 || piece == 3.0 || piece == 10.0) *
			(1.0 - smoothstep(0.008, 0.078, abs(y - 0.974)));
		float occlusion = proximite * (0.34 * float(genre < 16.0) * cou + 0.29 * aisselle + 0.23 * taille_ombre);
		ALBEDO *= 1.0 - occlusion * vec3(0.85, 0.97, 1.0);
		if (genre == 16.0 && UV.y > 0.05) {
			float face = smoothstep(0.034,0.074,-patron.z);
			float age = clamp((UV.x-16.0)*2.5,0.0,1.0);
			float front = 1.0-smoothstep(0.008,0.04,abs(y-1.686));
			float nez = 1.0-smoothstep(0.005,0.025,length(vec2(x,y-1.608)));
			float levre = (1.0-smoothstep(0.017,0.025,x))*(1.0-smoothstep(0.003,0.010,abs(y-1.574)));
			ROUGHNESS = mix(0.70-face*(0.11*(front+nez)+0.16*levre),0.85,clamp((0.8-COLOR.a)/0.6,0.0,1.0));
			SPECULAR = 0.21;
			float u = (x-0.0105)/0.043;
			if (u > -0.02 && u < 1.07 && y>1.64 && y<1.68 && face>0.0) {
				float h = y-1.658-0.0047*sin(PI*u)+0.0028*u+0.00038*sin(12.0*u);
				float sourcil = smoothstep(-0.02,0.19,u)*(1.0-smoothstep(0.72,1.07,u))*
					(1.0-smoothstep(0.0004,0.0058-0.0025*u,abs(h)));
				ALBEDO *= 1.0-sourcil*(0.88-0.27*age);
			}
			if (age>0.01 && pas<0.003 && face>0.0 && premier_plan>0.0) {
				float i = round(UV.y*10.0)-1.0;
				vec2 uv = (vec2(mod(i,2.0),floor(i*0.5))*256.0+4.0+clamp(carte,vec2(0.0),vec2(1.0))*248.0)/512.0;
				vec3 pli = textureGrad(sillons,vec3(uv,0.0),pas_u*0.484375,pas_v*0.484375).rgb;
				float force = premier_plan * age * face * (1.0-smoothstep(0.0007,0.003,pas));
				vec3 pente = cross(dy,NORMAL)*pas_u.x + cross(NORMAL,dx)*pas_v.x;
				pente *= inversesqrt(max(1e-18,dot(pente,pente)));
				vec2 p = pli.rg-0.502;
				p *= min(1.0,0.069/max(length(p),0.001));
				NORMAL = normalize(NORMAL+(pente*p.x+cross(NORMAL,pente)*p.y)*force);
				ALBEDO *= 1.0-min(0.12,0.29*force*pli.b);
			}
		} else if (genre == 16.0 && x > 0.085 && y < 1.12) {
			// Les jointures rougissent et le grain se resserre au poignet.
			float doigts = 1.0 - smoothstep(0.74, 0.82, y);
			float pli = 1.0 - smoothstep(0.003, 0.016, abs(y - 0.752 + 0.18 * patron.z));
			float tache = sin(212.0 * y + 71.0 * x) * cos(190.0 * patron.z + 27.0 * y);
			ALBEDO *= 1.0 + proximite * (vec3(0.09,-0.05,-0.065) * (pli + 0.65 * doigts) + 0.044*tache);
			ROUGHNESS -= 0.13 * proximite;
		} else if (genre == 18.0) {
			ROUGHNESS = 0.85;
			SPECULAR = 0.16;
			float a = patron.x * (1.0+2.6*(1.55-patron.y))+0.006*sin(29.0*patron.y+71.0*patron.x);
			ALBEDO *= 1.0+(0.084*cos(371.0*a)+0.045*sin(712.0*a))*(1.0-smoothstep(0.001,0.004,pas));
		} else if (genre == 19.0 && UV.y > 0.05) {
			ROUGHNESS = 0.26;
			SPECULAR = 0.26;
			ALBEDO = oeil(COLOR.rgb,pas,UV2.x);
		}
	}
	vec2 toile = vec2(UV2.x, patron.y);
	vec2 du = dFdx(toile);
	vec2 dv = dFdy(toile);
	if (genre == 5.0 && fibre > 0.5) {
		float fil = round(fibre);
		float laine = float(fil < 2.5 || fil > 6.5);
		float echelle = fil == 3.0 ? 18.0 : (fil == 2.0 ? 13.0 : 16.0);
		float pres = 1.0 - smoothstep(0.003, 0.018, max(length(dx), length(dy)));
		vec3 n = normalize(NORMAL);
		vec3 face = cross(dx, dy);
		face /= max(length(face), 0.000000001);
		if (dot(n, VIEW) < 0.0) { n = -n; }
		if (dot(face, VIEW) < 0.0) { face = -face; }
		float facette = COLOR.a < 0.9 ? 0.086 + 0.048*proximite : 0.19 + 0.13*proximite;
		n = normalize(mix(n, face, facette));
		ROUGHNESS = mix(0.84, 0.96, laine);
		SPECULAR = mix(0.19, 0.11, laine);
		if (pres > 0.0) {
			vec4 fils = textureGrad(tissages, vec3(toile * echelle, fil - 1.0), du * echelle, dv * echelle);
			// Repère tangent reconstruit sur la surface déformée, même pour les pans retournés.
			vec3 u = cross(dy, n) * du.x + cross(n, dx) * dv.x;
			vec3 v = cross(dy, n) * du.y + cross(n, dx) * dv.y;
			float k = inversesqrt(max(max(dot(u, u), dot(v, v)), 1e-18));
			vec2 relief = (fils.rg - 0.5) * 1.35;
			float pli = toile.x * 89.0 + 5.0 * tension + patron.y * 3.3;
			relief.x += 0.075 * sin(pli);
			if (proximite > 0.0 && (piece == 1.0 || piece == 2.0 || piece == 5.0 || piece == 8.0)) {
				float creux = pli + 0.66 * sin(pli * 0.51 + 5.5 * patron.y);
				relief.x += proximite * 0.17 * sin(creux);
				relief.y += proximite * 0.046 * sin(4.0 * tension + 55.0 * patron.y + 0.3 * pli);
				ALBEDO *= 1.0 - pres * proximite * 0.115 * smoothstep(0.05, 1.0, cos(creux));
			}
			n = normalize(n + (u * relief.x + v * relief.y) * k * pres);
			ALBEDO *= 1.0 + pres * (0.43 * (fils.b - 0.5) + 0.22 * (fils.a - 0.5));
			float rape = usure * smoothstep(0.18, 0.73, fils.a + 0.21 * sin(toile.x * 117.0));
			ALBEDO = mix(ALBEDO, ALBEDO * 1.28 + vec3(0.034, 0.027, 0.019), pres * rape);
		}
		NORMAL = n;
		float ras = 1.0 - clamp(dot(n, VIEW), 0.0, 1.0);
		ALBEDO += (sqrt(ALBEDO) * 0.11 + 0.013) * ras * ras * (0.45 + laine);
	}
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	if (genre == 5.0 || genre == 6.0) ALBEDO = am_tissu(ALBEDO);
	AM_LUMIERE(NORMAL, ROUGHNESS)
	AM_TEINT(genre == 16.0)
	matiere_directe = vec3(v_reflet,0.0,0.0);
	cornee = carte;
	if (genre == 19.0 && UV.y > 0.05) {
		matiere_directe.z = smoothstep(0.1,1.6,patron.y)*(1.0-smoothstep(0.0007,0.0011,pas));
		matiere_directe.x = 0.0;
		RADIANCE.rgb = vec3(0.0);
	}
	if (genre == 16.0) {
		matiere_directe.y = 0.12*proximite;
		// Oreilles et doigts laissent davantage passer les rouges.
		vec3 soleil = mat3(VIEW_MATRIX) * am_soleil;
		float dos = max(0.0, -dot(soleil, NORMAL)) * smoothstep(0.0, 0.24, am_soleil.y);
		float fin = smoothstep(0.068, 0.085, abs(patron.x));
		IRRADIANCE.rgb += vec3(1.0, 0.46, 0.28) * IRRADIANCE.rgb *
			(proximite * dos * (0.05 + 0.05 * fin));
	}
}

// Même GGX que surface.gdshaderinc. La peau élargit la pénombre et la
// cornée ne réfléchit que la source directionnelle, si le pixel le résout.
void light() {
	vec3 e = LIGHT_COLOR * ATTENUATION;
	float brut = dot(NORMAL,LIGHT);
	if (LIGHT_IS_DIRECTIONAL) {
		e *= 1.0-am_ombre_nuage(position_nuage);
#ifdef AM_ANCIEN
		DIFFUSE_LIGHT += am_retour(position_nuage,brut,ATTENUATION);
#else
		AM_REBOND
#endif
	}
	float nl = max(0.0,brut);
	float diffus = mix(nl,max(0.0,(brut+0.2)/1.2),matiere_directe.y);
	vec3 f = vec3(0.0);
	if (nl>0.0) {
		vec3 h = normalize(LIGHT + VIEW);
		float nh = clamp(dot(NORMAL,h),0.0,1.0);
		float nv = clamp(dot(NORMAL,VIEW),0.001,1.0);
		float a = ROUGHNESS*ROUGHNESS;
		float a2 = a*a;
		float d = nh*nh*(a2-1.0)+1.0;
		float v = 0.5/max(nl*sqrt(a2+(1.0-a2)*nv*nv)+nv*sqrt(a2+(1.0-a2)*nl*nl),1e-6);
		float reflet = matiere_directe.x;
		vec3 f0 = mix(vec3(0.04*reflet),ALBEDO,METALLIC);
		f = f0+(vec3(mix(reflet,1.0,METALLIC))-f0)*pow(1.0-clamp(dot(VIEW,h),0.0,1.0),5.0);
		SPECULAR_LIGHT += e*nl*v*a2/(PI*d*d)*f;
		if (LIGHT_IS_DIRECTIONAL && matiere_directe.z>0.0) {
			// Demi-vecteur projeté sur la cornée mobile. La calotte simplifiée
			// sert au diffus seul, elle ne doit pas dédoubler l'éclat.
			float rayon = length(cornee-vec2(5.8,4.2)*h.xy);
			SPECULAR_LIGHT += e*(0.19*matiere_directe.z*(1.0-smoothstep(0.18,0.77,rayon)));
		}
	}
	DIFFUSE_LIGHT += e*diffus*(1.0-f)/PI;
}
