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
	// Les bords de chaque bouquet et les racines se perdent dans la peau.
	// Le niveau plus fin conserve les fibres dans les petits sourcils.
	float sourcil_fil = 1.0-COLOR.a;
	vec2 fil = texture(fibres,UV,-0.95-0.42*sourcil_fil).rg;
	float bord_fil = abs(fract(8.0*UV.x)*2.0-1.0);
	float racine_fil = smoothstep(0.035,0.31,UV.y);
	float bout_fil = smoothstep(0.52,0.89,UV.y);
	float bordure_fil = smoothstep(0.39-0.18*sourcil_fil,0.96-0.21*sourcil_fil,bord_fil);
	ALPHA = fil.r*(0.51+0.49*racine_fil)*(1.0-0.48*bout_fil)*(1.0-0.75*bordure_fil)*(1.0-0.13*sourcil_fil);
	ALPHA_SCISSOR_THRESHOLD = 0.44;
	ALBEDO = COLOR.rgb*(0.36+0.86*fil.g)*(0.76+0.24*racine_fil);
	ROUGHNESS = 0.84;
	SPECULAR = 0.13;
	if (dot(NORMAL,VIEW)<0.0) NORMAL = -NORMAL;
#endif
}
