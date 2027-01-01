extends Node3D
## node outils/godot.mjs lancer res://outils/creux.tscn 90
## Le balayage Node tourne dans la même passe, sur les volumes chargés.
## Une seule horloge physique. Seuls le rendu et le temps mort sont omis.
const DT := 1./60
const AXES := [Vector3.RIGHT,Vector3.LEFT,Vector3.BACK,Vector3.FORWARD]
var debut := Time.get_ticks_msec()
var args := OS.get_cmdline_user_args()
var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://outils/temoin_creux.json"))
var h: Heros
var ville: Node3D
var rates := 0
var aides := 0
var montes := 0
var sauts := 0
var marche := 0
var pas := 0
var a_boucher := PackedVector3Array()
var detours := PackedVector3Array()
var pire := 0
var choc := KinematicCollision3D.new()
var trouve := false

func point(nom: String) -> Vector3:
	var p: Array = lieu[nom]
	return Vector3(p[0],p[1],p[2])

func _ready() -> void:
	await get_tree().process_frame
	# Le bord du quartier donne sur le terrain extérieur. Une sortie doit
	# retrouver un vrai sol de l'autre côté des remparts.
	add_child(preload("res://terre/terre.tscn").instantiate())
	ville = preload("res://ville/ville.tscn").instantiate()
	add_child(ville)
	h = preload("res://heros/heros.tscn").instantiate()
	add_child(h)
	h.set_physics_process(false)
	h.camera.set_process(false)
	await get_tree().physics_frame
	await get_tree().physics_frame
	examiner()
	get_tree().quit(1 if rates else 0)

func poser(p: Vector3) -> void:
	h.escalade.effacer()
	h.position = p
	h.velocity = Vector3.ZERO
	h._rebord = false
	h._pivot = false
	h._direction = Vector3.ZERO
	h._poussee = 0.
	h._en_l_air = 0.
	h._saut_demande = 1.
	h.secours.effacer(p)
	h.secours.dernier = Monde.DEPART
	h.secours.rue = Monde.DEPART
	for k in 165:
		h.velocity.y -= h._gravite*DT
		h.move_and_slide()
		if h.is_on_floor(): break

func _relever() -> Dictionary:
	var solides := []
	var divers := {}
	var relief := PackedFloat32Array()
	var carte := []
	for o: CollisionShape3D in ville.find_children("*","CollisionShape3D",true,false):
		if o.disabled or not o.get_parent() is StaticBody3D: continue
		var b := o.get_parent() as StaticBody3D
		if not b.collision_layer & h.secours.DUR: continue
		var s := o.shape
		var t := o.global_transform
		var taille := t.basis.get_scale()
		var p := t.origin
		var rond := 0
		if s is BoxShape3D:
			taille *= s.size
		elif s is CylinderShape3D:
			taille *= Vector3(s.radius*2,s.height,s.radius*2)
			rond = 1
		elif s is HeightMapShape3D:
			relief = s.map_data
			carte = [s.map_width,s.map_depth,p.x,p.y,p.z,taille.x]
			continue
		else:
			divers[s.get_class()] = divers.get(s.get_class(),0)+1
			continue
		solides.append([p.x,p.y-taille.y*.5,p.z,taille.x,taille.y,taille.z,t.basis.get_euler().y,rond])
	print("Volumes ",solides.size()," autres formes soumises à Jolt ",divers)
	var entree := "res://outils/.mesure-%d.tmp"%OS.get_process_id()
	var f := FileAccess.open(entree,FileAccess.WRITE)
	if not f: return {}
	f.store_pascal_string(JSON.stringify({"solides":solides,"grille":Array(h.secours.plan.grille),"carte":carte}))
	f.store_buffer(relief.to_byte_array())
	f.close()
	var sortie := []
	var chemin := ProjectSettings.globalize_path(entree)
	var code := OS.execute("node",[ProjectSettings.globalize_path("res://outils/poches.mjs"),chemin],sortie,true)
	DirAccess.remove_absolute(chemin)
	if code!=0 or sortie.is_empty(): return {}
	var mesure: Variant = JSON.parse_string(sortie[0])
	if not mesure is Dictionary: return {}
	return mesure

func verifier(ok: bool, texte: String) -> void:
	if not ok:
		rates += 1
		printerr("ERREUR ",texte)
	else:
		print("OK ",texte)

