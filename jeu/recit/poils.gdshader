shader_type spatial;
#ifdef MESURE_POILS
render_mode unshaded, cull_disabled, fog_disabled;
uniform sampler2D attendu_damas : filter_nearest, repeat_disable;
varying float ecart_damas;
#else
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#endif
#include "res://recit/traits.gdshaderinc"

uniform sampler2D fibres : repeat_disable, filter_linear_mipmap_anisotropic;

void vertex() {
	VERTEX += mouvement_damas(CUSTOM1,CUSTOM2,CUSTOM3,vec3(0.0));
#ifdef MESURE_POILS
	ivec2 grille_damas = textureSize(attendu_damas,0);
	ivec2 pixel_damas = ivec2(VERTEX_ID%grille_damas.x,VERTEX_ID/grille_damas.x);
	vec3 monde_damas = (MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;
	ecart_damas = distance(monde_damas,texelFetch(attendu_damas,pixel_damas,0).xyz);
	POSITION = vec4((vec2(pixel_damas)+0.5)*2.0/vec2(grille_damas)-1.0,0.5,1.0);
	POINT_SIZE = 1.0;
#endif
}

void fragment() {
#ifdef MESURE_POILS
	ALBEDO = ecart_damas<0.00012 ? vec3(0.,1.,0.) : vec3(1.,0.,0.);
#else
	vec2 fil = texture(fibres,UV).rg;
	ALPHA = fil.r;
	ALPHA_SCISSOR_THRESHOLD = 0.34;
	ALBEDO = COLOR.rgb*(0.46+fil.g);
	ROUGHNESS = 0.81;
	SPECULAR = 0.18;
	if (dot(NORMAL,VIEW)<0.0) NORMAL = -NORMAL;
#endif
}
