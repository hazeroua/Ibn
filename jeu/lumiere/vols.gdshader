shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, fog_disabled;

global uniform vec4 am_vent;
global uniform float am_moment;
global uniform vec3 am_horizon;
global uniform vec3 ciel_milieu;
global uniform vec3 ciel_soleil;
uniform int nombre = 16;
varying flat vec3 teinte;

void vertex() {
	float t = am_vent.z;
	float i = float(INSTANCE_ID % nombre);
	bool vif = INSTANCE_ID >= nombre;
	float graine = fract(i * 0.618034 + 0.134);
	float vol = floor(i / 7.0);
	float rang = mod(i, 7.0);
	float phase = graine * TAU;
	float vie = smoothstep(5.2, 5.85, am_moment) * (1.0 - smoothstep(18.86, 19.8, am_moment));
	vec3 centre;
	float cap, roulis, taille, bat;
	if (vif) {
		// Martinets en chasse, deux courants opposés, avec des piqués
		// individuels. L'angle de roulis suit la courbe du virage.
		vie *= smoothstep(16.65 + 0.68*graine, 18.06, am_moment);
		float sens = mod(i, 2.0)*2.0 - 1.0;
		float a = sens*t*(0.23 + 0.085*graine) + phase;
		float b = t*0.49 + i*2.7;
		float r = 43.0 + 24.0*graine;
		centre = vec3(r*sin(a) + 10.0*sin(b), 17.0 + 6.5*sin(b*1.3) + 5.0*graine, r*cos(a));
		cap = a - sens*1.57;
		roulis = sens*(0.47 + 0.58*sin(b));
		taille = 0.27;
		bat = 0.66 * sin(t*(39.0 + 6.0*graine) + phase) * smoothstep(-0.3, 0.38, sin(b*3.0));
	} else {
		// Le vol en chevron s'étire, plane puis reprend de l'altitude.
		float aile = mod(rang, 2.0)*2.0 - 1.0;
		float a = t*(0.048 + vol*0.012) + vol*2.43 + 0.84 - rang*0.023;
		float r = 216.0 - 36.0*vol + aile*rang*4.2 + 3.0*sin(phase + t*0.28);
		centre = vec3(r*sin(a), 51.0 + 12.0*sin(a*1.9) + 7.0*sin(phase+t*0.27), r*cos(a));
		cap = a - 1.57;
		roulis = 0.24 + 0.23*sin(a*2.0 + phase);
		taille = 0.79;
		bat = 0.53*sin(t*(12.4 + 0.92*graine) + phase) * smoothstep(0.1, 0.69, sin(phase+t*0.69));
	}
	vec3 p = VERTEX;
	float pli = abs(p.x);
	p.z += (vif ? 0.24 : -0.12)*pli*pli;
	p.y += pli*(0.12 + bat) - 0.24*pli*pli;
	p.x *= 1.0 - 0.37*bat*bat;
	p.xy = mat2(vec2(cos(roulis), sin(roulis)), vec2(-sin(roulis), cos(roulis))) * p.xy;
	p.xz = mat2(vec2(cos(cap), -sin(cap)), vec2(sin(cap), cos(cap))) * p.xz;
	float dos = max(0.0, dot(normalize(centre), ciel_soleil));
	teinte = mix(ciel_milieu*0.042, am_horizon*0.36, vif ? 0.08 : 0.42 + 0.46*dos);
	POSITION = PROJECTION_MATRIX * vec4(mat3(VIEW_MATRIX) * (centre + p*taille*vie), 1.0);
}

void fragment() {
	ALBEDO = teinte;
}
