shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_disabled;
#define MQ_UV
#include "res://ambiance/mosquee_surface.gdshaderinc"
