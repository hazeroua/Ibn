extends Node3D
## Mesurer les sommets rendus, après mélange des poses et des poids des os.
const Couture := preload("res://corps/couture/personne.gd")
const Plis := Couture.Plis
const ATTENDUS := {
	"ferme":["capuche","revers D","revers G"],"cavalier":["capuche","revers D","revers G"],
	"ouvert":["revers D","revers G"],
	"voile":["voile","retour"],"haik":["voile","retour"],"foulard":["voile","retour"],
	"capuchon":["capuchon"],"tablier":["tablier"],"cuir":["tablier"],
	"gilet":["gilet_dos","gilet_g","gilet_d"]
}
var foulees := "--foulees" in OS.get_cmdline_user_args()
var dt := 1./60. if foulees else 1./30.
const CAPES := ["cavalier","ouvert","ferme"]
const ETATS := ["repos","marche","course","arret","tour","saut","selle","banc","tailleur","regard"]
var erreurs := {}
var total := 0
var os: Array[Transform3D]=[]
var reference := {}
var pic := 0.
var profils := 0
var retour := 0.
var en_vol := {}
var jeu := 0.
var trace := "--detail" in OS.get_cmdline_user_args()

func _ready() -> void:
	_jouer.call_deferred()

func _jouer() -> void:
	get_tree().physics_interpolation=false
	var cam := Camera3D.new()
	add_child(cam)
	cam.position=Vector3(0,1.3,2)
	cam.make_current()
	Couture.precharger()
	for nom in Couture._collection:
		if (foulees or "--seul" in OS.get_cmdline_user_args()) and nom!="heros":
			continue
		if foulees:
			for phase: float in [0.,.11,.23,.38,.53,.72,.95]:
				await _defiler(nom,false,phase)
				if not en_vol.is_empty(): erreurs["sans retour "+str(phase)]=en_vol.duplicate()
				en_vol.clear()
		else:
			await _defiler(nom)
	if not foulees and "--seul" not in OS.get_cmdline_user_args():
		for nom in Couture._simples:
			await _defiler(nom,true)
		if profils!=20: erreurs["tenues absentes"]=profils
		_rue()
	if not en_vol.is_empty(): erreurs["sans retour"]=en_vol
	for e in erreurs:
		print("REFUS ",e," ",erreurs[e])
	print("TEST ",total," mesures, course %.2f degrés, jeu au mollet %.1f mm, retour %.3f s"%[pic,1000*jeu,retour])
	print("VERDICT retombée ",erreurs.size()," refus")
	get_tree().quit(int(not erreurs.is_empty() or total==0))

func _lire(s: Skeleton3D) -> void:
	os.clear()
	for i in s.get_bone_count():
		os.append(s.get_bone_global_pose(i))

func _rue() -> void:
	var vus := {}
	for i in Foule.RESERVE:
		var options := Couture.tenue_de_rue(Foule.PROFILS,i,Foule.METIERS)
		var manteau: bool=options.dessus
		var c := Couture.passant(i,options)
		var coupe: String=c.get_meta("dessus")
		var m := (c.get_node(^"Squelette/Chair") as MeshInstance3D).mesh
		if m.get_meta(&"port")=="rejete" or m.get_surface_count()==0 or (m.get_meta(&"port") in CAPES)!=manteau:
			erreurs["tenue de rue "+str(i)]=coupe
		if coupe!="":
			if vus.has(coupe) or coupe=="heros": erreurs["doublon"]=coupe
			vus[coupe]=true
		c.free()
	if vus.size()!=3 or not vus.has_all(["ancien","marchand","paysan_berger"]): erreurs["fréquence"]=vus
	print("TEST réserve ",Foule.RESERVE," ",vus)

