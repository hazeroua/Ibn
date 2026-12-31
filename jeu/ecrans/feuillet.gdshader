shader_type canvas_item;
render_mode unshaded;

uniform float tour : hint_range(0.0, 1.0);
uniform float largeur;
uniform bool marge;
varying float ombre;
varying vec2 page;

// Feuillet découpé en bandes, courbé autour du dos. Le coin libre prend du retard.
void vertex() {
	float u = UV.x;
	float v = UV.y;
	float pli = sin(tour*PI);
	float angle = tour*PI + (0.32 - u*0.48 - v*0.14)*pli;
	float hauteur = sin(angle)*u;
	float perspective = 1.0 + 0.13*hauteur;
	VERTEX.x = largeur*u*cos(angle)*perspective;
	VERTEX.y = 540.0 + (v-0.5)*1080.0*perspective - hauteur*33.0;
	ombre = 0.93 - 0.26*hauteur + 0.13*sin(3.0*angle+u*5.0)*pli - 0.32*pow(1.0-u, 6.0);
	page = vec2(0.501+0.498*u, v);
	if (angle > PI*0.5 && !marge) {
		page.x = 0.499 - u*0.498;
	}
}
void fragment() {
	COLOR = texture(TEXTURE, page);
	COLOR.rgb *= ombre;
	if (marge) {
		COLOR.a *= 1.0 - smoothstep(0.53, 0.98, tour);
	}
}
