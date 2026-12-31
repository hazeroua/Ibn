// L'air et la lumière d'ambiance de la version Three.js (src/coeur/brume.js, src/monde/clarte.js).
// La carte de lumière dit, en chaque point de la ville, quelle part du ciel on voit, combien de soleil rebondit
// alentour et ce que donnent les lanternes : une ruelle reste sombre, un mur près du soleil se réchauffe.
// Toutes les valeurs viennent de lumiere/ambiance.gd ; couleurs en lumière linéaire.
global uniform vec3 am_ciel;       // ciel, vu d'en haut
global uniform vec3 am_terre;      // sol, vu d'en bas
global uniform vec3 am_rebond;     // soleil renvoyé par les murs et le sol
global uniform vec3 am_sol;        // hors de la ville : ce que le sol au soleil renvoie vers le haut
global uniform vec3 am_nuit;       // lumière qui a fait le tour des murs
global uniform vec3 am_toile;      // soleil tamisé par les toiles tendues
global uniform vec3 am_plein;      // ce que l'air proche rend aux corps
global uniform vec3 am_bord;       // duvet de la laine du héros, éclairé par le ciel
global uniform vec4 am_cle;        // côté clair du ciel ; w : combien il compte
global uniform float am_feux;      // force des lanternes
global uniform float am_heure;     // entre les deux volumes de soleil
global uniform float am_moment;    // heure du jour, pour les fenêtres
global uniform vec3 am_horizon;    // couleur de la brume
global uniform vec3 am_halo;       // couleur de la brume vers le soleil
global uniform vec3 am_soleil;     // direction du soleil
global uniform vec4 am_brume;      // densité par mètre, nappe basse, force du halo, exposant
global uniform vec4 am_vent;       // direction x, z, temps, force
global uniform sampler3D am_volume_a : filter_linear, repeat_disable;
global uniform sampler3D am_volume_b : filter_linear, repeat_disable;
global uniform sampler3D am_volume_feux : filter_linear, repeat_disable;

const vec3 AM_ORIGINE = vec3(-177.5, 11.95, -157.5);
const vec3 AM_ECHELLE = vec3(1.0 / 355.0, 1.0 / 15.4, 1.0 / 315.0);
const vec3 AM_LANTERNE = vec3(1.0, 0.62, 0.3);
const float AM_FORCE_MAX = 14.0;

/** Lumière reçue de partout sauf du soleil : ce qui éclaire (irr) et ce qui se reflète (rad). p, n, vue : repère du monde. */
void am_eclairer(vec3 p, vec3 n, vec3 vue, float rugosite, out vec3 irr, out vec3 rad, out float ciel) {
	float cle = dot(n, am_cle.xyz);
	float sens = 1.0 + am_cle.w * (0.52 * cle - 0.20);
	float franc = max(0.0, 2.0 * am_cle.w - 1.0);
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

/** Brume : plus chaude vers le soleil, plus légère en altitude, nappe basse à l'aube. */
vec4 am_voiler(vec3 p, vec3 oeil) {
	vec3 v = p - oeil;
	float d = length(v);
	vec3 dir = v / max(d, 0.001);
	float alt = max(p.y, 0.0);
	float od = pow(d * am_brume.x, 1.35) * mix(0.5, 1.0, exp(-alt / 260.0));
	od += am_brume.y * (1.0 - exp(-d / 420.0)) * exp(-alt / 17.0);
	float a = clamp(dot(dir, am_soleil) * 0.5 + 0.5, 0.0, 1.0);
	return vec4(mix(am_horizon, am_halo, min(am_brume.z, 1.0) * pow(a, am_brume.w)), 1.0 - exp(-od));
}

/** À écrire en fin de fragment. N : normale finale, repère de la caméra ; RUG : rugosité. */
#define AM_LUMIERE(N, RUG) { \
	vec3 am_p = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz; \
	vec3 am_n = normalize((INV_VIEW_MATRIX * vec4(N, 0.0)).xyz); \
	vec3 am_irr, am_rad; float am_c; \
	am_eclairer(am_p, am_n, normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz), RUG, am_irr, am_rad, am_c); \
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
	IRRADIANCE = vec4(am_irr + am_plein * (0.6 + 0.7 * am_c) / PI, 1.0); \
	RADIANCE = vec4(am_rad, 1.0); \
	FOG = am_voiler(am_p, CAMERA_POSITION_WORLD); \
}