func _defiler(nom: String,simple := false,phase := .23) -> void:
	profils+=1
	var c := Couture.passant(42,{"profil":nom,"dessus":false}) if simple else Couture.creer(nom)
	if simple: nom+="_simple"
	c._manuel=true
	c.phase=phase
	add_child(c)
	var s := c.squelette
	var p := s.get_node(^"Pans") as Plis
	var port: String=p.niveaux[0].get_meta("port")
	if port=="rejete": erreurs["étole portée"]=nom
	var lots := []
	for i in 4:
		var lot := _reperer(p.niveaux[2*i+1],port)
		lots.append(lot)
		if not lot.bords.has_all(["dos","pan"]) or (port in CAPES)!=lot.bords.has("cape"):
			erreurs["pièce manquante "+nom]=i
		for piece: String in ATTENDUS.get(port,[]):
			if not lot.bords.has(piece): erreurs["pièce manquante "+nom+" "+piece]=i
	s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	s.skeleton_updated.connect(_lire.bind(s))
	var cadence := 2 if foulees else 1
	for etat: String in ETATS:
		if foulees and etat=="tour": break
		c.poser({"selle":&"en_selle","banc":&"assis_siege","tailleur":&"assis"}.get(etat,&"debout"))
		var vitesse: float={"marche":1.4,"course":5.8,"tour":2.,"saut":3.}.get(etat,0.)
		if etat=="regard":
			c.regarder(c.global_position+Vector3(3,2,.5))
		var lus := 0
		for k in range(36*cadence):
			if etat=="tour" and k<12:
				c.rotate_y(PI/12)
			var v := Vector3.FORWARD*vitesse
			if etat=="saut":
				v.y=4.-k*.3
			os.clear()
			c.animer(v,etat!="saut" or k>=26,dt)
			await get_tree().process_frame
			if os.is_empty():
				if c._attente<=0.: erreurs[nom+" sans pose "+etat]=k
				continue
			lus+=1
			var liens: Array[Transform3D]=[]
			for j in os.size():
				liens.append(os[j]*p.habit.skin.get_bind_pose(j))
			for n in 4:
				_evaluer(nom,p,lots[n],liens,n,etat,k)
		if lus<10: erreurs[nom+" poses "+etat]=lus
	c.free()

func _reperer(m: ArrayMesh,port: String) -> Dictionary:
	var a := m.surface_get_arrays(0)
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var zones := {}
	var visibles := PackedByteArray()
	visibles.resize(uv.size())
	for j in a[Mesh.ARRAY_INDEX]: visibles[j]=1
	for i in uv.size():
		var u := uv[i]*1024.
		if u.x<=0 or not visibles[i]: continue
		var cle := ""
		if u.x<574 and u.y<570:
			cle="pan" if u.x<290 else "dos"
		elif port in CAPES:
			if u.x>578 and u.y<612:
				cle="cape"
			elif u.x>578 and u.y>616 and u.y<848 and u.x<815:
				cle="capuche"
			elif u.x>395 and u.x<573 and u.y>573 and u.y<906:
				cle="revers D" if u.y>740 else "revers G"
		elif port in ["voile","haik","foulard","capuchon"] and u.x>578:
			cle="capuchon" if port=="capuchon" else ("voile" if u.y<612 else "retour")
		elif port in ["cuir","tablier","gilet"] and u.x>578 and u.y<789:
			cle="tablier"
			if port=="gilet":
				cle="gilet_dos" if u.y<415 else ("gilet_g" if u.x>798 else "gilet_d")
		if cle=="":
			continue
		if not zones.has(cle): zones[cle]=[]
		zones[cle].append(i)
	var bords := {}
	for cle in zones:
		var y := 0.
		for i: int in zones[cle]:
			y=maxf(y,uv[i].y)
		var bord := PackedInt32Array()
		for i: int in zones[cle]:
			if uv[i].y>=y-.001:
				bord.append(i)
		bords[cle]=bord
	return {"a":a,"formes":m.surface_get_blend_shape_arrays(0),"bords":bords}

