extends Node3D
## Rejoue les poses dans le moteur puis applique le patron aux sommets
## pondérés. --avant reprend le calcul cylindrique de la version de départ.
const Plis := preload("res://corps/outils/patron_plie.gd")
const Attaches := preload("res://corps/outils/attaches_plis.gd")
const CAS := ["tailleur","siège","talons","prosternation","selle","accroupi","vente au sol"]
const REPERES := [0.0,0.0,28.7,24.5,0.0,20.95,0.0]
const RACINE := "res://corps/donnees/"
var temoin := "--tambour" in OS.get_cmdline_user_args()
var tailleur := "--tailleur" in OS.get_cmdline_user_args() or temoin
var pacte := "--serment" in OS.get_cmdline_user_args()
var avant := "--avant" in OS.get_cmdline_user_args()
var court := "--court" in OS.get_cmdline_user_args()
var lot := -1
var couper := "--couper" in OS.get_cmdline_user_args()
var reprises: FileAccess
const Indices := preload("res://corps/indices_plis.gd")
var mesures: FileAccess
var preparation_us := 0
var prepares := 0
var avant_faces := 0
var apres_faces := 0
var max_faces := 0.0
var appels := 0
var bornee := true
var total := 0
var echecs := 0
var debut := Time.get_ticks_msec()
var pire := 0.0
var peau := 0
var pied := 0.0
var isoles := 0

class Pose:
	var t: Array[Transform3D] = []
	var h: PackedVector3Array
	var b: Vector3
	var g: Vector3
	var d: Vector3
	var pg: Vector3
	var pd: Vector3
	var sol: float
	var part: float
	var pression: Vector2

	func lire(c: CorpsAnime, k: int) -> void:
		var s := c.squelette
		var m := c._drape
		sol = float(k!=4)
		b = s.get_bone_global_pose(m._bassin).origin
		g = s.get_bone_global_pose(m._genou_g).origin
		d = s.get_bone_global_pose(m._genou_d).origin
		pg = s.get_bone_global_pose(m._pied_g).origin
		pd = s.get_bone_global_pose(m._pied_d).origin
		part = Plis.part_pliee(b,g,d,sol)
		pression = m.pression
		for cote: String in ["G","D"]:
			h.append(s.get_bone_global_pose(s.find_bone("cuisse"+cote)).origin)
		for i in s.get_bone_count():
			t.append(s.get_bone_global_pose(i)*m.maille.skin.get_bind_pose(i))

	func appuis() -> PackedVector3Array:
		var echantillons := PackedVector3Array()
		for cote in 2:
			var rotule := g if cote==0 else d
			var hanche := h[cote]
			var axe := (rotule-hanche).normalized()
			var haut := Vector3.UP.slide(axe).normalized()
			for u: float in [.53,.84]:
				echantillons.append(hanche.lerp(rotule,u)+haut*lerpf(.089,.065,u))
		return echantillons

	func cylindre(p: Vector3, r: Vector3, zone: int) -> Vector3:
		if r.y>=.955:
			return p
		var axe := Vector2(r.x,r.z).normalized()
		var bas := clampf((.49-r.y)/.405,0,1)
		var a := g.lerp(pg,bas)
		var u := d.lerp(pd,bas)
		var ag := Vector2(a.x-b.x,a.z-b.z)
		var ad := Vector2(u.x-b.x,u.z-b.z)
		var cote := smoothstep(-.092,.092,(ag-ad).dot(axe))
		var contact := maxf(ag.dot(axe),ad.dot(axe))+.091-.013*bas
		contact += .028 if zone==5 or zone==8 else (.020 if zone==10 else 0.0)
		var glisse := ad.lerp(ag,cote).dot(axe.orthogonal())*.82*smoothstep(0,.105,contact-Vector2(r.x,r.z).length()+.035)
		var rayon := maxf(contact,Vector2(r.x,r.z).length())
		var tour := axe*rayon+axe.orthogonal()*glisse
		var y := r.y+lerpf(u.y,a.y,cote)-lerpf(.49,.085,bas)+.07*absf(a.z-u.z)*bas+.12*maxf(0,rayon-.23)
		y += maxf(0,.4-b.y+lerpf(d.y,g.y,cote))*.19*(1-bas)
		return p.lerp(Vector3(b.x+tour.x,maxf(.014,y),b.z+tour.y),clampf((.955-r.y)/.465,0,1))

