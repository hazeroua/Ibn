shader_type spatial;
// Pavés et terre battue mêlés : la terre remplit d'abord les joints. L'alpha des sommets dit la part de pavé.

uniform sampler2D pave_couleur : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D pave_relief : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D pave_orm : hint_default_white, filter_linear_mipmap, repeat_enable;
uniform sampler2D terre_couleur : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D terre_relief : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D terre_orm : hint_default_white, filter_linear_mipmap, repeat_enable;
uniform float pave_taille = 2.0;
uniform float terre_taille = 2.0;
uniform float moyenne = 0.6;

varying vec3 teinte;

void vertex() {
	vec3 c = COLOR.rgb;
	teinte = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

void fragment() {
	vec2 p = UV / pave_taille;
	vec2 t = UV / terre_taille;
	vec3 cp = texture(pave_couleur, p).rgb;
	vec3 ct = texture(terre_couleur, t).rgb;
	vec3 op = texture(pave_orm, p).rgb;
	vec3 ot = texture(terre_orm, t).rgb;
	float bosse = dot(cp, vec3(0.333)) / moyenne;
	float k = smoothstep(0.35, 0.65, COLOR.a + (bosse - 1.0) * 0.45);
	ALBEDO = mix(ct, cp, k) / moyenne * teinte;
	NORMAL_MAP = mix(texture(terre_relief, t).rgb, texture(pave_relief, p).rgb, k);
	NORMAL_MAP_DEPTH = 1.1;
	ROUGHNESS = mix(ot.g, op.g, k);
	AO = mix(ot.r, op.r, k);
}
