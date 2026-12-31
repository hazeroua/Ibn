shader_type spatial;
render_mode skip_vertex_transform, cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://ambiance/ambiance.gdshaderinc"
// Herbe, cultures, cailloux et fleurs autour du joueur. Les lots ne contiennent que des places : hauteur, taille,
// présence et couleur se lisent ici dans les cartes. Au bord du tapis, tout rentre doucement dans le sol.

#include "res://terre/commun.gdshaderinc"

uniform sampler2D carte_normales : filter_linear, repeat_disable;
uniform sampler2DArray couleurs : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D chaumes : filter_linear_mipmap, repeat_disable;
uniform sampler2D pailles : filter_linear_mipmap, repeat_disable;
// 0 : herbe et cultures ; 1 : cailloux ; 2 : petites plantes scannées ; 3 : chaume serré ; 4 : brins proches ; 5 : chaume sur éventails.
uniform int sorte = 0;
uniform float rayon = 30.0;
// Le tapis large commence où finit le tapis serré.
uniform float debut = 0.0;
uniform float taille = 1.0;
uniform float ecart = 0.7;
// Les pieds du héros ou les sabots de sa monture : position et rayon.
uniform vec4 pas = vec4(0.0, -999.0, 0.0, 0.8);

varying vec3 v_teinte;
varying flat float v_planche;
varying vec3 v_normale;

