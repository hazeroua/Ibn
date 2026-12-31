shader_type sky;
render_mode disable_fog;
// Le ciel de la version Three.js (src/monde/ciel.js) : dégradé, voile de poussière à l'horizon, nuages épais éclairés
// par transparence, cirrus, soleil, lune et étoiles. Les couleurs viennent de lumiere.gd par des variables globales :
// elles changent à chaque instant sans obliger le moteur à recalculer ses reflets.

global uniform vec3 am_horizon;
global uniform vec3 am_halo;
global uniform vec3 ciel_zenith;
global uniform vec3 ciel_milieu;
global uniform vec3 ciel_lumiere;
global uniform vec3 ciel_nuage;
global uniform vec3 ciel_ombre;
global uniform vec3 ciel_soleil;
global uniform vec3 ciel_lune;
// halo, exposant, couverture, force de l'astre
global uniform vec4 ciel_reglage;
// x, y : dérive des nuages ; z : étoiles ; w : nuit
global uniform vec4 ciel_etat;

uniform sampler2D bruit : repeat_enable, filter_linear_mipmap;

float hasard(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yxz + 33.33);
	return fract((p.x + p.y) * p.z);
}

float etoile(vec3 d) {
	vec3 c = floor(d * 90.0);
	float h = hasard(c);
	if (h < 0.965) {
		return 0.0;
	}
	vec3 ou = c + 0.3 + 0.4 * vec3(hasard(c + 7.0), hasard(c + 13.0), hasard(c + 29.0));
	float loin = length(cross(d, ou / 90.0));
	return (1.0 - smoothstep(0.0004, 0.0021, loin)) * (0.25 + 0.75 * fract(h * 911.0));
}

/** Épaisseur du nuage : grandes masses, puis des volutes de plus en plus fines qui en rongent le bord. */
float epaisseur(vec2 uv, float finesse) {
	vec4 a = texture(bruit, uv);
	vec2 t = (a.rg - 0.5) * 0.09;
	float n = a.r * 0.55 + texture(bruit, uv * 2.3 + t + 0.4).g * 0.27;
	n += (texture(bruit, uv * 5.1 + t * 2.0).r * 0.12 + texture(bruit, uv * 11.7 - t * 3.0).g * 0.06) * finesse + 0.09 * (1.0 - finesse);
	return n;
}

