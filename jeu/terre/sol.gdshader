shader_type spatial;
render_mode skip_vertex_transform, cull_back, diffuse_burley, specular_schlick_ggx;
#include "res://ambiance/ambiance.gdshaderinc"
// Le sol du dehors. Les tuiles se raccordent sans fissure : à l'approche de son bord, chaque tuile prend
// exactement la forme de la tuile deux fois plus grosse qui la suit.

#include "res://terre/commun.gdshaderinc"

uniform sampler2D carte_normales : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D terre_couleur : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D terre_relief : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D sable_couleur : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D sable_relief : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D roche_couleur : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D roche_relief : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
// Distance de détail d'une tuile, en côtés de tuile : la même que dans tuiles_sol.gd.
uniform float etendue = 3.2;

const float COTE_TUILE = 31.25;
const float JEU = 3.0;

varying vec3 monde;

void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float cran = MODEL_MATRIX[0].x / PAS;
	ivec2 ij = ivec2(round((p.xz + DEMI) / PAS));
	int e = int(cran + 0.5);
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
	monde = p;
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
	NORMAL = VIEW_MATRIX[1].xyz;
}

void fragment() {
	vec2 xz = monde.xz;
	vec2 uv = uv_carte(xz);
	vec2 nc = texture(carte_normales, uv).rg * (255.0 / 127.0) - 1.0;
	nc *= abs(nc);
	vec3 n = normalize(vec3(nc.x, sqrt(max(0.05, 1.0 - dot(nc, nc))), nc.y));
	vec4 sols = texture(carte_sols, uv);
	vec4 milieu = texture(carte_milieux, uv);
	vec4 grand = texture(carte_bruit, xz / 61.0);
	vec4 petit = texture(carte_bruit, xz / 9.7);
	float loin = length(monde - CAMERA_POSITION_WORLD);
	float pas_image = length(fwidth(xz));

	// Terre nue : deux échelles pour casser la répétition.
	vec3 t1 = texture(terre_couleur, xz / 2.0).rgb;
	vec3 t2 = texture(terre_couleur, xz.yx / 8.7 + 0.37).rgb;
	float grain = t1.g / 0.6;
	vec3 terre = mix(TERRE_CLAIRE, TERRE_ROUGE, smoothstep(0.25, 0.75, grand.r));
	vec3 couleur = terre * (t1 / 0.6) * mix(vec3(1.0), t2 / 0.6, 0.6) * (0.85 + 0.3 * grand.b);
	vec2 relief = texture(terre_relief, xz / 2.0).rg * 2.0 - 1.0;
	float rugueux = 0.95;

	// Herbe : elle pousse par plaques, la terre se voit entre elles.
	float vert = milieu.b;
	vec3 herbe = teinte_herbe(xz, vert);
	float plaque = smoothstep(0.42, 0.66, vert + (petit.r - 0.5) * 0.75 + (grain - 1.0) * 0.25 + smoothstep(25.0, 140.0, loin) * 0.12);

	// Cultures.
	float bord = sols.g * 17.0 - 4.0;
	float champ = smoothstep(1.4, 2.2, bord);
	vec2 bosse = vec2(0.0);
	if (champ > 0.0) {
		vec2 travers;
		int c = culture(xz, travers);
		float r = dot(xz, travers) + (petit.g - 0.5) * 0.25;
		float pas_rang = c == LABOUR || c == BLE ? 0.75 : (c == JARDIN ? 1.0 : 1.25);
		float net = 1.0 - smoothstep(0.25, 0.6, length(vec2(dFdx(r), dFdy(r))) / pas_rang);
		float onde = sin(r * 6.2831853 / pas_rang) * net;
		float pente_rang = -cos(r * 6.2831853 / pas_rang) * net;
		float couvert = plaque;
		vec3 fond = couleur;
		if (c == LABOUR) {
			fond = TERRE_ROUGE * (t1 / 0.6) * (0.78 + 0.3 * onde);
			couvert = 0.05 * plaque;
			bosse = travers * pente_rang * 0.55;
		} else if (c == BLE) {
			fond = mix(TERRE_ROUGE * (t1 / 0.6), HERBE_VIVE * 1.15, 0.35 + 0.35 * smoothstep(-0.3, 0.6, onde));
			herbe = HERBE_VIVE * (0.95 + 0.35 * grand.g) * (1.0 + 0.12 * onde);
			couvert = smoothstep(18.0, 60.0, loin) * 0.85 + 0.1;
		} else if (c == FEVES || c == JARDIN) {
			fond = mix(TERRE_ROUGE, TERRE_MOUILLEE, c == JARDIN ? 0.75 : 0.35) * (t1 / 0.6) * (0.9 + 0.2 * onde);
			herbe = HERBE_VIVE * vec3(0.8, 0.92, 0.9) * (0.85 + 0.4 * grand.g);
			couvert = mix(0.55, smoothstep(0.0, 0.7, onde), net) * (0.75 + 0.25 * petit.b);
			bosse = travers * pente_rang * 0.4;
		} else if (c == OLIVIERS) {
			fond = TERRE_ROUGE * (t1 / 0.6) * 1.05;
			couvert = plaque * 0.45;
			bosse = travers * pente_rang * 0.12;
		} else if (c == VERGER) {
			couvert = clamp(plaque * 0.8 + 0.2, 0.0, 1.0);
		}
		couleur = mix(couleur, fond, champ);
		plaque = mix(max(plaque, smoothstep(-1.0, 0.8, bord) * 0.7), couvert, champ);
	}
	couleur = mix(couleur, herbe * (0.72 + 0.4 * grain), plaque * 0.9);
	relief *= 1.0 - 0.45 * plaque;

	// Sable des plages et des dunes, ridé par le vent.
	float sable = smoothstep(0.35, 0.65, milieu.r + (petit.b - 0.5) * 0.35);
	if (sable > 0.0) {
		vec3 s = texture(sable_couleur, xz / 1.6).rgb / 0.6;
		vec2 sr = texture(sable_relief, xz / 1.6).rg * 2.0 - 1.0;
		couleur = mix(couleur, vec3(0.62, 0.40, 0.205) * s * (0.86 + 0.28 * grand.g), sable);
		relief = mix(relief, sr, sable);
	}

	// Roche des pentes, projetée de côté pour ne pas s'étirer.
	float roche = smoothstep(0.35, 0.62, milieu.g + (petit.a - 0.5) * 0.5);
	if (roche > 0.0) {
		vec2 cote = abs(n.x) > abs(n.z) ? monde.zy : monde.xy;
		float debout = smoothstep(0.55, 0.85, max(abs(n.x), abs(n.z)));
		vec3 rc = mix(texture(roche_couleur, xz / 5.0).rgb, texture(roche_couleur, cote / 5.0).rgb, debout) / 0.6;
		vec2 rr = texture(roche_relief, xz / 5.0).rg * 2.0 - 1.0;
		couleur = mix(couleur, vec3(0.42, 0.315, 0.225) * rc * (0.8 + 0.4 * grand.b), roche);
		relief = mix(relief, rr * 1.4, roche);
	}

	// Sel de la sebkha : une croûte claire, craquelée par la terre.
	couleur = mix(couleur, vec3(0.72, 0.68, 0.60) * (0.72 + 0.35 * grain), sols.a * (0.75 + 0.25 * petit.r));

	// Pistes : terre tassée et claire, deux ornières, une bande d'herbe usée au milieu.
	float d = sols.r * 17.0 - 4.0 + (petit.g - 0.5) * 0.7;
	float piste = smoothstep(0.7, -0.5, d);
	if (piste > 0.0) {
		float orniere = smoothstep(0.42, 0.1, abs(d + 1.55));
		vec3 tassee = TERRE_CLAIRE * vec3(1.18, 1.16, 1.12) * mix(vec3(1.0), t1 / 0.6, 0.75) * (0.9 + 0.2 * grand.g);
		tassee = mix(tassee, herbe, 0.4 * smoothstep(-2.4, -3.1, d) * smoothstep(0.45, 0.7, petit.r));
		couleur = mix(couleur, tassee * (1.0 - 0.3 * orniere), piste * (1.0 - 0.6 * roche));
		vec2 e = vec2(1.5 / COTE, 0.0);
		vec2 g = vec2(texture(carte_sols, uv + e.xy).r - texture(carte_sols, uv - e.xy).r, texture(carte_sols, uv + e.yx).r - texture(carte_sols, uv - e.yx).r) * 17.0 / (3.0 * PAS);
		bosse += g * clamp((d + 1.55) * 3.5, -1.0, 1.0) * orniere * -0.75 * (1.0 - smoothstep(0.15, 0.4, pas_image));
		relief *= 1.0 - 0.35 * piste;
	}

	// Terre humide au bord de l'eau.
	float humide = milieu.a * (0.7 + 0.3 * petit.g);
	couleur *= 1.0 - 0.45 * humide;
	rugueux = mix(rugueux, 0.45, humide * 0.8);

	float proche = 1.0 - smoothstep(30.0, 160.0, loin);
	vec2 detail = relief * (0.35 + 0.65 * proche) + bosse;
	n = normalize(n + vec3(detail.x, 0.0, detail.y) * 0.75);
	ALBEDO = couleur;
	ROUGHNESS = rugueux;
	SPECULAR = 0.25;
	AO = 0.75 + 0.25 * clamp(grain, 0.0, 1.0);
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
