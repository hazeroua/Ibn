// Second trajet diffus, une seule fois par pixel, à l'appel de l'astre.
// Le terme reste multiplié par l'albédo. Une normale tournée vers le bas
// reçoit plus de terre et moins de ciel. La composante latérale conserve
// du modelé même sur une face opposée au soleil. Aucune direction de vue.
float am_valeur(vec3 rb_ton) {
	return dot(rb_ton, vec3(0.2126, 0.7152, 0.0722));
}

vec3 am_tissu(vec3 rb_fil) {
#ifdef AM_ANCIEN
	return rb_fil;
#else
	// Plancher de réflectance, en lumière linéaire. Relever les trois
	// canaux ensemble pour conserver la teinte, même dans un pli teint.
	float rb_y = am_valeur(rb_fil);
	vec3 rb_chroma = rb_fil / max(rb_y, 0.003);
	float rb_manque = max(0.0, 0.06 - rb_y);
	return rb_fil + (rb_manque * rb_manque / 0.12) * (rb_chroma + vec3(1.0 - min(rb_y / 0.003, 1.0)));
#endif
}

vec3 am_diffusion(vec3 rb_normale, vec3 rb_albedo, float rb_proche) {
	float rb_incidence = dot(rb_normale, am_cle.xyz);
	float rb_cote = dot(rb_normale.xz, vec2(am_cle.z, -am_cle.x));
	float rb_voute = 0.93 + 0.48 * rb_incidence + 0.62 * rb_cote;
	float rb_sol = 0.84 - 0.52 * rb_normale.y;
	// Les couleurs de sommet contiennent déjà des creux. La part large
	// de la lumière diffuse résiste mieux au second contact à l'écran.
	float rb_y = am_valeur(rb_albedo);
	float rb_sombre = (1.0 - smoothstep(0.0, 0.18, rb_y)) * 0.045 / max(0.035, rb_y);
	vec3 rb_terre = am_rebond * vec3(1.0, 1.06, 1.15) * 0.086 + am_terre * 0.19;
	vec3 rb_flux = am_plein * rb_voute * (1.0 - 0.84 * smoothstep(0.14, 0.60, rb_y)) + rb_terre * rb_sol;
	// La nuit, le relief de proximité se lit dans la lumière froide du ciel.
	// Disparition continue entre 8 et 16 m, sans liseré dépendant du regard.
	vec3 rb_soir = am_plein * (am_feux * rb_proche * (0.12 + 0.26 * rb_voute) / (0.045 + rb_y));
#ifdef AM_HABITE
	float rb_retenue = 1.0;
#else
	float rb_retenue = 1.0 - 0.6 * am_feux;
#endif
	return (rb_flux * (1.0 + 1.75 * rb_sombre) + rb_soir) * rb_retenue / PI;
}

// L'ancien supplément des silhouettes ne subsiste que dans la réponse
// au soleil franc. Aucune différence de famille dans l'ombre.
#ifdef AM_HABITE
varying float rb_part_plein;
#ifdef AM_ANCIEN
#define AM_CIEL_DIRECT(C, I, N) I += am_plein * ((0.6 + 0.7 * C) / PI);
#else
#define AM_CIEL_DIRECT(C, I, N) rb_part_plein = (0.6 + 0.7 * C) / PI;
#endif
#define AM_PLEIN_JOUR (am_plein * rb_part_plein)
#else
#if defined(AM_MACONNERIE) && !defined(AM_ANCIEN)
vec3 rb_couchant(float rb_ouverture) {
	// Le soleil rasant ne pénètre plus sous la voûte, avant même les
	// premières lanternes. La pierre abritée garde surtout le bleu du ciel.
	float rb_fin_jour = smoothstep(16.6, 17.8, am_moment) * (1.0 - smoothstep(18.25, 19.5, am_moment));
	vec3 rb_fraicheur = mix(vec3(0.09, 0.175, 0.39), vec3(0.71, 0.79, 0.88), smoothstep(0.13, 0.50, rb_ouverture));
	return mix(vec3(1.0), rb_fraicheur, rb_fin_jour);
}
#define AM_CIEL_DIRECT(C, I, N) rb_diffus = am_diffusion(N, ALBEDO, smoothstep(0.0625, 0.125, FRAGCOORD.w)) * rb_couchant(C);
#elif defined(SOL_VILLE) && !defined(AM_ANCIEN)
#define AM_CIEL_DIRECT(C, I, N) rb_diffus = am_diffusion(N, ALBEDO, smoothstep(0.0625, 0.125, FRAGCOORD.w));
#else
#define AM_CIEL_DIRECT(C, I, N)
#endif
#ifndef AM_PLEIN_JOUR
#define AM_PLEIN_JOUR vec3(0.0)
#endif
#endif

