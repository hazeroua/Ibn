shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform sampler2D fibres_damas : source_color, repeat_enable, filter_linear_mipmap;
uniform float soie_damas;
varying float pan_damas;

// Les surfaces de laine regroupent aussi le toit et les coussins.
// Réserver le brocart aux lés verticaux autour du dais.
void vertex() {
	COLOR.rgb = pow(COLOR.rgb,vec3(2.2));
	pan_damas = smoothstep(0.52,0.89,VERTEX.y)*(1.0-smoothstep(0.3,0.75,abs(NORMAL.y)));
}

void fragment() {
	vec3 fils_damas = texture(fibres_damas,UV*1.35).rgb;
	float usure_damas = texture(fibres_damas,UV*0.36).r;
	vec2 metier_damas = UV*mix(vec2(5.5,4.7),vec2(4.1,3.9),soie_damas)+0.086*fils_damas.rg;
	// Rosaces à huit branches, en quinconce, noyées dans le même bain.
	vec2 maille_damas = abs(fract(metier_damas)-0.5);
	vec2 coin_damas = abs(fract(metier_damas+0.5)-0.5);
	float droit_damas = max(maille_damas.x,maille_damas.y);
	float biais_damas = dot(maille_damas,vec2(0.7071));
	float etoile_damas = min(droit_damas,biais_damas);
	float bord_damas = min(abs(etoile_damas-0.234),abs(etoile_damas-0.133));
	bord_damas = min(bord_damas,abs(coin_damas.x+coin_damas.y-0.17));
	float perte_damas = fwidth(metier_damas.y)+fwidth(metier_damas.x);
	float dessin_damas = (1.0-smoothstep(0.004,0.026+0.3*perte_damas,bord_damas))
		*(1.0-smoothstep(0.07,0.23,perte_damas))*pan_damas;
	vec3 teinte_damas = COLOR.rgb;
	// L'or des anciennes bandes est assourdi là où la laine affleure.
	float or_damas = smoothstep(0.13,0.36,teinte_damas.g);
	teinte_damas *= 1.0-pan_damas*(0.15+0.46*or_damas);
	teinte_damas += vec3(0.062,0.034,0.012)*dessin_damas*(0.14+usure_damas);
	ALBEDO = teinte_damas*(0.52+1.12*fils_damas+0.5*usure_damas);
	if (dot(NORMAL,VIEW)<0.0) NORMAL = -NORMAL;
	ROUGHNESS = 0.91-0.31*soie_damas-0.12*dessin_damas+0.055*usure_damas;
	SPECULAR = 0.105+0.08*soie_damas+0.07*dessin_damas;
}
