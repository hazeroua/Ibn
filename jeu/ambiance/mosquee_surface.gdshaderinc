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
	if (abs(vMqB.w-2.) < .1) ALBEDO = jonc(UV,length(fwidth(UV)))*(.67+ALBEDO.g);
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
}