func _ready() -> void:
	_faire.call_deferred()

func _faire() -> void:
	var cam := Camera3D.new()
	add_child(cam)
	cam.position = Vector3(0,1,2.5)
	cam.make_current()
	var dossier := "res://corps/outils/sortie"
	DirAccess.make_dir_recursive_absolute(dossier)
	for opt in OS.get_cmdline_user_args():
		if opt.begins_with("--lot="):
			lot = int(opt.get_slice("=",1))
	var fichier := "plis_avant" if avant else "plis"
	if tailleur:
		fichier = "tambour" if temoin else "tailleur"
	if pacte:
		fichier = "plis_serment"
	if lot>=0:
		fichier += "_"+str(lot)
	mesures = FileAccess.open(dossier.path_join(fichier+".csv"),FileAccess.WRITE)
	mesures.store_line("tenue,pose,niveau,ecart_cuisse_mm,peau_visible,pied_min_mm,pieces_isolees,doigts_mm,ourlet_mm,marge_mm,creux_mm,pente_deg,cassure_deg,ceinture_mm,brin_mm")
	if couper:
		reprises = FileAccess.open(dossier.path_join("reprises%d.txt" % lot),FileAccess.WRITE)
	var profils: Dictionary = {"heros":["heros"]}
	for g: Dictionary in (load(RACINE+"gens.res") as CatalogueGensCorps).gens:
		var nom := str(g.nom)
		profils[nom] = []
		for x: Dictionary in g.tenues:
			for i in 4:
				profils[nom].append("%s_%s_%d" % [nom,x.nom,i])
	var rang := -1
	for nom: String in profils:
		rang += 1
		if pacte and nom not in ["heros","apprenti"]:
			continue
		if lot>=0 and rang%5!=lot:
			continue
		if court and nom not in ["heros","apprenti","porteur","tisseuse","forgeron","mere","lettre","ancien","boulanger"]:
			continue
		var c := preload("res://corps/corps_heros.tscn").instantiate() as CorpsAnime if nom=="heros" else Corps.passant(40,{"profil":StringName(nom),"variante":0}) as CorpsAnime
		add_child(c)
		c._manuel = true
		c._paumes.temoin = temoin or avant
		if pacte:
			var geste := preload("res://recit/serment.gd").new()
			geste.installer(c,nom=="apprenti")
			geste.cible = to_global(Vector3(-.297,.302,-.29))
			geste.active = true

		var poses: Array[Pose] = []
		for k in (1 if tailleur or pacte else CAS.size()):
			c.vente_assise = k==6
			if REPERES[k]>0:
				c.poser(&"debout")
				for j in 35:
					c.animer(Vector3.ZERO,true,1.0/30)
				c.prier(REPERES[k]-.80)
				for j in 24:
					c.animer(Vector3.ZERO,true,1.0/30)
			else:
				c.poser(&"assis_siege" if k==1 else (&"en_selle" if k==4 else &"assis"))
			if avant:
				c._paumes.active = false
			if REPERES[k]==0:
				for j in 35:
					c.animer(Vector3.ZERO,true,1.0/30)
			var pose := Pose.new()
			c.squelette.skeleton_updated.connect(pose.lire.bind(c,k),CONNECT_ONE_SHOT)
			c.squelette.advance(.01)
			await get_tree().process_frame
			await get_tree().process_frame
			if pose.t.is_empty():
				push_error("Squelette non évalué")
				get_tree().quit(2)
				return
			poses.append(pose)
		for nom_tenue: String in profils[nom]:
			if pacte and nom_tenue not in ["heros","apprenti_ceinte_2"]:
				continue
			if court and nom_tenue!=profils[nom][0] and nom_tenue!="apprenti_ceinte_2":
				continue
			for fin in [true,false]:
				var m := load(RACINE+("fins/" if fin else "")+"three_"+nom_tenue+".res") as ArrayMesh
				if not avant and not temoin and not couper:
					_tailleur(m,fin,poses,nom_tenue)
					if tailleur or pacte:
						continue
				var a := m.surface_get_arrays(0)
				var niveaux: Array[PackedInt32Array] = [a[Mesh.ARRAY_INDEX]]
				if fin:
					for loin: ArrayMesh in m.get_meta(&"distances"):
						niveaux.append(loin.surface_get_arrays(0)[Mesh.ARRAY_INDEX])
				else:
					niveaux.append_array(Indices.niveaux_legers(m))
					if not avant:
						Indices.entrepoints(a)
				var anciens := PackedInt32Array()
				for f in niveaux:
					anciens.append(f.size()/3)
				var portees: Array[PackedVector3Array] = []
				var positions: Array[PackedVector3Array] = []
				for pose in poses:
					portees.append(pose.appuis())
					positions.append(_placer(a,pose))
				if couper:
					var coupe := preload("res://corps/outils/coupe_plis.gd").new(a,m.surface_get_array_len(0))
					for i in range(1 if fin else 0,niveaux.size()):
						var lignes := coupe.reprendre(niveaux[i],positions,portees,.078)
						if not lignes.is_empty():
							reprises.store_line("%s %d %s" % [nom_tenue,i+(0 if fin else 6),lignes])
				elif not avant:
					for i in niveaux.size():
						var k := i+(0 if fin else 6)
						if Indices.Reprises.COUTURES.get(nom_tenue,{}).has(k):
							Indices.appliquer(niveaux[i],PackedInt32Array(Indices.Reprises.COUTURES[nom_tenue][k]))
				if not couper:
					_verifier_indices(m,a,fin,niveaux,anciens)
				var attaches: Array[Attaches] = []
				for f in niveaux:
					attaches.append(Attaches.new(a,f))
				for k in (1 if tailleur or pacte else CAS.size()):
					if (k==0 or k==6) and not (temoin or avant or couper):
						continue
					var points := positions[k]
					for niveau in niveaux.size():
						_verifier(nom_tenue,k,niveau+(0 if fin else 6),attaches[niveau],points,poses[k])
		c.free()
		print(nom," ",total," cas, ",echecs," échecs")
	mesures.close()
	if couper:
		reprises.close()
	print("Plis ",total," cas, ",echecs," échecs, cuisse ",pire," peau ",peau," sol ",pied," isolés ",isoles," en ",Time.get_ticks_msec()-debut," ms")
	if prepares>0:
		print("Préparation ",preparation_us," us pour ",prepares," mailles")
	print("Triangles ",avant_faces," -> ",apres_faces," sur ",appels," surfaces, écart maximal ",max_faces*100,"%")
	get_tree().quit(int(echecs>0 or not bornee or total==0))

