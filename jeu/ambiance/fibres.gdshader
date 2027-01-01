shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
// Les brins découpés de la meule gardent leur atlas et leurs niveaux réduits.
#define AM_DECOUPE
#include "res://ambiance/matiere_native.gdshaderinc"