// Certaines matières portent le même creux dans la couleur et dans AO.
// Dans l'ombre, retenir le plus fort des deux au lieu de leur produit.
// Ne pas altérer AO_LIGHT_AFFECT, donc ni l'astre ni les lampes.
#if defined(AM_NATIF) && !defined(AM_ANCIEN)
// Le moteur garde son éclairage direct. Pour les matières natives, la
// carte distingue l'abri du ciel ouvert, la normale distingue le dos.
float am_franc(vec3 rb_natif, float rb_ciel) {
	return smoothstep(0.0,0.12,dot(rb_natif,am_soleil)) * smoothstep(0.32,0.55,rb_ciel) * (1.0-am_feux);
}
#ifdef AM_STANDARD
vec3 am_origine(vec3 rb_base, vec3 rb_norme) {
	vec3 rb_initial = mix(am_ciel,am_terre,0.4) / PI;
	vec3 rb_limite = am_rebond / vec3(1.0,0.86,0.68) * (max(dot(rb_norme,am_soleil),0.0)*0.012/(0.56*PI));
	return rb_initial + clamp((rb_base-rb_initial)*0.2,vec3(0.0),rb_limite);
}
#define AM_EXPOSE am_origine(am_irr,am_n)
#else
#define AM_EXPOSE (am_irr+AM_PLEIN_JOUR)
#endif
#define AM_INDIRECT am_irr = mix(am_irr+am_diffusion(am_n,ALBEDO,1.0-smoothstep(8.0,16.0,length(VERTEX))),AM_EXPOSE,am_franc(am_n,am_c));
#define AM_CONTACT(CUIT, OCC) IRRADIANCE.rgb *= min(1.0/max(0.01,OCC),1.0/max(0.01,CUIT));
#elif defined(AM_CREUX) && !defined(AM_ANCIEN)
varying vec3 rb_double;
#define AM_CONTACT(CUIT, OCC) rb_double = IRRADIANCE.rgb * (min(1.0, (OCC) / max(0.01, (CUIT))) - (OCC));
#define AM_RECUPERE rb_double
#else
#define AM_CONTACT(CUIT, OCC)
#define AM_RECUPERE vec3(0.0)
#endif

#ifndef AM_INDIRECT
#define AM_INDIRECT
#endif

#if defined(AM_PEAU) && !defined(AM_ANCIEN)
// Diffusion sous la peau, modulée par l'orientation et par la réflectance.
// Conserver la chromaticité du pigment et les ombres des yeux et des lèvres.
varying vec3 rb_derme;
vec3 am_peau(vec3 rb_face_n, vec3 rb_pigment, vec3 rb_incident, float rb_distance) {
	float rb_val = am_valeur(rb_pigment);
	float rb_mat = 1.0-smoothstep(0.035,0.14,rb_val);
	float rb_doux = 0.83+0.38*dot(rb_face_n,am_cle.xyz)-0.25*rb_face_n.y;
	float rb_crepuscule = am_feux * (1.0-smoothstep(0.085,0.18,rb_val));
	vec3 rb_dos = am_plein*(2.8*rb_mat+rb_crepuscule*5.0)*rb_doux;
	rb_dos += rb_crepuscule * vec3(0.30,0.19,0.105) * rb_doux;
	float rb_clair = 0.25*smoothstep(0.21,0.40,rb_val);
	return (rb_dos/PI-rb_incident*rb_clair)*(1.0-smoothstep(8.0,12.0,rb_distance));
}
#define AM_TEINT(TEST) rb_derme = (TEST) ? am_peau(mat3(INV_VIEW_MATRIX)*NORMAL,ALBEDO,IRRADIANCE.rgb,length(VERTEX)) : vec3(0.0);
#define AM_CHAIR rb_derme
#else
#define AM_TEINT(TEST)
#define AM_CHAIR vec3(0.0)
#endif

// Les vraies lampes ont déjà leur lueur dans le volume. Ne jamais répéter
// ce trajet pour chaque lampe. Le raccord s'achève avant la lumière franche.
#define AM_JOUR \
	float rb_face = dot(NORMAL, LIGHT); \
	float rb_jour = smoothstep(0.0, 0.12, rb_face) * smoothstep(0.0, 0.55, ATTENUATION) * (1.0 - am_feux);
#if defined(SOL_VILLE) || defined(AM_MACONNERIE)
// Pendant la spécialisation, garder le calcul du rebond hors de la
// boucle des lumières du programme générique. Seule l'ombre en dépend.
varying vec3 rb_diffus;
#define AM_REBOND { AM_JOUR DIFFUSE_LIGHT += rb_diffus * (1.0 - rb_jour); }
#else
#define AM_REBOND { \
	AM_JOUR \
	vec3 rb_n = mat3(INV_VIEW_MATRIX) * NORMAL; \
	float rb_pres = smoothstep(0.0625, 0.125, FRAGCOORD.w); \
	DIFFUSE_LIGHT += mix(am_diffusion(rb_n, ALBEDO, rb_pres) + AM_RECUPERE + AM_CHAIR, AM_PLEIN_JOUR, rb_jour); \
}
#endif
