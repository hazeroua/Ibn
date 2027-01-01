shader_type spatial;
render_mode cull_disabled, specular_disabled;

varying flat float ton_vol;
uniform int espece;
uniform float temps_vol;
uniform float presence_vol;
uniform float depuis_depart;
uniform float avant_retour;
uniform vec2 echappee;

void vertex() {
	ton_vol = .88 + .21*INSTANCE_CUSTOM.b;
	float t = temps_vol;
	float i = float(INSTANCE_ID);
	float k = INSTANCE_CUSTOM.r;
	float phase = INSTANCE_CUSTOM.g * TAU;
	float sens = mod(i,2.)*2.-1.;
	float f = 13.;
	float force = .0;
	float banque = .0;
	float pose = .0;
	vec3 centre = vec3(0.);
	vec3 vitesse = vec3(0.);
	vec3 p = VERTEX;
	vec3 n = NORMAL;
	if (espece == 0) {
		// Chasses de ciel_vivant, deux courants et plongées. La dérivée donne le cap.
		float r = 23.+ 37.*k;
		float w = sens*(14.+4.*k)/r;
		float a = w*t+phase;
		float d = 1.12+.16*k;
		float chasse = i<3. ? (i==1.?.113:(i==2.?-.18:0.)) : i;
		float b = t*d+chasse*1.35;
		float u = b*1.7+chasse;
		float v = b*1.3+chasse*2.;
		float h = b*.9+chasse*.42+(i==2.?.217:0.);
		centre = vec3(r*sin(a)+3.6*sin(u),26.+5.*sin(h),r*.8*cos(a)+4.*cos(v));
		vitesse = vec3(r*w*cos(a)+6.12*d*cos(u),4.5*d*cos(h),-r*w*.8*sin(a)-5.2*d*sin(v));
		banque = clamp(-sens*.55-.42*sin(v),-.99,.99);
		// Brèves salves de six à huit battements, puis trois secondes de glisse.
		f = 49.+8.*k;
		float salve = fract(t*(.235+.034*k)+INSTANCE_CUSTOM.b);
		force = .014+.61*smoothstep(.0,.046,salve)*(1.-smoothstep(.17,.24,salve));
	} else if (espece == 3) {
		float retard = i*.042;
		float depart = max(0.,depuis_depart-retard);
		float retour = max(0.,avant_retour+retard);
		float age = min(depart,retour);
		float libre = smoothstep(0.,.24,age);
		pose = 1.-libre;
		float a = TAU*(depart+min(0.,avant_retour+retard))/26.;
		float r = 24.+5.*k;
		vec3 cap = vec3(echappee.x,0.,echappee.y);
		vec3 cote = vec3(-cap.z,0.,cap.x);
		float montee = exp(-age*.23);
		float haut = 21.+k*3.;
		centre = r*(sin(a)*cap+(1.-cos(a))*cote);
		centre.y = .085+haut*(1.-montee);
		vitesse = cos(a)*cap+sin(a)*cote;
		vitesse.y = mix(-.49,.72,smoothstep(-1.,1.,retour-depart))*montee;
		float tourne = .55*sin(phase+floor(t*.56)*2.3)+sens*.46;
		vitesse = mix(cap*cos(tourne)+cote*sin(tourne),vitesse,libre);
		banque = -.19*libre;
		f = 31.+3.*k;
		force = libre*mix(.95,.12+.53*smoothstep(-.3,.32,sin(t*2.+phase)),smoothstep(2.,4.,age));
		// Le cou se redresse à l'arrêt, puis la tête descend jusqu'au grain.
		float pic = pow(max(0.,sin(t*.9+i*1.7)),6.)*(.75+.25*sin(t*14.+phase));
		float cou = smoothstep(.042,.13,-p.z);
		p.y += pose*cou*(.072-.149*pic);
		p.z += pose*cou*(.047-.022*pic);
		if (UV.x==0. && UV.y>.9) {
			p.yz = mix(vec2(-.024,.095),p.yz,pose);
		}
	} else {
		bool grande = espece==1;
		float r = grande ? 52.+8.*k : 19.+23.*k;
		float w = (grande ? 10. : 8.)/r;
		float a = t*w+phase;
		float b = t*.34+phase*2.;
		centre = vec3(r*sin(a),grande ? 36.+7.*k+4.*sin(b) : 6.+9.*k+3.*sin(b),r*.85*cos(a));
		vitesse = vec3(w*r*cos(a),(grande ? 1.36 : 1.02)*cos(b),-w*r*.85*sin(a));
		banque = -.23+.105*sin(b);
		f = grande ? 8.6 : 13.;
		force = .026+.55*smoothstep(grande ? .72 : .34,.95,sin(t*.61+phase));
	}
	float cycle = t*f+phase;
	if (UV.x>0.) {
		float pli = UV.x;
		float angle = .14-.15*pli+force*sin(cycle-.8*pli*pli-.24*UV.y);
		if (espece==0 || espece==2) {
			// Épaule puis poignet, avec une légère torsion des primaires.
			float frappe = sin(cycle);
			float poignet = smoothstep(.34,1.,pli);
			float retard = sin(cycle-.94-.18*UV.y);
			angle = force*mix(frappe,retard,.52*poignet);
			p.z += force*poignet*max(0.,cos(cycle))*(espece==0?.021:.068);
		}
		float allonge = abs(p.x);
		p.y += allonge*sin(angle);
		p.x *= cos(angle);
		if (espece==0 || espece==2) {
			n.xy = vec2(n.x*cos(angle)-sign(p.x)*n.y*sin(angle),n.y*cos(angle)+sign(p.x)*n.x*sin(angle));
		} else {
			n = vec3(-sign(p.x)*sin(angle),cos(angle),0.);
		}
		if (pose>0.) {
			// Pliées le long des flancs, pointes au-dessus de la queue.
			vec3 replie = vec3(sign(p.x)*(.046-.022*pli*pli),.037-.054*UV.y-.026*pli,.21*pli-.045+.035*UV.y);
			p = mix(p,replie,pose);
			n = mix(n,vec3(sign(p.x),.55,0.),pose);
		}
	}
	p.y -= force*cos(cycle)*.012;
	vec3 avant = normalize(vitesse);
	vec3 droite = normalize(cross(avant,vec3(0.,1.,0.)));
	vec3 haut_vol = cross(droite,avant);
	mat3 cadre = mat3(droite*cos(banque)+haut_vol*sin(banque),haut_vol*cos(banque)-droite*sin(banque),-avant);
	float taille_vol = presence_vol;
	if (espece==0 || espece==2) {
		float distance_vol = distance(CAMERA_POSITION_WORLD,MODEL_MATRIX[3].xyz+centre);
		taille_vol *= smoothstep(1.6,3.8,distance_vol);
	}
	VERTEX = centre+cadre*p*taille_vol;
	NORMAL = normalize(cadre*n);
}

void fragment() {
	ALBEDO = COLOR.rgb * ton_vol;
	if (espece==0 || espece==2) {
		if (dot(NORMAL,VIEW)<0.) NORMAL = -NORMAL;
		if (UV.x>.0) {
			// Les rémiges se chevauchent et s'ouvrent en éventail depuis le poignet.
			float pennon = UV.x*86.-UV.y*(2.+11.*UV.x*UV.x);
			float net = 1.-smoothstep(.85,3.25,fwidth(pennon));
			float raie = smoothstep(.42,.99,cos(pennon));
			float lisiere = smoothstep(.27,.44,UV.y+.042*sin(pennon));
			float ombre = (.14+.14*UV.y)*raie-.048*sin(pennon);
			ALBEDO *= 1.-net*lisiere*(ombre+.055);
			ALBEDO *= 1.+.14*net*smoothstep(.88,1.,UV.y);
		}
		EMISSION = ALBEDO*(espece==0?.145:.09);
	}
	ROUGHNESS = .91;
}
