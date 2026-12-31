// Produit par outils/coudre_pose.mjs depuis outils/patron_plie.gd.

float part_pliee(vec3 pb, vec3 pg, vec3 pd, float contact_sol) {
	float a_sol = 1.0-smoothstep(0.69,0.835,pb.y);
	float a_selle = (1.0-contact_sol)*(1.0-smoothstep(0.826,0.89,pb.y));
	return max(a_sol,a_selle);
}

vec3 pan_plie(vec3 pp, vec3 pr, vec3 pb, vec3 pg, vec3 pd, vec3 pt, vec3 pu, float pc, float bord_libre, float contact_sol) {
	// La ceinture reste cousue au buste. La pièce s'étale du pli de
	// l'aine à la rotule, puis retombe de l'autre côté du genou.
	float py = pr.y;
	float pdep = clamp((1.015-py)/0.42,0.0,1.0);
	float pamb = smoothstep(0.0,0.40,pdep);
	float pcote = smoothstep(-0.15,0.15,pr.x);
	vec3 pk = pg+(pd-pg)*pcote;
	vec3 pv = pt+(pu-pt)*pcote;
	float pnorme = max(0.001,sqrt(pr.x*pr.x+pr.z*pr.z));
	float px = pr.x/pnorme;
	float pz = -pr.z/pnorme;
	float pdev = smoothstep(-0.22,0.48,pz);
	float pcul = smoothstep(0.06,0.75,-pz);
	float pface = pz*(1.0+0.24*px*px);
	float pflanc = px*(1.0+0.24*pz*pz);
	float pcol = 0.0;
	if (pc == 5.0 || pc == 8.0) {
		pcol = 0.032;
	}
	if (pc == 10.0 || pc == 4.0) {
		pcol = 0.019;
	}
	float ppli = sin(13.0*px+6.0*pz+1.4*py)*(0.016+0.008*pcul);
	float pgen = mix(abs(pg.x-pb.x),abs(pd.x-pb.x),pcote);
	float pec = pb.z-pk.z;
	float pselle = (1.0-contact_sol)*(1.0-smoothstep(0.826,0.89,pb.y));
	float pcroise = smoothstep(0.38,0.53,abs(pg.x-pd.x))*(1.0-pselle);
	float pprie = (1.0-pcroise)*(1.0-smoothstep(0.13,0.29,pk.y));
	float pbas = clamp((0.58-py)/0.47,0.0,1.0);
	float ppass = smoothstep(0.111,0.85,pdep);
	float pret = smoothstep(0.0,1.0,pbas);
	float pdevant = max(0.21,pec+0.111);
	float plarge = max(0.205,pgen+0.103)+pcol;
	float passise = pk.y+0.092+pcol;
	float palt = mix(pb.y+0.072+pcol,passise,ppass)+ppli*0.45;
	float pav = mix(0.156,pdevant,ppass)+pcol;
	float plat = mix(0.16,plarge,ppass);
	float precul = 0.165+pcol;
	float pchute = mix(pb.y-0.108,palt,pdev)-0.02*pdev*(1.0-abs(px));
	float pbout = 0.004+0.4*abs(ppli);
	// Siège et monture. Le pan arrière s'arrête sur le support.
	float pfin = 0.052+0.035*pselle;
	float pjamb = mix(pav,pb.z-pv.z+0.117+pcol,pret);
	float pprof = mix(pjamb,precul,smoothstep(-0.02,0.55,-pz))+ppli;
	float pzfinal = pb.z-pface*pprof;
	float pxfin = pb.x+pflanc*(plat+ppli);
	float pyfin = mix(pchute,pfin,pbas);
	float pder = smoothstep(0.39,0.91,pdep);
	pzfinal -= pder*(1.0-abs(pface))*max(0.0,pec)*0.43;
	pzfinal -= pbas*(1.0-pselle)*(1.0-pprie)*max(0.0,pb.z-pv.z)*0.66*(1.0-pdev);
	pyfin += pselle*(1.0-abs(px))*pbas*0.49;
	// En tailleur, ovale aplati sur les cuisses. L'ourlet franchit
	// les deux tibias croisés avant de s'ouvrir sur le sol.
	if (pcroise > 0.0) {
		float pcourt = 0.0;
		if (pc == 1.0) {
			pcourt = smoothstep(0.12,0.24,bord_libre-smoothstep(0.0,1.0,(0.96-py)/0.81));
		}
		float ptour = mix(0.149,pgen+0.095+pcol,ppass)+ppli+0.089*pbas;
		float pray = mix(0.15,pec+0.115+pcol,ppass)+0.123*pbas+ppli;
		float ppliage = smoothstep(0.0,1.0,clamp((0.627-py)/(0.48-0.326*pcourt),0.0,1.0));
		float ptete = mix(pb.y+0.098,pk.y+0.069,ppass)+pcol+ppli*0.45-0.052*pdev*(1.0-smoothstep(0.0,0.69,abs(px)));
		float plev = mix(pbout,ptete,smoothstep(-0.60,0.18,pz));
		float pfer = mix(plev,pbout,ppliage)+0.009*sin(18.0*px+6.0*pz)*pbas;
		pxfin = mix(pxfin,pb.x+pflanc*ptour,pcroise);
		pyfin = mix(pyfin,pfer,pcroise);
		pzfinal = mix(pzfinal,pb.z-pface*mix(pray,precul+0.08*pbas,pcul)-0.124*pder*(1.0-abs(pface)),pcroise);
	}
	// À genoux, la ligne des talons passe derrière le bassin.
	if (pprie > 0.0) {
		float pnuque = smoothstep(0.27,0.425,pb.y);
		float pmil = mix(pb.y+0.060,pk.y+0.085,ppass)+pcol;
		float parriere = max(0.175,pv.z-pb.z+0.15);
		float ptoit = mix(pmil,mix(pb.y+0.025,0.145,ppass),pcul);
		float pgenoux = smoothstep(0.10,0.30,bord_libre-smoothstep(0.0,1.0,(0.96-py)/0.81));
		float ptalon = mix(ptoit,pbout,smoothstep(0.0,0.76-0.565*pgenoux,pbas));
		float pporte = mix(0.14,max(0.16,pec+0.083),ppass);
		pxfin = mix(pxfin,pb.x+pflanc*(plat+ppli+0.025*pbas),pprie);
		pzfinal = mix(pzfinal,pb.z-pface*mix(pporte,parriere,pcul)-0.028*pnuque,pprie);
		pyfin = mix(pyfin,ptalon,pprie);
	}
	vec3 pcible = vec3(pxfin,max(pbout,pyfin),pzfinal);
	return pp+(pcible-pp)*pamb;
}

