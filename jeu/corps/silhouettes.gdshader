shader_type spatial;
render_mode cull_disabled;
#define AM_HABITE
#include "res://ambiance/surface.gdshaderinc"

// À trente mètres, le pas se lit dans le balancement du bas de la robe.
varying flat float retrait;
void vertex() {
	retrait = INSTANCE_CUSTOM.z;
	float carrure_lot = smoothstep(0.06,0.19,abs(VERTEX.x)) * smoothstep(0.67,1.24,VERTEX.y);
	VERTEX.x += sign(VERTEX.x)*INSTANCE_CUSTOM.w*carrure_lot*(1.0-smoothstep(1.42,1.52,VERTEX.y));
	float pas = sin(INSTANCE_CUSTOM.x*6.28)*INSTANCE_CUSTOM.y;
	VERTEX.z += 0.21*pas*sign(VERTEX.x)*(1.0-smoothstep(0.0,0.93,VERTEX.y));
	VERTEX.y += 0.018*pas*pas;
	v_reflet = 0.14;
	v_lustre = 0.0;
}
void fragment() {
	if (fract(dot(floor(FRAGCOORD.xy),vec2(0.75487766,0.56984029)))<retrait) discard;
	ALBEDO = COLOR.rgb;
	ROUGHNESS = 0.84;
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	if (round(UV.x) == 5.0 || round(UV.x) == 6.0) ALBEDO = am_tissu(ALBEDO);
	AM_LUMIERE(NORMAL, ROUGHNESS)
}
