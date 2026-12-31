// L'air et la lumière d'ambiance de la version Three.js (src/coeur/brume.js, src/monde/clarte.js).
// La carte de lumière dit, en chaque point de la ville, quelle part du ciel on voit, combien de soleil rebondit
// alentour et ce que donnent les lanternes : une ruelle reste sombre, un mur près du soleil se réchauffe.
// Toutes les valeurs viennent de lumiere/lumiere.gd ; couleurs en lumière linéaire.
global uniform vec3 am_ciel;       // ciel, vu d'en haut
global uniform vec3 am_terre;      // sol, vu d'en bas
global uniform vec3 am_rebond;     // soleil renvoyé par les murs et le sol
global uniform vec3 am_sol;        // hors de la ville : ce que le sol au soleil renvoie vers le haut
global uniform vec3 am_nuit;       // lumière qui a fait le tour des murs
global uniform vec3 am_toile;      // soleil tamisé par les toiles tendues
global uniform vec3 am_plein;      // ce que l'air proche rend aux corps
global uniform vec3 am_bord;       // duvet de la laine du héros, éclairé par le ciel
global uniform vec4 am_cle;        // côté clair du ciel ; w : poussière signée (négative pour les rais simples)
global uniform float am_feux;      // force des lanternes
global uniform float am_heure;     // entre les deux volumes de soleil
global uniform float am_moment;    // heure du jour, pour les fenêtres
global uniform vec3 am_horizon;    // couleur de la brume
global uniform vec3 am_halo;       // couleur de la brume vers le soleil
global uniform vec3 am_soleil;     // direction du soleil
global uniform vec4 am_brume;      // densité par mètre, nappe basse, force du halo, exposant
global uniform vec4 am_vent;       // direction x, z, temps, force
global uniform vec3 ciel_soleil;
global uniform vec3 ciel_lune;
global uniform float ciel_voile;
#include "res://ambiance/ombres_ciel.gdshaderinc"
global uniform sampler3D am_volume_a : filter_linear, repeat_disable;
global uniform sampler3D am_volume_b : filter_linear, repeat_disable;
global uniform sampler3D am_volume_feux : filter_linear, repeat_disable;

const vec3 AM_ORIGINE = vec3(-177.5, 11.95, -157.5);
const vec3 AM_ECHELLE = vec3(1.0 / 355.0, 1.0 / 15.4, 1.0 / 315.0);
const vec3 AM_LANTERNE = vec3(1.0, 0.62, 0.3);
const float AM_FORCE_MAX = 14.0;

// Second rebond diffus de la chaux, dans les creux où la grille de 1,25 m
// tombe dans la maçonnerie. Le test d'ombre du soleil est connu dans light().
// Une face éclairée, même en lumière rasante, conserve exactement son exposition.
vec3 am_retour(vec2 p, float face, float ombre) {
	float matin = smoothstep(7.5, 9.0, am_moment) * (1.0 - smoothstep(15.0, 16.0, am_moment));
	float ville = 1.0 - smoothstep(0.0, 5.0, max(abs(p.x) - 164.0, abs(p.y) - 144.0));
	float abri = face <= 0.0 ? 1.0 : 1.0 - smoothstep(0.0, 0.45, ombre);
	return am_rebond * vec3(1.0, 1.06, 1.15) * (0.078 * matin * ville * abri / PI);
}