vec3 manche_pliee(vec3 pm, vec3 pn, vec3 pr) {
	// Les normales du retour intérieur sont tournées vers la peau.
	float pretour = smoothstep(0.915,0.918,pr.y-0.045*pr.z);
	float prepli = 1.0-smoothstep(0.916,0.982,pr.y);
	float pdedans = (1.0-smoothstep(0.925,0.935,pr.y))*pretour;
	return pm+pn*mix(-0.026,0.034,pdedans)*prepli-vec3(0.0,0.008*prepli,0.0);
}
// La tunique courte possède déjà deux jambes d'étoffe. Déplier les
// anneaux de hanche et de genou jusqu'au revers sur le mollet.

vec3 pied_plie(vec3 pj, vec3 pr, vec3 pg, vec3 pd, vec3 pt, vec3 pu, float tissu) {
	float py = pr.y;
	vec3 pfinal = vec3(pj.x,pj.y,pj.z);
	if (py > 0.18) {
		float pcote = smoothstep(-0.005,0.005,pr.x);
		vec3 pk = pg+(pd-pg)*pcote;
		vec3 pv = pt+(pu-pt)*pcote;
		if (tissu == 5.0 && py > 0.59 && py < 0.99) {
			vec3 paxe = normalize((pk-pv));
			vec3 plat = normalize(cross(vec3(0.0,0.0,-1.0),paxe));
			vec3 pprof = cross(plat,paxe);
			float prond = smoothstep(0.59,0.95,py);
			float pmil = mix(0.37,0.97,prond);
			vec3 prad = normalize(vec3(pr.x-mix(0.09,0.07,prond)*sign(pr.x),0.0,pr.z+0.012*(1.0-prond)));
			pfinal = pv+(pk-pv)*pmil+(plat*prad.x+pprof*prad.z)*mix(0.074,0.012,smoothstep(0.82,0.95,py));
		}
		if (tissu == 16.0) {
			float psous = smoothstep(0.29,0.37,py);
			pfinal = pj+(pv+(pk-pv)*0.488-pj)*(0.994*psous);
		}
		float prepli = smoothstep(0.46,0.58,abs(pg.x-pd.x))*(1.0-smoothstep(0.28,0.39,pg.y));
		float ptibia = prepli*smoothstep(0.18,0.30,py)*(1.0-0.86*smoothstep(0.7,0.96,py));
		pfinal += vec3(-0.30*pfinal.x*ptibia,-0.068*ptibia,0.092*ptibia);
	}
	return vec3(pfinal.x,max(0.001,pfinal.y),pfinal.z);
}

vec3 noeud_plie(vec3 ps, vec3 pr) {
	float pancrage = (1.0-smoothstep(1.397,1.495,pr.y))*(1.0-smoothstep(-0.093,-0.045,pr.z));
	return ps-vec3(0.0,0.0,0.044*pancrage);
}
