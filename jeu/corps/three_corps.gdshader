shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://ambiance/surface.gdshaderinc"

// UV = matière, pièce. UV2 = abscisse sur le patron, étoffe + usure.
// CUSTOM0 = coordonnées avant habillage par les os, liberté du bord.
uniform sampler2DArray tissages : repeat_enable, filter_linear_mipmap_anisotropic;
instance uniform float gain_burnous = 1.0;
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
instance uniform vec2 effacement = vec2(0.0);
// Repère de la tête après le regard. Le canal w porte le clignement.
instance uniform vec4 paupiere = vec4(0.0);
instance uniform vec3 arriere = vec3(0.0, 0.0, 1.0);

varying vec3 patron;
varying flat float proximite;
varying float usure;
varying float fibre;
varying float tension;

float rayon(vec4 a, vec4 b, int i) {
	return i < 4 ? a[i] : b[i - 4];
}

float couronne(vec4 a, vec4 b, float direction) {
	int i = int(floor(direction)) % 8;
	return mix(rayon(a, b, i), rayon(a, b, (i + 1) % 8), fract(direction));
}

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
	vec3 g = mix(genou_g.xyz, pied_g.xyz, bas);
	vec3 d = mix(genou_d.xyz, pied_d.xyz, bas);
	vec2 gauche = g.xz - taille.xz;
	vec2 droite = d.xz - taille.xz;
	float a = dot(gauche, axe);
	float b = dot(droite, axe);
	float cote = smoothstep(-0.092, 0.092, a - b);
	float contact = max(a, b) + mix(0.091, 0.078, bas) + 0.028 * cape + 0.02 * float(piece == 10.0);
	float ecart = abs(g.z - d.z);
	float train = (0.008 + 0.012 * bas + 0.006 * cape) * genou_d.w;
	float libre = dot(vec2(pied_g.w * 0.029, train), axe);
	// La carte graphique calcule seule la traîne lointaine à partir des appuis réels.
	float retard = libre + (0.018 + 0.026 * bas) * sin(temps * 1.9 - bas + angle) * min(ecart, 0.75);
	if (taille.w > 0.0) {
		float milieu = couronne(milieu_a, milieu_b, direction);
		float bord = couronne(ourlet_a, ourlet_b, direction);
		retard = mix(retard, mix(milieu, bord, bas), taille.w);
	}
	float pli = sin(9.0 * angle + 3.4 * y + (g.z - d.z) * 2.1 + 0.45 * sin(temps + 2.0 * angle));
	float flottant = 0.42 + 0.58 * bas + 0.26 * cape;
	float voulu = length(r.xz) + retard + flottant * (dot(vent, axe) + pli * (0.004 + 0.011 * ecart));
	float rayon_final = max(voulu, contact);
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
		tour.y += max(0.0, axe.y) * (0.012 * genou_d.w + 0.008 * sin(temps * 2.4 - 3.2 * y));
	}
	float hauteur = mix(d.y, g.y, cote);
	float releve = max(0.0, 0.4 - (taille.y - mix(genou_d.y, genou_g.y, cote))) * 0.19;
	float niveau = y + (hauteur - mix(0.49, 0.085, bas)) + releve * (1.0 - bas);
	niveau += (0.015 * pli + 0.07 * ecart) * bas + 0.12 * max(0.0, rayon_final - 0.23);
	// Le fond de la robe se tasse en position assise.
	niveau = max(mix(-0.95, 0.014, pied_d.w), niveau);
	return mix(p, vec3(taille.x + tour.x, niveau, taille.z + tour.y), chute);
}

