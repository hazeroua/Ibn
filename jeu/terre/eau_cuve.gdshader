shader_type spatial;
#include "res://ambiance/surface.gdshaderinc"
#include "res://ambiance/eau_cuve.gdshaderinc"
varying vec3 eau_monde;

void vertex() {
	eau_monde = (MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	v_reflet = .09;
	v_lustre = 0.;
}

void fragment() {
	vec3 eau_vue = normalize(CAMERA_POSITION_WORLD-eau_monde);
	vec3 eau_n, eau_fond, eau_image, eau_irr, eau_rad;
	float eau_ciel;
	eau_de_puisage(eau_monde.xz,-VERTEX.z,eau_vue,smoothstep(.09,.47,COLOR.r),eau_n,eau_fond,eau_image);
	am_eclairer(eau_monde,eau_n,eau_vue,.19,eau_irr,eau_rad,eau_ciel);
	position_nuage = eau_monde.xz;
	NORMAL = mat3(VIEW_MATRIX)*eau_n;
	ALBEDO = eau_fond;
	ROUGHNESS = .19;
	SPECULAR = .23;
	float eau_profondeur = smoothstep(.1,.42,COLOR.r);
	EMISSION = eau_image*mix(.08,.38,eau_profondeur);
	ALBEDO *= mix(.41,1.,eau_profondeur);
	// Le rayon réfléchi traverse le plan de la margelle. Au-delà du
	// cercle, c'est la pierre mouillée que l'on voit à la place du ciel.
	if (COLOR.b<.5 && -VERTEX.z<16.) {
		vec3 eau_ray = reflect(-eau_vue,eau_n);
		float eau_r = 2.*COLOR.g;
		float eau_detail = 1.-smoothstep(8.,16.,-VERTEX.z);
		vec2 eau_inter = UV+eau_ray.xz*COLOR.b/max(.05,eau_ray.y);
		float eau_ecart = length(eau_inter)-eau_r;
		float eau_mur = smoothstep(-.012,.018,eau_ecart)*eau_detail;
		float eau_edge = 1.-smoothstep(.0,.017,abs(eau_ecart));
		float eau_ondes = clamp(eau_ray.y*2.,.0,1.);
		ALBEDO = mix(ALBEDO,vec3(.118,.095,.064)*(1.-.6*smoothstep(.0,.22,eau_ecart)),.56*eau_mur);
		EMISSION *= 1.-.8*eau_mur;
		float eau_liseret = smoothstep(-.018,.032,eau_n.x+eau_n.z);
		EMISSION += am_horizon*.024*eau_liseret*eau_edge*eau_ondes*eau_detail;
	}
	IRRADIANCE = vec4(eau_irr,1.);
	RADIANCE = vec4(eau_rad,1.);
	FOG = am_voiler(eau_monde,CAMERA_POSITION_WORLD);
}