func _tailleur(m: ArrayMesh,fin: bool,poses: Array[Pose],nom: String) -> void:
	var modeles: Array[ArrayMesh] = [m]
	if fin:
		modeles.append_array(m.get_meta(&"distances"))
	var plies: Array = Indices.reserver(m,modeles) if fin else [Indices.leger(m)]
	for i in modeles.size():
		var depart := Time.get_ticks_usec()
		var pan := preload("res://corps/tailleur.gd").preparer(plies[i],not fin)
		preparation_us += Time.get_ticks_usec()-depart
		prepares += 1
		var a := pan.surface_get_arrays(0)
		var niveaux: Array[PackedInt32Array] = [a[Mesh.ARRAY_INDEX]]
		var anciens: Array[PackedInt32Array] = [modeles[i].surface_get_arrays(0)[Mesh.ARRAY_INDEX]]
		if not fin:
			niveaux.append_array(Indices.niveaux_legers(pan))
			anciens.append_array(Indices.niveaux_legers(m))
		for j in niveaux.size():
			var f := niveaux[j]
			var actuel := f.size()/3
			var reference := anciens[j].size()/3
			var variation := absf(float(actuel-reference)/reference)
			if tailleur or pacte:
				avant_faces += reference
				apres_faces += actuel
				appels += pan.get_surface_count()
			max_faces = maxf(max_faces,variation)
			var indices_plies: int = plies[i].surface_get_array_index_len(0) if j==0 else Indices.niveaux_legers(plies[i])[j-1].size()
			if f.size()!=indices_plies or variation>.02 or pan.get_surface_count()!=1:
				bornee = false
				push_error("Budget dépassé "+nom)
			var modele := Attaches.new(a,f)
			_verifier(nom,0,i if fin else 6+j,modele,_placer(a,poses[0]),poses[0])
			if poses.size()>1:
				_verifier(nom,6,i if fin else 6+j,modele,_placer(a,poses[6]),poses[6])

