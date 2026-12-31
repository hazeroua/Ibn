// Ce que partagent les murs, les objets, les toiles et les rues : la lumière directe de Three.js, puis l'air autour.
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"

varying flat float v_reflet;
varying flat float v_lustre;

/** Soleil et lampes : diffus de Lambert, reflet GGX, reflet retenu des matières sourdes, duvet des laines en lisière. */
void light() {
	vec3 e = LIGHT_COLOR * ATTENUATION;
	float nl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
	float nv = clamp(dot(NORMAL, VIEW), 0.001, 1.0);
	if (nl > 0.0) {
		vec3 h = normalize(LIGHT + VIEW);
		float a = ROUGHNESS * ROUGHNESS;
		float a2 = a * a;
		float nh = clamp(dot(NORMAL, h), 0.0, 1.0);
		float d = nh * nh * (a2 - 1.0) + 1.0;
		float v = 0.5 / max(nl * sqrt(a2 + (1.0 - a2) * nv * nv) + nv * sqrt(a2 + (1.0 - a2) * nl * nl), 1e-6);
		vec3 f0 = mix(vec3(0.04 * v_reflet), ALBEDO, METALLIC);
		vec3 f = f0 + (vec3(mix(v_reflet, 1.0, METALLIC)) - f0) * pow(1.0 - clamp(dot(VIEW, h), 0.0, 1.0), 5.0);
		SPECULAR_LIGHT += e * nl * v * a2 / (PI * d * d) * f;
		DIFFUSE_LIGHT += e * nl * (1.0 - f) / PI;
	}
	if (v_lustre > 0.0) {
		float bord = 1.0 - nv;
		float dos = clamp(dot(-LIGHT, VIEW), 0.0, 1.0);
		float l = clamp((dot(NORMAL, LIGHT) + 0.35) / 1.35, 0.0, 1.0);
		DIFFUSE_LIGHT += e * (l * bord * bord * bord * (0.35 + 1.3 * dos * dos) * v_lustre / PI) * (0.7 + 0.035 / max(ALBEDO, vec3(0.02)));
	}
}
