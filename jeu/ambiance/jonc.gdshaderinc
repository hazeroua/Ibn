vec3 jonc(vec2 kil_j, float kil_pixel) {
	float kil_fil = 1.-smoothstep(.002,.009,kil_pixel);
	float kil_lien = sin(kil_j.x*392.7)*sin(kil_j.y*736.);
	float kil_rayure = abs(fract(kil_j.y*5.)-.5);
	vec3 kil_brun = mix(vec3(.172,.069,.023),vec3(.049,.021,.014),
		1.-smoothstep(.025,.037+kil_pixel,kil_rayure));
	return kil_brun*(1.+kil_fil*(.16*kil_lien+.115*cos(kil_j.y*1472.)));
}
