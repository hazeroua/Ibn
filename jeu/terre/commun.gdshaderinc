// Ce que partagent le sol, l'herbe et l'eau : lecture des cartes du relief et couleurs du pays.

uniform sampler2D carte_hauteurs : filter_nearest, repeat_disable;
uniform sampler2D carte_sols : filter_linear_mipmap, repeat_disable;
uniform sampler2D carte_milieux : filter_linear_mipmap, repeat_disable;
uniform sampler2D carte_bruit : filter_linear_mipmap, repeat_enable;
uniform vec3 oeil;

const float DEMI = 2000.0;
const float PAS = 1.953125;
const float COTE = 2049.0;

const int FRICHE = 0;
const int BLE = 1;
const int LABOUR = 2;
const int FEVES = 3;
const int VERGER = 4;
const int OLIVIERS = 5;
const int JARDIN = 6;
const int JACHERE = 7;
const float PAS_CHAUME = 0.62;

float relief_chaume(float r) {
	return 0.036 * cos(r * 6.2831853 / PAS_CHAUME);
}

// Couleurs linéaires, d'après lumiere/PALETTE.md.
const vec3 TERRE_CLAIRE = vec3(0.440, 0.225, 0.100);
const vec3 HERBE_VIVE = vec3(0.145, 0.175, 0.052);
const vec3 HERBE_SECHE = vec3(0.395, 0.305, 0.125);

float hauteur_point(ivec2 p) {
	return texelFetch(carte_hauteurs, clamp(p, ivec2(0), ivec2(2048)), 0).r;
}

// Hauteur exacte, sur les triangles de la collision.
float hauteur_sol(vec2 xz) {
	vec2 f = clamp((xz + DEMI) / PAS, vec2(0.0), vec2(2047.999));
	ivec2 p = ivec2(f);
	vec2 u = f - vec2(p);
	float b = hauteur_point(p + ivec2(1, 0));
	float c = hauteur_point(p + ivec2(0, 1));
	if (u.x + u.y < 1.0) {
		float a = hauteur_point(p);
		return a + (b - a) * u.x + (c - a) * u.y;
	}
	float d = hauteur_point(p + ivec2(1, 1));
	return d + (c - d) * (1.0 - u.x) + (b - d) * (1.0 - u.y);
}

vec2 uv_carte(vec2 xz) {
	return ((xz + DEMI) / PAS + 0.5) / COTE;
}

// Un point sur deux pour les milieux. Centrer aussi les texels du bord.
vec2 uv_milieu(vec2 xz) {
	return ((xz + DEMI) / (PAS * 2.0) + 0.5) / 1025.0;
}

float mottes(vec2 xz) {
	vec2 bruit = textureLod(carte_bruit, xz * 0.38, 0.0).rg - 0.5;
	return dot(bruit, vec2(0.036, 0.022));
}

// Culture et sens des rangs ; à croire seulement à plus de 1,5 m du bord de la parcelle.
int culture(vec2 xz, out vec2 travers) {
	int code = int(texelFetch(carte_sols, clamp(ivec2(round((xz + DEMI) / PAS)), ivec2(0), ivec2(2048)), 0).b * 255.0 + 0.5);
	float a = float(code % 32) * 3.14159265 / 32.0;
	travers = vec2(cos(a), sin(a));
	return code / 32;
}

// Vert de l'herbe à cet endroit : la même teinte pour le sol et pour les brins.
vec3 teinte_herbe(vec2 xz, float vert) {
	vec2 n = textureLod(carte_bruit, xz / 143.0, 0.0).rg;
	return mix(HERBE_SECHE, HERBE_VIVE, clamp(vert * 0.75 - 0.18 + (n.r - 0.5) * 0.55, 0.0, 0.78)) * (0.82 + 0.36 * n.g);
}

// La grille de vingt centimètres et les pieds des plantes suivent le même profil.
float petit_relief(vec2 xz) {
	vec4 sols = textureLod(carte_sols, uv_carte(xz), 0.0);
	vec2 travers;
	int c = culture(xz, travers);
	float bord = sols.g * 17.0 - 4.0;
	float champ = smoothstep(0.6, 3.2, bord);
	float u = dot(xz, travers);
	float h = c == BLE ? champ * relief_chaume(u) : 0.0;
	if (c == LABOUR || c == OLIVIERS) {
		float longueur = dot(xz, vec2(travers.y, -travers.x));
		float phase = u + 0.55 * sin(longueur * 0.031 + u * 0.011) + 0.16 * sin(longueur * 0.137 + u * 0.05);
		float y = cos(phase * 6.2831853 / 0.78);
		h += champ * (c == LABOUR ? 1.0 : 0.4) * (0.062 * y + 0.012 * y * y);
	}
	float d = sols.r * 17.0 - 4.0;
	float piste = 1.0 - smoothstep(-0.6, 0.7, d);
	float orniere = 1.0 - smoothstep(0.05, 0.23, abs(d + 1.55));
	h = mix(h, -0.10 * orniere + 0.025 * (1.0 - smoothstep(0.1, 0.55, abs(d + 3.0))), piste);
	return h + mottes(xz) * (1.0 - 0.65 * piste);
}
