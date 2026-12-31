shader_type spatial;
// Barq en un seul objet : poil, sabots, yeux et harnais. La robe est peinte point par point d'après la place au repos,
// donc elle reste nette quand le moteur retire des triangles. Mêmes images et même calcul que `Matieres`.
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
#include "res://ambiance/ambiance.gdshaderinc"

uniform sampler2D poil_couleur : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D poil_relief : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D cuir_couleur : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D cuir_relief : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D laine_couleur : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D laine_relief : hint_normal, repeat_enable, filter_linear_mipmap;
uniform vec3 robe : source_color = vec3(0.45, 0.235, 0.12);
uniform vec3 robe_claire : source_color = vec3(0.66, 0.41, 0.23);
uniform vec3 robe_sombre : source_color = vec3(0.24, 0.115, 0.07);
uniform vec3 noir : source_color = vec3(0.165, 0.125, 0.105);
uniform vec3 blanc : source_color = vec3(0.86, 0.80, 0.70);
uniform vec3 corne : source_color = vec3(0.24, 0.19, 0.155);

const float MOYENNE = 0.6;

varying vec3 repos;

void vertex() {
	repos = CUSTOM0.xyz;
}

float hasard(vec3 p) {
	p = fract(p * 0.3183099 + 0.1);
	p *= 17.0;
	return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float bruit(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(mix(hasard(i), hasard(i + vec3(1, 0, 0)), f.x), mix(hasard(i + vec3(0, 1, 0)), hasard(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(hasard(i + vec3(0, 0, 1)), hasard(i + vec3(1, 0, 1)), f.x), mix(hasard(i + vec3(0, 1, 1)), hasard(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

float bosse(float d, float r) {
	return exp(-d * d / (r * r));
}

// Relief d'une image posée selon uv, sans tangentes : elles se déduisent de l'écran.
vec3 reliefer(vec3 n, vec3 pos, vec2 uv, vec3 carte, float force) {
	vec3 dx = dFdx(pos);
	vec3 dy = dFdy(pos);
	vec2 ux = dFdx(uv);
	vec2 uy = dFdy(uv);
	vec3 px = cross(dy, n);
	vec3 py = cross(n, dx);
	vec3 t = px * ux.x + py * uy.x;
	vec3 b = px * ux.y + py * uy.y;
	float k = inversesqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
	vec2 c = (carte.xy * 2.0 - 1.0) * force;
	return normalize(n + (t * c.x - b * c.y) * k);
}

vec3 peindre_robe(vec3 p, out float rugueux) {
	float ax = abs(p.x);
	float b1 = bruit(p * 6.0);
	float b2 = bruit(p * 22.0);
	vec3 k = robe;
	rugueux = 0.56;
	// Dos brûlé par le soleil, flancs chauds, ventre et plis plus clairs.
	k = mix(k, robe_sombre, 0.55 * smoothstep(1.24, 1.44, p.y + 0.05 * b1) * smoothstep(0.75, 0.45, p.z));
	k = mix(k, robe_claire, 0.55 * smoothstep(0.98, 0.8, p.y) * smoothstep(0.62, 0.78, p.y) + 0.22 * b1 * smoothstep(1.4, 1.1, p.y));
	k = mix(k, robe_sombre, 0.3 * bosse(p.z - 0.15, 0.09) * smoothstep(1.0, 0.85, p.y));
	k *= 0.9 + 0.2 * b2;
	float l = (p.y - 1.795) * -0.8 + (p.z - 0.905) * 0.6;
	float h = (p.y - 1.795) * 0.6 + (p.z - 0.905) * 0.8;
	if (p.z > 0.72 && p.y > 1.2) {
		float tete = smoothstep(0.02, 0.1, l) * smoothstep(0.24, 0.16, abs(h));
		// Bout du nez noir, tour des yeux nu et sombre.
		k = mix(k, noir, tete * smoothstep(0.31, 0.45, l + 0.03 * (b2 - 0.5)));
		k = mix(k, noir, 0.85 * tete * bosse(length(vec2(l - 0.157, h - 0.02)), 0.031) * smoothstep(0.05, 0.07, ax));
		k *= 1.0 - 0.75 * tete * bosse(length(vec2(l - 0.497, h - 0.018)), 0.012) * smoothstep(0.03, 0.045, ax);
		// Une étoile qui file de travers comme un éclair et s'éteint sur le nez : Barq.
		float axe = 0.011 * sin(l * 46.0 + 2.2) * smoothstep(0.34, 0.1, l);
		float demi = mix(0.004, 0.025, smoothstep(0.045, 0.1, l)) * smoothstep(0.38, 0.16, l) + 0.002;
		float marque = smoothstep(demi + 0.004, demi - 0.004, abs(p.x - axe) + 0.007 * (bruit(p * vec3(170.0, 60.0, 60.0)) - 0.5));
		k = mix(k, blanc, marque * smoothstep(0.035, 0.05, l) * smoothstep(0.38, 0.33, l) * step(0.0, h));
		// Oreilles : bout sombre, creux poilu plus clair.
		k = mix(k, noir, 0.8 * smoothstep(1.89, 1.935, p.y));
		rugueux = mix(rugueux, 0.42, tete * smoothstep(0.4, 0.47, l));
	} else if (p.y < 0.86) {
		// Membres noirs : ils montent en langues, sans trait. Une balzane au postérieur gauche.
		bool avant = p.z > -0.1;
		float bord = (b1 - 0.5) * 0.16 + (b2 - 0.5) * 0.05;
		k = mix(k, noir, 0.94 * smoothstep(avant ? 0.7 : 0.76, avant ? 0.44 : 0.5, p.y + bord));
		if (!avant && p.x > 0.0) {
			float haut = 0.3 + 0.045 * sin(atan(p.x - 0.14, p.z + 0.63) * 2.0 + 1.0) + 0.03 * (b2 - 0.5);
			k = mix(k, blanc, 0.95 * smoothstep(haut + 0.014, haut - 0.014, p.y));
		}
		k = mix(k, vec3(0.36, 0.235, 0.13), (0.12 + 0.3 * b1) * smoothstep(0.42, 0.06, p.y));
		// Sabots : corne rayée, cernée d'un bourrelet.
		float pied = avant ? 0.468 : -0.56;
		float corne_ici = smoothstep(0.082, 0.077, p.y);
		float a = atan(ax - (avant ? 0.145 : 0.14), p.z - pied);
		vec3 c = corne * (0.8 + 0.25 * sin(p.y * 210.0) * bruit(vec3(a * 5.0, p.y * 40.0, 1.0)) + 0.3 * bosse(p.y - 0.075, 0.006));
		k = mix(k, mix(c, vec3(0.36, 0.26, 0.16), 0.4 * smoothstep(0.03, 0.0, p.y)), corne_ici);
		rugueux = mix(rugueux, 0.48, corne_ici);
	}
	return k;
}

void fragment() {
	int matiere = int(UV2.x + 0.5);
	vec3 n = NORMAL;
	float creux = COLOR.a;
	vec3 teinte = pow(COLOR.rgb, vec3(2.2));
	AO = creux;
	AO_LIGHT_AFFECT = 0.25;
	// Les images se lisent hors des branches : le moteur garde ainsi leur bon niveau de détail.
	vec2 cote = repos.zy / 0.12;
	vec2 dessus = repos.xz / 0.12;
	vec3 g = abs(normalize(cross(dFdx(repos), dFdy(repos))));
	float haut = smoothstep(0.55, 0.8, g.y);
	vec3 poil = mix(texture(poil_couleur, cote).rgb, texture(poil_couleur, dessus).rgb, haut);
	vec3 poil_n = mix(texture(poil_relief, cote).rgb, texture(poil_relief, dessus).rgb, haut);
	vec2 uv_cuir = UV / 0.6;
	vec2 uv_laine = UV / 0.32;
	vec3 cuir = texture(cuir_couleur, uv_cuir).rgb;
	vec3 cuir_n = texture(cuir_relief, uv_cuir).rgb;
	vec3 laine = texture(laine_couleur, uv_laine).rgb;
	vec3 laine_n = texture(laine_relief, uv_laine).rgb;
	// Le grain s'efface au loin : pas de scintillement.
	float pres = 1.0 - smoothstep(6.0, 22.0, -VERTEX.z);
	vec3 n_poil = reliefer(n, VERTEX, mix(cote, dessus, step(0.5, haut)), poil_n, 0.45 * pres);
	vec3 n_cuir = reliefer(n, VERTEX, uv_cuir, cuir_n, 0.8 * pres);
	vec3 n_laine = reliefer(n, VERTEX, uv_laine, laine_n, pres);
	SPECULAR = 0.4;
	METALLIC = 0.0;
	if (matiere == 0) {
		float r;
		ALBEDO = peindre_robe(repos, r) * mix(vec3(1.0), poil / MOYENNE, 0.8) * mix(0.72, 1.0, creux);
		ROUGHNESS = r;
		NORMAL = n_poil;
		RIM = 0.12;
		RIM_TINT = 0.8;
	} else if (matiere == 1) {
		ALBEDO = teinte * cuir / MOYENNE;
		ROUGHNESS = 0.52;
		NORMAL = n_cuir;
	} else if (matiere == 2) {
		ALBEDO = teinte * laine / MOYENNE;
		ROUGHNESS = 0.93;
		NORMAL = n_laine;
	} else if (matiere == 3) {
		ALBEDO = teinte * (0.85 + 0.3 * bruit(repos * 60.0));
		METALLIC = 0.85;
		ROUGHNESS = 0.42;
	} else {
		// Œil : iris brun chaud, pupille couchée, un voile humide qui accroche la lumière.
		vec2 e = UV;
		float iris = smoothstep(0.92, 0.8, length(e));
		float pupille = smoothstep(1.05, 0.9, length(e / vec2(0.52, 0.24)));
		vec3 k = mix(vec3(0.035, 0.018, 0.012), vec3(0.17, 0.065, 0.022) * (0.7 + 0.6 * (0.5 - e.y)), iris);
		ALBEDO = mix(k, vec3(0.004), pupille);
		ROUGHNESS = 0.06;
		SPECULAR = 0.6;
		AO = 1.0;
	}
	AM_LUMIERE_CORPS(NORMAL, ROUGHNESS)
}
