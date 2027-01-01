shader_type spatial;
render_mode skip_vertex_transform, cull_back, diffuse_burley, specular_schlick_ggx;
#define AM_NATIF
#include "res://ambiance/ambiance.gdshaderinc"
// Le sol du dehors. Les tuiles se raccordent sans fissure : à l'approche de son bord, chaque tuile prend
// exactement la forme de la tuile deux fois plus grosse qui la suit.

#include "res://terre/commun.gdshaderinc"
#include "res://terre/couvert.gdshaderinc"
#include "res://terre/poussiere.gdshaderinc"

uniform sampler2D carte_normales : filter_linear_mipmap_anisotropic, repeat_disable;
#include "res://terre/paysage.gdshaderinc"
#include "res://terre/mottes.gdshaderinc"
// Distance de détail d'une tuile, en côtés de tuile : la même que dans tuiles_sol.gd.
uniform sampler2D souches : filter_linear_mipmap, repeat_enable;
uniform sampler2D debris : filter_linear_mipmap_anisotropic, repeat_enable;
uniform float pas_relief = 1.;
uniform float etendue = 3.2;
uniform vec2 enceinte_sol;
uniform bool relief_fin = false;

const float COTE_TUILE = 31.25;
const float JEU = 3.0;

varying vec3 monde;

void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	if (relief_fin) {
		float distance_oeil = distance(p.xz, oeil.xz);
		float fondu = 1.0 - smoothstep(5.5, 8.0, distance_oeil);
		p.y = hauteur_sol(p.xz) + (petit_relief(p.xz) + 0.018) * fondu;
		if (max(abs(p.x)-enceinte_sol.x, abs(p.z)-enceinte_sol.y) < 2.0) p.y -= 3.0;
	} else {
		float cran = MODEL_MATRIX[0].x / PAS;
		ivec2 ij = ivec2(round((p.xz + DEMI) / PAS));
		int e = int(pas_relief*cran + 0.5);
		float h = hauteur_point(ij);
		ivec2 impair = (ij / e) % 2;
		float gros = h;
		if (impair.x + impair.y > 0) {
			ivec2 v = impair.x + impair.y == 2 ? ivec2(e, -e) : ivec2(impair.x * e, impair.y * e);
			gros = 0.5 * (hauteur_point(ij + v) + hauteur_point(ij - v));
		}
		float cote = COTE_TUILE * cran;
		vec2 d = abs(p.xz - oeil.xz);
		float debut = 0.5 * etendue * cote + cote + JEU;
		p.y = mix(h, gros, clamp((max(d.x, d.y) - debut) / max(etendue * cote - JEU - debut, 1.0), 0.0, 1.0));
		p.y -= 0.17 * (1.0 - smoothstep(5.5, 8.0, distance(p.xz, oeil.xz)));
	}
	monde = p;
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
	NORMAL = VIEW_MATRIX[1].xyz;
}

// Longues pièces de terre aux limites sinueuses. Les haies s'interrompent
// au gré du sol. Le filtrage efface les bandes plus fines qu'un pixel.
vec3 cultures_lointaines(vec2 p, vec3 base, vec4 grain, float empreinte) {
	vec2 q = vec2(p.x + 0.29 * p.y, p.y - 0.25 * p.x);
	q += (textureLod(carte_bruit, p * 0.00061, 0.0).rg - 0.5) * 35.0;
	vec2 case_champ = q / vec2(108.0, 58.0);
	case_champ.x += floor(case_champ.y) * 0.37;
	vec2 id = floor(case_champ);
	vec4 tirage = textureLod(carte_bruit, id * vec2(0.327, 0.471), 0.0);
	vec2 bordure = abs(fract(case_champ) - 0.5);
	vec2 metres = (0.5 - bordure) * vec2(108.0, 58.0);
	float bord = min(metres.x, metres.y);
	float filtre = clamp(empreinte * 0.32, 0.65, 12.0);
	vec3 champ = mix(vec3(0.095, 0.145, 0.038), vec3(0.48, 0.332, 0.116), smoothstep(0.31, 0.67, tirage.r));
	champ = mix(champ, vec3(0.24, 0.116, 0.052), smoothstep(0.54, 0.73, tirage.g));
	champ *= 0.72 + 0.56 * grain.g;
	float haie = (1.0 - smoothstep(1.0 - filtre, 3.0 + filtre, bord)) * smoothstep(0.28, 0.62, grain.r);
	champ = mix(champ, vec3(0.046, 0.066, 0.018), haie * 0.95);
	return mix(base, champ, smoothstep(0.19, 0.44, tirage.b));
}

