shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://ambiance/ambiance.gdshaderinc"
// Les couleurs par sommet sont celles de la géométrie Three.js, déjà en lumière linéaire.
// UV.x porte sa catégorie de matière ; aucun travail ni allocation pendant l'animation.
// Seul le héros porte ce bleu. Même critère que pour les os de cape à l'export.
// Relever la laine en lumière linéaire avant éclairage, en gardant les ombres et le galon.
instance uniform float gain_burnous = 1.0;

void vertex() {
	if (round(UV.x) == 5.0 && COLOR.b > 1.15 * COLOR.r) {
		COLOR.rgb *= gain_burnous;
	}
}

void fragment() {
	ALBEDO = COLOR.rgb;
	float genre = floor(UV.x + 0.5);
	ROUGHNESS = genre == 3.0 ? 0.48 : genre == 2.0 ? 0.62 : 0.84;
	SPECULAR = genre == 3.0 ? 0.5 : 0.25;
	AM_LUMIERE_CORPS(NORMAL, ROUGHNESS)
}