float alea(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

void vertex() {
	vec3 origine = MODEL_MATRIX[3].xyz;
	vec2 graine = floor(origine.xz * 8.0 + 0.5);
	float h1 = alea(graine);
	float h2 = alea(graine + 17.3);
	float h3 = alea(graine + 51.9);
	vec2 xz = origine.xz + (vec2(h1, h2) - 0.5) * ecart;
	float tirage = alea(graine + 78.4);
	float largeur = alea(graine + 94.2);
	float loin = distance(xz, oeil.xz);
	vec4 sols = textureLod(carte_sols, uv_carte(xz), 0.0);
	vec4 milieu = textureLod(carte_milieux, uv_milieu(xz), 0.0);
	vec4 bruit = textureLod(carte_bruit, xz / 9.7, 0.0);
	float piste = sols.r * 17.0 - 4.0;
	float bord = sols.g * 17.0 - 4.0;
	float present = 0.0;
	float haut = 1.0;
	vec3 teinte = vec3(1.0);
	vec2 q = max(abs(xz) - vec2(170.0, 150.0), vec2(0.0));
	bool dehors = q.x + q.y > 2.0 && max(abs(xz.x), abs(xz.y)) < DEMI;

	bool chaume = sorte == 3 || sorte == 5;
	bool ble = false;
	bool brins = sorte == 0 || sorte == 4 || chaume;
	if (brins) {
		float plaque = smoothstep(0.42, 0.72, milieu.b * 0.6 + bruit.r * 0.25 + bruit.g * 0.25);
		present = plaque * smoothstep(0.2, 1.4, piste + (h3 - 0.5) * 0.6) * (1.0 - sols.a);
		haut = (0.18 + 0.26 * bruit.r + 0.17 * bruit.g) * (0.65 + 0.61 * h3);
		present *= 0.54 + 0.87 * smoothstep(0.24, 0.72, bruit.g);
		teinte = mix(vec3(0.36, 0.265, 0.125), vec3(0.62, 0.50, 0.27), h1 * 0.7 + 0.3 * h2);
		teinte = mix(teinte, teinte_herbe(xz, milieu.b), 0.55 * smoothstep(0.52, 0.99, milieu.b));
		vec2 travers;
		int c = culture(xz, travers);
		if (c == BLE && bord > 1.5) {
			ble = true;
			float r = dot(xz, travers);
			float ecart_rang = (alea(graine + 31.7) - 0.5) * (chaume ? 0.22 : 0.15);
			xz += travers * (round(r / PAS_CHAUME) * PAS_CHAUME - r + ecart_rang);
		}
		if (chaume) {
			float banc = smoothstep(0.32, 0.68, bruit.g * 0.65 + bruit.r * 0.35);
			present = ble ? smoothstep(1.5, 2.2, bord) * smoothstep(0.3, 1.4, piste) : 0.0;
			haut = mix(0.105, 0.32, h3 * h3) * (0.72 + 0.52 * banc);
			if (sorte == 5) {
				present *= (0.09 + 0.86 * banc) * (1.0 - 0.72 * smoothstep(9.0, rayon, loin));
			} else {
				// Les pieds courts persistent même là où la faucille a tout rasé.
				haut = mix(0.062, 0.14, h3) * (0.86 + 0.29 * banc);
			}
			teinte = mix(vec3(0.29, 0.166, 0.066), vec3(0.71, 0.545, 0.285), 0.6 * h2 + 0.4 * bruit.b);
		} else if (bord > 1.5) {
			if (c == BLE) {
				// Quelques tiges hautes par plaques dans les rangs de chaume.
				float masse = smoothstep(0.28, 0.68, bruit.g);
				present = (0.035 + 0.52 * masse * masse) * smoothstep(0.0, 0.85, piste);
				haut = 0.16 + 0.37 * h3 * h3 + 0.09 * masse;
				teinte = mix(vec3(0.25, 0.155, 0.062), vec3(0.59, 0.43, 0.19), h1);
			} else if (c == FEVES || c == JARDIN) {
				// En rang : la touffe glisse jusqu'au sillon le plus proche.
				float pas_rang = c == JARDIN ? 3.2 : 1.25;
				float r = dot(xz, travers) + (bruit.g - 0.5) * 0.25;
				xz += travers * (round(r / pas_rang) * pas_rang - r);
				present = 0.85;
				haut = mix(0.22, 0.42, h3);
				teinte = HERBE_VIVE * (0.85 + 0.4 * h1);
			} else if (c == LABOUR) {
				present *= 0.06;
			} else if (c == OLIVIERS) {
				present = max(present * 0.55, bruit.g * 0.72 * smoothstep(0.0, 1.0, piste));
			} else if (c == JACHERE) {
				haut *= 1.35;
			}
		} else if (bord > -1.0) {
			present = max(present, 0.85);
			haut *= 1.4;
		}
		if (bord < 1.5) haut *= 1.0 + 0.3 * step(0.93, h2);
	} else if (sorte == 1) {
		present = clamp(0.38 + milieu.g * 0.8 + 0.35 * smoothstep(2.5, 0.3, abs(piste - 0.6)) + 0.5 * smoothstep(1.5, 0.2, abs(bord)), 0.0, 1.0) * (1.0 - 0.75 * milieu.r) * (1.0 - sols.a);
		present *= mix(1.0, 0.25, smoothstep(-0.2, -1.0, piste));
		haut = mix(0.41, 0.96, h3 * h3);
		teinte = mix(vec3(0.47, 0.32, 0.20), vec3(1.25, 1.11, 0.94), h1);
		vec2 travers;
		if (bord > 1.5 && culture(xz, travers) == BLE) {
			// Les formes les plus tassées sont des mottes de terre sombre.
			present = max(present, 0.48 + 0.35 * bruit.g);
			if (h1 < 0.40) teinte = vec3(0.43, 0.27, 0.16);
		}
	} else {
		present = smoothstep(0.45, 0.8, milieu.b + (bruit.b - 0.5) * 0.7) * smoothstep(0.1, 1.0, piste) * (1.0 - smoothstep(1.0, 2.0, bord) * 0.75);
		haut = mix(0.8, 1.7, h3);
		teinte = vec3(0.9 + 0.3 * h1);
	}
	float y = hauteur_sol(xz);
	if (loin < 8.5) {
		y += (0.018 + petit_relief(xz)) * (1.0 - smoothstep(5.5, 8.0, distance(xz, oeil.xz)));
	}
	present *= step(0.12, y);
	float grandir = (1.0 - smoothstep(rayon * 0.78, rayon, loin)) * smoothstep(debut * 0.65, debut + 0.001, loin);
	grandir *= dehors && present > 0.0 ? smoothstep(tirage - 0.04, tirage + 0.04, present * 1.04) : 0.0;

	float a = (ble ? alea(graine + 88.5) : h1) * 6.2831853;
	mat2 tour = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a)));
	vec3 v = VERTEX;
	vec3 n = NORMAL;
	v.xz = tour * v.xz;
	n.xz = tour * n.xz;
	vec3 p;
	if (brins) {
		float t = UV.y;
		if (ble && (sorte == 5 || sorte == 0)) {
			float case_paille = floor(alea(graine + 27.1 + 8.0 * abs(NORMAL.x)) * 8.0);
			UV = (UV + vec2(mod(case_paille, 4.0), floor(case_paille / 4.0))) * vec2(0.25, 0.5);
		}
		float ampleur = taille * mix(0.57, 1.13, largeur);
		if (sorte == 3) {
			// Élargir seulement la base du triangle, sans écarter les pieds.
			float demi = max(0.0024, loin * 0.00042);
			vec2 transversal = vec2(-n.z, n.x);
			v.xz += transversal * (2.0 * UV.x - 1.0) * (1.0 - t) * (demi / ampleur - 0.0024);
			teinte *= 0.88 + 0.28 * COLOR.r;
		}
		if (sorte == 3 && COLOR.r > 0.78) {
			// Pailles brisées, couchées en travers des rangs.
			v.xz += n.xz * (0.10 + 0.11 * h3) * t;
			v.y *= 0.29;
		}
		if (sorte == 4) {
			// Chaque brin garde sa graine du pied à la pointe.
			float brin = alea(graine + COLOR.r * 21.0);
			v.y *= mix(0.52, 1.28, brin);
			teinte *= mix(0.69, 1.16, brin);
		}
		p = vec3(v.x * ampleur, v.y * haut, v.z * ampleur) * grandir;
		float onde = dot(xz, vec2(0.8, 0.6)) * 0.12 - TIME * 1.3;
		float souffle = (0.45 + 0.45 * sin(onde) + 0.2 * sin(TIME * (3.6 + h2 * 2.0) + h3 * 40.0)) * 0.24 * haut * t * t;
		p.xz += vec2(0.8, 0.6) * souffle * grandir * (chaume ? 0.15 : 1.0);
		// L'herbe se couche autour des pieds.
		vec2 loin_pas = xz - pas.xz;
		float dp = length(loin_pas);
		float couche = (1.0 - smoothstep(pas.w * 0.3, pas.w, dp)) * step(abs(y - pas.y), 1.2) * t;
		p.xz += loin_pas / max(dp, 0.05) * couche * haut * 0.7 * grandir;
		p.y *= 1.0 - 0.65 * couche;
		// Deux faces éclairées vers le ciel, avec la pente du terrain.
		vec2 pente = textureLod(carte_normales, uv_carte(xz), 0.0).rg * (255.0 / 127.0) - 1.0;
		n.xz = n.xz * 0.27 + pente * abs(pente);
		n.y = 1.0;
		n = normalize(n);
		// Du sol à la pointe : le pied reste sombre, la pointe prend le soleil.
		v_teinte = teinte * mix(0.54, 1.21, sqrt(t)) * (0.85 + 0.3 * h2);
		v_planche = ble ? -2.0 : -1.0;
	} else {
		p = v * haut * taille * grandir;
		if (sorte == 1) {
			p.y *= 0.62 + 0.30 * h1;
			teinte *= mix(0.77, 1.05, smoothstep(0.0, 0.08, v.y));
		}
		float code = floor(COLOR.r * 255.0 + 0.5);
		v_planche = code - floor(code / 16.0) * 16.0;
		v_teinte = teinte;
		// Genre 2 : image grise, teintée comme l'herbe d'ici.
		if (code >= 32.0) {
			v_teinte = teinte_herbe(xz, milieu.b) / 0.30 * (0.9 + 0.4 * h1);
		}
	}
	VERTEX = (VIEW_MATRIX * vec4(xz.x + p.x, y + p.y - 0.01, xz.y + p.z, 1.0)).xyz;
	v_normale = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	NORMAL = v_normale;
	if (grandir <= 0.001) {
		VERTEX = vec3(0.0);
	}
}

