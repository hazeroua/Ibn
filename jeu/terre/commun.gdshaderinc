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

// Couleurs linéaires, d'après lumiere/PALETTE.md.
const vec3 TERRE_ROUGE = vec3(0.371, 0.122, 0.042);
const vec3 TERRE_CLAIRE = vec3(0.440, 0.225, 0.100);
const vec3 TERRE_MOUILLEE = vec3(0.156, 0.051, 0.021);
const vec3 HERBE_VIVE = vec3(0.100, 0.225, 0.040);
const vec3 HERBE_SECHE = vec3(0.260, 0.262, 0.088);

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
	return mix(HERBE_SECHE, HERBE_VIVE, clamp(vert * 1.25 - 0.25 + (n.r - 0.5) * 0.9, 0.0, 1.0)) * (0.82 + 0.36 * n.g);
}