/** Lumière reçue de partout sauf du soleil : ce qui éclaire (irr) et ce qui se reflète (rad). p, n, vue : repère du monde. */
void am_eclairer(vec3 p, vec3 n, vec3 vue, float rugosite, out vec3 irr, out vec3 rad, out float ciel) {
	float cle = dot(n, am_cle.xyz);
	// Les outils de portrait renseignent directement la part de ciel (0,5 à 1).
	float am_part_cle = am_cle.w >= 0.5 ? am_cle.w : 1.0 - 0.5 * am_feux;
	float sens = 1.0 + am_part_cle * (0.52 * cle - 0.20);
	float franc = max(0.0, 2.0 * am_part_cle - 1.0);
	float global_ = sens + franc * (0.10 - 0.12 * cle);
	vec3 u = (p + n - AM_ORIGINE) * AM_ECHELLE;
	vec2 b = min(u.xz, 1.0 - u.xz);
	float bord = min(b.x, b.y);
	vec3 plus = am_sol * (0.5 - 0.5 * n.y);
	ciel = 1.0;
	if (bord > 0.0 && u.y < 1.0) {
		bord = smoothstep(0.0, 0.02, bord);
		vec3 c = mix(textureLod(am_volume_a, u, 0.0).rgb, textureLod(am_volume_b, u, 0.0).rgb, am_heure);
		float vaste = c.r * c.r;
		vaste *= 1.0 - 0.42 * vaste * franc;
		ciel = mix(1.0, vaste, bord);
		vec3 ville = am_rebond * (c.g * c.g * (1.0 - 0.46 * n.y)) + am_toile * (c.b * c.b * (0.35 + 0.65 * max(cle, 0.0)));
		plus = mix(plus, ville, bord) + am_nuit * ((0.35 + 0.65 * c.r) * sens);
		if (am_feux > 0.0) {
			vec4 f = textureLod(am_volume_feux, u, 0.0);
			vec3 d = f.rgb * 2.0 - 1.0;
			float l = min(length(d), 1.0);
			plus += AM_LANTERNE * (f.a * f.a * AM_FORCE_MAX * am_feux * ((1.0 - l) * 0.4 + max(dot(n, d) + 0.12, 0.0)));
		}
	}
	irr = (mix(am_terre, am_ciel, 0.5 + 0.5 * n.y) * (ciel * global_) + plus) / PI;
	float h = reflect(-vue, n).y, f = 0.12 + 0.6 * rugosite;
	rad = (mix(am_terre, am_ciel * 1.3, smoothstep(-f, f, h)) * ciel + plus) / PI;
}

// Sans grille volumétrique, projeter le regard sur les deux premières voûtes
// ajourées devant l'œil. souk.js : deux oculus de 2,45 × 1,4 m tous les 16 m.
float am_rais(vec3 oeil, vec3 dir, float distance_vue) {
	vec2 pente = am_soleil.xz / max(am_soleil.y, 0.25);
	vec2 depart = oeil.xz + (19.25 - oeil.y) * pente;
	vec2 axe = dir.xz - dir.y * pente;
	if (abs(axe.y) < 0.12) return 0.0;
	float sens = sign(axe.y);
	float milieu = 16.0 * floor((depart.y + 8.0) / 16.0);
	float s = 0.0;
	for (int i = 0; i < 2; i++) {
		float z = milieu + 16.0 * sens * float(i);
		vec2 t = (vec2(z - 2.0, z + 2.0) - depart.y) / axe.y;
		vec2 x = abs(depart.x + t * axe.x - 30.0);
		vec2 haut = oeil.y + t * dir.y;
		vec2 k = (1.0 - smoothstep(vec2(0.90), vec2(1.38), x)) * (1.0 - smoothstep(vec2(18.2), vec2(19.25), haut));
		k *= smoothstep(vec2(0.6), vec2(4.0), t) * smoothstep(vec2(-0.7), vec2(0.7), distance_vue - t);
		if (z >= 32.0 && z <= 80.0) s += k.x + k.y;
	}
	return s;
}

/** Brume : plus chaude vers le soleil, plus légère en altitude, nappe basse à l'aube. */
vec4 am_voiler(vec3 p, vec3 oeil) {
	vec3 v = p - oeil;
	float d = length(v);
	vec3 dir = v / max(d, 0.001);
	float alt = max(p.y, 0.0);
	float od = pow(d * am_brume.x, 1.35) * mix(0.5, 1.0, exp(-alt / 260.0));
	od += am_brume.y * (1.0 - exp(-d / 420.0)) * exp(-alt / 17.0);
	float a = clamp(dot(dir, am_soleil) * 0.5 + 0.5, 0.0, 1.0);
	vec3 teinte = mix(am_horizon, am_halo, min(am_brume.z, 1.0) * pow(a, am_brume.w));
	// Le canal global atteint aussi les copies de matière et les lots de silhouettes.
	if (am_cle.w != 0.0 && abs(am_cle.w) < 0.5) {
		// Diffusion indirecte dans les parties à l'ombre. Arrêter l'intégration
		// à la sortie du souk même si la façade au fond est bien plus loin.
		vec3 bord = mix(vec3(22.8, 12.0, 24.0), vec3(37.2, 19.3, 88.0), step(vec3(0.0), dir));
		vec3 trajet = abs(bord - oeil) / max(abs(dir), vec3(0.001));
		float fin = min(d, min(trajet.x, min(trajet.y, trajet.z)));
		float s = max(0.0, fin - 1.5) * 0.60;
		if (am_cle.w < 0.0) s += 4.0 * am_rais(oeil, dir, fin);
		float tau = abs(am_cle.w) * s;
		teinte = mix(teinte, vec3(0.92, 0.68, 0.40), tau / max(od + tau, 0.00001));
		od += tau;
	}
	return vec4(teinte, 1.0 - exp(-od));
}

