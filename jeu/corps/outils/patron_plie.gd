extends RefCounted
## Patron de contrôle et de tirage. coudre_pose.mjs traduit ces mêmes
## expressions dans le langage du nuanceur, sans donnée supplémentaire.

static func part_pliee(pb: Vector3, pg: Vector3, pd: Vector3, contact_sol: float) -> float:
	var a_sol := 1.0-smoothstep(0.69,0.835,pb.y)
	var a_selle := (1.0-contact_sol)*(1.0-smoothstep(0.826,0.89,pb.y))
	return maxf(a_sol,a_selle)

static func pan_initial(pp: Vector3, pr: Vector3, pb: Vector3, pg: Vector3, pd: Vector3, pt: Vector3, pu: Vector3, pc: float, bord_libre: float, contact_sol: float) -> Vector3:
	# La ceinture reste cousue au buste. La pièce s'étale du pli de
	# l'aine à la rotule, puis retombe de l'autre côté du genou.
	var py := pr.y
	var pdep := clampf((1.015-py)/0.42,0.0,1.0)
	var pamb := smoothstep(0.0,0.40,pdep)
	var pcote := smoothstep(-0.15,0.15,pr.x)
	var pk := pg+(pd-pg)*pcote
	var pv := pt+(pu-pt)*pcote
	var pnorme := maxf(0.001,sqrt(pr.x*pr.x+pr.z*pr.z))
	var px := pr.x/pnorme
	var pz := -pr.z/pnorme
	var pdev := smoothstep(-0.22,0.48,pz)
	var pcul := smoothstep(0.06,0.75,-pz)
	var pface := pz*(1.0+0.24*px*px)
	var pflanc := px*(1.0+0.24*pz*pz)
	var pcol := 0.0
	if pc == 5.0 or pc == 8.0:
		pcol = 0.032
	if pc == 10.0 or pc == 4.0:
		pcol = 0.019
	var ppli := sin(13.0*px+6.0*pz+1.4*py)*(0.016+0.008*pcul)
	var pgen := lerpf(absf(pg.x-pb.x),absf(pd.x-pb.x),pcote)
	var pec := pb.z-pk.z
	var pselle := (1.0-contact_sol)*(1.0-smoothstep(0.826,0.89,pb.y))
	var pcroise := smoothstep(0.38,0.53,absf(pg.x-pd.x))*(1.0-pselle)
	var pprie := (1.0-pcroise)*(1.0-smoothstep(0.13,0.29,pk.y))
	var pbas := clampf((0.58-py)/0.47,0.0,1.0)
	var ppass := smoothstep(0.111,0.85,pdep)
	var pret := smoothstep(0.0,1.0,pbas)
	var pdevant := maxf(0.21,pec+0.111)
	var plarge := maxf(0.205,pgen+0.103)+pcol
	var passise := pk.y+0.092+pcol
	var palt := lerpf(pb.y+0.072+pcol,passise,ppass)+ppli*0.45
	var pav := lerpf(0.156,pdevant,ppass)+pcol
	var plat := lerpf(0.16,plarge,ppass)
	var precul := 0.165+pcol
	var pchute := lerpf(pb.y-0.108,palt,pdev)-0.02*pdev*(1.0-absf(px))
	var pbout := 0.004+0.4*absf(ppli)
	# Siège et monture. Le pan arrière s'arrête sur le support.
	var pfin := 0.052+0.035*pselle
	var pjamb := lerpf(pav,pb.z-pv.z+0.117+pcol,pret)
	var pprof := lerpf(pjamb,precul,smoothstep(-0.02,0.55,-pz))+ppli
	var pzfinal := pb.z-pface*pprof
	var pxfin := pb.x+pflanc*(plat+ppli)
	var pyfin := lerpf(pchute,pfin,pbas)
	var pder := smoothstep(0.39,0.91,pdep)
	pzfinal -= pder*(1.0-absf(pface))*maxf(0.0,pec)*0.43
	pzfinal -= pbas*(1.0-pselle)*(1.0-pprie)*maxf(0.0,pb.z-pv.z)*0.66*(1.0-pdev)
	pyfin += pselle*(1.0-absf(px))*pbas*0.49
	# En tailleur, ovale aplati sur les cuisses. L'ourlet franchit
	# les deux tibias croisés avant de s'ouvrir sur le sol.
	if pcroise > 0.0:
		var pcourt := 0.0
		if pc == 1.0:
			pcourt = smoothstep(0.12,0.24,bord_libre-smoothstep(0.0,1.0,(0.96-py)/0.81))
		var ptour := lerpf(0.149,pgen+0.095+pcol,ppass)+ppli+0.089*pbas
		var pray := lerpf(0.15,pec+0.115+pcol,ppass)+0.123*pbas+ppli
		var ppliage := smoothstep(0.0,1.0,clampf((0.627-py)/(0.48-0.326*pcourt),0.0,1.0))
		var ptete := lerpf(pb.y+0.098,pk.y+0.069,ppass)+pcol+ppli*0.45-0.052*pdev*(1.0-smoothstep(0.0,0.69,absf(px)))
		var plev := lerpf(pbout,ptete,smoothstep(-0.60,0.18,pz))
		var pfer := lerpf(plev,pbout,ppliage)+0.009*sin(18.0*px+6.0*pz)*pbas
		pxfin = lerpf(pxfin,pb.x+pflanc*ptour,pcroise)
		pyfin = lerpf(pyfin,pfer,pcroise)
		pzfinal = lerpf(pzfinal,pb.z-pface*lerpf(pray,precul+0.08*pbas,pcul)-0.124*pder*(1.0-absf(pface)),pcroise)
	# À genoux, la ligne des talons passe derrière le bassin.
	if pprie > 0.0:
		var pnuque := smoothstep(0.27,0.425,pb.y)
		var pmil := lerpf(pb.y+0.060,pk.y+0.085,ppass)+pcol
		var parriere := maxf(0.175,pv.z-pb.z+0.15)
		var ptoit := lerpf(pmil,lerpf(pb.y+0.025,0.145,ppass),pcul)
		var pgenoux := smoothstep(0.10,0.30,bord_libre-smoothstep(0.0,1.0,(0.96-py)/0.81))
		var ptalon := lerpf(ptoit,pbout,smoothstep(0.0,0.76-0.565*pgenoux,pbas))
		var pporte := lerpf(0.14,maxf(0.16,pec+0.083),ppass)
		pxfin = lerpf(pxfin,pb.x+pflanc*(plat+ppli+0.025*pbas),pprie)
		pzfinal = lerpf(pzfinal,pb.z-pface*lerpf(pporte,parriere,pcul)-0.028*pnuque,pprie)
		pyfin = lerpf(pyfin,ptalon,pprie)
	var pcible := Vector3(pxfin,maxf(pbout,pyfin),pzfinal)
	return pp+(pcible-pp)*pamb

