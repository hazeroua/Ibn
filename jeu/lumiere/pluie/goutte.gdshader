shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, fog_disabled, depth_draw_never;
#include "res://lumiere/pluie/couvert.gdshaderinc"

global uniform vec3 am_ciel;
global uniform vec3 am_horizon;
varying float transparence;
varying vec3 monde_pluie;

void vertex() {
	vec3 milieu = MODEL_MATRIX[3].xyz;
	bool bord = INSTANCE_CUSTOM.z>.5;
	vec3 axe = bord?vec3(0.,-1.,0.):normalize(vec3(1.32,-9.*(.85+.3*INSTANCE_CUSTOM.w),.99));
	vec3 delta = milieu-CAMERA_POSITION_WORLD;
	float d = length(delta);
	vec3 lateral = normalize(cross(axe,delta));
	float longueur = bord?.043+.08*INSTANCE_CUSTOM.w:.126+.187*INSTANCE_CUSTOM.w;
	float largeur = (bord?.0045:.0014)+.00132*d;
	vec3 p = milieu+axe*VERTEX.y*longueur+lateral*VERTEX.x*largeur;
	monde_pluie = p;
	transparence = COLOR.a*(bord?.57:.16+.25*INSTANCE_CUSTOM.w)*smoothstep(.65,1.9,d)*(1.-smoothstep(6.2,8.,d));
	POSITION = PROJECTION_MATRIX*VIEW_MATRIX*vec4(p,1.);
	if (transparence<.001) {
		POSITION = vec4(2.,2.,2.,1.);
	}
}

void fragment() {
	if (monde_pluie.y<av_plafond(monde_pluie.xz)+.12) {
		discard;
	}
	vec2 u = UV*2.-1.;
	ALBEDO = am_ciel*.88+am_horizon*.92;
	ALPHA = transparence*(1.-u.x*u.x)*(1.-smoothstep(.2,1.,abs(u.y)));
}
