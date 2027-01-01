shader_type particles;
render_mode disable_velocity, disable_force;
#include "res://lumiere/pluie/couvert.gdshaderinc"
uniform vec3 oeil_pluie;


void start() {
	TRANSFORM = mat4(1.);
}

// Chercher l'arête extérieure dans le même masque que celui qui coupe la pluie.
// Une goutte quitte le bord presque immobile, puis accélère sous la pesanteur.
bool ruisselle(vec4 graine, inout vec3 lieu) {
	vec2 ancre = oeil_pluie.xz + mod(graine.xz*15.-oeil_pluie.xz,15.)-7.5;
	vec2 cellule = av_coord(ancre);
	if (min(cellule.x,cellule.y)<.01 || max(cellule.x,cellule.y)>.99) return false;
	vec2 pas = .5/(vec2(textureSize(av_toits,0))*av_lieu.zw);
	vec2 sens = (graine.y<.5 ? vec2(pas.x,0.) : vec2(0.,pas.y))*(graine.w<.5?-1.:1.);
	float haut = av_plafond(ancre);
	for (int k=0;k<7;k++) {
		float suivant = av_plafond(ancre+sens);
		if (haut>oeil_pluie.y-.6 && haut<oeil_pluie.y+5. && suivant<haut-1.4) {
			float age = fract(TIME*(.65+.46*graine.w)+graine.y*9.);
			lieu = vec3(ancre.x+sens.x,haut-.12-5.7*age*age,ancre.y+sens.y);
			return true;
		}
		ancre += sens;
		haut = suivant;
	}
	return false;
}

void process() {
	float id = float(INDEX)+.5;
	vec4 graine = fract(id*vec4(.75487767,.56984029,.438579,.61803399));
	// Briser les alignements par paires des suites à pas constant.
	graine.xyz = fract(graine.xyz+graine.wyx*graine.zxy*1.73);
	vec3 boite = vec3(16.,10.,16.);
	vec3 centre = oeil_pluie+vec3(0.,1.65,0.);
	vec3 chute = vec3(1.32,-9.*(.85+.3*graine.w),.99);
	vec3 lieu = centre+mod(graine.xyz*boite+TIME*chute-centre,boite)-boite*.5;
	bool bord = false;
	if (INDEX%4u==0u && AMOUNT_RATIO>graine.w) bord = ruisselle(graine,lieu);
	TRANSFORM[3].xyz = lieu;
	CUSTOM = vec4(graine.xy,bord?1.:0.,graine.w);
	COLOR = vec4(1.,1.,1.,smoothstep(0.,.0625,AMOUNT_RATIO-fract(graine.w*71.)*.9375));
}
