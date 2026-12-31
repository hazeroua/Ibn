// Produit par outils/coudre_pose.mjs depuis outils/patron_plie.gd.

float part_pliee(vec3 pb, vec3 pg, vec3 pd, float contact_sol) {
	float a_sol = 1.0-smoothstep(0.69,0.835,pb.y);
	float a_selle = (1.0-contact_sol)*(1.0-smoothstep(0.826,0.89,pb.y));
	return max(a_sol,a_selle);
}

vec3 pan_initial(vec3 pp, vec3 pr, vec3 pb, vec3 pg, vec3 pd, vec3 pt, vec3 pu, float pc, float bord_libre, float contact_sol) {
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
// Grande flexion au sol, les deux genoux écartés. Les autres poses
// conservent exactement le calcul validé, y compris les transitions hautes.

float en_tailleur(vec3 tb, vec3 tg, vec3 td, float ts) {
	return ts*(1.0-smoothstep(0.15,0.22,tb.y))*smoothstep(0.42,0.55,abs(tg.x-td.x));
}
// Coordonnées de coupe. Le revers de tunique arrive plus tôt que
// celui des robes. La coordonnée longitudinale reste monotone.

vec3 coupe_tailleur(vec3 tr, float tc, float tl) {
	float tlong = max(0.001,sqrt(tr.x*tr.x+tr.z*tr.z));
	float tbas = clamp((0.99-tr.y)/0.84,0.0,1.0);
	if (tc == 1.0 && tl <= -1.0) {
		return vec3(tr.x/tlong,-1.0-tl,-tr.z/tlong);
	}
	if (tc == 1.0) {
		float tcourt = smoothstep(0.085,0.24,tl-smoothstep(0.0,1.0,(0.96-tr.y)/0.81));
		float trevers = clamp((0.99-tr.y)/0.55,0.0,1.0);
		tbas = mix(tbas,trevers*(0.15+0.85*trevers),tcourt);
		tbas = mix(tbas,1.0,smoothstep(0.985,1.0,tl));
	}
	return vec3(tr.x/tlong,tbas,-tr.z/tlong);
}
// Sommet de l'enveloppe d'un segment. La distance est mesurée dans
// le plan du sol. Le segment peut être oblique et son rayon décroître.

float hauteur_membre(float tx, float tz, vec3 ta, vec3 tb, float tra, float trb, float tcourbe) {
	float tdx = tb.x-ta.x;
	float tdz = tb.z-ta.z;
	float tu = clamp(((tx-ta.x)*tdx+(tz-ta.z)*tdz)/max(0.0001,tdx*tdx+tdz*tdz),0.0,1.0);
	float tex = tx-ta.x-tu*tdx;
	float tez = tz-ta.z-tu*tdz;
	return mix(ta.y+tra,tb.y+trb,tu)-tcourbe*(tex*tex+tez*tez);
}

float raccord_membre(float ta, float tb) {
	float tarrondi = max(0.0,0.068-abs(ta-tb));
	return max(ta,tb)+tarrondi*tarrondi/0.272;
}
// Le milieu du pan porte sur les tibias, les deux ailes sur les cuisses.
// Entre la taille et la rotule, chaque méridienne suit son propre trajet.
// La dernière partie contourne la rotule avant de se coucher sur le sol.

vec3 relief_tailleur(vec3 tv, vec3 tb, vec3 tg, vec3 td, vec3 tt, vec3 tu, float tc) {
	float tx = tv.x;
	float tz = tv.z;
	float ty = tv.y;
	float tuile = 0.0;
	if (tc == 5.0 || tc == 8.0) {
		tuile = 0.026;
	}
	if (tc == 10.0) {
		tuile = 0.012;
	}
	float tcote = smoothstep(-0.25,0.25,tx);
	vec3 tgenou = tg+(td-tg)*tcote;
	float tf = smoothstep(-0.72,0.72,tz);
	float tflanc = smoothstep(0.0,0.78,abs(tx));
	float tcreux = (1.0-tflanc)*smoothstep(0.0,0.8,tz);
	float tparcours = clamp(ty/0.46,0.0,1.0);
	float tchute = clamp((ty-0.46)/0.54,0.0,1.0);
	float tarc = tchute*(1.55-0.55*tchute);
	float tavance = tparcours*(1.22-0.22*tparcours);
	float tgalbe = tx*(1.0+0.38*tz*tz);
	float tlarge = abs(tgenou.x-tb.x);
	float tcible_x = tgalbe*mix(0.178,tlarge+0.017,tf);
	float tcible_z = mix(tb.z-0.131*tz,tgenou.z-0.048+0.107*tcreux,tf);
	float tplissement = sin(17.0*tx+6.0*tz+4.0*ty)+0.48*sin(27.0*tx-9.0*ty);
	float tpli = tplissement*(0.003+0.005*tchute)*smoothstep(0.0,0.3,ty);
	float tangle = (0.104+tuile+0.011*tplissement)*tarc;
	float tox = tb.x+mix(0.146*tx,tcible_x,tavance)+tx*(0.68*tangle+tuile+tpli-0.012*tchute*tchute*tf);
	float toz = mix(tb.z-0.147*tz,tcible_z,tavance)-tz*((0.35+0.77*tf)*tangle+tuile+tpli);
	// Le buste penche en avant. Rejoindre le dos sous le cordon,
	// puis libérer progressivement le volume du bassin.
	float tlombes = smoothstep(0.06,0.93,-tz)*(1.0-smoothstep(0.0,0.55,ty));
	toz -= 0.065*tlombes;
	vec3 thaut = vec3(tb.x-0.09,tb.y-0.035,tb.z);
	vec3 thaut_d = vec3(tb.x+0.09,tb.y-0.035,tb.z);
	float tjambe_g = hauteur_membre(tox,toz,thaut,tg,0.116,0.056,6.1);
	float tjambe_d = hauteur_membre(tox,toz,thaut_d,td,0.116,0.056,6.1);
	float ttibia_g = hauteur_membre(tox,toz,tg,tt,0.031,0.001,10.0);
	float ttibia_d = hauteur_membre(tox,toz,td,tu,0.041,-0.017,11.0);
	float tmilieu = raccord_membre(ttibia_g,ttibia_d);
	float tmont = raccord_membre(max(tjambe_g,tjambe_d),tmilieu);
	float tpli_centre = sin(11.0*tx+19.0*ty-1.6)+0.6*sin(28.0*ty-9.0*tx);
	float tvol = (0.006+0.012*tcreux)*tpli_centre*smoothstep(0.15,0.65,ty);
	float tdos = mix(tb.y+0.060,0.106,smoothstep(0.0,0.58,ty));
	float tgalet = mix(tdos,max(0.063,tmont+tvol),smoothstep(-0.51,0.22,tz));
	float tcol = tb.y+0.073-0.024*smoothstep(0.0,0.94,-tz)-0.011*tlombes;
	float tprofil = mix(tcol,tgalet,smoothstep(0.0,0.20,ty));
	float tsol = 0.002+0.004*abs(tplissement);
	float tpliage = smoothstep(-0.095,1.0,tchute);
	float tsillon = smoothstep(0.36,0.68,ty)*(1.0-smoothstep(0.75,1.0,ty));
	float tpont = sin(16.0*ty+5.0*tx+2.7)*tsillon*tcreux;
	toz += 0.011*tpont+0.024*tcreux*tchute;
	float toy = mix(tprofil+tuile+tpli,tsol,tpliage)-0.007*tpont;
	// Le tibia le plus avancé tire un pli oblique. L'autre se lit
	// derrière à droite, avec un deuxième pli qui s'y termine.
	float tzone = smoothstep(0.61,0.95,tz)*smoothstep(0.48,0.61,ty);
	float tcroix = ty-0.735-0.22*tx;
	float tpli_g = 1.0-smoothstep(0.0,0.155,abs(tcroix));
	float tpli_d = (1.0-smoothstep(0.0,0.14,abs(ty-0.71+0.235*tx)))*smoothstep(0.02,0.43,tx);
	float tpli_haut = 1.0-smoothstep(0.0,0.11,abs(tcroix+0.15));
	float tride = (0.038*tpli_g+0.028*tpli_d-0.012*tpli_haut)*tzone;
	toz -= tride;
	toy += 0.65*tride*(1.0-smoothstep(0.81,1.0,ty));
	// Sous chaque genou la pente rentre, puis l'ourlet s'étale.
	float tcoude = smoothstep(0.46,0.76,ty)*(1.0-smoothstep(0.76,0.98,ty));
	tox += tx*(0.010*tarc*tarc-0.006*tcoude);
	toz += 0.008*tcoude*tflanc*tf;
	// Le bord repose sur la pointe de la chaussure avancée.
	float tchausse = smoothstep(0.68,0.94,tz)*(1.0-smoothstep(0.025,0.29,abs(tx-0.41)));
	toy += 0.021*tchausse*smoothstep(0.76,0.99,ty);
	return vec3(tox,toy,toz);
}

vec3 pan_plie(vec3 pp, vec3 pr, vec3 pb, vec3 pg, vec3 pd, vec3 pt, vec3 pu, float pc, float bord_libre, float contact_sol) {
	float tflex = en_tailleur(pb,pg,pd,contact_sol);
	if (tflex <= 0.0) {
		return pan_initial(pp,pr,pb,pg,pd,pt,pu,pc,bord_libre,contact_sol);
	}
	float taccord = 1.0-smoothstep(0.97,1.015,pr.y);
	vec3 tposition = pp;
	if (pc == 4.0) {
		// Sur le devant, le nœud fait suite au ruban enroulé et le
		// brin libre s'incline dans le creux, à l'écart de la cuisse.
		float tbrin = clamp((1.04-pr.y)/0.29,0.0,1.0);
		tposition = vec3(pr.x*(1.0-0.20*tbrin),pb.y+0.106-0.057*tbrin,pb.z-0.191-0.042*tbrin);
		taccord = 1.0-smoothstep(0.99,1.015,pr.y);
	}
	else {
		vec3 tcoord = coupe_tailleur(pr,pc,bord_libre);
		tposition = relief_tailleur(tcoord,pb,pg,pd,pt,pu,pc);
	}
	vec3 tbut = pp+(tposition-pp)*taccord;
	if (tflex >= 1.0) {
		return tbut;
	}
	vec3 tancien = pan_initial(pp,pr,pb,pg,pd,pt,pu,pc,bord_libre,contact_sol);
	return tancien+(tbut-tancien)*tflex;
}
// Tangentes du même patron, dans le sens du tour puis de la chute.

vec3 normale_tailleur(vec3 tn, vec3 tr, vec3 tb, vec3 tg, vec3 td, vec3 tt, vec3 tu, float tc, float tl, float ta) {
	vec3 tv = coupe_tailleur(tr,tc,tl);
	vec3 tcentre = relief_tailleur(tv,tb,tg,td,tt,tu,tc);
	vec3 tlat = relief_tailleur(tv+vec3(tv.z,0.0,-tv.x)*0.065,tb,tg,td,tt,tu,tc)-tcentre;
	// Différence centrée sur la largeur d'un pli. Éviter qu'une
	// petite ride inverse la normale entre deux rangées successives.
	float tpas = 0.093;
	vec3 tdevant = relief_tailleur(vec3(tv.x,min(1.0,tv.y+tpas),tv.z),tb,tg,td,tt,tu,tc);
	vec3 tderriere = relief_tailleur(vec3(tv.x,max(0.0,tv.y-tpas),tv.z),tb,tg,td,tt,tu,tc);
	vec3 trad = tdevant-tderriere;
	vec3 tpente = cross(tlat,trad);
	if (dot(tpente,tpente) < 0.000000000000001) {
		return tn;
	}
	float tface = smoothstep(0.04,0.68,tv.z);
	float tpoids = ta*(1.0-smoothstep(0.895,0.993,tr.y));
	vec3 tdir = normalize(tpente);
	tdir.z = mix(tdir.z,min(tdir.z,0.08),tface);
	return normalize((tn+(tdir-tn)*tpoids));
}
// Ramener les chevilles sous les tibias croisés. La semelle garde son
// appui, le mollet et le revers du pantalon s'inclinent vers l'intérieur.

vec3 dessous_tailleur(vec3 tj, float tf) {
	float tpli = smoothstep(0.0,0.155,tj.y);
	return vec3(tj.x,tj.y-0.093*tpli*tf,tj.z+0.052*tpli*tf-0.069*tf*(1.0-tpli));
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
