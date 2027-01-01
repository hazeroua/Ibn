shader_type spatial;
render_mode skip_vertex_transform, cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://ambiance/ambiance.gdshaderinc"
// Herbe, cultures, cailloux et fleurs autour du joueur. Les lots ne contiennent que des places : hauteur, taille,
// présence et couleur se lisent ici dans les cartes. Au bord du tapis, tout rentre doucement dans le sol.

#include "res://terre/commun.gdshaderinc"

#include "res://terre/couvert.gdshaderinc"
#include "res://terre/poussiere.gdshaderinc"

uniform sampler2D carte_normales : filter_linear, repeat_disable;
uniform sampler2DArray couleurs : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D chaumes : filter_linear_mipmap, repeat_disable;
uniform sampler2D pailles : filter_linear_mipmap, repeat_disable;
// 0 : herbe et cultures ; 1 : cailloux ; 2 : petites plantes scannées ; 3 : chaume serré ; 4 : brins proches ; 5 : chaume sur éventails.
#include "res://principal/projection.gdshaderinc"
uniform vec2 enceinte_tapis;
uniform float hauteur_tapis;
uniform vec3 halte;
uniform int sorte = 0;
uniform float rayon = 30.0;
// 6 : graminées intermédiaires, deux gerbes croisées.
uniform float echelle = 1.0;
uniform float largeur_relative = 1.0;
uniform vec4 sabots = vec4(0.0, -999.0, 0.0, 1.4);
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

vec3 ecarter(vec2 pied, float y, vec4 corps) {
	vec2 v = pied - corps.xz;
	float d = length(v);
	float force = (1.0 - smoothstep(corps.w * 0.25, corps.w, d)) * step(abs(y - corps.y), 1.4);
	return vec3(v.x / max(d, 0.05), -0.62, v.y / max(d, 0.05)) * force * 0.85;
}