void sky() {
	vec3 d = EYEDIR;
	float y = max(d.y, 0.0);
	vec3 col = mix(am_horizon, ciel_milieu, smoothstep(0.0, 0.26, pow(y, 0.8)));
	col = mix(col, ciel_zenith, smoothstep(0.10, 0.85, y));
	float cs = dot(d, ciel_soleil);
	float c = max(cs, 0.0);
	float halo = min(1.0, ciel_reglage.x) * (1.0 - 0.6 * smoothstep(0.0, 0.5, y));
	col = mix(col, am_halo, halo * pow(clamp(cs * 0.5 + 0.5, 0.0, 1.0), ciel_reglage.y));
	// Voile de poussière au ras de l'horizon : jamais de trait entre terre et ciel
	float tache = textureLod(bruit, vec2(atan(d.x, d.z) * 0.35, y * 1.6), 0.0).r;
	col = mix(col, mix(am_horizon, am_halo * 0.8, halo * 0.5 * c * c), (0.55 + 0.35 * tache) * exp(-y * 16.0));

	// Soleil : le disque a sa vraie force ; c'est l'éclat de l'image qui fait sa couronne
	float jour = smoothstep(-0.06, 0.03, ciel_soleil.y);
	float nuit = ciel_etat.w;
	col += ciel_lumiere * jour * min(ciel_reglage.w, 5.0) * (0.035 * pow(c, 18.0) + 0.10 * pow(c, 220.0) + 0.5 * pow(c, 2200.0));
	float disque_soleil = jour * smoothstep(0.99990, 0.99994, cs) * smoothstep(-0.012, 0.006, d.y);

	// Lune : petite, pâle, tachée ; un croissant aux deux tiers
	float cl = dot(d, ciel_lune);
	float vis = nuit * smoothstep(-0.02, 0.06, ciel_lune.y);
	col += vec3(0.30, 0.38, 0.52) * vis * (0.012 * pow(max(cl, 0.0), 14.0) + 0.05 * pow(max(cl, 0.0), 400.0));
	vec3 cote = normalize(cross(ciel_lune, vec3(0.0, 1.0, 0.0)));
	vec3 dessus = cross(cote, ciel_lune);
	vec2 pl = vec2(dot(d, cote), dot(d, dessus)) / 0.0105;
	float disque = smoothstep(1.0, 0.93, length(pl)) * step(0.0, cl);
	float relief = sqrt(max(0.0, 1.0 - dot(pl, pl)));
	float eclairee = smoothstep(-0.05, 0.35, dot(vec3(pl, relief), normalize(vec3(-0.75, 0.35, 0.32))));
	vec3 lune = vec3(1.0, 0.94, 0.82) * (0.015 + 0.85 * eclairee * (0.7 + 0.45 * textureLod(bruit, pl * 0.11 + 0.3, 0.0).r));

	if (ciel_etat.z > 0.01) {
		col += vec3(0.86, 0.88, 0.9) * etoile(d) * ciel_etat.z * smoothstep(0.02, 0.4, d.y) * 0.55;
	}

	float couvert = 0.0;
	if (d.y > 0.01) {
		vec3 dl = mix(ciel_soleil, ciel_lune, step(0.5, nuit));
		vec2 uv = d.xz / (d.y + 0.19) * 0.12 + ciel_etat.xy;
		float seuil = 1.0 - ciel_reglage.z;
		float dens = max(0.0, epaisseur(uv, 1.0) - seuil) * 5.5;
		float a = (1.0 - exp(-dens * dens * 5.0 - dens * 1.2)) * smoothstep(0.02, 0.16, d.y);
		if (a > 0.004) {
			// Deux pas vers le soleil : la lumière qui a traversé le nuage avant d'arriver ici
			vec2 v = normalize(dl.xz + 1e-4) * 0.016 / (0.35 + dl.y);
			float ep = max(0.0, epaisseur(uv + v, 1.0) - seuil) * 3.4 + max(0.0, epaisseur(uv + v * 2.6, 0.0) - seuil) * 4.0;
			float passe = exp(-ep * 1.7);
			float fin = exp(-dens * 1.6);
			vec3 cn = mix(ciel_ombre, ciel_nuage, clamp(passe * 0.95 + 0.05 * fin, 0.0, 1.0));
			cn *= 1.0 - 0.25 * smoothstep(0.4, 1.6, dens) * (1.0 - passe);
			cn += ciel_lumiere * jour * min(ciel_reglage.w, 4.0) * 0.30 * pow(c, 9.0) * fin; // liseré à contre-jour
			cn = mix(am_horizon, cn, smoothstep(0.02, 0.34, d.y) * 0.75 + 0.25);
			col = mix(col, cn, a * 0.93);
		}
		// Cirrus, très hauts, étirés par le vent
		vec2 uf = d.xz / (d.y + 0.35);
		uf = vec2(uf.x * 0.8 + uf.y * 0.6, uf.y * 0.8 - uf.x * 0.6) * vec2(0.06, 0.38) + ciel_etat.xy * 0.6;
		float voile = smoothstep(0.45, 1.0, texture(bruit, uf + (texture(bruit, uf * 3.1).rg - 0.5) * 0.06).r) * 0.35 * smoothstep(0.05, 0.4, d.y) * (1.0 - a);
		col = mix(col, ciel_nuage, voile);
		couvert = max(a, voile);
	}
	// Voile bas de ciel.js. Quand le soleil rase les toits, la poussière de l'heure dorée
	// diffuse aussi à l'est. Garder les nuances du milieu du ciel et dégager le zénith.
	float rasant = (1.0 - smoothstep(0.24, 0.52, ciel_soleil.y)) * jour;
	float voile_bas = rasant * (1.0 - smoothstep(0.24, 0.52, y));
	vec3 brume = mix(am_horizon, am_halo, min(1.0, ciel_reglage.x) * pow(clamp(0.5 + 0.5 * cs, 0.0, 1.0), ciel_reglage.y));
	col = mix(col, brume, voile_bas * (0.55 + 0.35 * tache) * (1.0 - couvert));
	col += ciel_lumiere * disque_soleil * 42.0 * (1.0 - couvert);
	col = mix(col, col * 0.2 + lune, vis * disque * (1.0 - couvert * 0.9));
	// Un grain imperceptible contre les bandes dans les dégradés
	COLOR = col * (1.0 + (hasard(vec3(FRAGCOORD.xy, 3.0)) - 0.5) * 0.02);
}