func _evaluer(nom: String,p: Plis,lot: Dictionary,liens: Array[Transform3D],n: int,etat: String,k: int) -> void:
	var a: Array=lot.a
	var v: PackedVector3Array=a[Mesh.ARRAY_VERTEX]
	var ids: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var bassin := os[1].origin
	for cle: String in lot.bords:
		var bord: PackedInt32Array=lot.bords[cle]
		var centre := Vector3.ZERO
		var maxi := -INF
		var angle := 0.
		var haut := os[3].origin
		var mini_y := INF
		var maxi_y := -INF
		var repos := Vector3.ZERO
		for i in bord:
			var q := v[i]
			for j in lot.formes.size():
				var t := p.habit.get_blend_shape_value(j)
				if t>.00001:
					q+=(lot.formes[j][0][i]-v[i])*t
			var pt := Vector3.ZERO
			for b in range(i*4,i*4+4):
				pt+=liens[ids[b]]*q*poids[b]
			if cle=="cape":
				var envol := atan2(maxf(pt.z-haut.z-.11,0.),maxf(.001,haut.y+.14-pt.y))
				angle=maxf(angle,rad_to_deg(envol))
			centre+=pt
			repos+=v[i]
			maxi=maxf(maxi,pt.z)
			mini_y=minf(mini_y,pt.y)
			maxi_y=maxf(maxi_y,pt.y)
		centre/=float(bord.size())
		repos/=float(bord.size())
		total+=1
		var id := "%s %s %d %s"%[nom,cle,n,etat]
		if trace and n==0 and (k+1)*dt>=35./30. and cle!="cape":
			print("BORD ",nom," ",etat," ",cle," ",k," %.3f %.3f %.3f %.3f %.3f"%[centre.y,mini_y,maxi_y,centre.z-bassin.z,repos.y])
		if not centre.is_finite() or mini_y<-.25 or maxi_y>2.05 or maxi-bassin.z>1.0:
			erreurs[id]=str(centre)+" image "+str(k)
		# Contrôler chaque bord dans le repère du bassin, y compris les
		# voiles courts où une distance au mollet n'aurait aucun sens.
		var entree := "%s %s %d"%[nom,cle,n]
		var relatif := centre-bassin
		if etat=="repos":
			reference[entree]=relatif
		var deviation := relatif-Vector3(reference[entree])
		if etat in ["arret","regard","repos"] and (k+1)*dt>=29./30.:
			if deviation.length()>.119 or absf(centre.y-repos.y)>.12:
				erreurs[id+" aplomb"]=deviation
		if etat in ["marche","tour","saut","course"]:
			if deviation.y>.248 or absf(deviation.z)>.68:
				erreurs[id+" envol"]=deviation
		if etat in ["banc","tailleur","selle"] and (k+1)*dt>=29./30.:
			if mini_y<-.054 or centre.y>bassin.y+maxf(.42,repos.y-.67):
				erreurs[id+" appui"]=centre
		if cle!="cape":
			if etat=="course":
				# L'écart au repos exclut le déport permanent d'un voile
				# jeté derrière la tête. Les jambes emportent les pans avant.
				var hauteur := (1.72 if cle in ["voile","capuchon","retour"] else 1.49)-repos.y
				var envol := rad_to_deg(atan2(maxf(deviation.z,0.),maxf(.10,hauteur)))
				pic=maxf(pic,envol)
				if envol>25.: erreurs[id+" angle"]=envol
			continue
		var recul := centre.z-haut.z-.11
		# Point de suspension à la surface du dos, à 11 cm de la colonne.
		# L'envol est mesuré au pli le plus en arrière, au-delà de cet appui.
		var mollet := (os[29].origin+os[53].origin).lerp(os[30].origin+os[54].origin,.36)*.5
		var ecart := maxi-mollet.z-.072
		if trace and n==0 and ((k+1)*dt>=35./30. or etat=="arret" and (k+1)%roundi(.1/dt)==0):
			print(id," ",k," h %.3f dos %.3f mollet %.3f angle %.1f repos "%[centre.y,recul,ecart,angle],repos)
		if etat=="course":
			pic=maxf(pic,angle)
			if angle>25.: erreurs[id]=angle
		if etat in ["repos","arret","regard"]:
			var bas := nom=="heros" or nom=="ancien" or nom=="marchand"
			var leve := angle>6 or (bas and ecart>.12) or centre.y>repos.y+.08
			if etat=="arret":
				if leve:
					en_vol[entree]=true
				elif en_vol.erase(entree):
					# Premier prélèvement conforme après la dernière excursion.
					retour=maxf(retour,(k+1)*dt)
					if (k+1)*dt>=1.: erreurs[id+" délai"]=retour
			if (k+1)*dt>=29./30.:
				if bas: jeu=maxf(jeu,ecart)
				if leve or (nom=="heros" and (maxi_y>.53 or mini_y<.22)):
					erreurs[id]=Vector3(centre.y,ecart,angle)
