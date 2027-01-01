// Même ordre que les paramètres par instance de three_corps.gdshader.
// Les deux surfaces partagent la peau animée et le repère du crâne.
instance uniform vec4 mimique : instance_index(0) = vec4(0.0);
instance uniform vec4 paupiere : instance_index(14) = vec4(0.0);
instance uniform vec4 arriere : instance_index(15) = vec4(0.0,0.0,1.0,1.0);

vec3 mouvement_damas(vec4 damas_a,vec4 damas_b,vec4 damas_c,vec3 damas_clin) {
	vec4 damas_p = damas_a*255.0-128.0;
	vec4 damas_q = damas_b*255.0-128.0;
	vec4 damas_r = damas_c*255.0-128.0;
	vec3 damas_d = damas_p.xyz*(0.00029*mimique.x)+0.00009*(
		vec3(damas_p.w,damas_q.xy)*mimique.y+vec3(damas_q.zw,damas_r.x)*mimique.z+damas_r.yzw*mimique.w);
	return mat3(cross(paupiere.xyz,arriere.xyz),paupiere.xyz,arriere.xyz)*(damas_d+damas_clin);
}
