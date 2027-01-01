shader_type spatial;
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/matieres.gdshaderinc"
varying vec3 roche_monde;
varying vec3 roche_ton;
varying vec3 roche_face;

void vertex() {
	roche_monde = (MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	roche_face = NORMAL;
	roche_ton = COLOR.rgb*(COLOR.rgb*(.305306*COLOR.rgb+.682171)+.012523);
	v_reflet = .45;
	v_lustre = 0.;
}

void fragment() {
	vec3 ca_perturbation, ca_irr, ca_rad;
	vec3 ca_n = normalize(roche_face);
	vec3 ca_teinte = roche_ton;
	float ca_ciel;
	if (-VERTEX.z<19.) {
		vec4 ca_couleur, ca_relief;
		float ca_occlusion;
		mat_lire(roche_monde,ca_n,MAT_A[22],MAT_C[22],-VERTEX.z,ca_couleur,ca_relief,ca_perturbation,ca_occlusion);
		float ca_fin = 1.-smoothstep(10.,19.,-VERTEX.z);
		vec3 ca_scan = mat_teindre(roche_ton,ca_couleur,MAT_A[22],ca_occlusion);
		ca_teinte = mix(ca_teinte,ca_scan*clamp(ca_relief.a*2.,.73,1.27),ca_fin);
		ca_n = normalize(ca_n + ca_perturbation*ca_fin*MAT_A[22].z);
	}
	am_eclairer(roche_monde,ca_n,normalize(CAMERA_POSITION_WORLD-roche_monde),.81,ca_irr,ca_rad,ca_ciel);
	position_nuage = roche_monde.xz;
	NORMAL = mat3(VIEW_MATRIX)*ca_n;
	ALBEDO = ca_teinte;
	ROUGHNESS = .81;
	SPECULAR = .25;
	IRRADIANCE = vec4(ca_irr,1.);
	RADIANCE = vec4(ca_rad,1.);
	FOG = am_voiler(roche_monde,CAMERA_POSITION_WORLD);
}
