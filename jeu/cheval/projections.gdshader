shader_type spatial;
render_mode skip_vertex_transform, cull_disabled, depth_draw_never, specular_disabled;

#define AM_A_DIRECT
#include "res://ambiance/ambiance.gdshaderinc"

uniform float temps_projection;
uniform float portee_projection = 28.0;
uniform bool detail_projection = true;
uniform float clarte_voile_projection = 1.48;
uniform float clarte_ombre_projection = 1.28;

// Genre, âge relatif, graine et opacité. Les instances hors vie n'ont aucune surface.
varying flat vec4 etat_projection;
varying flat vec3 ton_projection;
varying flat vec3 diffus_projection;
varying flat vec4 brume_projection;
varying flat float ciel_projection;
varying float garde_projection;

float hache_projection(vec2 cellule) {
	vec3 cle_projection = fract(vec3(cellule.xyx) * 0.1031);
	cle_projection += dot(cle_projection, cle_projection.yzx + 33.33);
	return fract((cle_projection.x + cle_projection.y) * cle_projection.z);
}

float grain_projection(vec2 adresse) {
	vec2 cellule = floor(adresse);
	vec2 phase = fract(adresse);
	phase *= phase * (3.0 - 2.0 * phase);
	return mix(mix(hache_projection(cellule), hache_projection(cellule + vec2(1.0, 0.0)), phase.x),
			mix(hache_projection(cellule + vec2(0.0, 1.0)), hache_projection(cellule + vec2(1.0)), phase.x), phase.y);
}