// Projection sur un plan commun aux pieds, aux corps et au pavage.
// Le champ se déplace en continu, même à heure fixe. La couverture
// varie lentement et la pénombre s'élargit au soleil rasant.
float am_ombre_nuage(vec2 p) {
	float h = ciel_soleil.y;
	if (h <= 0.0 || ciel_voile <= 0.29) return 0.0;
	float couvert = smoothstep(0.29, 0.635, ciel_voile);
	vec2 q = p + ciel_soleil.xz * (640.0 / (h + 0.19)) - vec2(3.2, 2.4)*am_vent.z;
	float ombre = smoothstep(0.23 - couvert*0.52, 0.97 - couvert*0.26, am_amas(q));
	return 0.42*couvert*ombre*smoothstep(0.0, 0.26, h);
}

float am_dehors(vec3 p, inout vec3 irr, inout vec3 rad) {
	// Les matières à light() filtrent seulement l'astre. Pour les autres,
	// compenser l'albédo dans l'éclairage indirect, qui reste diffus.
	float soleil = 1.0;
#ifndef AM_A_DIRECT
	soleil -= am_ombre_nuage(p.xz);
	irr /= soleil;
#endif
	float marge = max(abs(p.x) - 180.0, abs(p.z) - 160.0);
	if (marge <= 0.0) return soleil;
	float dehors = smoothstep(0.0, 68.0, marge);
	float couvert = smoothstep(0.31, 0.63, ciel_voile);
	float nuit = am_feux * dehors;
	float phase = (0.5 - 0.5*dot(ciel_lune, ciel_soleil)) * smoothstep(0.0, 0.19, ciel_lune.y);
	vec3 air = vec3(1.0) + vec3(-0.09, -0.02, 0.07) * couvert * dehors;
	air += vec3(0.07, 0.12, 0.19) * (nuit*phase);
	irr *= air;
	rad *= air;
	return soleil * (1.0 - 0.31*nuit*(1.0 - phase));
}

/** À écrire en fin de fragment. N : normale finale, repère de la caméra ; RUG : rugosité. */
#define AM_LUMIERE(N, RUG) { \
	vec3 am_p = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz; \
	vec3 am_n = normalize((INV_VIEW_MATRIX * vec4(N, 0.0)).xyz); \
	vec3 am_irr, am_rad; float am_c; \
	am_eclairer(am_p, am_n, normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz), RUG, am_irr, am_rad, am_c); \
	ALBEDO *= am_dehors(am_p, am_irr, am_rad); \
	IRRADIANCE = vec4(am_irr, 1.0); \
	RADIANCE = vec4(am_rad, 1.0); \
	FOG = am_voiler(am_p, CAMERA_POSITION_WORLD); \
}

/** Pour les gens et les bêtes : l’air proche les éclaire un peu plus que les murs, on lit toujours un visage. */
#define AM_LUMIERE_CORPS(N, RUG) { \
	vec3 am_p = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz; \
	vec3 am_n = normalize((INV_VIEW_MATRIX * vec4(N, 0.0)).xyz); \
	vec3 am_irr, am_rad; float am_c; \
	am_eclairer(am_p, am_n, normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz), RUG, am_irr, am_rad, am_c); \
	ALBEDO *= am_dehors(am_p, am_irr, am_rad); \
	IRRADIANCE = vec4(am_irr + am_plein * (0.6 + 0.7 * am_c) / PI, 1.0); \
	RADIANCE = vec4(am_rad, 1.0); \
	FOG = am_voiler(am_p, CAMERA_POSITION_WORLD); \
}
