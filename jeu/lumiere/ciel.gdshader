shader_type sky;
render_mode disable_fog;

global uniform vec3 am_horizon;
global uniform vec3 am_halo;
global uniform vec4 am_brume;
global uniform vec4 am_vent;
global uniform float am_feux;
global uniform vec3 ciel_zenith;
global uniform vec3 ciel_milieu;
global uniform vec3 ciel_lumiere;
global uniform vec3 ciel_nuage;
global uniform vec3 ciel_ombre;
global uniform vec3 ciel_soleil;
global uniform vec3 ciel_lune;
// Cirrus, étoiles, couverture, force de l'astre.
global uniform vec4 ciel_reglage;
// Dérive partagée avec l'eau, sirocco ou orage, temps sidéral.
global uniform vec4 ciel_etat;
uniform sampler2D bruit : repeat_enable, filter_linear_mipmap;
uniform sampler2D cumulus : repeat_enable, filter_linear_mipmap;
uniform int qualite = 2;

#include "res://lumiere/nuit.gdshaderinc"
#include "res://lumiere/couchant.gdshaderinc"
#include "res://ambiance/ombres_ciel.gdshaderinc"

// Lumière reçue de la gauche, du haut, de la droite et opacité intégrée.
// Le volume a été traversé hors jeu, il reste à orienter son éclairage.
vec3 banc(vec3 fond, vec2 uv, vec3 lumiere, float cote, float contre, float poids, float orage, vec2 feu) {
	vec4 t = textureLod(cumulus, uv, qualite == 0 ? 1.0 : 0.0);
	if (t.a < 0.001) return fond;
	float lateral = mix(t.r, t.b, 0.5 + 0.5*cote);
	float soleil = mix(lateral, t.g, smoothstep(0.0, 0.91, lumiere.y));
	float clair = clamp(0.08 + 0.99*soleil + 0.23*t.g - 0.18*orage, 0.0, 1.0);
	vec3 cn = mix(ciel_ombre * (0.8 + 0.2*t.g), ciel_nuage * 1.21, clair);
	float bord = (0.92*(1.0 - t.a) + 0.23*t.g) * contre;
	cn += ciel_nuage * bord * 1.65;
	float base = 1.0 - smoothstep(0.08, 0.34, uv.y);
	cn = embraser(cn, feu, 0.22 + 0.61*uv.y, base, 0.69*clair + 0.49*(1.0-t.a));
	return mix(fond, cn, t.a*poids);
}

vec3 nuages(vec3 fond, vec3 d, float y, float c, float phase, float orage, vec2 feu) {
	vec3 l = mix(ciel_soleil, ciel_lune, am_feux*(1.0-feu.y));
	float contre = pow(c, 9.0) * (1.0 - am_feux);
	float couverture = ciel_reglage.z;
	vec2 vent = ciel_etat.xy;
	float masse = smoothstep(0.27, 0.59, couverture);
	float lune = am_feux * phase * smoothstep(0.0, 0.13, ciel_lune.y);
	float clair_nuit = 1.0 - 0.42*(am_feux - lune);
	// Cirrus en fibres déviées par le vent, bien au-dessus des cumulus.
	vec2 p = d.xz / (0.34 + y);
	vec2 u = vec2(dot(p, vec2(0.8, 0.6)), dot(p, vec2(-0.6, 0.8)));
	vec2 filet = u * vec2(0.052, 0.41) + vent * 0.47;
	vec2 torsion = texture(bruit, p * 0.11 + vent * 0.39).rg - 0.45;
	float voile = texture(bruit, filet + torsion * vec2(0.081, 0.31)).r;
	if (qualite >= 2) {
		voile = voile * 0.74 + 0.26 * texture(bruit, filet * 2.8 + torsion * 0.61).g;
	}
	float fil = smoothstep(0.35, 0.86, voile) * ciel_reglage.x * smoothstep(0.01, 0.28, y);
	vec3 plume = ciel_nuage * (0.94 + 0.28*contre) * clair_nuit;
	fond = mix(fond, embraser(plume, feu, 1.0, 0.67, voile), fil * (0.68 + 0.25*feu.y));

	// Les vents déplacent les tours sans faire tourner tout le panorama.
	// Les plus grands bancs s'accumulent au sud-ouest et sur le golfe.
	float hauteur = 0.40 + 0.15*masse + 0.22*orage;
	if (y < 1.12*hauteur) {
		float azimut = atan(d.z, d.x) / TAU;
		float cote = dot(l.xz, vec2(-d.z, d.x));
		float pied = smoothstep(0.005, 0.125, y);
		float presence = mix(0.17, 0.99, masse) * (0.29 + 0.71*pied);
		if (qualite >= 1 && y < 0.235 + 0.047*d.z) {
			vec2 loin = vec2(azimut + 0.28 + 0.043*d.x + 0.018*sin(am_vent.z*0.004),
				y / (0.235 + 0.047*d.z));
			fond = banc(fond, loin, l, cote, contre, presence*0.59, orage, feu);
		}
		vec2 tour = am_tours(d, azimut, hauteur, am_vent.z, ciel_soleil);
		tour += torsion * vec2(0.003, 0.014);
		if (tour.y > 0.0 && tour.y < 0.99) {
			float front = smoothstep(-0.5, 0.79, dot(d.xz, vec2(-0.54, 0.84))) * orage;
			fond = banc(fond, tour, l, cote, contre, presence, front, feu);
		}
	}

	// Nappe proche. Les deux premières octaves sont aussi celles de la mer.
	vec2 plan = d.xz / (y + 0.19);
	vec2 uv = plan * 0.12 + vent;
	vec2 a = texture(bruit, uv).rg;
	vec2 t = (a - 0.5) * 0.09;
	float corps = a.r * 0.55 + texture(bruit, uv * 2.3 + t + 0.4).g * 0.27;
	float detail = texture(bruit, uv*5.1 + t*2.0).r;
	float grain = qualite >= 2 ? texture(bruit, uv*11.7 - t*3.0).g : 0.5;
	float amas = am_amas(uv * (640.0/0.12));
	float ep = corps + 0.12*detail + 0.06*grain + 0.085*amas + couverture - 1.0;
	float opacite = smoothstep(-0.012, 0.15, ep) * smoothstep(0.043, 0.245, y);
	if (opacite > 0.001) {
		vec2 pas = l.xz * (0.014 / (0.39 + abs(l.y)));
		float voisin = textureLod(bruit, uv + pas, 0.0).r;
		float pente = (a.r - voisin)*1.95;
		if (qualite >= 2) {
			pente += (a.r - textureLod(bruit, uv + 2.45*pas, 0.0).r)*0.82;
		}
		float fin = exp(-max(ep, 0.0)*9.0);
		float face = clamp(0.19 + pente + 0.77*fin + 0.25*detail - 0.27*orage, 0.0, 1.0);
		vec3 nuage = mix(ciel_ombre, ciel_nuage*1.14, face);
		nuage += ciel_nuage * fin * (contre*1.58 + 0.23*lune);
		float dessous = 1.0 - smoothstep(0.1, 0.71, y);
		nuage = embraser(nuage, feu, 0.36, dessous*(0.39 + 0.61*face), fin*face);
		fond = mix(fond, nuage * clair_nuit, opacite);
	}
	return fond;
}

