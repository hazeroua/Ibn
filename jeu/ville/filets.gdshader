shader_type spatial;
render_mode cull_disabled, unshaded;
#include "res://ambiance/ambiance.gdshaderinc"
uniform vec3 coupe; // rayon, lèvre, niveau du bassin
varying float phase_jet;
varying float presence_jet;
varying vec3 lumiere_jet;

void vertex() {
	float t = UV.y;
	vec3 centre = MODEL_MATRIX[3].xyz;
	float distance_jet = distance(CAMERA_POSITION_WORLD,centre);
	presence_jet = 1.0-smoothstep(20.0,32.0,distance_jet);
	float phase = INSTANCE_CUSTOM.z;
	float temps = am_vent.z;
	phase_jet = phase;
	vec2 axe = INSTANCE_CUSTOM.xy;
	float chute = coupe.y-coupe.z;
	float depart = coupe.x*0.88;
	float portee = coupe.x*(1.46+0.12*sin(phase));
	float rayon = mix(depart,portee,t);
	float hauteur = coupe.y-0.039+0.37*chute*t-(1.37*chute-0.039)*t*t;
	vec3 arc = vec3(axe.x*rayon,hauteur,axe.y*rayon);
	vec3 tangent = vec3(axe.x*(portee-depart),chute*(0.37-2.74*t)+0.078*t,axe.y*(portee-depart));
	vec3 regard = normalize(CAMERA_POSITION_WORLD-centre-arc);
	vec3 travers = normalize(cross(tangent,regard));
	float onde = sin(temps*13.0+phase-t*17.0);
	float epaisseur = mix(0.015,0.005,t)*(0.91+0.17*cos(phase)+0.13*onde)*sqrt(coupe.x);
	arc += travers*(UV.x*epaisseur*presence_jet+0.013*t*(1.0-t)*onde);
	VERTEX = arc;
	vec3 irr, rad;
	float ciel;
	am_eclairer(centre+arc,vec3(0,1,0),regard,0.2,irr,rad,ciel);
	lumiere_jet = irr*vec3(0.72,0.88,0.92)+am_ciel*0.13+rad*0.28;
}

void fragment() {
	float detail = 1.0-smoothstep(11.0,15.0,-VERTEX.z);
	float bord = abs(UV.x);
	float perle = 1.0;
	float eclat = 0.0;
	if (detail>0.0) {
		float q = UV.y*13.0-am_vent.z*6.8+phase_jet;
		float vague = sin(q*TAU)+0.34*sin(q*9.7+phase_jet);
		float rupture = smoothstep(0.64,0.79,UV.y)*(1.0-smoothstep(0.973,1.0,UV.y));
		perle = mix(1.0,smoothstep(-0.49,-0.14,vague-bord*bord),rupture*detail);
		eclat = pow(max(0.0,cos(q*4.3+UV.x*2.7)),12.0)*detail;
	}
	float liseret = smoothstep(0.33,0.81,bord);
	float profil = 1.0-smoothstep(0.76,1.0,bord);
	ALBEDO = lumiere_jet*(0.62+1.23*liseret+1.85*eclat);
	ALPHA = profil*perle*presence_jet*(0.17+0.46*liseret+0.32*eclat+0.11*UV.y);
}