# Grande flexion au sol, les deux genoux écartés. Les autres poses
# conservent exactement le calcul validé, y compris les transitions hautes.
static func en_tailleur(tb: Vector3, tg: Vector3, td: Vector3, ts: float) -> float:
	return ts*(1.0-smoothstep(0.15,0.22,tb.y))*smoothstep(0.42,0.55,absf(tg.x-td.x))

# Coordonnées de coupe. Le revers de tunique arrive plus tôt que
# celui des robes. La coordonnée longitudinale reste monotone.
static func coupe_tailleur(tr: Vector3, tc: float, tl: float) -> Vector3:
	var tlong := maxf(0.001,sqrt(tr.x*tr.x+tr.z*tr.z))
	var tbas := clampf((0.99-tr.y)/0.84,0.0,1.0)
	if tc == 1.0 and tl <= -1.0:
		return Vector3(tr.x/tlong,-1.0-tl,-tr.z/tlong)
	if tc == 1.0:
		var tcourt := smoothstep(0.085,0.24,tl-smoothstep(0.0,1.0,(0.96-tr.y)/0.81))
		var trevers := clampf((0.99-tr.y)/0.55,0.0,1.0)
		tbas = lerpf(tbas,trevers*(0.15+0.85*trevers),tcourt)
		tbas = lerpf(tbas,1.0,smoothstep(0.985,1.0,tl))
	return Vector3(tr.x/tlong,tbas,-tr.z/tlong)

