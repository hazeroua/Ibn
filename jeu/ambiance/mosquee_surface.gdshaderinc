// L'intérieur des mosquées. COLOR : couleur rangée en racine ; alpha : matière. Les pierres sculptées ont tout dans INSTANCE_CUSTOM.
#define AM_MACONNERIE
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"
#include "res://ambiance/mosquee.gdshaderinc"

#ifdef MQ_UV
#include "res://ambiance/kilim.gdshaderinc"
#include "res://ambiance/jonc.gdshaderinc"
#endif
varying vec3 v_teinte;

#ifndef AM_ANCIEN
// Axe, seuil, demi-largeur de la nef centrale et pas des portes latérales.
uniform vec4 nef_portes;
uniform vec3 nef_taille;
uniform float nef_adaptation = 0.0;

// Remplace le second rebond de rue. Premier trajet, soleil à travers
// les claustras et huile des lampes restent ceux de la carte commune.
vec3 nef_retour(vec3 nef_point, vec3 nef_normale) {
	float nef_x = abs(nef_point.x - nef_portes.x);
	float nef_z = nef_point.z - nef_portes.y;
	float nef_demi = nef_portes.z;
	float nef_pas = nef_portes.w;
	float nef_local = nef_x < nef_demi ? nef_x / nef_demi :
		2.0 * fract((nef_x - nef_demi) / nef_pas) - 1.0;
	float nef_ecart = abs(nef_local);
	float nef_fond = nef_z / nef_taille.z;
	// La tache s'élargit et se fond dans l'ombre avec la distance au seuil.
	float nef_baie = 1.0 - smoothstep(0.20, 0.72 + nef_fond * 2.0, nef_ecart);
	float nef_ouvert = 1.0 / (1.0 + 26.0 * nef_fond * nef_fond);
	float nef_cour = nef_ouvert * (0.25 + 0.75 * nef_baie);
	// Aux piédroits les deux baies se compensent. Pas de rupture de direction.
	float nef_lateral = -sign(nef_point.x - nef_portes.x) * nef_local * (1.0 - nef_ecart) * 2.8;
	float nef_face = max(dot(nef_normale, vec3(nef_lateral, 0.46, -0.89)), 0.0);
	float nef_haut = max(dot(nef_normale, vec3(nef_lateral, 0.72, 0.69)), 0.0);
	float nef_jour = nef_cour * (0.08 + nef_face) + nef_fond * nef_fond * nef_haut * 0.29;
	float nef_nattes = (0.74 - 0.53 * nef_normale.y) * (0.048 + 0.16 * nef_cour);
	vec3 nef_chaux = am_ciel * (0.085 + 0.18 * nef_face + 0.75 * nef_jour);
	vec3 nef_jonc = am_rebond * (nef_nattes + 0.43 * nef_jour);
	vec3 nef_huile = am_feux * vec3(0.095, 0.045, 0.016) * (1.0 - 0.33 * nef_normale.y);
	return (nef_chaux + nef_jonc * vec3(1.0, 0.93, 0.82) + nef_huile) / PI;
}
#endif

void vertex() {
#if defined(MQ_PIECE)
	float m = INSTANCE_CUSTOM.x;
	vMqC = vec4(INSTANCE_CUSTOM.yzw, 1.0);
#else
	float m = floor(COLOR.a * 255.0 + 0.5);
	vMqC = vec4(0.0, step(63.5, m), 0.0, 0.0);
	m -= 64.0 * vMqC.y;
	vMqC.w = step(31.5, m);
	m -= 32.0 * vMqC.w;
#endif
	int i = clamp(int(m + 0.5), 0, 17);
	vMqA = mqA[i];
	vMqB = mqB[i];
	vMqUv = UV;
	vMqP = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vMqN = normalize(mat3(MODEL_MATRIX) * NORMAL);
	v_teinte = mat_deplier(COLOR.rgb);
	v_reflet = vMqB.x;
	v_lustre = 0.0;
}

void fragment() {
	vec3 delta;
	float rude, creux, poli;
	ALBEDO = clamp(mqMatiere(v_teinte, delta, rude, creux, poli), 0.0, 1.0);
#ifdef MQ_UV
	if (abs(vMqB.w-2.) < .1) {
		// La carte de base contient déjà un grand damier en relief.
		// Laisser le jonc donner le fil et garder la patine à faible dose.
		ALBEDO = jonc(UV,length(fwidth(UV)))*(.82+.16*ALBEDO.g);
		delta *= .12;
	}
	if (abs(vMqB.w-4.) < .1 && abs(vMqB.z-12.) < .1) {
		ALBEDO = texture(kilim,vec3(UV*1.25,0.)).rgb * v_teinte;
		delta *= .18;
	}
#endif
	ROUGHNESS = clamp(rude, 0.07, 1.0);
	METALLIC = vMqB.y;
	SPECULAR = 0.5 * sqrt(vMqB.x);
	NORMAL = normalize(NORMAL + mat3(VIEW_MATRIX) * delta);
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, ROUGHNESS)
#ifndef AM_ANCIEN
	if (nef_adaptation > 0.0 && abs(vMqP.x - nef_portes.x) <= 0.5 * nef_taille.x &&
			vMqP.z >= nef_portes.y && vMqP.z <= nef_portes.y + nef_taille.z) {
		rb_diffus = mix(rb_diffus, nef_retour(vMqP, mat3(INV_VIEW_MATRIX) * NORMAL), nef_adaptation);
	}
#endif
}