void vertex() {
	float age = temps_projection - INSTANCE_CUSTOM.x;
	float taille = INSTANCE_CUSTOM.y;
	float genre = floor(INSTANCE_CUSTOM.z);
	float graine = fract(INSTANCE_CUSTOM.z) / 0.99;
	vec3 depart = MODEL_MATRIX[3].xyz;
	float distance_depart = length(CAMERA_POSITION_WORLD - depart);
	vec3 normale_sol = MODEL_MATRIX[1].xyz;
	vec3 axe_projection = MODEL_MATRIX[2].xyz;
	float duree = length(axe_projection);
	vec3 direction = axe_projection / max(duree, 0.0001);
	float levee = length(MODEL_MATRIX[0].xyz) - 1.0;
	float course = INSTANCE_CUSTOM.w;
	float gravite = genre > 2.5 ? 7.4 : 5.2;
	float atterrir = levee / gravite;
	if (taille > 0.0 && age >= 0.0 && age < duree && distance_depart < portee_projection + 3.0) {
		float u = age / duree;
		float opacite = COLOR.a;
		vec3 centre = depart;
		vec2 dimensions = vec2(taille);
		vec3 vent = vec3(am_vent.x, 0.0, am_vent.y) * am_vent.w;
		if (genre < 0.5) {
			// Un voile s'ouvre au-dessus du relief fin et dérive, ancré à l'appui dans le monde.
			vec3 vent_rasant = vent - normale_sol * dot(vent, normale_sol);
			centre += (direction * course + vent_rasant * (0.12 + 0.10 * graine)) * (age / (1.0 + 1.5 * age));
			float ouverture = sqrt(u);
			dimensions *= vec2(0.65 + 0.78 * ouverture, (0.24 + 0.23 * ouverture) * (1.0 - 0.25 * u));
			centre += normale_sol * (0.066 + 0.40 * dimensions.y + 0.10 * sin(PI * u));
			opacite *= smoothstep(0.0, 0.065, u) * (1.0 - smoothstep(0.24, 1.0, u));
		} else if (genre == 2.0) {
			centre += direction * (course * age / (1.0 + 3.0 * age)) + vent * (0.19 * age);
			float lever_brin = age * (levee * (1.0 - 0.56 * u) - 0.42 * age);
			centre += normale_sol * (0.025 + max(0.0, lever_brin) + 0.035 * sin(u * 7.0 + graine * TAU) * sin(PI * u));
			dimensions *= graine < 0.6 ? vec2(0.30, 1.65) : vec2(0.55, 0.71);
			opacite *= 1.0 - smoothstep(0.44, 1.0, u);
		} else {
			float vol = min(age, atterrir);
			float garde_eclat = genre < 1.5 ? mix(0.092, 0.030, smoothstep(0.65, 1.0, vol / max(atterrir, 0.001))) : 0.023;
			centre += direction * (course * vol) + normale_sol * (garde_eclat + vol * (levee - gravite * vol));
			if (genre > 2.5) {
				dimensions.y *= 1.0 + 0.53 * abs(levee - 2.0 * gravite * vol);
			}
			opacite *= 1.0 - smoothstep(atterrir, duree, age);
		}

		vec3 vue = normalize(CAMERA_POSITION_WORLD - centre);
		vec3 cote = cross(normale_sol, vue);
		cote = dot(cote, cote) > 0.001 ? normalize(cote) : direction;
		vec3 haut = normalize(cross(vue, cote));
		vec2 plan = VERTEX.xy;
		if (genre < 0.5) {
			// Le bas du rectangle suit le plan de l'appui, même en plongée.
			dimensions.x *= 0.76 + 0.36 * abs(dot(direction, cote));
			haut = normale_sol;
		} else {
			float angle = graine * TAU + age * 10.0;
			if (genre > 2.5) {
				vec3 vitesse_ecran = mat3(VIEW_MATRIX) * (direction * course + normale_sol * (levee - 2.0 * gravite * age));
				angle = atan(-vitesse_ecran.x, vitesse_ecran.y + 0.0001);
			}
			plan = mat2(vec2(cos(angle), sin(angle)), vec2(-sin(angle), cos(angle))) * (plan * dimensions);
			dimensions = vec2(1.0);
		}

		vec3 monde_projection = centre + cote * (plan.x * dimensions.x) + haut * (plan.y * dimensions.y);
		garde_projection = dot(monde_projection - depart, normale_sol);
		VERTEX = (VIEW_MATRIX * vec4(monde_projection, 1.0)).xyz;
		NORMAL = mat3(VIEW_MATRIX) * normale_sol;
		float proche = 0.55 + 0.52 * step(0.5, genre);
		opacite *= smoothstep(proche, proche + 0.52, distance(CAMERA_POSITION_WORLD, centre));
		opacite *= 1.0 - smoothstep(portee_projection * 0.66, portee_projection, distance_depart);
		etat_projection = vec4(genre, u, graine, opacite);
		ton_projection = COLOR.rgb;

		// L'ombre change la lumière reçue, jamais la densité du voile.
		vec3 eclat_ciel;
		vec3 reflet_ciel;
		float part_ciel;
		am_eclairer(centre, normale_sol, vue, 1.0, eclat_ciel, reflet_ciel, part_ciel);
		ciel_projection = am_dehors(centre, eclat_ciel, reflet_ciel) * (1.0 - am_ombre_nuage(centre.xz));
		diffus_projection = eclat_ciel * (genre < 0.5 ? clarte_ombre_projection : 1.0);
		brume_projection = am_voiler(centre, CAMERA_POSITION_WORLD);
	} else {
		VERTEX = vec3(0.0, 0.0, 1.0);
	}
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float genre = etat_projection.x;
	float u = etat_projection.y;
	float graine = etat_projection.z;
	float opacite = etat_projection.w;
	if (genre < 0.5) {
		// Une enveloppe basse, deux échelles de déchirures dont les trous s'ouvrent avec l'âge.
		vec2 q = vec2(p.x * 2.3 - p.y * 0.48, p.y * 1.52) + vec2(graine * 31.7, u * 0.95 - graine * 57.4);
		float grain = grain_projection(q);
		float trame = grain;
		if (detail_projection) {
			trame = mix(grain, grain_projection(q * vec2(2.07, 2.95) + vec2(4.6, -u * 1.8)), 0.33);
		}
		float hauteur = abs(p.y + 0.13 - 0.28 * p.x + 0.31 * (grain - 0.5));
		float enveloppe = 1.0 - 0.82 * p.x * p.x - hauteur * hauteur;
		float chair = enveloppe * 1.02 + (trame - 0.50) * 1.33 - 0.12 - 0.31 * u;
		float voile = 1.0 - exp(-2.8 * max(0.0, chair));
		vec2 bords = 1.0 - smoothstep(vec2(0.57, 0.56), vec2(1.0), abs(p));
		opacite *= voile * bords.x * bords.y * smoothstep(0.016, 0.072, garde_projection);
	} else if (genre < 1.5) {
		float ebreche = abs(p.x + 0.19 * p.y) * (0.90 + graine * 0.43) + abs(p.y) * 0.68;
		opacite *= 1.0 - smoothstep(0.73, 0.96, ebreche + 0.13 * p.x * p.y);
	} else if (genre < 2.5 && graine < 0.6) {
		float courbe = abs(p.x + 0.29 - 0.61 * p.y * p.y);
		opacite *= (1.0 - smoothstep(0.13, 0.67, courbe + 0.29 * abs(p.y))) * (1.0 - smoothstep(0.7, 1.0, abs(p.y)));
	} else {
		opacite *= 1.0 - smoothstep(0.32, 0.98, dot(p, p));
	}
	if (opacite < 0.003) {
		discard;
	}
	ALPHA = opacite;
	ALBEDO = ton_projection;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	IRRADIANCE = vec4(diffus_projection, 1.0);
	FOG = brume_projection;
}

void light() {
	float face = max(dot(NORMAL, LIGHT), 0.0);
	vec3 energie = LIGHT_COLOR * (ATTENUATION / PI);
	if (LIGHT_IS_DIRECTIONAL) {
		energie *= ciel_projection;
	}
	if (etat_projection.x < 0.5) {
		DIFFUSE_LIGHT += energie * face * clarte_voile_projection;
	} else {
		DIFFUSE_LIGHT += energie * face * 0.84;
	}
}