# Sommet de l'enveloppe d'un segment. La distance est mesurée dans
# le plan du sol. Le segment peut être oblique et son rayon décroître.
static func hauteur_membre(tx: float, tz: float, ta: Vector3, tb: Vector3, tra: float, trb: float, tcourbe: float) -> float:
	var tdx := tb.x-ta.x
	var tdz := tb.z-ta.z
	var tu := clampf(((tx-ta.x)*tdx+(tz-ta.z)*tdz)/maxf(0.0001,tdx*tdx+tdz*tdz),0.0,1.0)
	var tex := tx-ta.x-tu*tdx
	var tez := tz-ta.z-tu*tdz
	return lerpf(ta.y+tra,tb.y+trb,tu)-tcourbe*(tex*tex+tez*tez)

static func raccord_membre(ta: float, tb: float) -> float:
	var tarrondi := maxf(0.0,0.068-absf(ta-tb))
	return maxf(ta,tb)+tarrondi*tarrondi/0.272

# Le milieu du pan porte sur les tibias, les deux ailes sur les cuisses.
# Entre la taille et la rotule, chaque méridienne suit son propre trajet.
# La dernière partie contourne la rotule avant de se coucher sur le sol.
static func relief_tailleur(tv: Vector3, tb: Vector3, tg: Vector3, td: Vector3, tt: Vector3, tu: Vector3, tc: float) -> Vector3:
	var tx := tv.x
	var tz := tv.z
	var ty := tv.y
	var tuile := 0.0
	if tc == 5.0 or tc == 8.0:
		tuile = 0.026
	if tc == 10.0:
		tuile = 0.012
	var tcote := smoothstep(-0.25,0.25,tx)
	var tgenou := tg+(td-tg)*tcote
	var tf := smoothstep(-0.72,0.72,tz)
	var tflanc := smoothstep(0.0,0.78,absf(tx))
	var tcreux := (1.0-tflanc)*smoothstep(0.0,0.8,tz)
	var tparcours := clampf(ty/0.46,0.0,1.0)
	var tchute := clampf((ty-0.46)/0.54,0.0,1.0)
	var tarc := tchute*(1.55-0.55*tchute)
	var tavance := tparcours*(1.22-0.22*tparcours)
	var tgalbe := tx*(1.0+0.38*tz*tz)
	var tlarge := absf(tgenou.x-tb.x)
	var tcible_x := tgalbe*lerpf(0.178,tlarge+0.017,tf)
	var tcible_z := lerpf(tb.z-0.131*tz,tgenou.z-0.048+0.107*tcreux,tf)
	var tplissement := sin(17.0*tx+6.0*tz+4.0*ty)+0.48*sin(27.0*tx-9.0*ty)
	var tpli := tplissement*(0.003+0.005*tchute)*smoothstep(0.0,0.3,ty)
	var tangle := (0.104+tuile+0.011*tplissement)*tarc
	var tox := tb.x+lerpf(0.146*tx,tcible_x,tavance)+tx*(0.68*tangle+tuile+tpli-0.012*tchute*tchute*tf)
	var toz := lerpf(tb.z-0.147*tz,tcible_z,tavance)-tz*((0.35+0.77*tf)*tangle+tuile+tpli)
	# Le buste penche en avant. Rejoindre le dos sous le cordon,
	# puis libérer progressivement le volume du bassin.
	var tlombes := smoothstep(0.06,0.93,-tz)*(1.0-smoothstep(0.0,0.55,ty))
	toz -= 0.065*tlombes
	var thaut := Vector3(tb.x-0.09,tb.y-0.035,tb.z)
	var thaut_d := Vector3(tb.x+0.09,tb.y-0.035,tb.z)
	var tjambe_g := hauteur_membre(tox,toz,thaut,tg,0.116,0.056,6.1)
	var tjambe_d := hauteur_membre(tox,toz,thaut_d,td,0.116,0.056,6.1)
	var ttibia_g := hauteur_membre(tox,toz,tg,tt,0.031,0.001,10.0)
	var ttibia_d := hauteur_membre(tox,toz,td,tu,0.041,-0.017,11.0)
	var tmilieu := raccord_membre(ttibia_g,ttibia_d)
	var tmont := raccord_membre(maxf(tjambe_g,tjambe_d),tmilieu)
	var tpli_centre := sin(11.0*tx+19.0*ty-1.6)+0.6*sin(28.0*ty-9.0*tx)
	var tvol := (0.006+0.012*tcreux)*tpli_centre*smoothstep(0.15,0.65,ty)
	var tdos := lerpf(tb.y+0.060,0.106,smoothstep(0.0,0.58,ty))
	var tgalet := lerpf(tdos,maxf(0.063,tmont+tvol),smoothstep(-0.51,0.22,tz))
	var tcol := tb.y+0.073-0.024*smoothstep(0.0,0.94,-tz)-0.011*tlombes
	var tprofil := lerpf(tcol,tgalet,smoothstep(0.0,0.20,ty))
	var tsol := 0.002+0.004*absf(tplissement)
	var tpliage := smoothstep(-0.095,1.0,tchute)
	var tsillon := smoothstep(0.36,0.68,ty)*(1.0-smoothstep(0.75,1.0,ty))
	var tpont := sin(16.0*ty+5.0*tx+2.7)*tsillon*tcreux
	toz += 0.011*tpont+0.024*tcreux*tchute
	var toy := lerpf(tprofil+tuile+tpli,tsol,tpliage)-0.007*tpont
	# Le tibia le plus avancé tire un pli oblique. L'autre se lit
	# derrière à droite, avec un deuxième pli qui s'y termine.
	var tzone := smoothstep(0.61,0.95,tz)*smoothstep(0.48,0.61,ty)
	var tcroix := ty-0.735-0.22*tx
	var tpli_g := 1.0-smoothstep(0.0,0.155,absf(tcroix))
	var tpli_d := (1.0-smoothstep(0.0,0.14,absf(ty-0.71+0.235*tx)))*smoothstep(0.02,0.43,tx)
	var tpli_haut := 1.0-smoothstep(0.0,0.11,absf(tcroix+0.15))
	var tride := (0.038*tpli_g+0.028*tpli_d-0.012*tpli_haut)*tzone
	toz -= tride
	toy += 0.65*tride*(1.0-smoothstep(0.81,1.0,ty))
	# Sous chaque genou la pente rentre, puis l'ourlet s'étale.
	var tcoude := smoothstep(0.46,0.76,ty)*(1.0-smoothstep(0.76,0.98,ty))
	tox += tx*(0.010*tarc*tarc-0.006*tcoude)
	toz += 0.008*tcoude*tflanc*tf
	# Le bord repose sur la pointe de la chaussure avancée.
	var tchausse := smoothstep(0.68,0.94,tz)*(1.0-smoothstep(0.025,0.29,absf(tx-0.41)))
	toy += 0.021*tchausse*smoothstep(0.76,0.99,ty)
	return Vector3(tox,toy,toz)

