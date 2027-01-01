shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#define AM_HABITE
#define AM_CREUX
#include "res://ambiance/surface.gdshaderinc"
#include "res://corps/commun_corps.gdshaderinc"

uniform sampler2D relief_cousu : repeat_disable, filter_linear_mipmap_anisotropic;
uniform vec3 soie : source_color;
uniform sampler2DArray armures : repeat_enable, filter_linear_mipmap_anisotropic;
uniform float chaine = 0.0;
instance uniform vec4 bain_cousu = vec4(0.0);
instance uniform vec4 bain_dessus = vec4(0.0);
instance uniform float sans_souliers = 0.0;
instance uniform vec2 fondu_cousu = vec2(0.0);
varying flat float distance_couture;

void vertex() {
	// Patron principal et ses deux manches. Les peaux fusionnées, le
	// pantalon, le cuir et les dessus ont leurs propres plages dans l'atlas.
	if (bain_cousu.w > 0.0 && UV.x > 0.001 && UV.x < 0.56 &&
			(UV.y < 0.556 || (UV.x < 0.383 && UV.y < 0.824))) {
		float valeur_cousue = dot(COLOR.rgb, vec3(.2126,.7152,.0722))*bain_cousu.w;
		COLOR.rgb = mix(COLOR.rgb,bain_cousu.rgb*clamp(valeur_cousue,.42,1.42),.91);
	}
	if (bain_dessus.w > 0.0 && UV.y < .888 && ((UV.x > .561 && UV.y < .778)
			|| (UV.x > .387 && UV.y > .56 && UV.x < .56) || (UV.x > .561 && chaine != 1.0))) {
		float valeur_dessus = dot(COLOR.rgb, vec3(.2126,.7152,.0722))*bain_dessus.w;
		COLOR.rgb = mix(COLOR.rgb,bain_dessus.rgb*clamp(valeur_dessus,.4,1.46),.9);
	}
	if (sans_souliers > .5 && UV.x == 0.0 && VERTEX.y < .093) {
		COLOR.rgb = vec3(.332,.178,.091)*mix(.62,1.,smoothstep(.0,.045,VERTEX.y));
	}
	v_reflet = 0.13;
	v_lustre = 0.06;
	distance_couture = distance(MAIN_CAM_INV_VIEW_MATRIX[3].xyz, MODEL_MATRIX[3].xyz);
}

void fragment() {
	// Même seuil par pixel que le portrait quand un passant masque la caméra.
	float voile_cousu = IN_SHADOW_PASS ? fondu_cousu.y : fondu_cousu.x;
	if (voile_cousu > 0.0) {
		float seuil_cousu = fract(52.9829189 * fract(dot(floor(FRAGCOORD.xy),vec2(.06711056,.00583715))));
		if (seuil_cousu < voile_cousu) discard;
	}
	vec3 laine_couleur = COLOR.rgb;
	float laine_creux = COLOR.a;
	if (dot(NORMAL, VIEW) < 0.0) NORMAL = -NORMAL;
	if (distance_couture < 9.0 && UV.x > 0.001) {
		vec4 carte_cousue = texture(relief_cousu, UV);
		float dose_cousue = 1.0 - smoothstep(6.0,9.0,distance_couture);
		laine_creux = mix(laine_creux,carte_cousue.b,dose_cousue);
		laine_couleur = mix(laine_couleur,soie,carte_cousue.a*dose_cousue);
		vec2 pente_cousue = (carte_cousue.rg*2.0-1.0)*dose_cousue;
		NORMAL = normalize(NORMAL + TANGENT*pente_cousue.x + BINORMAL*pente_cousue.y);
		if (distance_couture < 4.5) {
			// La carte de fils est celle de la peau habillée, au droit-fil du patron.
			// Sur le corps de la robe, environ 30 mm par tuile. Atténuation à distance.
			float fil_cousu = 1.0 - smoothstep(2.2,4.5,distance_couture);
			float rang_cousu = UV.x > 0.561 ? (chaine == 2.0 ? 2.0 : 0.0) : chaine;
			vec2 toile_cousue = UV * vec2(70.0,76.0);
			// Les nappes de fibres interrompent le reflet au soleil.
			// Le grain plus large reste lisible sur une zone de laine rasante.
			vec4 laine_nappe = texture(armures,vec3(toile_cousue*0.246+vec2(.147,.526),rang_cousu));
			vec4 fils_cousus = texture(armures, vec3(toile_cousue,rang_cousu));
			float nuage_cousu = fils_cousus.a - 0.5;
			laine_couleur *= 1.0 + fil_cousu*(0.69*(fils_cousus.b-0.5)+0.36*nuage_cousu+0.32*(laine_nappe.a-0.5));
			vec2 armure_cousue = ((fils_cousus.rg-0.5)*1.48+(laine_nappe.rg-0.5)*.49)*fil_cousu;
			NORMAL = normalize(NORMAL + TANGENT*armure_cousue.x + BINORMAL*armure_cousue.y);
		}
	}
	ALBEDO = am_tissu(laine_couleur * mix(0.35,1.0,laine_creux));
	AO = laine_creux;
	AO_LIGHT_AFFECT = 0.28;
	ROUGHNESS = clamp(0.98 - chaine * 0.048 - 0.115 * (1.0 - laine_creux),0.72,0.96);
	SPECULAR = 0.10;
	RIM = 0.045;
	RIM_TINT = 0.7;
	position_nuage = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xz;
	AM_LUMIERE(NORMAL, ROUGHNESS)
	AM_CONTACT(laine_creux, AO)
}
