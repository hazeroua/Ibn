#include "res://principal/projection.gdshaderinc"
uniform vec3 semis_dimensions = vec3(0.);

// Les deux voisins emploient exactement la même erreur projetée au raccord.
// La priorité du chemin ne modifie jamais la disparition de la silhouette.
vec2 semis_fondus(vec4 semis_plages, vec3 semis_axes, vec3 semis_pied, float semis_d) {
	if (semis_dimensions.y<=0.) {
		return vec2(smoothstep(semis_plages.x,semis_plages.y,semis_d),
			smoothstep(semis_plages.z,semis_plages.w,semis_d));
	}
	float semis_h = dot(abs(semis_axes),semis_dimensions);
	if (semis_plages.z>0.) {
		float semis_ombre = min(semis_plages.y*min(1.,vue_projection.z),semis_h*64.);
		return vec2(1.,smoothstep(.72*semis_ombre,semis_ombre,semis_d));
	}
	float semis_precision = vue_detail(semis_pied.xz);
	vec2 semis_seuils = min(vec2(92.*vue_projection.z),vec2(semis_h*940.*semis_precision)/max(vec2(1.),semis_plages.xy));
	vec2 semis_trame = smoothstep(.76*semis_seuils,semis_seuils,vec2(semis_d));
	if (semis_plages.x==0.) semis_trame.x = 1.;
	if (semis_plages.y==0.) semis_trame.y = 1.-vue_presence(semis_h,semis_d);
	return semis_trame;
}
