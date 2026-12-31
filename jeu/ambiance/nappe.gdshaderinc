// sol_nappe.js. Les niveaux partagent la carte fixe, un point sur deux puis sur quatre et sur huit.
uniform sampler2D nappe : filter_linear, repeat_disable;
instance uniform float niveau = 0.0;
varying float raccord_nappe;

vec4 lire_fin(vec2 p) {
	vec4 d = textureLod(nappe, ((p - COIN) * 8.0 + 0.5) / (LARGE * 8.0 + 1.0), 0.0);
	d.r = d.r * 0.4 - 0.2;
	d.b = (d.b * 255.0 - 128.0) / 2048.0;
	return d;
}

float hauteur_rue(vec2 p) {
	vec4 d = lire_fin(p);
	vec2 bord = min(p - COIN, COIN + LARGE - p);
	return d.r + 0.03 * smoothstep(0.0, 2.5, min(bord.x, bord.y)) + max(d.b, 0.0);
}

float rayon(vec2 v) { return max(abs(v.x), abs(v.y)); }

vec2 centre_rue(vec2 cible, float pas) {
	float saut = max(0.5, pas * 2.0);
	return round(cible / saut) * saut;
}

vec3 sommet_rue(vec3 point, vec2 cible, float n, out float raccord) {
	raccord = 0.0;
	if (n > 3.5) {
		point.y = rayon(point.xz - centre_rue(cible, 1.0)) < 38.0 ? -3.0 : 0.03;
		return point;
	}
	float pas = 0.125 * exp2(n);
	vec2 p = point.xz * pas + centre_rue(cible, pas);
	float h = hauteur_rue(p);
	raccord = smoothstep(0.76, 0.94, rayon(point.xz) / 48.0);
	if (raccord > 0.0) {
		vec2 b = floor(p / (pas * 2.0)) * (pas * 2.0);
		float suivant = n > 2.5 ? 0.03 : 0.5 * (hauteur_rue(b) + hauteur_rue(p * 2.0 - b));
		h = mix(h, suivant, raccord);
	}
	if (n > 0.5 && rayon(p - centre_rue(cible, pas * 0.5)) < (24.0 - 2.1) * pas) h -= 1.2;
	return vec3(p.x, h - 0.0025 * n, p.y);
}

// Spline cubique de solDoux, réservée aux rives proches.
vec4 lire_rive(vec2 p) {
	vec2 f = fract(p * 8.0), c = p - f * 0.125;
	vec2 w0 = (1.0-f) * (1.0-f) * (1.0-f) / 6.0;
	vec2 w1 = (4.0 - 6.0*f*f + 3.0*f*f*f) / 6.0;
	vec2 w3 = f*f*f / 6.0;
	vec2 a = w0 + w1, b = 1.0 - a;
	vec2 u = c + 0.125 * (w1 / a - 1.0), v = c + 0.125 * (1.0 + w3 / b);
	return (lire_fin(u)*a.x + lire_fin(vec2(v.x,u.y))*b.x)*a.y
		+ (lire_fin(vec2(u.x,v.y))*a.x + lire_fin(v)*b.x)*b.y;
}

vec2 pente_rue(vec2 p, float n, float raccord) {
	float e = 0.75 * 0.125 * exp2(n);
	vec2 a = vec2(e, 0.0);
	vec2 g = vec2(lire_fin(p+a).r - lire_fin(p-a).r, lire_fin(p+a.yx).r - lire_fin(p-a.yx).r) / (2.0 * e);
	return n > 2.5 ? g * (1.0 - raccord) : g;
}

// sol_eau.js, par temps clair.
global uniform vec3 ciel_milieu;
global uniform vec3 ciel_zenith;
global uniform vec3 ciel_lumiere;
global uniform vec4 ciel_reglage;
global uniform vec4 ciel_etat;
global uniform vec3 ciel_nuage;
global uniform vec3 ciel_ombre;
uniform sampler2D bruit_ciel : repeat_enable, filter_linear_mipmap;
uniform sampler2D bancs_ciel : repeat_enable, filter_linear_mipmap;