void sky() {
	vec3 d = EYEDIR;
	float y = max(0.0, d.y);
	float cs = dot(d, ciel_soleil);
	float c = clamp(cs, 0.0, 1.0);
	float cl = dot(d, ciel_lune);
	float jour = smoothstep(-0.075, 0.018, ciel_soleil.y);
	float sable = max(ciel_etat.z, 0.0);
	float orage = max(-ciel_etat.z, 0.0);
	float pixel = max(0.00025, length(dFdy(d)));
	float halo = am_brume.z * pow(clamp(0.5 + 0.5*cs, 0.0, 1.0), am_brume.w);
	vec3 horizon = mix(am_horizon, am_halo, halo);
	// Extinction continue dans les basses couches. Retour à la couleur exacte
	// de la brume du terrain à l'horizon.
	vec3 haut = mix(ciel_milieu, ciel_zenith, 1.0 - exp(-2.95*y*y));
	vec3 col = mix(horizon, haut, 1.0 - exp(-y*(10.8 - 3.8*sable)));
	col = mix(col, am_halo, halo * (1.0 - exp(-y*12.0)) * (0.18 + 0.58*exp(-3.8*y)));
	float soir = heure_du_soir();
	if (soir > 0.0) {
		col = crepuscule(col, horizon, y, cs, soir*(1.0-0.31*sable-0.45*orage));
	}
	float puissance = jour * (1.0 - 0.66*sable);
	vec3 soleil = mix(am_halo, ciel_lumiere, smoothstep(0.0, 0.46, ciel_soleil.y));
	col += soleil * puissance * (0.23*pow(c, 13.0) + 0.62*pow(c, 142.0) + 2.4*pow(c, 1710.0));
	float rayon = length(d - ciel_soleil);
	col += soleil * puissance * 36.0 * (1.0 - smoothstep(0.011-pixel*0.55, 0.011+pixel*0.55, rayon))
		* smoothstep(-0.009, 0.008, d.y);

	float vis = smoothstep(-0.014, 0.088, ciel_lune.y) * smoothstep(0.0, 0.045, y);
	float phase = 0.5 - 0.5*dot(ciel_lune, ciel_soleil);
	float lune = vis * phase * am_feux;
	if (ciel_reglage.y > 0.005 && y > 0.0 && !AT_CUBEMAP_PASS) {
		vec3 v = equateur(d, ciel_etat.w);
		vec3 ciel = constellation(v, pixel, am_vent.z, y) + galaxie(v, pixel);
		col += ciel * ciel_reglage.y * smoothstep(0.008, 0.215, y)
			* (1.0 - 0.74*sable) * (1.0 - lune*(0.24 + 0.74*pow(max(cl, 0.0), 9.0)));
	}
	col += vec3(0.52, 0.66, 0.97) * lune * (0.014*pow(max(cl, 0.0), 16.0) + 0.075*pow(max(cl, 0.0), 510.0));
	col = disque_lunaire(col, d, cl, pixel, vis * (0.1*phase + am_feux*(1.0 - 0.1*phase)));
	if (d.y > 0.0 && !AT_CUBEMAP_PASS) {
		col = nuages(col, d, y, c, phase, orage, feu_du_soir(soir, cs));
	}
	// Tramage fixe à l'écran, adapté à la luminosité linéaire de la nuit.
	float grain = fract(52.9829189*fract(dot(FRAGCOORD.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
	COLOR = max(vec3(0.0), col + grain*(0.00046 + 0.009*sqrt(max(col, vec3(0.0)))));
}