func _temoin() -> void:
	var p := point("signet")
	var fond := point("fond")
	var bas := h.secours.reprise(h.secours.relire(fond))
	verifier(h.secours.appui(bas) and bas.distance_to(fond)>.5,"ancien signet au fond corrigé "+str(bas))
	var haut := h.secours.reprise(h.secours.relire(p))
	h.placer(haut)
	for i in 12: h._marcher(DT)
	verifier(h.is_on_floor() and h.secours.appui(h.position) and h.position.distance_to(p)<6,"signet repris "+str(h.position))
	poser(point("chute"))
	var origine := h.position
	print("Chute ",origine," carte ",h.secours.hauteur(h.secours.case_de(origine),origine.y))
	verifier(origine.distance_to(point("fond"))<.16,"fond retrouvé")
	# Témoin négatif. L'ancien saut gardait cette même hauteur.
	h.franchissement = false
	var sommet := origine.y
	for i in 76:
		h._marcher(DT,i==0)
		sommet = maxf(sommet,h.position.y)
	h.franchissement = true
	verifier(absf(sommet-origine.y-1.087)<.025,"saut seul, sommet %.3f m"%sommet)
	poser(point("chute"))
	h.camera.lacet = lieu.angle
	h.rotation.y = h.camera.lacet
	Input.action_press("avancer")
	for i in 160:
		h._marcher(DT)
		if h.escalade.phase==1.: break
	Input.action_release("avancer")
	verifier(h.position.y-sommet>.4 and h.is_on_floor() and h.position.y-origine.y>1.3 and not h.escalade.actif,"sortie du témoin par le muret "+str(h.position))
	poser(point("chute"))
	h.camera.lacet = PI
	h.rotation.y = PI
	Input.action_press("avancer")
	var quand := -1
	for i in 460:
		h._marcher(DT)
		if not h.escalade.actif: h.secours.suivre(h,h._direction,DT)
		if h.secours.fondu>0 and quand<0: quand = i+1
	Input.action_release("avancer")
	verifier(quand>=360 and quand<370 and h.position.distance_to(origine)>5 and not h.secours.voile.visible,"secours à %d pas, sortie %s"%[quand,h.position])

func examiner() -> void:
	_temoin()
	if "--temoin" in args: return
	var bilan := _relever()
	if bilan.is_empty():
		verifier(false,"pas de relevé des collisions")
		return
	print("Appuis ",bilan.appuis," zones ",bilan.grille," sous la maille ",bilan.coins," à ",Time.get_ticks_msec()-debut," ms")
	Input.action_press("avancer")
	Input.action_press("courir")
	var nombre := 0
	var fond := point("fond")
	for c: Array in bilan.cas:
		var p := Vector3(c[0],c[1],c[2])
		if p.distance_to(fond)<.18: trouve = true
		if not _partir(p,c[3],c[5]):
			if rates<26: printerr("COIN ",p," cible ",c[5]," arrivée ",h.position," phase ",h.escalade.phase," effort ",h.secours.effort)
			rates += 1
			detours.append(p)
		nombre += 1
		if nombre%400==0:print(nombre," poches, ",pas," pas en ",Time.get_ticks_msec()-debut," ms")
	Input.action_release("avancer")
	Input.action_release("courir")
	verifier(trouve,"angle de la photo découvert indépendamment du signet")
	if "--liste" in args:
		var f := FileAccess.open("res://outils/preuves/creux_a_combler.csv",FileAccess.WRITE)
		f.store_csv_line(["x","y","z","sortie"],";")
		_ligne(f,fond,"muret de la photo")
		for p in a_boucher: _ligne(f,p,"secours")
		for p in detours: _ligne(f,p,"échec")
		f.close()
	print("VERDICT creux ",nombre," départs, ",montes," escalades, ",sauts," sauts, ",marche," sorties à pied, ",aides," secours, ",rates," erreurs, max ",pire*DT," s, ",Time.get_ticks_msec()-debut," ms")

func _ligne(f: FileAccess,p: Vector3,sortie: String) -> void:
	f.store_csv_line(["%.3f"%p.x,"%.3f"%p.y,"%.3f"%p.z,sortie],";")

func _partir(p: Vector3, dir: int, cible: float) -> bool:
	poser(p+Vector3.UP*.09)
	var a := h.position
	var sens: Vector3 = AXES[dir]
	var cap := atan2(-sens.x,-sens.z)
	h.camera.lacet = cap
	h.rotation.y = cap
	var secours := false
	var grimpe := false
	var bond := false
	var ligne := false
	for i in 900:
		pas += 1
		if i>0 and i%105==0 and not h.escalade.actif:
			h.camera.lacet = cap+(floori(i/105.)%4)*PI/2.
			ligne = false
			# Si le couloir est libre, continuer vers le point le plus
			# éloigné du départ au lieu de revenir sur ses pas.
			if h.is_on_floor():
				var score := h.secours.RAYON+.08
				var t := h.global_transform.translated(Vector3.UP*.13)
				for k in 32:
					var yaw := cap+k*PI/16.
					var v := Vector3.FORWARD.rotated(Vector3.UP,yaw)*7.5
					if h.test_move(t,v,choc): v = choc.get_travel()
					var portee := (h.position+v-a).slide(Vector3.UP).length()
					if portee>score:
						h.camera.lacet = yaw
						score = portee
						ligne = true
		var saut := i==1 and cible<2.21 or (i%105==37 and not ligne and i<270)
		h._marcher(DT,saut)
		if h.escalade.actif:
			grimpe = true
			continue
		if h.velocity.y>3.: bond = true
		h.secours.suivre(h,h._direction,DT)
		if h.secours.fondu>0:
			secours = true
			continue
		if not h.is_on_floor(): continue
		var gain := h.position.y-a.y
		var trajet := (h.position-a).slide(Vector3.UP).length()
		if absf(gain)>.425 or trajet>h.secours.RAYON:
			if not secours and absf(gain)>.425 and absf(h.secours.sol(h.position)-h.position.y)>.16: continue
			pire = maxi(pire,i+1)
			if secours:
				aides += 1
				a_boucher.append(a)
			elif grimpe: montes += 1
			elif bond: sauts += 1
			else: marche += 1
			return true
	return false
