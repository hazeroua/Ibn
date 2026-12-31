extends RefCounted
## Patron de contrôle et de tirage. coudre_pose.mjs traduit ces mêmes
## expressions dans le langage du nuanceur, sans donnée supplémentaire.

static func part_pliee(pb: Vector3, pg: Vector3, pd: Vector3, contact_sol: float) -> float:
	var a_sol := 1.0-smoothstep(0.69,0.835,pb.y)
	var a_selle := (1.0-contact_sol)*(1.0-smoothstep(0.826,0.89,pb.y))
	return maxf(a_sol,a_selle)

static func pan_plie(pp: Vector3, pr: Vector3, pb: Vector3, pg: Vector3, pd: Vector3, pt: Vector3, pu: Vector3, pc: float, bord_libre: float, contact_sol: float) -> Vector3:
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
