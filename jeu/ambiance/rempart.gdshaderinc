// Enceinte de Tunis, en mètres, d'après batiments/enceinte.js et elements.js.
// Les coordonnées du monde conservent les raccords entre les mailles et les niveaux de détail.
float tirage_mur(vec2 p) {
	vec3 a = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
	a += dot(a, a.yzx + 33.33);
	return fract((a.x + a.y) * a.z);
}

// Origine, largeur et hauteur du parapet, puis largeur du vide entre deux merlons.
vec4 parapet(vec3 p, vec2 dehors, bool sur_x) {
	float u = sur_x ? p.z : p.x;
	bool ouest = sur_x && p.x < 0.0;
	float porte = ouest ? 0.0 : 5.4;
	float pan = sur_x ? (ouest ? 30.0 : 28.92) : (164.6 / 6.0);
	float a = abs(u) - porte;
	float centre = porte + round(a / pan) * pan;
	if (min(dehors.x, dehors.y) > -3.2) return vec4((sur_x ? 151.2 : 171.2) - 4.3, 8.6, 13.5, 0.65);
	if (!ouest && abs(u) < 10.85) {
		if (abs(u) > 5.4) return vec4(5.4, 5.4, 14.2, 0.65);
		return vec4(-5.5, 11.0, 12.0, 0.65);
	}
	if (abs(abs(u) - centre) < 3.25 && max(dehors.x, dehors.y) > 2.95) {
		if (ouest && centre < 0.1) return vec4(-3.5, 7.0, 13.0, 0.65);
		return vec4(centre - 3.2, 6.4, 11.2, 0.65);
	}
	return vec4(porte + floor(a / pan) * pan, pan, 8.9, 0.85);
}

void patine_rempart(vec3 p, vec3 n, vec2 dehors, vec4 relief,
		inout vec3 teinte, inout vec3 delta, inout float rude) {
	bool sur_x = abs(n.x) > abs(n.z);
	vec2 q = vec2(sur_x ? p.z : p.x, p.y);
	// La face opposée reçoit un autre morceau des mêmes photos.
	vec2 uv = q + (n.x + n.z < 0.0 ? vec2(31.7, 9.1) : vec2(0.0));
	vec2 dx = dFdx(q), dy = dFdy(q);
	float pixel = max(length(dx), length(dy));
	float proche = 1.0 - smoothstep(0.045, 0.22, pixel);
	float plage = batiN(textureGrad(mat_reliefs, vec3(uv * 0.085, 13.0), dx * 0.085, dy * 0.085).a, 3.6);
	float sable = batiN(textureGrad(mat_reliefs, vec3(uv * 0.38, 11.0), dx * 0.38, dy * 0.38).a, 3.3);
	float grain = relief.a - 0.5;
	float h = max(0.0, p.y);
	float pied = 1.0 - smoothstep(0.25, 2.35, h + 0.85 * (sable - 0.5) + grain);
	float erosion = plage * 0.55 + sable * 0.45 + grain * 0.42;
	// Reprises à la chaux aux contours déchiquetés, lèvre saillante sur le vieux pisé.
	float enduit = smoothstep(0.665, 0.71, erosion - pied * 0.17);
	float levre = smoothstep(0.63, 0.667, erosion - pied * 0.17) * (1.0 - enduit);
	teinte *= mix(vec3(0.88, 0.79, 0.71), vec3(1.09, 1.10, 1.11), plage);
	teinte = mix(teinte, vec3(0.64, 0.485, 0.32) * (0.78 + 0.34 * sable + grain), enduit * 0.66);
	teinte *= 1.0 + 0.13 * levre * proche;
	delta *= 1.0 - 0.46 * enduit;

	// Sous l'enduit manquant, des assises irrégulières de moellons et du mortier.
	float nu = (1.0 - smoothstep(0.29, 0.49, erosion - 0.20 * pied)) * proche;
	if (nu > 0.001) {
		float y = q.y + 0.052 * (sable - 0.5) + grain * 0.045;
		float rang = floor(y / 0.31);
		float largeur = mix(0.39, 0.72, tirage_mur(vec2(rang, 4.7)));
		float x = q.x + 3.3 * tirage_mur(vec2(7.7, rang)) + grain * 0.064;
		vec2 taille = vec2(largeur, 0.31);
		vec2 case_ = vec2(x, y) / taille;
		float id = tirage_mur(floor(case_));
		vec2 centre = (fract(case_) - 0.5) * taille;
		vec2 bord = taille * 0.5 - abs(centre);
		float joint = min(min(bord.x, bord.y), (bord.x + bord.y - 0.024) * 0.707);
		float flou = min(0.06, 0.5 * pixel);
		float pierre = smoothstep(0.004 - flou, 0.027 + flou, joint);
		vec2 u = uv * 0.52 + id;
		vec3 photo = textureGrad(mat_couleurs, vec3(u, 2.0), dx * 0.52, dy * 0.52).rgb;
		vec4 r = textureGrad(mat_reliefs, vec3(u, 2.0), dx * 0.52, dy * 0.52);
		vec3 calcaire = mix(vec3(0.71, 0.62, 0.53), vec3(1.12, 1.17, 1.25), id);
		calcaire *= mix(vec3(1.0), clamp(photo * photo * 4.0, 0.42, 1.65), 0.68);
		teinte *= mix(vec3(1.0), mix(vec3(0.54, 0.49, 0.44), calcaire, pierre), nu);
		vec2 pente = sign(centre) * (1.0 - smoothstep(vec2(0.013), vec2(0.053), bord));
		vec2 relief_bloc = (r.xy * 2.0 - 1.0) * 0.82 + pente * 0.38 * pierre;
		vec3 d = sur_x ? vec3(0.0, relief_bloc.y, relief_bloc.x) : vec3(relief_bloc, 0.0);
		delta = mix(delta, d, nu);
		rude += nu * (0.14 - 0.09 * pierre);
	}

	// L'eau s'accumule au creux des créneaux, puis se divise en filets plus étroits.
	vec4 pan = parapet(p, dehors, sur_x);
	float pas = (pan.y + pan.w) / round((pan.y + pan.w) / (pan.w + (pan.w > 0.8 ? 0.95 : 0.85)));
	float axe = (abs(q.x) - pan.x + 0.5 * pan.w) / pas;
	float sel = tirage_mur(vec2(round(axe), pan.x + sign(q.x) * 4.5));
	float bas = pan.z - h;
	float travers = abs((axe - round(axe)) * pas + (sable - 0.5) * 0.105 + grain * 0.12);
	float trace = 1.0 - smoothstep(0.055, 0.46, travers + max(bas, 0.0) * 0.038);
	vec2 etirement = vec2(0.82, 0.048);
	float filet = batiN(textureGrad(mat_reliefs, vec3(uv * etirement, 11.0), dx * etirement, dy * etirement).a, 4.1);
	float coulee = trace * smoothstep(-0.15, 0.06, bas) * (1.0 - smoothstep(0.25, 1.35 + sel * 4.5, bas));
	teinte *= 1.0 - vec3(0.38, 0.43, 0.47) * coulee * (0.28 + 0.96 * filet);
	teinte *= mix(vec3(1.0), vec3(0.76, 0.68, 0.59), pied * (0.48 + 0.52 * sable));
	rude += 0.06 * pied - 0.045 * coulee;
}
