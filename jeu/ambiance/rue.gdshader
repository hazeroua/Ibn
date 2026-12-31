shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
// Les rues de la version Three.js (src/monde/sol_ville.js et sol_pierres.js) : pavés, dalles et terre battue, avec leur
// épaisseur, l'ombre dans leurs joints, la crasse des passages et le pied des murs. Une carte (un point tous les 50 cm) dit
// la distance au mur, la part et la sorte de pavage, l'usure.
#include "res://ambiance/surface.gdshaderinc"

// Hauteur, tirage de la pierre, grain, éclats ; couche 0 : pavés (6 m), couche 1 : dalles (8 m)
uniform sampler2DArray pierres : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D carte : filter_linear, repeat_disable;
uniform vec3 astre = vec3(0.4, 0.8, 0.4);

const vec2 COIN = vec2(-176.0, -156.0);
const vec2 LARGE = vec2(352.0, 312.0);
const float PORTEE = 3.5;
const float EPAIS = 0.052;

/** Pose du paveur au point courant. */
struct Pose {
	vec2 sens;
	vec2 dec;
	vec2 gx;
	vec2 gy;
	float dalle;
	float terre;
	float niveau;
};
struct Couche {
	vec3 c;
	vec2 n;
	float r;
};

#include "res://ambiance/nappe.gdshaderinc"
varying vec3 v_p;

void vertex() {
	vec2 avant = -INV_VIEW_MATRIX[2].xz;
	vec2 cible = CAMERA_POSITION_WORLD.xz + avant * (6.0 / max(length(avant), 1.0 / 1.4));
	float raccord;
	VERTEX = sommet_rue(VERTEX, cible, niveau, raccord);
	raccord_nappe = raccord;
	v_p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_reflet = 0.6;
	v_lustre = 0.0;
}

Couche lire_couche(vec2 p, float couche, float taille, vec2 dx, vec2 dy) {
	vec3 u = vec3(p.x / taille, -p.y / taille, couche);
	vec2 a = vec2(dx.x, -dx.y) / taille, b = vec2(dy.x, -dy.y) / taille;
	vec4 c = textureGrad(mat_couleurs, u, a, b), r = textureGrad(mat_reliefs, u, a, b);
	return Couche(c.rgb * c.rgb * 4.0, r.xy * 2.0 - 1.0, r.z);
}

/** Tache douce de 0 à 1, tirée de la luminance d'une photo : k règle le contraste. */
float nuance(vec2 u, float couche, float k, vec2 dx, vec2 dy) {
	return clamp((textureGrad(mat_reliefs, vec3(u, couche), dx, dy).a - 0.5) * k + 0.5, 0.0, 1.0);
}

float hasard(vec2 p) {
	p = fract(p * vec2(0.1031, 0.1030));
	p += dot(p, p.yx + 33.33);
	return fract((p.x + p.y) * p.x);
}

vec2 tourner(vec2 p, Pose o) { return vec2(p.x * o.sens.x + p.y * o.sens.y, p.y * o.sens.x - p.x * o.sens.y) + o.dec; }

vec4 lire_pierre(vec2 p, Pose o) {
	vec2 q = tourner(p, o);
	float t = o.dalle > 0.5 ? 8.0 : 6.0;
	return textureGrad(pierres, vec3(q / t, o.dalle), o.gx / t, o.gy / t);
}

/** Hauteur seule, au niveau de détail du point : la marche du regard la lit dix fois. */
float creux(vec2 p, Pose o) {
	vec2 q = tourner(p, o);
	return max(o.dalle > 0.5 ? textureLod(pierres, vec3(q / 8.0, 1.0), o.niveau - 3.0).r : textureLod(pierres, vec3(q / 6.0, 0.0), o.niveau - 2.585).r, o.terre);
}

/** Chaque chantier de paveur (une quinzaine de mètres) a sa pose ; la terre remplit leurs raccords. Rend la distance au raccord. */
float chantier(vec2 p, out vec2 sens, out vec2 dec) {
	vec2 q = p / 14.0, i = floor(q), f = q - i, mg = vec2(0.0);
	float a = 9.0, b = 9.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 g = vec2(float(x), float(y)), c = i + g;
			float d = length(g + vec2(hasard(c + 0.5), hasard(c + 7.5)) - f);
			if (d < a) {
				b = a;
				a = d;
				mg = c;
			} else if (d < b) {
				b = d;
			}
		}
	}
	float t = floor(hasard(mg + 3.0) * 4.0) * 1.5708 + (hasard(mg + 5.0) - 0.5) * 0.5;
	sens = vec2(cos(t), sin(t));
	dec = vec2(hasard(mg + 11.0), hasard(mg + 13.0)) * 40.0;
	return (b - a) * 7.0;
}

