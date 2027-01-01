// Quatre hauteurs indépendantes par texel, en mètres, par rangées de deux.
// Les gouttes s'arrêtent sur la surface. Les matières filtrent l'exposition
// après les comparaisons, pour que la hauteur ne change pas la largeur du bord.
uniform sampler2D av_toits : filter_nearest, repeat_disable;
uniform vec4 av_lieu;

vec2 av_coord(vec2 av_point) {
	return (av_point-av_lieu.xy)*av_lieu.zw+.5;
}

float av_plafond(vec2 av_position) {
	vec2 av_case = av_coord(av_position)*vec2(textureSize(av_toits,0));
	ivec2 av_sous_case = ivec2(fract(av_case)*2.);
	vec4 av_hauteurs = texelFetch(av_toits,ivec2(av_case),0);
	return av_hauteurs[av_sous_case.x+2*av_sous_case.y];
}

float av_part(ivec2 av_indice, float av_altitude) {
	vec4 av_ecart = texelFetch(av_toits,av_indice,0)-av_altitude;
	return 1.-dot(smoothstep(vec4(.14),vec4(.42),av_ecart),vec4(.25));
}

float av_exposition(vec3 av_surface) {
	vec2 av_xy = av_coord(av_surface.xz)*vec2(textureSize(av_toits,0))-.5;
	ivec2 av_coin = ivec2(floor(av_xy));
	vec2 av_poids = fract(av_xy);
	float av_nord = mix(av_part(av_coin,av_surface.y),
		av_part(av_coin+ivec2(1,0),av_surface.y),av_poids.x);
	float av_sud = mix(av_part(av_coin+ivec2(0,1),av_surface.y),
		av_part(av_coin+ivec2(1,1),av_surface.y),av_poids.x);
	return mix(av_nord,av_sud,av_poids.y);
}
