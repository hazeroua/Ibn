// Ce que partagent les murs, les objets, les toiles et les rues : la lumière directe de Three.js, puis l'air autour.
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

varying vec2 position_nuage;
varying flat float v_reflet;
varying flat float v_lustre;
#ifdef SOL_VILLE
// De fragment à light : le joint intercepte l'astre seul. Le film d'eau
// augmente le reflet rasant et laisse passer moins de lumière de la pierre.
varying float ombre_joint;
varying float eau_rue;
#ifndef DEBRIS
varying float film_rue;
#endif
#endif

// Ombres de beau temps dans Tunis (brume.js et vivant/meteo.js).
float soleil_entre_nuages(vec2 p) {
	vec2 q = (p - am_vent.xy * am_vent.z * 5.5 * 0.9) * 0.047;
	q += 0.7 * sin(q.yx * 0.83 + 1.3) + 0.16 * sin(q.yx * 4.1);
	float tache = sin(q.x) * sin(q.y * 1.13 + 0.7) + 0.45 * sin(q.x * 1.63 + 1.0) * sin(q.y * 0.71);
	return 1.0 - 0.42 * 0.22 * smoothstep(-0.12, 0.38, tache);
}

/** Soleil et lampes : diffus de Lambert, reflet GGX, reflet retenu des matières sourdes, duvet des laines en lisière. */
void light() {
	vec3 e = LIGHT_COLOR * ATTENUATION;
	if (LIGHT_IS_DIRECTIONAL) {
		e *= soleil_entre_nuages(position_nuage);
#ifdef SOL_VILLE
		e *= ombre_joint;
#else
		DIFFUSE_LIGHT += am_retour(position_nuage, dot(NORMAL, LIGHT), ATTENUATION);
#endif
	}
	float nl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
	float nv = clamp(dot(NORMAL, VIEW), 0.001, 1.0);
	if (nl > 0.0) {
#ifdef DEBRIS
		DIFFUSE_LIGHT += e * nl / PI;
#else
		vec3 h = normalize(LIGHT + VIEW);
		float a = ROUGHNESS * ROUGHNESS;
		float a2 = a * a;
		float nh = clamp(dot(NORMAL, h), 0.0, 1.0);
		float d = nh * nh * (a2 - 1.0) + 1.0;
		float v = 0.5 / max(nl * sqrt(a2 + (1.0 - a2) * nv * nv) + nv * sqrt(a2 + (1.0 - a2) * nl * nl), 1e-6);
		float reflet = v_reflet;
		float transmission = 1.0;
#ifdef SOL_VILLE
		reflet = mix(reflet, 1.0, eau_rue);
		transmission -= 0.6 * eau_rue;
#endif
		vec3 f0 = mix(vec3(0.04 * reflet), ALBEDO, METALLIC);
		vec3 f = f0 + (vec3(mix(reflet, 1.0, METALLIC)) - f0) * pow(1.0 - clamp(dot(VIEW, h), 0.0, 1.0), 5.0);
		vec3 reflet_direct = e * nl * v * a2 / (PI * d * d) * f * transmission;
#ifdef SOL_VILLE
		// Traînée des lanternes réellement allumées, avec leur portée et leur atténuation.
		if (!LIGHT_IS_DIRECTIONAL && film_rue > 0.02) {
			float ecart = 1.0 - clamp(dot(reflect(-VIEW, NORMAL), LIGHT), 0.0, 1.0);
			reflet_direct += e * film_rue * (exp(-ecart * 145.0) + 0.30 * exp(-ecart * 8.0));
		}
		reflet_direct = min(reflet_direct, vec3(60.0));
#endif
		SPECULAR_LIGHT += reflet_direct;
		DIFFUSE_LIGHT += e * nl * (1.0 - f) / PI;
#endif
	}
	if (v_lustre > 0.0) {
		float bord = 1.0 - nv;
		float dos = clamp(dot(-LIGHT, VIEW), 0.0, 1.0);
		float l = clamp((dot(NORMAL, LIGHT) + 0.35) / 1.35, 0.0, 1.0);
		DIFFUSE_LIGHT += e * (l * bord * bord * bord * (0.35 + 1.3 * dos * dos) * v_lustre / PI) * (0.7 + 0.035 / max(ALBEDO, vec3(0.02)));
	}
}