// L'eau des joints brouille les contours. Garder les deux grandes octaves
// du ciel et, en qualité haute, les tours qui dépassent les terrasses.
vec3 reflet_nuages(vec3 fond, vec3 r, float y) {
	vec2 uv = r.xz / (y + 0.19) * 0.12 + ciel_etat.xy;
	vec2 n = textureLod(bruit_ciel, uv, 1.0).rg;
	float masse = n.r * 0.55 + 0.27 * textureLod(bruit_ciel, uv*2.3 + (n-0.5)*0.09 + 0.4, 1.0).g + 0.09;
	float a = smoothstep(1.0, 1.17, masse + ciel_reglage.z);
	if (finesse >= 2 && y < 0.76) {
		float plein = smoothstep(0.27, 0.59, ciel_reglage.z);
		float h = 0.40 + 0.15*plein + 0.22*max(-ciel_etat.z, 0.0);
		vec2 tour = am_tours(r, atan(r.z, r.x)/TAU, h, am_vent.z, ciel_soleil);
		if (tour.y < 0.99) a = max(a, textureLod(bancs_ciel, tour, 2.0).a * (0.17 + 0.82*plein));
	}
	return mix(fond, mix(ciel_ombre, ciel_nuage, 0.58), a*smoothstep(0.01, 0.16, y));
}

vec3 miroir_rue(vec3 p, vec3 r, float mur_proche) {
	float l = max(length(r.xz), 1e-3), t = 0.0, d = mur_proche;
	vec2 s = r.xz / l;
	for (int i = 0; i < (finesse >= 2 ? 12 : 6); i++) {
		if (d < 0.1) break;
		t += max(d * 0.9, 0.12);
		d = textureLod(carte, (p.xz + s * t - COIN) / LARGE, 0.0).r * PORTEE - 0.5;
	}
	float y = max(r.y, 0.0);
	float c = max(dot(r, mix(astre, ciel_lune, am_feux)), 0.0);
	vec3 haut = mix(ciel_milieu, ciel_zenith, 1.0 - exp(-2.95*y*y));
	vec3 k = mix(am_horizon, haut, 1.0 - exp(-y*10.8));
	k *= 1.0 - 0.5 * clamp((am_brume.y - 0.4) / 3.0, 0.0, 1.0);
	float phase = 0.5 - 0.5*dot(ciel_lune, ciel_soleil);
	k += ciel_lumiere * min(ciel_reglage.w, 5.0) * (0.25 * pow(c, 24.0) + 1.6 * pow(c, 420.0)) * mix(1.0, phase, am_feux);
	y = p.y + t * r.y / l - 12.0;
	float q = d < 0.4 ? 1.0 : 1.0 - smoothstep(2.5, 7.5, y);
	if (r.y > 0.01 && (q < 1.0 || y > 2.5)) k = reflet_nuages(k, r, r.y);
	if (q > 0.01) {
		vec2 w = p.xz + s * t;
		float h = 4.4 + 2.4 * fract(sin(dot(floor(w / 6.0), vec2(12.9, 78.2))) * 43758.5);
		float tache = textureLod(mat_reliefs, vec3((w.x + w.y) * 0.21, y * 0.24, 0.0), 2.0).a;
		vec3 mur = (ciel_lumiere * ciel_reglage.w * 0.012 + am_ciel * 0.13) * vec3(1.0, 0.86, 0.66);
		mur *= max(0.0, 0.22 + 0.11 * y) * (0.35 + 1.1 * tache) * (0.8 + 0.4 * fract(h * 3.7));
		k = mix(k, mix(mur, k, smoothstep(h - 0.35, h + 0.35, y)), q);
	}
	return mix(k, dot(k, vec3(0.30, 0.55, 0.15)) * vec3(1.06, 1.0, 0.84), 0.55);
}
