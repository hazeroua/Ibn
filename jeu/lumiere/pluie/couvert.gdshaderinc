// La grille fine contient la hauteur du premier toit. Au dehors la
// seconde grille écarte les mailles des maisons et campements.
uniform sampler2D av_toits : filter_nearest, repeat_disable;
uniform sampler2D av_pays : filter_nearest, repeat_disable;
uniform vec4 av_lieu;
uniform vec2 av_echelle;

vec2 av_coord(vec2 av_point) {
	return (av_point-av_lieu.xy)*av_lieu.zw+.5;
}

float av_plafond(vec2 av_position) {
	vec2 av_case = av_coord(av_position);
	if (min(av_case.x,av_case.y)>0. && max(av_case.x,av_case.y)<1.) {
		float av_valeur = textureLod(av_toits,av_case,0.).r;
		return av_valeur>0. ? av_valeur*31.875+av_echelle.x : -1000.;
	}
	return textureLod(av_pays,av_position*av_echelle.y+.5,0.).r>.5 ? 1000. : -1000.;
}