static func pan_plie(pp: Vector3, pr: Vector3, pb: Vector3, pg: Vector3, pd: Vector3, pt: Vector3, pu: Vector3, pc: float, bord_libre: float, contact_sol: float) -> Vector3:
	var tflex := en_tailleur(pb,pg,pd,contact_sol)
	if tflex <= 0.0:
		return pan_initial(pp,pr,pb,pg,pd,pt,pu,pc,bord_libre,contact_sol)
	var taccord := 1.0-smoothstep(0.97,1.015,pr.y)
	var tposition := pp
	if pc == 4.0:
		# Sur le devant, le nœud fait suite au ruban enroulé et le
		# brin libre s'incline dans le creux, à l'écart de la cuisse.
		var tbrin := clampf((1.04-pr.y)/0.29,0.0,1.0)
		tposition = Vector3(pr.x*(1.0-0.20*tbrin),pb.y+0.106-0.057*tbrin,pb.z-0.191-0.042*tbrin)
		taccord = 1.0-smoothstep(0.99,1.015,pr.y)
	else:
		var tcoord := coupe_tailleur(pr,pc,bord_libre)
		tposition = relief_tailleur(tcoord,pb,pg,pd,pt,pu,pc)
	var tbut := pp+(tposition-pp)*taccord
	if tflex >= 1.0:
		return tbut
	var tancien := pan_initial(pp,pr,pb,pg,pd,pt,pu,pc,bord_libre,contact_sol)
	return tancien+(tbut-tancien)*tflex