void vertex() {
	vec3 origine = MODEL_MATRIX[3].xyz;
	if (sorte == 0 || sorte == 4 || sorte == 6) {
		origine += mat3(MODEL_MATRIX) * vec3(UV2.x, 0.0, UV2.y);
	}
	// Le pied et son voisinage restent soumis. Si même une gerbe penchée
	// reste hors du cadre, éviter les lectures de sol et les calculs de vent.
	vec3 axe_tapis = (VIEW_MATRIX*vec4(origine.x,hauteur_sol(origine.xz),origine.z,1.)).xyz;
	float marge_tapis = (3.+ecart)*(1.+PROJECTION_MATRIX[0].x);
	if (-axe_tapis.z+marge_tapis<abs(axe_tapis.x)*PROJECTION_MATRIX[0].x || distance(origine.xz,oeil.xz)>rayon+ecart+1.) {
		VERTEX = vec3(0.,0.,1.);
		NORMAL = vec3(0.,1.,0.);
		v_normale = NORMAL;
		v_teinte = vec3(0.);
		v_planche = -1.;
	} else {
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
		float usage = 0.0;
		vec3 teinte = vec3(1.0);
		vec2 q = max(abs(xz) - enceinte_tapis, vec2(0.0));
		bool dehors = q.x + q.y > 2.0 && max(abs(xz.x), abs(xz.y)) < DEMI;

		bool chaume = sorte == 3 || sorte == 5;
		bool ble = false;
		bool brins = sorte == 0 || sorte == 4 || sorte == 6 || chaume;
		bool pre = false;
		float nappe = 0.0;
		float y = hauteur_sol(xz);
		vec2 pente = textureLod(carte_normales, uv_carte(xz), 0.0).rg * (255.0 / 127.0) - 1.0;
		pente *= abs(pente);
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
			} else if (bord > 1.5 && c != JACHERE) {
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
				}
				if (sorte == 6) present *= 0.24;
			} else {
				pre = true;
				nappe = couvert_du_pre(xz, sols, milieu, y, length(pente), c);
				float touffe = smoothstep(0.24, 0.70, bruit.g);
				float talus = smoothstep(0.0, 2.4, piste);
				float reprise = repousse(xz);
				present = nappe * (0.90 + 0.26 * touffe) * mix(0.56, 1.0, reprise);
				haut = (0.38 + 0.23 * nappe + 0.10 * touffe) * (0.79 + 0.40 * h3) * mix(0.55, 1.0, talus);
				haut *= mix(0.23, 1.0, reprise);
				if (c == JACHERE) haut *= 1.08;
				teinte = ton_du_pre(milieu, bruit.r, h1);
			}
			// Un cran d'alpha dans le blé non salé distingue les épis encore debout.
			// Les mêmes gerbes, le même vent et les mêmes distances que le chaume.
			if (ble && sols.a > 0.002 && sols.a < 0.005) {
				float mur = smoothstep(1.5, 3.2, bord);
				haut = mix(haut, 0.76 + 0.28 * h3 + 0.17 * bruit.g, mur);
				present = max(present, mur * (sorte == 3 ? 0.42 : 0.88));
				teinte = mix(teinte, vec3(0.61, 0.43, 0.135) * (0.72 + 0.5 * h1), mur * 0.78);
			}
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
			// Terre battue. Toute la correction reste au sommet du caillou.
			usage = 1.0 - smoothstep(0.45 * halte.z, halte.z, distance(xz, halte.xy));
			present *= mix(1.0, 0.08 + 0.23 * bruit.r, usage);
			haut *= mix(1.0, 0.38 + 0.76 * h2, usage);
			teinte = mix(teinte, vec3(0.81 + 0.28 * h1), usage);
		} else {
			present = smoothstep(0.45, 0.8, milieu.b + (bruit.b - 0.5) * 0.7) * smoothstep(0.1, 1.0, piste) * (1.0 - smoothstep(1.0, 2.0, bord) * 0.75);
			haut = mix(0.8, 1.7, h3);
			teinte = vec3(0.9 + 0.3 * h1);
		}
		if (ble || (!pre && brins)) y = hauteur_sol(xz);
		if (loin < 8.5) {
			y += (0.018 + petit_relief(xz)) * (1.0 - smoothstep(5.5, 8.0, distance(xz, oeil.xz)));
		}
		present *= step(0.12, y);
		if (sorte==0 || sorte==4 || sorte==6) present *= .68+.39*vue_projection.w;
		// Décaler le fondu pied par pied. Les grandes gerbes montent avant
		// que les gerbes croisées ne se couchent, même en qualité légère.
		// Les brins passent aux gerbes, puis à la couverture du sol. Le
		// dernier profil se couche avant de perdre ses six derniers pixels.
		float projection_tapis = max(.001,haut*(brins ? 1.08 : hauteur_tapis));
		float couloir_tapis = vue_priorite(xz);
		float portee_tapis = rayon*(.81+.19*couloir_tapis-.12*(vue_suite.z-couloir_tapis));
		float fin = min(portee_tapis,vue_portee(projection_tapis)*vue_projection.y);
		float couche_tapis = min(1.,fin*.75/max(.001,vue_portee(projection_tapis)));
		// La découpe de la corolle peut éliminer une fleur entière avant
		// la fin de la touffe. Rabattre sa tige dès le premier tiers.
		float rampe_tapis = sorte==2 ? smoothstep(fin*.33,fin*.59,loin) : smoothstep(fin*.48,fin*.82,loin);
		float grandir = mix(1.,couche_tapis,rampe_tapis);
		grandir *= 1.-smoothstep(fin*.83,fin,loin);
		if (sorte == 0) grandir *= smoothstep(6.0 + largeur * 2.0, 12.5 + largeur * 2.0, loin / echelle);
		// À hauteur de tige, le bord est un triangle. Les éventails découpés
		// prennent le relais par touffes avant la fin des vrais brins.
		if (sorte == 5 || sorte == 6) {
			float reprise_brins = (.62 + .61 * largeur) * echelle;
			grandir *= smoothstep(reprise_brins, reprise_brins + 1.48 * echelle, loin);
		}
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
			if (ble && (sorte == 5 || sorte == 0 || sorte == 6)) {
				float case_paille = floor(alea(graine + 27.1 + 8.0 * abs(NORMAL.x)) * 8.0);
				UV = (UV + vec2(mod(case_paille, 4.0), floor(case_paille / 4.0))) * vec2(0.25, 0.5);
			}
			float ampleur = taille * mix(0.57, 1.13, largeur);
			if (sorte == 3) {
				// Élargir seulement la base du triangle, sans écarter les pieds.
				float demi = max(0.00178, loin * 0.00042);
				vec2 transversal = vec2(-n.z, n.x);
				v.xz += transversal * (2.0 * UV.x - 1.0) * (1.0 - t) * (demi / ampleur - 0.0024);
				teinte *= 0.88 + 0.28 * COLOR.r;
			}
			if (sorte == 3 && COLOR.r > 0.78) {
				// Pailles brisées, couchées en travers des rangs.
				v.xz += n.xz * (0.10 + 0.11 * h3) * t;
				v.y *= 0.29;
			}
			float epi = 0.0;
			if (sorte == 4) {
				float brin = alea(graine + COLOR.r * 21.0);
				epi = COLOR.g;
				float large = COLOR.b;
				float courbe = (0.25 + 0.75 * brin * brin) * (1.36 - 0.89 * epi) + large * 0.6;
				float co = courbe * t * t * (1.14 - .22 * brin);
				n.xz = mat2(vec2(1.0, .32*t),vec2(-.32*t,1.0)) * n.xz;
				float h = haut * (0.46 + 0.68 * brin) * (1.0 + epi * 0.50 - large * 0.37);
				float fuseau = smoothstep(0.68, 0.79, t) * (1.0 - smoothstep(0.88, 1.0, t));
				float profil = mix(1.0 - t * t * 0.92, 0.58 + 2.18 * fuseau, epi);
				float demi = max(mix(0.00165, 0.0031, large) * (0.75 + 0.7 * brin), loin * 0.00042);
				vec2 transversal = vec2(-n.z, n.x);
				vec2 face = INV_VIEW_MATRIX[0].xz;
				transversal = normalize(transversal + face * (dot(transversal, face) < 0.0 ? -0.8 : 0.8));
				if (pre) v.xz *= 1.75;
				v.xz += n.xz * (co * h * 0.75) + transversal * (demi * largeur_relative * profil * (2.0 * UV.x - 1.0));
				v.y = h * t * inversesqrt(1.0 + co * co * 0.9);
				teinte *= mix(0.88, 1.12, brin);
				teinte = mix(teinte, vec3(0.67, 0.49, 0.235), epi * fuseau * 0.60);
				p = v * vec3(max(.72,grandir),grandir,max(.72,grandir));
			} else {
				if (sorte == 0) {
					v.xz = INV_VIEW_MATRIX[0].xz * (VERTEX.x * (pre ? 2.05 : 1.38));
				}
				if (pre) {
					ampleur *= largeur_relative * 1.42;
					haut *= 1.08;
				}
				p = vec3(v.x * ampleur, v.y * haut, v.z * ampleur) * grandir;
			}
			float temps = am_vent.z;
			float onde = dot(xz, am_vent.xy) * 0.055 - temps * 1.15;
			float rafale = 0.45 + 0.45 * sin(onde) + 0.25 * sin(onde * 2.7 + xz.x * 0.1);
			float fremir = 0.28 * sin(temps * (4.3 + h2 * 2.6) + dot(xz, vec2(1.7, 2.3)) + h2 * 40.0);
			float souffle = (rafale + fremir) * am_vent.w * p.y * t * (chaume ? 0.06 : 0.42);
			p.xz += am_vent.xy * souffle;
			p.y -= 0.18 * souffle * souffle;
			vec3 pli = ecarter(xz, y, pas) + ecarter(xz, y, sabots);
			p += pli * (p.y / max(1.0, -pli.y * 1.5));
			// Deux faces éclairées vers le ciel, avec la pente du terrain.
			n.xz = pre ? pente : n.xz * 0.34 + pente;
			n.y = 1.0;
			n = normalize(n);
			// Du sol à la pointe : le pied reste sombre, la pointe prend le soleil.
			vec3 racine = pre ? mix(teinte, HERBE_VIVE, 0.37) : teinte;
			v_teinte = mix(racine * 0.55, teinte * 1.14, t) * (0.90 + 0.20 * h2);
			v_planche = ble ? -2.0 : -1.0;
		} else {
			float largeur_tapis = sorte==2 ? max(.68,sqrt(grandir)) : sqrt(grandir);
			p = v * haut * taille * vec3(largeur_tapis,grandir,largeur_tapis);
			if (sorte == 1) {
				if (usage > 0.0) n = normalize(mix(n, vec3(pente.x, 1.0, pente.y), 0.64 * usage));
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
			VERTEX = vec3(0.,0.,1.);
		}
	}
}

