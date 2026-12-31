shader_type canvas_item;
render_mode unshaded;

// Grain et plis de la feuille restent immobiles quand la peinture se déplace.
uniform sampler2D papier : source_color, filter_linear_mipmap, repeat_disable;
uniform vec2 origine;
uniform float echelle = 1.;
uniform bool ville;
varying vec2 page;

void vertex() {
	page = ((MODEL_MATRIX * vec4(VERTEX,0.,1.)).xy-origine)/echelle;
}

void fragment() {
	vec2 q = page / vec2(1920.,1080.);
	vec2 fibre = abs(fract(q*vec2(1.48,0.66)+0.13)*2.-1.);
	vec3 grain = texture(papier,vec2(0.59,0.08)+fibre*vec2(0.32,0.84)).rgb;
	float x = fract(q.x*4.+0.46)-0.5;
	float y = q.y-0.50;
	float plis = (0.055*sign(x)-0.044)*exp(-abs(x)*55.)
		+(0.034*sign(y)-0.024)*exp(-abs(y)*95.);
	vec2 bord = abs(q-vec2(0.39,0.5))*vec2(2.6,2.);
	float patine = 1.-0.16*pow(max(bord.x,bord.y),5.);
	COLOR.rgb *= (grain/vec3(0.965,0.88,0.735)+plis)*patine;
	vec2 bordure = abs(UV*2.-1.);
	COLOR.a *= 1.-smoothstep(ville ? 0.81 : 0.91,1.,max(bordure.x,bordure.y));
}
