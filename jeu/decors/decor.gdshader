shader_type spatial;
// La seule matière des décors. UV2.x : case de la planche ; UV2.y : 1 pour la toile d'un auvent.
// La couleur de sommet est la teinte voulue ; les matières du jeu (cases 5 et plus) ont une moyenne de 0,6.

uniform sampler2DArray couleurs : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray reliefs : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
instance uniform vec3 toile : source_color = vec3(0.71, 0.196, 0.176);

varying flat float case_image;
varying flat float est_toile;
varying vec3 teinte;

vec3 en_lineaire(vec3 c) {
	return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, lessThan(c, vec3(0.04045)));
}

void vertex() {
	case_image = UV2.x;
	est_toile = UV2.y;
	teinte = en_lineaire(COLOR.rgb);
	if (UV2.y > 0.5) {
		teinte *= toile;
	}
}

void fragment() {
	vec3 ou = vec3(UV, floor(case_image + 0.5));
	vec4 r = texture(reliefs, ou);
	vec3 c = texture(couleurs, ou).rgb * teinte;
	ALBEDO = min(ou.z > 4.5 ? c / 0.6 : c, vec3(0.9));
	NORMAL_MAP = vec3(r.rg, 1.0);
	ROUGHNESS = r.b;
	METALLIC = clamp((1.0 - r.a) * 2.0, 0.0, 1.0);
	// Le soleil traverse la toile : dessous, elle garde sa couleur au lieu de virer au gris.
	BACKLIGHT = ALBEDO * 0.45 * est_toile;
}