void fragment() {
	vec3 couleur = v_teinte;
	if (sorte == 0 || sorte == 5 || sorte == 6) {
		if (v_planche < -1.5) {
			vec2 brin = texture(chaumes, UV).rg;
			if (brin.r < 0.18) discard;
			couleur *= 0.63 + 0.56 * brin.g / brin.r;
		} else {
			// Le filtrage ne décide que de la silhouette, jamais de la lumière.
			float seuil = mix(0.32, 0.17, smoothstep(4.0, 32.0, -VERTEX.z));
			if (texture(pailles, UV).r < seuil) discard;
		}
	} else if (v_planche >= 0.0) {
		vec4 c = texture(couleurs, vec3(UV, v_planche));
		if (sorte == 2 && c.a < mix(.45,.17,smoothstep(.02,.18,length(fwidth(UV))))) {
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
	NORMAL = normalize(v_normale);
	AM_LUMIERE(NORMAL, ROUGHNESS)
	vec3 dir = mat3(INV_VIEW_MATRIX) * (-VIEW);
	FOG = poussiere_doree(FOG, dir, length(VERTEX), oeil.xz + dir.xz * length(VERTEX));
}

// Les deux faces partagent la lumière reçue par le pré. Pas de second
// soleil vers l'œil, même en lumière rasante ou au clair de lune.
void light() {
#ifndef AM_ANCIEN
	if (LIGHT_IS_DIRECTIONAL) {
		AM_REBOND
	}
#endif
	DIFFUSE_LIGHT += LIGHT_COLOR * ATTENUATION * (max(dot(NORMAL, LIGHT), 0.0) / PI);
}
