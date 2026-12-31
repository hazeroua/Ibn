// Patron de robe_cheval.js, en coordonnées du squelette du cavalier.
// La fente s'arrête sur le siège. Les deux pans enveloppent chacun un genou.
vec3 draper(vec3 p, vec3 r, float piece, vec2 vent, float temps) {
	float s = sign(r.x);
	vec3 k = s < 0.0 ? genou_g.xyz : genou_d.xyz;
	vec3 c = s < 0.0 ? pied_g.xyz : pied_d.xyz;
	vec3 h = taille.xyz;
	float cape = float(piece == 5.0 || piece == 8.0);
	float q = acos(clamp(-r.z / max(0.001, length(r.xz)), -1.0, 1.0)) * (4.0 / PI);
	float souffle = min(0.12, genou_d.w * 0.022);
	float pli = (0.006 + souffle * 0.12) * sin(temps * 2.4 + s * q * 3.0 - 4.0 * r.y);
	vec3 hanche = h + vec3(0.1 * s, 0.0, 0.0);
	vec3 milieu = mix(h + vec3(0.0, 0.02, -0.13),
		mix(hanche, k, 0.72) + vec3(s * 0.015, 0.085, -0.045), smoothstep(0.0, 0.88, q));
	vec3 bord = mix(h + vec3(0.0, -0.01, -0.17),
		mix(k, c, 0.62) + vec3(s * 0.035, 0.0, -0.075), smoothstep(0.0, 0.88, q));
	milieu = mix(milieu, mix(hanche, k, 0.75) + vec3(s * 0.085, 0.01, 0.02), clamp(q - 1.0, 0.0, 1.0));
	bord = mix(bord, mix(k, c, 0.78) + vec3(s * 0.075, 0.0, 0.03 + souffle * 0.5), clamp(q - 1.0, 0.0, 1.0));
	milieu = mix(milieu, h + vec3(s * 0.245, -0.13, 0.09), clamp(q - 2.0, 0.0, 1.0));
	bord = mix(bord, vec3(c.x + s * 0.035, mix(k.y, c.y, 0.66), c.z + 0.17 + souffle), clamp(q - 2.0, 0.0, 1.0));
	milieu = mix(milieu, h + vec3(0.0, -0.035, 0.17), smoothstep(3.0, 4.0, q));
	bord = mix(bord, h + vec3(0.0, -0.07, 0.23 + cape * (0.07 + souffle)), smoothstep(3.0, 4.0, q));
	bord.xz += vent * 0.55 + vec2(pli, 0.8 * pli);
	bord.y += pli;
	float bas = clamp((0.49 - r.y) / 0.405, 0.0, 1.0);
	vec3 pan = mix(milieu, bord, bas);
	pan.x += s * cape * 0.036 * sin(q * PI * 0.25);
	pan.z += cape * smoothstep(1.0, 3.8, q) * (0.04 + souffle * bas);
	return mix(p, pan, clamp((0.955 - r.y) / 0.465, 0.0, 1.0));
}