void fragment() {
	vec3 couleur = v_teinte;
	if (sorte == 0 || sorte == 5) {
		vec2 brin = v_planche < -1.5 ? texture(chaumes, UV).rg : texture(pailles, UV).rg;
		if (brin.r < 0.18) discard;
		couleur *= 0.63 + 0.56 * brin.g / brin.r;
	} else if (v_planche >= 0.0) {
		vec4 c = texture(couleurs, vec3(UV, v_planche));
		if (sorte == 2 && c.a < 0.45) {
			discard;
		}
		if (sorte == 1) {
			// Poussière calcaire, sans multiplier deux albédo déjà sombres.
			float grain = clamp(0.68 + 1.45 * c.g, 0.65, 1.45);
			couleur = mix(vec3(0.17, 0.11, 0.065), vec3(0.39, 0.31, 0.22), clamp(v_teinte.g, 0.0, 1.0)) * grain;
			AO = 0.68 + 0.32 * c.a;
		} else {
			couleur *= c.rgb;
		}
	}
	ALBEDO = couleur;
	ROUGHNESS = 0.8;
	SPECULAR = 0.2;
	BACKLIGHT = sorte == 1 ? vec3(0.0) : couleur * vec3(0.55, 0.6, 0.25);
	NORMAL = normalize(v_normale);
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
