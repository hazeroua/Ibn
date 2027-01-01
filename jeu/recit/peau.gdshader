shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://recit/traits.gdshaderinc"

uniform sampler2D patine : repeat_disable, filter_linear_mipmap_anisotropic;
varying vec3 repere_visage;

void vertex() {
	repere_visage = CUSTOM0.xyz;
	float fermer = mix(0.044*mimique.z-0.079*mimique.w,1.0,paupiere.w);
	VERTEX += mouvement_damas(CUSTOM1,CUSTOM2,CUSTOM3,vec3(UV2,CUSTOM0.w)*fermer);
}

void fragment() {
	vec3 mm = repere_visage*1000.0;
	vec2 atlas = (mm.xy-vec2(-88.0,1518.0))/vec2(176.0,204.0);
	vec3 grain = texture(patine,atlas).rgb;
	float poids = smoothstep(13.0,47.0,-mm.z)*smoothstep(1523.0,1543.0,mm.y);
	float joue = abs(mm.x);
	float poche = length(vec2((joue-31.0)*0.58,mm.y-1633.0));
	float orbite = 1.0-smoothstep(3.0,14.0,poche);
	float tache = (grain.b-0.5)*poids;
	float nuance = mix(1.0,grain.g/0.79,poids);
	ALBEDO = COLOR.rgb*nuance*(vec3(1.0)-vec3(0.12,0.20,0.17)*orbite*poids+vec3(0.056,-0.062,-0.13)*tache);
	// Ombre de contact sous les racines, sur la courbe des joues de peigner.gd.
	float arcade_barbe = 1551.0+31.0*smoothstep(12.0,45.0,joue)+27.0*smoothstep(50.0,69.0,joue);
	float duvet_barbe = (1.0-smoothstep(-7.0,8.0,mm.y-arcade_barbe))*poids;
	ALBEDO *= 1.0-duvet_barbe*(0.24+0.29*tache);
	// Pente du relief dans le plan tangent, en mètres comme la peau.
	vec3 axe_u = dFdx(VERTEX);
	vec3 axe_v = dFdy(VERTEX);
	float hauteur = (grain.r-0.5)*0.0021*poids;
	vec3 du = cross(axe_v,NORMAL);
	vec3 dv = cross(NORMAL,axe_u);
	float sens = dot(axe_u,du);
	vec3 pente = (dFdx(hauteur)*du+dFdy(hauteur)*dv)*sign(sens)/max(abs(sens),1e-12);
	pente *= min(1.0,0.39/max(length(pente),0.0001));
	NORMAL = normalize(NORMAL-pente);
	if (dot(NORMAL,VIEW)<0.0) NORMAL = -NORMAL;
	float levre = (1.0-smoothstep(17.0,25.0,joue))*(1.0-smoothstep(3.0,10.0,abs(mm.y-1574.0)));
	float nez = 1.0-smoothstep(5.0,25.0,length(vec2(joue,mm.y-1608.0)));
	ROUGHNESS = 0.79+0.09*tache-poids*(0.11*nez+0.15*levre);
	SPECULAR = 0.17;
}
