shader_type spatial;
#define AM_CREUX
render_mode skip_vertex_transform, cull_disabled, diffuse_burley, specular_schlick_ggx;
#define AM_NATIF
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://terre/poussiere.gdshaderinc"

uniform sampler2D pennon : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D ecorce : filter_linear_mipmap, repeat_enable;
uniform sampler2D regimes : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D silhouettes : source_color, filter_linear_mipmap, repeat_disable;
#include "res://terre/semis.gdshaderinc"
uniform vec3 oeil;
uniform vec4 cible;
uniform vec4 portee = vec4(-2.0,-1.0,1000.0,1010.0);
uniform float vent = 0.5;
varying flat vec2 fondu;
varying flat vec3 espece;
varying flat vec2 case_vue;
varying float jour;
varying vec3 verticale;

void vertex() {
	vec3 pied = MODEL_MATRIX[3].xyz;
	float distance_sol = distance(pied.xz,oeil.xz);
	fondu = semis_fondus(portee,vec3(MODEL_MATRIX[0].y,MODEL_MATRIX[1].y,MODEL_MATRIX[2].y),pied,distance_sol);
	float code = floor(COLOR.r*255.0+0.5);
	float nuance = fract(dot(pied.xz,vec2(0.319,0.783)));
	espece = vec3(code,nuance,COLOR.a);
	jour = COLOR.b;
	vec3 local = VERTEX;
	vec3 axe_y = normalize(MODEL_MATRIX[1].xyz);
	verticale = mat3(VIEW_MATRIX)*axe_y;
	vec3 normale = MODEL_NORMAL_MATRIX*NORMAL;
	case_vue = vec2(0.0);
	if (code==3.0) {
		// Choisir l'azimut dans le repère du tronc, inclinaison comprise.
		vec3 vers = oeil-pied;
		vec2 regard = vec2(dot(vers,MODEL_MATRIX[0].xyz),dot(vers,MODEL_MATRIX[2].xyz));
		regard = length(regard)>0.001 ? normalize(regard) : vec2(0.0,1.0);
		float rang = mod(floor(atan(regard.x,regard.y)*1.273239545+0.5),8.0);
		case_vue = vec2(mod(rang,4.0),floor(rang*0.25)+2.0*COLOR.a);
		local.xz = vec2(regard.y,-regard.x)*VERTEX.x;
		normale = axe_y;
	}
	vec3 p = (MODEL_MATRIX*vec4(local,1.0)).xyz;
	if (COLOR.g>0.0) {
		float onde = dot(pied.xz,vec2(0.8,0.6))*0.055-TIME*1.1;
		float brin = COLOR.a*38.0;
		float souffle = (0.42+0.41*sin(onde)+0.19*sin(onde*2.7+brin)+0.13*sin(TIME*4.2+brin))*vent*COLOR.g;
		p += vec3(0.8,-0.23,0.6)*souffle;
	}
	VERTEX = (VIEW_MATRIX*vec4(p,1.0)).xyz;
	NORMAL = normalize(mat3(VIEW_MATRIX)*normale);
	if (fondu.x<=0.0 || fondu.y>=1.0) {
		VERTEX = vec3(0.0);
	}
}

void fragment() {
	float t = fract(52.9829189*fract(dot(floor(FRAGCOORD.xy),vec2(0.06711056,0.00583715))));
	if (t>=fondu.x || t<fondu.y) {
		discard;
	}
	vec3 teinte;
	float feuille = step(0.5,espece.x);
	if (espece.x==0.0) {
		vec4 bois = texture(ecorce,UV);
		vec3 tangent = normalize(cross(NORMAL,verticale));
		NORMAL = normalize(NORMAL+1.6*((bois.r-0.5)*tangent+(bois.g-0.5)*verticale));
		teinte = vec3(0.99,0.59,0.335)*pow(max(bois.a,0.001),2.1);
	} else if (espece.x==3.0) {
		// Limiter l'empreinte pour ne jamais mélanger deux arbres voisins.
		vec2 largeur = fwidth(UV)*128.0;
		float cran = clamp(log2(max(1.0,max(largeur.x,largeur.y))),0.0,3.0);
		float marge = exp2(ceil(cran))/256.0;
		vec2 cadrage = clamp(UV,vec2(marge),vec2(1.0-marge));
		vec4 vue = textureLod(silhouettes,(case_vue+cadrage)*0.25,cran);
		if (vue.a<0.32-0.043*cran) {
			discard;
		}
		teinte = vue.rgb;
	} else if (espece.x==4.0) {
		vec4 fruits = texture(regimes,UV);
		if (fruits.a<0.44) {
			discard;
		}
		teinte = fruits.rgb;
	} else {
		vec4 palme = texture(pennon,UV);
		if (palme.a<0.38) {
			discard;
		}
		if (cible.w>0.5 && -VERTEX.z<16.0) {
			vec3 axe = cible.xyz-oeil;
			float longueur = length(axe);
			vec3 rayon = mat3(INV_VIEW_MATRIX)*VERTEX;
			vec3 direction = axe/max(longueur,0.001);
			float avance = dot(rayon,direction);
			float ecart = length(rayon-direction*avance);
			float voile = 1.0-smoothstep(0.55,1.35,ecart-0.14*avance);
			if (avance>0.0 && avance<longueur && t<0.94*voile) {
				discard;
			}
		}
		teinte = palme.rgb*mix(vec3(0.61,0.89,1.31),vec3(1.08,1.14,0.95),espece.z);
		if (espece.x==2.0) {
			teinte = palme.g*vec3(1.31,0.64,0.21);
		}
	}
	vec3 variation = mix(vec3(0.81,0.94,1.09),vec3(1.12,1.03,0.87),espece.y);
	ALBEDO = teinte*variation*(0.49+0.51*jour);
	AO = 0.35+0.65*jour;
	AO_LIGHT_AFFECT = 0.35;
	ROUGHNESS = mix(0.91,0.69,feuille);
	SPECULAR = 0.22;
	BACKLIGHT = ALBEDO*vec3(0.47,0.54,0.31)*feuille;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	AM_CONTACT(0.49 + 0.51 * jour, AO)
	vec3 dir = mat3(INV_VIEW_MATRIX)*(-VIEW);
	float d = length(VERTEX);
	FOG = poussiere_doree(FOG,dir,d,oeil.xz+dir.xz*d);
}