float boite(vec2 p, vec4 r, float f) {
	vec2 d = max(r.xy - p, p - r.zw);
	return 1.0 - smoothstep(-f, f, max(d.x, d.y));
}

void fragment() {
	vec2 p = v_p.xz, dx = dFdx(p), dy = dFdy(p);
	float grand = nuance(p * 0.037, 13.0, 3.2, dx * 0.037, dy * 0.037);
	float moyen = nuance(p * 0.19 + 0.3, 11.0, 2.8, dx * 0.19, dy * 0.19);
	float petit = nuance(p * 0.61 + 0.7, 13.0, 3.0, dx * 0.61, dy * 0.61);
	vec2 bords = min(p - COIN, COIN + LARGE - p);
	if (min(bords.x, bords.y) < 0.6 + 2.2 * moyen) {
		discard; // aux portes, la rue s'effiloche dans la terre
	}
	vec4 k = texture(carte, (p - COIN) / LARGE);
	float mur = max(k.r * PORTEE - 0.5, 0.0), usure = k.a, loin = length(VERTEX);
	vec3 vue = normalize(CAMERA_POSITION_WORLD - v_p);
	Pose o;
	float raccord = chantier(p, o.sens, o.dec);
	o.gx = vec2(dx.x * o.sens.x + dx.y * o.sens.y, dx.y * o.sens.x - dx.x * o.sens.y);
	o.gy = vec2(dy.x * o.sens.x + dy.y * o.sens.y, dy.y * o.sens.x - dy.x * o.sens.y);
	o.niveau = 0.25 * log2(max(dot(dx, dx) * dot(dy, dy), 1e-24)) + 11.0;
	vec4 fin = niveau < 3.5 ? lire_fin(p) : vec4(0.0, 0.0, -1.0, 0.0);
	if (niveau < 1.5 && fin.b > -0.045) fin = lire_rive(p);
	float bloc = smoothstep(0.35, 0.65, fin.a + (moyen - 0.5) * 0.5 + (petit - 0.5) * 0.35);
	o.dalle = max(step(0.5, k.b + (petit - 0.5) * 0.2), step(0.5, bloc));
	// Niveau de la terre entre les pierres : haute au pied des murs et dans les trous, balayée là où l'on marche
	o.terre = 0.30 + 0.62 * exp(-mur * 3.0) + (moyen - 0.5) * 0.62 + (grand - 0.5) * 0.42 - usure * 0.20 + (0.95 - k.g) * 1.35 + 0.55 * exp(-raccord * 5.0);
	o.terre += o.dalle * (1.0 - bloc) * (0.16 + 0.55 * smoothstep(0.55, 0.85, moyen * 0.6 + grand * 0.5));
	o.terre = max(o.terre * (1.0 - 0.85 * bloc), fin.g * (0.72 + 0.6 * petit));
	o.terre = clamp(o.terre + (petit - 0.5) * 0.12, 0.0, 1.3);
	float seule = smoothstep(0.96, 1.08, o.terre);
	o.terre = min(o.terre, 1.0);

	// Le regard entre dans les joints, puis chaque pierre se fait de l'ombre
	float pres = 1.0 - smoothstep(6.0, 9.5, loin), z = 1.0, ombre = 1.0;
	vec2 q = p;
	if (pres > 0.01 && seule < 0.99) {
		int pas = loin < 4.0 ? 10 : 7;
		vec2 dv = -vue.xz / max(vue.y, 0.16) * EPAIS * pres;
		float d = 1.0 / float(pas), t = 0.0, h = creux(p, o), h0 = h, t0 = 0.0;
		for (int i = 0; i < pas; i++) {
			if (h >= 1.0 - t) {
				break;
			}
			h0 = h;
			t0 = t;
			t += d;
			h = creux(p + dv * t, o);
		}
		float a = (1.0 - t0) - h0, b = h - (1.0 - t);
		t = t > 0.0 ? mix(t0, t, clamp(a / max(a + b, 1e-4), 0.0, 1.0)) : 0.0;
		z = 1.0 - t;
		q = p + dv * t;
		if (z < 0.985 && astre.y > 0.02) {
			vec2 dl = astre.xz / max(astre.y, 0.2) * EPAIS;
			float s = 0.0;
			for (int i = 1; i <= 5; i++) {
				float u = float(i) * 0.2 * (1.0 - z);
				s = max(s, (creux(q + dl * u, o) - z - u) * (1.15 - 0.1 * float(i)));
			}
			ombre = mix(1.0, 1.0 - smoothstep(0.02, 0.17, s), pres);
		}
	}
	vec4 pi = lire_pierre(q, o);
	float hz = max(pi.r, o.terre), est_terre = smoothstep(-0.05, 0.03, o.terre - pi.r);
	float netete = 1.0 - smoothstep(16.0, 42.0, loin), e = 0.011 + 0.004 * loin;
	vec2 dh = vec2(0.0);
	if (netete > 0.0) {
		float h0 = creux(q, o);
		dh = vec2(creux(q + vec2(e, 0.0), o) - h0, creux(q + vec2(0.0, e), o) - h0) * EPAIS / e;
	}

	// Terre
	float serre = 1.0 - smoothstep(17.0, 26.0, loin);
	Couche terre = lire_couche(q, 13.0, 2.3, dx, dy);
	Couche gravier = lire_couche(q.yx + 3.7, 11.0, 1.55, dx.yx, dy.yx);
	gravier.c = mix(vec3(1.0), gravier.c, serre);
	gravier.n *= serre;
	float g = smoothstep(0.35, 0.7, moyen * 0.6 + grand * 0.4 + 0.25 * exp(-mur * 2.0));
	vec3 ct = mix(vec3(0.300, 0.215, 0.140) * mix(vec3(1.0), terre.c, 1.25), vec3(0.335, 0.258, 0.180) * mix(vec3(1.0), gravier.c, 1.15), g) * (0.82 + 0.34 * petit);

	// Pierre : trois calcaires, chaque pavé le sien, lustré au milieu de la rue
	float id = pi.g, id2 = fract(id * 7.31 + 0.13);
	vec2 qi = q + id * 9.0;
	Couche pg = lire_couche(qi, 2.0, 1.9, dx, dy);
	Couche pr = lire_couche(qi.yx, 10.0, 1.9, dx.yx, dy.yx);
	pr.c = mix(vec3(1.0), pr.c, serre);
	vec3 cp = mix(vec3(0.415, 0.352, 0.268), vec3(0.335, 0.305, 0.262), smoothstep(0.30, 0.75, id));
	cp = mix(cp, vec3(0.425, 0.312, 0.232), smoothstep(0.80, 0.9, id2) * netete);
	cp *= mix(1.0, 0.76 + 0.46 * id2, netete);
	cp *= mix(vec3(1.0), pg.c, 0.34) * mix(vec3(1.0), pr.c, 0.24) * (0.86 + 0.28 * grand);
	cp *= 1.0 - 0.25 * pi.a;
	cp = mix(cp, vec3(0.50, 0.435, 0.335) * mix(vec3(1.0), pg.c, 0.6), bloc * 0.55);
	cp = mix(cp, cp * vec3(1.13, 1.09, 1.02), usure * smoothstep(0.7, 0.95, pi.r));
	cp = mix(cp, ct, (0.22 + 0.45 * o.dalle * smoothstep(0.35, 0.8, moyen)) * (1.0 - 0.7 * usure) * (0.4 + petit));
	cp *= 1.0 - o.dalle * 0.30 * smoothstep(0.5, 0.9, grand * 0.7 + petit * 0.4);
	vec3 c = mix(cp, ct, est_terre);
	float r = mix(clamp(pg.r * 0.5 + 0.38 - 0.24 * usure, 0.34, 1.0), 0.96, est_terre);
	c *= mix(1.0, smoothstep(-0.25, 0.62, hz - o.terre * 0.25) * 0.55 + 0.45, netete * (1.0 - seule)); // les joints ne voient pas le ciel
	vec2 nt = mix(terre.n, gravier.n, g);
	vec2 n = -dh * netete + mix(vec2(pg.n.x, -pg.n.y) * 0.26, vec2(nt.x, -nt.y) * 0.85, est_terre);

	// Quartiers : cendre des forgerons, bains renversés des teinturiers, tan des tanneurs, graisse du souk
	float forge = boite(p, vec4(-165.0, -110.0, -63.0, -93.0), 5.0), teint = boite(p, vec4(-165.0, -77.0, -58.0, -44.0), 5.0);
	float tan_ = boite(p, vec4(-68.0, -145.0, -47.0, -52.0), 4.0), souk = boite(p, vec4(24.0, 24.0, 36.5, 88.0), 1.5);
	float tache = smoothstep(0.60, 0.78, nuance(p * 0.33 + 0.51, 11.0, 3.2, dx * 0.33, dy * 0.33)) * step(0.001, max(teint, max(tan_, souk)));
	float goutte = smoothstep(0.70, 0.84, nuance(p * 0.83 + 0.2, 13.0, 3.2, dx * 0.83, dy * 0.83));
	c *= 1.0 - 0.55 * forge * smoothstep(0.35, 0.7, moyen * 0.5 + petit * 0.5) * vec3(0.95, 1.0, 1.05);
	vec2 cuve = floor(p / 4.3);
	vec3 bain = hasard(cuve) < 0.5 ? vec3(0.30, 0.42, 0.72) : hasard(cuve + 4.0) < 0.6 ? vec3(0.78, 0.34, 0.26) : vec3(0.86, 0.66, 0.26);
	c = mix(c, c * bain * 1.15, teint * max(tache, goutte * 0.8) * 0.85);
	c = mix(c, c * vec3(0.62, 0.46, 0.34), tan_ * tache * 0.8);
	c *= 1.0 - 0.42 * max(goutte * 0.55, souk * tache);
	r = mix(r, 0.42, souk * tache * 0.6);
	// Pied des murs : ombre de contact, humidité
	c *= 1.0 - 0.46 * exp(-mur * 4.6) - 0.15 * exp(-mur * 1.2);
	// Balai : des arcs dans la poussière, devant les portes
	if (est_terre * netete > 0.01) {
		vec2 i = floor(p / 2.7);
		vec2 centre = (i + 0.5 + 0.5 * (vec2(hasard(i), hasard(i + 3.0)) - 0.5)) * 2.7;
		float a = length(p - centre);
		c *= 1.0 + 0.10 * sin(a * 62.0 + 5.0 * petit) * smoothstep(1.25, 0.8, a) * smoothstep(0.35, 0.6, a) * step(0.62, hasard(i + 9.0)) * est_terre * netete;
	}
	if (niveau < 3.5) n -= pente_rue(p, niveau, raccord_nappe) * 1.25;
	// Rives, boue et rides de sol_ville.js, par temps sec.
	float hauteur = fin.b + ((petit - 0.5) * 0.026 + (moyen - 0.5) * 0.022) * (1.0 - smoothstep(0.0, 0.05, abs(fin.b)));
	float mouille = smoothstep(-0.030, -0.002, hauteur + 0.006 * (1.0 - hz));
	float eau = smoothstep(0.0, 0.007, hauteur - max(hz - 0.35, 0.0) * 0.006);
	c *= mix(vec3(1.0), vec3(0.50, 0.47, 0.44), mouille);
	r = mix(r, 0.24, mouille * 0.9);
	if (eau > 0.01) {
		vec3 trouble = mix(vec3(0.150, 0.124, 0.086), bain * 0.12, teint * 0.75);
		c = mix(c, mix(c * 1.18, trouble, smoothstep(0.004, 0.06, hauteur) * 0.45), eau);
		n *= 1.0 - eau;
		r = mix(r, 0.08, eau);
		ombre = mix(ombre, 1.0, eau);
	}
	float film = max(eau, mouille * 0.22 * (1.0 - est_terre * 0.35));
	if (film > 0.02) {
		float t = am_vent.z;
		vec2 ride = 0.016 * vec2(sin(p.x * 21.0 + p.y * 9.0 + t * 1.7) + sin(p.y * 33.0 - p.x * 7.0 - t * 2.3),
			sin(p.y * 24.0 - p.x * 11.0 + t * 1.9) + sin(p.x * 37.0 + p.y * 5.0 + t * 2.7));
		ride *= mix(1.0, 0.18, smoothstep(3.5, 13.0, loin));
		vec2 pente = mix(n * 0.5, ride, eau);
		vec3 normale = normalize(vec3(pente.x, 1.0, pente.y));
		float fr = 0.06 + 0.94 * pow(1.0 - clamp(dot(normale, vue), 0.0, 1.0), 5.0);
		EMISSION = miroir_rue(v_p, reflect(-vue, normale)) * fr * film;
	}
	ALBEDO = max(c, vec3(0.004)) * mix(0.55, 1.0, ombre) * (1.0 - 0.6 * eau);
	ROUGHNESS = r;
	SPECULAR = 0.5 * sqrt(0.6);
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(n.x, 1.0, n.y)), 0.0)).xyz);
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, r)
}