# Contrôler aussi les tableaux compacts effectivement envoyés au moteur.
func _verifier_indices(m: ArrayMesh,a: Array,fin: bool, niveaux: Array[PackedInt32Array],anciens: PackedInt32Array) -> void:
	var modeles: Array[ArrayMesh] = [m]
	var legers: Array[PackedInt32Array] = []
	if fin:
		modeles.append_array(m.get_meta(&"distances"))
		if not avant:
			modeles = Indices.reserver(m,modeles)
	else:
		var simple := m if avant else Indices.leger(m)
		legers.append(simple.surface_get_arrays(0)[Mesh.ARRAY_INDEX])
		legers.append_array(Indices.niveaux_legers(simple))
		bornee = bornee and simple.get_surface_count()==1
	for i in niveaux.size():
		var f := niveaux[i]
		var attendu := anciens[i]
		var actuel := f.size()/3
		var variation := absf(float(actuel-attendu)/attendu)
		avant_faces += attendu
		apres_faces += actuel
		max_faces = maxf(max_faces,variation)
		appels += 1
		var bon := variation<=.02
		if fin:
			var pan := modeles[i]
			bon = bon and pan.get_surface_count()==1 and pan.surface_get_array_index_len(0)==f.size()
			if actuel!=attendu and bon:
				var abr := pan.surface_get_arrays(0)
				var raccourci: PackedInt32Array = abr[Mesh.ARRAY_INDEX]
				var ref: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
				var r: PackedFloat32Array = abr[Mesh.ARRAY_CUSTOM0]
				for j in f.size():
					if f[j]!=raccourci[j]:
						for k in 4:
							if ref[4*f[j]+k]!=r[4*raccourci[j]+k]:
								bon = false
		else:
			bon = bon and legers[i]==f
		if not bon:
			bornee = false
			push_error("Écart de géométrie %s niveau %d" % [m.resource_path,i])

