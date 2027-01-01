shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://principal/projection.gdshaderinc"
// Silhouette réelle à une fraction des triangles, une seule lecture de couleur.
uniform sampler2DArray photos_objets : source_color, filter_linear_mipmap, repeat_enable;
varying flat float couverture;
varying flat float planche_objet;
varying vec3 ton_objet;

void vertex() {
	float ecart_objet = distance(CUSTOM0.xyz,MAIN_CAM_INV_VIEW_MATRIX[3].xyz);
	float relais_objet = (min(23.,max(9.,CUSTOM0.w*29.))+UV2.y)*vue_projection.z;
	float bord_objet = max(.01,vue_portee(CUSTOM0.w)+UV2.y);
	couverture = smoothstep(.83*relais_objet,.93*relais_objet,ecart_objet)
		*(1.-smoothstep(bord_objet,bord_objet*vue_projection.y,ecart_objet));
	if (UV2.x<-.5) {
		bool ouvrage_lot = UV2.x < -1.5;
		if (ouvrage_lot) ecart_objet = distance(CUSTOM0.xyz-vec3(0.,UV2.y,0.),MAIN_CAM_INV_VIEW_MATRIX[3].xyz);
		float transition_lot = min(18.,CUSTOM0.w*30.)*vue_detail(CUSTOM0.xz);
		couverture = smoothstep(.80*transition_lot,max(.0001,transition_lot),ecart_objet)*(ouvrage_lot ? 1. : vue_presence(CUSTOM0.w,ecart_objet));
	}
	if (couverture<=0.) VERTEX = vec3(0.);
	planche_objet = UV2.x;
	ton_objet = COLOR.rgb*COLOR.rgb*3.;
}

void fragment() {
	float trame_objet = fract(52.9829189*fract(dot(floor(FRAGCOORD.xy),vec2(.06711056,.00583715))));
	if (trame_objet>=couverture) discard;
	ALBEDO = ton_objet;
	if (planche_objet>.5) ALBEDO *= texture(photos_objets,vec3(UV,planche_objet-1.)).rgb;
	ROUGHNESS = .91;
	AM_LUMIERE(NORMAL,ROUGHNESS)
}
