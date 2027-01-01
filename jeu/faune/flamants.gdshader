shader_type spatial;
render_mode cull_disabled, specular_disabled;
uniform float heure_lac;
uniform float presence_lac = 1.;
varying flat float ton_rose;

vec2 tourner_cou(vec2 v, float a) {
	return vec2(cos(a)*v.x+sin(a)*v.y,cos(a)*v.y-sin(a)*v.x);
}

void vertex() {
	float t = heure_lac;
	float phase = INSTANCE_CUSTOM.r*TAU;
	ton_rose = INSTANCE_CUSTOM.b;
	float s = UV.x;
	if (s>=0.) {
		// Répartir la flexion sur le cou. L'intégrale des directions
		// maintient la longueur et garde le bec au niveau du plan d'eau.
		float peche = smoothstep(.12,.81,sin(t*.39+phase-.68));
		float repos = sin(.87*t+phase*2.)*.068+.045*sin(t*1.6+phase);
		float angle = mix(repos,2.21*min(1.,s*1.35),peche);
		vec2 base = vec2(.905,-.13);
		vec2 cible = base;
		vec2 debout = base;
		for (int k=0;k<6;k++) {
			float u = (float(k)+.5)*s/6.;
			float initial = 1.16-1.49*smoothstep(.03,.46,u)+.96*smoothstep(.73,1.,u)+repos;
			debout += vec2(cos(initial),-sin(initial))*(s*.707/6.);
			float a = mix(initial,1.24+1.79*smoothstep(0.,.61,u),peche);
			cible += vec2(cos(a),-sin(a))*(s*.707/6.);
		}
		cible.x += (INSTANCE_CUSTOM.g-.28-.044)*s*peche;
		vec2 milieu = cible+(base+tourner_cou(UV2-base,repos)-debout)*(1.-peche);
		VERTEX.yz = milieu+tourner_cou(VERTEX.yz-UV2,angle);
		NORMAL.yz = tourner_cou(NORMAL.yz,angle);
		VERTEX.x += .048*s*s*sin(t*.71+phase);
	}
	VERTEX *= presence_lac;
}

void fragment() {
	ALBEDO = COLOR.rgb*vec3(1.,ton_rose,ton_rose);
	if (dot(NORMAL,VIEW)<0.) NORMAL = -NORMAL;
	EMISSION = ALBEDO*.078;
	ROUGHNESS = .91;
}