func _placer(a: Array, pose: Pose) -> PackedVector3Array:
	var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX].duplicate()
	var r: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var poids: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
	var os: PackedInt32Array = a[Mesh.ARRAY_BONES]
	var normales: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	var appui_g := pose.g-Vector3.UP*pose.pression.x
	var appui_d := pose.d-Vector3.UP*pose.pression.y
	for i in p.size():
		var piece := roundi(uv[i].y)
		var j := 4*i
		var pr := Vector3(r[j],r[j+1],r[j+2])
		var q := Vector3.ZERO
		var n := Vector3.ZERO
		for l in range(j,j+4):
			if poids[l]>0:
				q += (pose.t[os[l]]*p[i])*poids[l]
				if piece==2:
					n += (pose.t[os[l]].basis*normales[i])*poids[l]
		if piece==5 and pr.y>.36 and pr.y<1.46:
			var part := smoothstep(.36,.86,pr.y)*(1-smoothstep(1.07,1.36,pr.y))
			var v := Vector2(pr.x,pr.z).rotated(signf(pr.x)*part*clampf((.26-pr.z)*2.55,0,1.08))
			q += Vector3(v.x-pr.x,0,v.y-pr.z)
			pr = Vector3(v.x,pr.y,v.y)
		if piece in [1,4,5,8,10] and pr.y<1.015:
			var ancien := pose.cylindre(q,pr,piece)
			if avant:
				q = ancien
			elif temoin:
				q = ancien.lerp(Plis.pan_initial(q,pr,pose.b,appui_g,appui_d,pose.pg,pose.pd,piece,r[j+3],pose.sol),pose.part)
			else:
				q = ancien.lerp(Plis.pan_plie(q,pr,pose.b,appui_g,appui_d,pose.pg,pose.pd,piece,r[j+3],pose.sol),pose.part)
		elif not avant:
			if piece==9:
				q = q.lerp(Plis.pied_plie(q,pr,appui_g,appui_d,pose.pg,pose.pd,roundf(uv[i].x)),pose.part)
				if not temoin:
					q = Plis.dessous_tailleur(q,Plis.en_tailleur(pose.b,pose.g,pose.d,pose.sol))
			if piece==2 and pr.y<.982:
				q = q.lerp(Plis.manche_pliee(q,n.normalized(),pr),pose.part)
			if piece==6:
				q = q.lerp(Plis.noeud_plie(q,pr),pose.part)
		p[i] = q
	return p

func _visible(q: Vector3, f: PackedInt32Array, p: PackedVector3Array) -> bool:
	for direction: Vector3 in [Vector3(0,.35,-1),Vector3(-1,.35,-.3),Vector3(1,.35,-.3),Vector3.UP]:
		var couvert := false
		for j in range(0,f.size(),3):
			var a := p[f[j]]
			var b := p[f[j+1]]
			var c := p[f[j+2]]
			if q.y>maxf(a.y,maxf(b.y,c.y)):
				continue
			if Geometry3D.ray_intersects_triangle(q,direction,a,b,c)!=null:
				couvert = true
				break
		if not couvert:
			return true
	return false

func _verifier(nom: String,k: int,niveau: int,modele: Attaches,p: PackedVector3Array,pose: Pose) -> void:
	if pacte and k!=0:
		return
	var minimum := INF
	for v in modele._pieds:
		minimum = minf(minimum,p[v].y)
	var bas := modele._robe+modele._dessous
	var trou := 0.0
	for q in pose.appuis():
		trou = maxf(trou,Attaches.proche(q,modele._robe,p))
	var visible_peau := 0
	for v: int in modele._mollets:
		if _visible(p[v],bas,p):
			visible_peau += 1
	var loin := "" if couper else modele.isoles(p,.026+.003*niveau)
	var doigts := 0.0
	if k in [0,1,2,6] and niveau==0:
		doigts = modele.mains(p)
		if k==0 and (court or pacte):
			print(nom," ",pose.pression," G ",modele.mains(p,-1.0)," D ",modele.mains(p,1.0))
	total+=1
	pire=maxf(pire,trou)
	peau+=visible_peau
	pied=minf(pied,minimum)
	isoles+=int(not loin.is_empty())
	var ourlet := 0.0
	if k==0 or k==6:
		for i in modele._ourlet:
			ourlet = maxf(ourlet,p[i].y)
	var faute := trou>.09 or visible_peau>0 or minimum<0 or (k!=4 and minimum>.015) or not is_finite(minimum) or not loin.is_empty()
	faute = faute or doigts>0 or doigts<-.025 or ourlet>.05
	var detail := ",,,,,,"
	if (k==0 or k==6) and not couper:
		var relief := preload("res://corps/outils/controle_tailleur.gd").new()
		relief.mesurer(modele,p,pose)
		faute = faute or relief.refus(niveau)
		detail = relief.ligne()
	echecs+=int(faute)
	mesures.store_line("%s,%s,%d,%.2f,%d,%.2f,%s,%.2f,%.2f" % [nom,CAS[k],niveau,trou*1000,visible_peau,minimum*1000,loin,doigts*1000,ourlet*1000]+detail)