void vertex() {
	patron = CUSTOM0.xyz;
	v_reflet = UV.x == 19.0 || UV.x == 3.0 ? 1.0 : (UV.x == 16.0 ? 0.39 : 0.25);
	v_lustre = 0.0;
	float libre = CUSTOM0.w;
	float piece = round(UV.y);
	float y = patron.y;
	float distance_corps = distance(MODEL_MATRIX[3].xyz, MAIN_CAM_INV_VIEW_MATRIX[3].xyz);
	proximite = 1.0 - smoothstep(5.0, 7.5, distance_corps);
	fibre = floor(UV2.y);
	usure = fract(UV2.y) * 2.0;
	tension = 0.0;
	if (paupiere.w > 0.0 && UV.x == 16.0 && piece == 0.0 && y > 1.56) {
		vec3 droite = cross(paupiere.xyz, arriere);
		VERTEX += (droite * UV2.x + paupiere.xyz * UV2.y + arriere * libre) * paupiere.w;
	} else if (UV.x == 19.0) {
		// Éviter que la cornée traverse la paupière simplifiée du passant.
		VERTEX += arriere * (0.0016 * paupiere.w);
	}
	if (piece == 5.0 && COLOR.b > 1.15 * COLOR.r) {
		COLOR.rgb = max(COLOR.rgb, vec3(0.018, 0.029, 0.040)) * gain_burnous;
	}
	if (piece > 0.0 && piece != 9.0) {
		float temps = am_vent.z + genou_g.w * 5.31;
		vec2 souffle = (vec3(am_vent.x, 0.0, am_vent.y) * mat3(MODEL_MATRIX)).xz;
		float brise = sin(temps * 3.2 + y * 5.0) + 0.45 * sin(temps * 5.3 - y * 8.0);
		vec2 vent = souffle * (0.004 + 0.019 * am_vent.w) * (0.6 + brise);
		float pres = taille.w;
		float pas = genou_g.z - genou_d.z;
		tension = pas * sign(patron.x) + 0.42 * pied_g.w;
		if (y < 0.955 && (piece == 1.0 || piece == 5.0 || piece == 8.0 || piece == 4.0 || piece == 10.0)) {
			VERTEX = draper(VERTEX, patron, piece, vent, temps);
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
			vec2 vol = vent * (0.45 + 1.3 * pan) + vec2(0.013 * brise, 0.009 * genou_d.w) * (0.5 + pan);
			vol += mix(vec2(0.03 * pied_g.w, 0.0), tirage, pres);
			VERTEX.xz += vec2(vol.x, max(-0.006, vol.y)) * poids;
			VERTEX.y += (pres * mix(retombee.z, retombee.w, pan) + 0.9 * dot(vol, vol)) * poids;
		} else {
			VERTEX.xz += vent * libre;
		}
	}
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
	ROUGHNESS = genre == 3.0 ? 0.48 : genre == 2.0 ? 0.62 : 0.84;
	SPECULAR = genre == 3.0 ? 0.5 : 0.25;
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
		float occlusion = proximite * (0.34 * cou + 0.29 * aisselle + 0.23 * taille_ombre);
		ALBEDO *= 1.0 - occlusion * vec3(0.85, 0.97, 1.0);
		if (genre == 16.0) {
			// Pommettes, bout du nez, creux des orbites. Variation à l'échelle
			// du visage, sans bruit en espace écran ni carte de peau supplémentaire.
			float face = smoothstep(0.036, 0.078, -patron.z);
			float joue = 1.0 - smoothstep(0.004, 0.033, length(vec2(x - 0.043, y - 1.605)));
			float nez = 1.0 - smoothstep(0.005, 0.024, length(vec2(x, y - 1.603)));
			float orbite = 1.0 - smoothstep(0.007, 0.026, length(vec2(x - 0.030, (y - 1.645) * 1.35)));
			float nuance = sin(151.0 * patron.x + 52.0 * y) * sin(113.0 * y - 74.0 * patron.z);
			ALBEDO *= 1.0 + proximite * (0.034 * nuance + face *
				(vec3(0.115, -0.045, -0.065) * (joue + nez) - 0.20 * orbite));
			ROUGHNESS = mix(0.84, 0.61 - 0.13 * nez, proximite);
			SPECULAR = 0.31;
		} else if (genre == 19.0) {
			ROUGHNESS = 0.24;
			SPECULAR = 0.55;
		}
	}
	vec3 dx = dFdx(VERTEX);
	vec3 dy = dFdy(VERTEX);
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
		n = normalize(mix(n, face, 0.19 + 0.13 * proximite));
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
	AM_LUMIERE_CORPS(NORMAL, ROUGHNESS)
}
