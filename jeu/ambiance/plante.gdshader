shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_disabled;
// Feuilles : le contour est découpé dans la photo du scan.
#define DECOUPE
#include "res://ambiance/decor.gdshaderinc"