# Tangentes du même patron, dans le sens du tour puis de la chute.
static func normale_tailleur(tn: Vector3, tr: Vector3, tb: Vector3, tg: Vector3, td: Vector3, tt: Vector3, tu: Vector3, tc: float, tl: float, ta: float) -> Vector3:
	var tv := coupe_tailleur(tr,tc,tl)
	var tcentre := relief_tailleur(tv,tb,tg,td,tt,tu,tc)
	var tlat := relief_tailleur(tv+Vector3(tv.z,0.0,-tv.x)*0.065,tb,tg,td,tt,tu,tc)-tcentre
	# Différence centrée sur la largeur d'un pli. Éviter qu'une
	# petite ride inverse la normale entre deux rangées successives.
	var tpas := 0.093
	var tdevant := relief_tailleur(Vector3(tv.x,minf(1.0,tv.y+tpas),tv.z),tb,tg,td,tt,tu,tc)
	var tderriere := relief_tailleur(Vector3(tv.x,maxf(0.0,tv.y-tpas),tv.z),tb,tg,td,tt,tu,tc)
	var trad := tdevant-tderriere
	var tpente := tlat.cross(trad)
	if tpente.dot(tpente) < 0.000000000000001:
		return tn
	var tface := smoothstep(0.04,0.68,tv.z)
	var tpoids := ta*(1.0-smoothstep(0.895,0.993,tr.y))
	var tdir := tpente.normalized()
	tdir.z = lerpf(tdir.z,minf(tdir.z,0.08),tface)
	return (tn+(tdir-tn)*tpoids).normalized()

# Ramener les chevilles sous les tibias croisés. La semelle garde son
# appui, le mollet et le revers du pantalon s'inclinent vers l'intérieur.
static func dessous_tailleur(tj: Vector3, tf: float) -> Vector3:
	var tpli := smoothstep(0.0,0.155,tj.y)
	return Vector3(tj.x,tj.y-0.093*tpli*tf,tj.z+0.052*tpli*tf-0.069*tf*(1.0-tpli))

static func manche_pliee(pm: Vector3, pn: Vector3, pr: Vector3) -> Vector3:
	# Les normales du retour intérieur sont tournées vers la peau.
	var pretour := smoothstep(0.915,0.918,pr.y-0.045*pr.z)
	var prepli := 1.0-smoothstep(0.916,0.982,pr.y)
	var pdedans := (1.0-smoothstep(0.925,0.935,pr.y))*pretour
	return pm+pn*lerpf(-0.026,0.034,pdedans)*prepli-Vector3(0.0,0.008*prepli,0.0)

# La tunique courte possède déjà deux jambes d'étoffe. Déplier les
# anneaux de hanche et de genou jusqu'au revers sur le mollet.
static func pied_plie(pj: Vector3, pr: Vector3, pg: Vector3, pd: Vector3, pt: Vector3, pu: Vector3, tissu: float) -> Vector3:
	var py := pr.y
	var pfinal := Vector3(pj.x,pj.y,pj.z)
	if py > 0.18:
		var pcote := smoothstep(-0.005,0.005,pr.x)
		var pk := pg+(pd-pg)*pcote
		var pv := pt+(pu-pt)*pcote
		if tissu == 5.0 and py > 0.59 and py < 0.99:
			var paxe := (pk-pv).normalized()
			var plat := Vector3(0.0,0.0,-1.0).cross(paxe).normalized()
			var pprof := plat.cross(paxe)
			var prond := smoothstep(0.59,0.95,py)
			var pmil := lerpf(0.37,0.97,prond)
			var prad := Vector3(pr.x-lerpf(0.09,0.07,prond)*signf(pr.x),0.0,pr.z+0.012*(1.0-prond)).normalized()
			pfinal = pv+(pk-pv)*pmil+(plat*prad.x+pprof*prad.z)*lerpf(0.074,0.012,smoothstep(0.82,0.95,py))
		if tissu == 16.0:
			var psous := smoothstep(0.29,0.37,py)
			pfinal = pj+(pv+(pk-pv)*0.488-pj)*(0.994*psous)
		var prepli := smoothstep(0.46,0.58,absf(pg.x-pd.x))*(1.0-smoothstep(0.28,0.39,pg.y))
		var ptibia := prepli*smoothstep(0.18,0.30,py)*(1.0-0.86*smoothstep(0.7,0.96,py))
		pfinal += Vector3(-0.30*pfinal.x*ptibia,-0.068*ptibia,0.092*ptibia)
	return Vector3(pfinal.x,maxf(0.001,pfinal.y),pfinal.z)

static func noeud_plie(ps: Vector3, pr: Vector3) -> Vector3:
	var pancrage := (1.0-smoothstep(1.397,1.495,pr.y))*(1.0-smoothstep(-0.093,-0.045,pr.z))
	return ps-Vector3(0.0,0.0,0.044*pancrage)
