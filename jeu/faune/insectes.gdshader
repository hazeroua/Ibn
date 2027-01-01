shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
global uniform vec4 am_vent;
global uniform vec3 am_ciel;
varying flat vec3 ton_insecte;

void vertex() {
	bool papillon = INSTANCE_CUSTOM.g>.5;
	float p = INSTANCE_CUSTOM.r*TAU;
	float t = am_vent.z*(papillon?.9:2.2);
	float am = papillon?.9:.55;
	vec3 vol = am*vec3(sin(t*1.1+p)+.6*sin(t*2.7+p*2.),
		.45*(sin(t*1.9+p*3.)+.4*sin(t*5.+p)),cos(t*1.3+p)+.6*cos(t*3.1+p*1.4));
	float d = distance(CAMERA_POSITION_WORLD,MODEL_MATRIX[3].xyz+vol);
	float taille = (papillon?.024:.011)*(1.-smoothstep(8.,12.,d));
	vec2 avant = normalize(vec2(1.1*cos(t*1.1+p)+1.62*cos(t*2.7+2.*p),
		-1.3*sin(t*1.3+p)-1.86*sin(t*3.1+p*1.4)));
	float bat = papillon?.35+sin(am_vent.z*13.+p):.5*sin(am_vent.z*91.+p);
	bool aile = VERTEX_ID<10;
	if (aile) {
		VERTEX.y += abs(VERTEX.x)*sin(bat);
		VERTEX.x *= cos(bat);
	}
	VERTEX.xz = vec2(-avant.y,avant.x)*VERTEX.x-avant*VERTEX.z;
	VERTEX = vol+VERTEX*taille;
	vec3 ton = papillon?mix(vec3(.69,.58,.27),vec3(.39,.12,.04),INSTANCE_CUSTOM.b):vec3(.23,.18,.12);
	ton_insecte = (aile?ton:vec3(.069,.038,.016))*(am_ciel*.33+vec3(.38));
}

void fragment() {
	ALBEDO = ton_insecte;
}