void fragment() {
	vec2 xz = monde.xz;
	if (relief_fin && distance(xz, oeil.xz) >= 7.99) discard;
	vec2 uv = uv_carte(xz);
	vec4 terrain = texture(carte_normales, uv);
	vec2 nc = terrain.rg * (255.0 / 127.0) - 1.0;
	nc *= abs(nc);
	vec3 n = normalize(vec3(nc.x, sqrt(max(0.05, 1.0 - dot(nc, nc))), nc.y));
	if (relief_fin) {
		vec3 face = normalize(cross(dFdx(monde), dFdy(monde)));
		if (face.y < 0.0) face = -face;
		n = normalize(mix(n, face, 0.75 * (1.0 - smoothstep(5.5, 8.0, distance(xz, oeil.xz)))));
	}
	vec4 sols = texture(carte_sols, uv);
	vec4 milieu = texture(carte_milieux, uv_milieu(xz));
	vec3 dx = dFdx(monde), dy = dFdy(monde);
	float loin = length(monde - CAMERA_POSITION_WORLD);
	float pas_image = length(fwidth(xz));
	float proche = 1.0 - smoothstep(70.0, 220.0, loin);
	float fin = relief_fin ? 1.0 - smoothstep(5.5, 8.0, distance(xz, oeil.xz)) : 0.0;
	vec4 grand = texture(carte_bruit, xz * 0.0061);
	vec4 moyen = texture(carte_bruit, xz.yx * 0.037 + 0.31 + (grand.rg - 0.5) * 0.9);
	vec4 petit = texture(carte_bruit, xz * 0.21 + (moyen.rg - 0.5) * 0.7);
	float creux = terrain.b * (255.0 / 127.0) - 1.0;
	float massif = terrain.a;
	float sable = smoothstep(0.35, 0.65, milieu.r + (petit.r - 0.5) * 0.35);
	float nu = 1.0 - max(sable, sols.a);

	// La carte de cinq mètres donne l'épaisseur des cailloux enchâssés.
	// La géométrie des sillons et les pieds des plantes restent en place.
	vec2 p = xz;
	vec4 motte_sol = vec4(0.35, 0.0, 0.5, 0.0);
	vec2 pente_sol = vec2(0.0);
	float ombre = 1.0;
	float use = 1.0 - smoothstep(-0.9, 1.3, sols.r * 17.0 - 4.0);
	float poids = (1.0 - smoothstep(18.0, 45.0, loin)) * nu * (1.0 - 0.68 * massif);
	if (poids > 0.001) {
		vec3 vue = normalize(CAMERA_POSITION_WORLD - monde);
		p = surface_mottes(xz, dx.xz, dy.xz, vue, loin, poids, use, motte_sol, pente_sol, ombre);
	}

	// Les couches 13 et 11 de sol_nuanceur.js. La seconde est le cailloutis
	// nommé « sable » dans la bibliothèque. Son relief suit la permutation X/Z.
	Couche terre = Couche(vec3(1.0), 1.0, vec2(0.0), 0.9);
	Couche gravier = terre;
	if (proche > 0.0) {
		terre = lire(p, 13.0, 2.7, dx.xz, dy.xz);
		gravier = lire(p.yx + 5.1, 11.0, 2.1, dx.zx, dy.zx);
		gravier.pente = -gravier.pente.yx;
	}
	vec3 large = photo(p + (grand.rg - 0.5) * 6.0, 11.0, 17.0, dx.xz, dy.xz);
	float g = smoothstep(0.38, 0.62, moyen.r * 0.55 + grand.g * 0.3 + (gravier.ton.g - 0.8) * 0.12 + 0.03);
	vec3 grain = max(vec3(0.12), mix(mix(vec3(1.0), terre.ton, 1.3), mix(vec3(1.0), gravier.ton, 1.2), g));
	float jour = mix(terre.jour, gravier.jour, g);
	vec2 relief = mix(terre.pente, gravier.pente * 1.15, g) * proche * nu;
	float rugueux = clamp(mix(terre.rugosite + 0.1, gravier.rugosite, g), 0.65, 1.0);

	// Palette linéarisée de teinterSol. Les prairies suivent les rives,
	// les sols bruns occupent les creux et la périphérie cultivée de Tunis.
	vec3 paille = vec3(0.434, 0.323, 0.156);
	vec3 terre_brune = vec3(0.249, 0.155, 0.089);
	float vert = milieu.b;
	float rase = smoothstep(0.42, 0.72, moyen.g * 0.6 + petit.r * 0.25 + grand.r * 0.25);
	float plaque = rase * nu * (1.0 - smoothstep(0.25, 0.6, length(n.xz)));
	vec3 herbe = teinte_herbe(xz, vert);
	vec3 base = mix(paille, vec3(0.345, 0.235, 0.139), smoothstep(0.4, 0.78, grand.r) * 0.75);
	base = mix(base, vec3(0.28, 0.175, 0.102), 0.36 + 0.28 * moyen.g);
	base = mix(base, vec3(0.16, 0.184, 0.065), smoothstep(0.38, 0.94, vert + (grand.g - 0.5) * 0.43) * 0.73);
	base = mix(base, vec3(0.30, 0.212, 0.137), 0.68 * (1.0 - smoothstep(185.0, 288.0, length(xz))));
	vec3 couleur = base * mix(vec3(1.0), grain, proche * nu) * mix(vec3(1.0), large, 0.42 * nu);
	couleur *= 0.86 + 0.28 * grand.r;

	// Cultures.
	float bord = sols.g * 17.0 - 4.0;
	float champ = smoothstep(1.15, 2.55, bord + 0.64 * (petit.g - 0.5));
	float ble = 0.0;
	vec2 bosse = vec2(0.0);
	if (champ > 0.0) {
		vec2 travers;
		int c = culture(xz, travers);
		float r = dot(xz, travers);
		float longueur = dot(xz, vec2(travers.y, -travers.x));
		if (c == LABOUR || c == OLIVIERS) {
			r += 0.55 * sin(longueur * 0.031 + r * 0.011) + 0.16 * sin(longueur * 0.137 + r * 0.05);
			r += (petit.r - 0.5) * 0.18 * (1.0 - fin);
		} else if (c == FEVES || c == JARDIN) {
			r += (texture(carte_bruit, xz / 9.7).g - 0.5) * 0.25;
		}
		float pas_rang = c == BLE ? PAS_CHAUME : (c == LABOUR || c == OLIVIERS ? 0.78 : (c == JARDIN ? 3.2 : 1.25));
		float net = 1.0 - smoothstep(0.12, 0.5, fwidth(r) / pas_rang);
		float onde = sin(r * 6.2831853 / pas_rang) * net;
		float pente_rang = -cos(r * 6.2831853 / pas_rang) * net;
		float couvert = plaque;
		vec3 fond = couleur;
		if (c == LABOUR) {
			float crete = 0.5 - 0.5 * pente_rang;
			fond = mix(vec3(0.135, 0.086, 0.055), vec3(0.325, 0.223, 0.148), crete * 0.75 + 0.3 * petit.b);
			fond *= mix(vec3(1.0), gravier.ton, 0.88 * proche) * (0.85 + 0.3 * moyen.g);
			relief = mix(relief, gravier.pente * 1.3, champ * proche);
			couvert = 0.0;
			bosse = travers * onde * 0.42 * (1.0 - 0.78 * fin);
		} else if (c == BLE) {
			// Conserver les crêtes sous les tiges. Les passages de faucille
			// et les fibres ne suivent pas tous le même rang.
			ble = champ;
			float bande = sin(r * 0.9 + grand.g * 4.0);
			float brin = texture(carte_bruit, vec2(r * 0.9, longueur * 0.13)).a;
			float amas = smoothstep(0.25, 0.72, petit.b * 0.65 + grand.g * 0.35);
			float blond = clamp((0.55 - 0.375 * pente_rang) * (0.55 + 0.7 * brin) + bande * 0.175, 0.0, 1.0);
			vec3 paille_coupee = mix(vec3(0.345, 0.255, 0.145), vec3(0.62, 0.475, 0.245), blond);
			vec3 motte = mix(vec3(0.13, 0.078, 0.045), terre_brune, smoothstep(0.57, 1.24, grain.g));
			float tas = clamp(0.21 + 0.41 * amas - 0.23 * pente_rang, 0.05, 0.92);
			fond = mix(motte, paille_coupee, tas) * mix(vec3(1.0), terre.ton, 0.45 * proche);
			fond *= mix(vec3(1.0), grain, 0.46 * proche) * (0.9 + 0.2 * moyen.g);
			// Sous les brins en volume, tapis filtré sur toute la crête.
			if (loin < 28.0) {
				vec2 uv_souches = vec2(longueur + 0.34 * moyen.g, r / PAS_CHAUME + 0.5);
				float fibre = texture(souches, uv_souches).r * (1.0 - smoothstep(13.0, 28.0, loin));
				fond = mix(fond, vec3(0.69, 0.50, 0.24), fibre * (0.65 + 0.34 * petit.b));
			}
			bosse = travers * onde * (0.28 - 0.22 * fin) * mix(0.72, 1.0, amas);
			couvert = 0.0;
		} else if (c == FEVES || c == JARDIN) {
			// Terre sèche entre les fèves, terre humifère dans les jardins irrigués.
			fond = mix(base, terre_brune, 0.35) * (0.9 + 0.2 * onde);
			bosse = travers * pente_rang * 0.4;
			if (c == JARDIN) {
				float f = fract(r / pas_rang) - 0.5;
				float rigole = net * (1.0 - smoothstep(0.10, 0.26, abs(f) * pas_rang));
				fond = mix(vec3(0.135, 0.095, 0.062), vec3(0.20, 0.19, 0.085), petit.b);
				fond = mix(fond, vec3(0.075, 0.062, 0.045), rigole);
				bosse = -travers * sign(f) * rigole * (1.0 - rigole) * 1.4;
			}
			fond *= mix(vec3(1.0), terre.ton, 0.82 * proche);
			herbe = HERBE_VIVE * vec3(0.8, 0.92, 0.9) * (0.85 + 0.4 * grand.g);
			couvert = mix(0.55, smoothstep(0.0, 0.7, onde), net) * (0.75 + 0.25 * petit.b);
		} else if (c == OLIVIERS) {
			fond = mix(terre_brune * grain, couleur, 0.55);
			couvert = plaque * 0.16;
			bosse = travers * onde * 0.12 * (1.0 - fin);
		} else if (c == VERGER) {
			couvert = clamp(plaque * 0.8 + 0.2, 0.0, 1.0);
		}
		if (c == JACHERE) {
			fond = mix(couleur, vec3(0.40, 0.318, 0.205) * terre.ton, smoothstep(0.5, 0.66, moyen.r * 0.6 + grand.b * 0.4) * 0.65);
			couvert = max(plaque, rase * 0.9);
		}
		bosse *= champ * (1.0 - smoothstep(28.0, 85.0, loin));
		couleur = mix(couleur, fond, champ);
		plaque = mix(max(plaque, smoothstep(-1.0, 0.8, bord) * 0.7), couvert, champ);
	}
	couleur = mix(couleur, couleur * vec3(0.97, 1.0, 0.84) * (0.72 + 0.5 * petit.g), plaque * 0.75);
	// La couleur du pré et le grain calcaire prennent le relais des volumes.
	float sol_touffes = smoothstep(9.,42.,loin);
	float sol_gravier = smoothstep(.70,.95,petit.g)*smoothstep(8.,18.,loin);
	couleur = mix(couleur, vec3(.34,.26,.18)*grain,sol_gravier*.19);
	couleur = mix(couleur, herbe * grain, plaque * (0.21 + 0.23 * vert + .17*sol_touffes));
	couleur *= 1.0 - 0.34 * max(creux, 0.0) - 0.14 * min(creux, 0.0);

	// Le dernier anneau agricole reste hors des dunes, du sel et des djebels.
	float plaine = smoothstep(240.0, 500.0, loin) * smoothstep(640.0, 865.0, length(xz));
	plaine *= smoothstep(2.5, 8.0, monde.y) * (1.0 - smoothstep(34.0, 52.0, monde.y));
	plaine *= (1.0 - sable) * (1.0 - massif) * (1.0 - sols.a) * (1.0 - champ);
	if (plaine > 0.001) {
		couleur = mix(couleur, cultures_lointaines(xz, couleur, grand, pas_image), 0.89 * plaine);
	}

	if (loin < 185.0 && nu > 0.0) {
		int c = int(texelFetch(carte_sols, clamp(ivec2(round((xz + DEMI) / PAS)), ivec2(0), ivec2(2048)), 0).b * 255.0 + 0.5) / 32;
		float pre = couvert_du_pre(xz, sols, milieu, monde.y, length(nc), c);
		float lointain = smoothstep(4.0, 39.0, loin);
		vec3 lit = ton_du_pre(milieu, textureLod(carte_bruit, xz / 9.7, 0.0).r, 0.5);
		lit *= mix(0.63, 0.98, lointain) * (0.78 + 0.44 * petit.r);
		float poids_pre = pre * mix(0.43, 0.84, repousse(xz)) * (1.0 - smoothstep(105.0, 185.0, loin));
		couleur = mix(couleur, lit, poids_pre);
		relief *= 1.0 - 0.75 * poids_pre;
	}
	// Dunes et plages. Le lac garde des fonds de vase, riches en herbe.
	sable *= 1.0 - ble;
	if (sable > 0.0) {
		Couche plage = lire(xz, 12.0, 1.9, dx.xz, dy.xz);
		float lac = 1.0 - smoothstep(206.0, 264.0, distance(xz, vec2(620.0, 40.0)));
		vec3 limon = mix(vec3(0.53, 0.388, 0.222), vec3(0.215, 0.192, 0.109), lac);
		couleur = mix(couleur, limon * plage.ton * (0.86 + 0.28 * grand.g), sable);
		relief += plage.pente * sable * 0.65 * proche;
	}
	float roche = max(massif, milieu.g * 0.85) * (1.0 - sable);
	vec3 flanc = vec3(0.0);
	if (roche > 0.001) {
		vec3 pierre = montagne(monde, n, dx, dy, loin, creux, grand, moyen, petit, flanc);
		couleur = mix(couleur, pierre, roche);
		relief *= 1.0 - 0.86 * roche;
	}
	float fente = 1.0 - smoothstep(0.03, 0.12, petit.b);
	couleur = mix(couleur, vec3(0.72, 0.68, 0.60) * (0.87 + 0.13 * grain - 0.24 * fente * proche), sols.a);

	// Pistes : terre tassée et claire, deux ornières, une bande d'herbe usée au milieu.
	float d = sols.r * 17.0 - 4.0 + (petit.g - 0.5) * 0.75 + (moyen.r - 0.5) * 0.85;
	float piste = 1.0 - smoothstep(-0.9, 1.3, d);
	if (piste > 0.0) {
		float orniere = 1.0 - smoothstep(0.05, 0.42, abs(d + 1.55));
		vec3 tassee = mix(vec3(0.33, 0.247, 0.16), vec3(0.45, 0.34, 0.22), sable);
		tassee *= mix(vec3(1.0), mix(terre.ton, gravier.ton, 0.35), 0.9 * proche);
		tassee = mix(tassee, herbe, 0.34 * (1.0 - smoothstep(-3.1, -2.4, d)) * smoothstep(0.45, 0.7, petit.r));
		couleur = mix(couleur, tassee * (1.0 - 0.17 * orniere * proche) * (0.86 + 0.28 * moyen.g), piste * 0.77);
		relief *= 1.0 - 0.4 * piste;
		flanc *= 1.0 - 0.75 * piste;
		vec2 e = vec2(1.5 / COTE, 0.0);
		vec2 pente = vec2(texture(carte_sols, uv + e.xy).r - texture(carte_sols, uv - e.xy).r, texture(carte_sols, uv + e.yx).r - texture(carte_sols, uv - e.yx).r) * 17.0 / (3.0 * PAS);
		bosse -= pente * clamp((d + 1.55) * 3.5, -1.0, 1.0) * orniere * 0.46 * (1.0 - smoothstep(0.15, 0.4, pas_image)) * (1.0 - fin);
	}

	if (poids > 0.001) {
		couleur = teinter_mottes(couleur, motte_sol, poids, use, grand, moyen);
	}

	// Brindilles entre les mottes, pailles cassées en bord de champ.
	// La petitesse des tiges impose un masque filtré, avec son ombre de contact.
	if (loin < 18.0 && nu > 0.0) {
		vec2 q = p + (moyen.rg - 0.5) * 0.35;
		vec3 tiges = textureGrad(debris, q / 1.7, dx.xz / 1.7, dy.xz / 1.7).rgb;
		float present = nu * (1.0 - smoothstep(7.0, 18.0, loin)) * (1.0 - 0.78 * piste);
		present *= (1.0 - 0.75 * roche) * clamp(0.16 + 0.76 * ble + 0.52 * plaque + (petit.r - 0.5) * 0.58, 0.0, 1.0);
		couleur *= 1.0 - 0.42 * present * tiges.b;
		couleur = mix(couleur, vec3(0.126, 0.075, 0.034), present * tiges.r);
		couleur = mix(couleur, vec3(0.595, 0.43, 0.192) * (0.77 + 0.42 * petit.g), present * tiges.g);
	}
	vec2 ville = abs(xz) - vec2(172.2, 152.2);
	float mur = length(max(ville, vec2(0.0))) + min(max(ville.x, ville.y), 0.0);
	float pied = 1.0 - smoothstep(0.0, 5.0 + 5.0 * moyen.r, mur);
	couleur = mix(couleur, vec3(0.30, 0.222, 0.148) * gravier.ton, pied * (0.55 + 0.45 * petit.r));
	couleur *= 1.0 - 0.40 * exp(-max(mur, 0.0) * 1.5);
	relief += gravier.pente * pied * 0.5;
	float humide = max(milieu.a * (0.52 + 0.36 * petit.g), 1.0 - smoothstep(0.01, 0.56, monde.y + (moyen.r - 0.5) * 0.29));
	vec2 detail = vec2(relief.x, -relief.y) * mix(1.8, 1.25, poids) + bosse + pente_sol;
	n = normalize(n + vec3(detail.x, 0.0, detail.y) + flanc * roche);
	ALBEDO = max(couleur, vec3(0.004)) * (1.0 - 0.47 * humide) * mix(0.55, 1.0, ombre);
	ROUGHNESS = mix(rugueux, 0.31, humide);
	SPECULAR = 0.25;
	AO = mix(1.0, 0.45 + 0.55 * jour, nu * proche);
	AO_LIGHT_AFFECT = 0.38;
	NORMAL = mat3(VIEW_MATRIX) * n;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	FOG = air_du_pays(poussiere_doree(FOG, mat3(INV_VIEW_MATRIX) * (-VIEW), loin, xz), loin);
}
