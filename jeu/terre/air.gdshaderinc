// Brume bleutée de plein jour seulement. Même raccord sur les deux maillages.
vec4 air_du_pays(vec4 voile, float d) {
	float frais = smoothstep(400.0, 2200.0, d) * smoothstep(0.12, 0.6, am_soleil.y);
	voile.rgb = mix(voile.rgb, mix(am_horizon, am_ciel, 0.69) * vec3(0.76, 0.88, 1.0), 0.78 * frais);
	voile.a = 1.0 - (1.0 - voile.a) * (1.0 - 0.24 * frais);
	return voile;
}
