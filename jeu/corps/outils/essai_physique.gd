extends "res://corps/outils/ville_essai.gd"
## Comparer à graine et fréquence fixes. --sans-foule garde ville, héros et caméra.
const N := 600
var h: Heros
var s: Skeleton3D
var pieds := Vector2i()
var appui := Vector2i(-1,-1)
var origine := PackedVector3Array([Vector3.ZERO,Vector3.ZERO])
var os := PackedInt32Array()
var angles: Array[Quaternion] = []
var glisse := 0.0
var profondeur := 0.0
var trace := "--trace" in OS.get_cmdline_user_args()
var precedent := 0
var pic := 0.0
var pas_lus := 0
var mesure := false
@onready var sol := RayCast3D.new()
var chocs := 0
var touche := false
var cout := PackedInt64Array()
var scripts := PackedInt64Array()
var f: Foule
var charge := PackedInt64Array()

func _ready() -> void:
	Reglages.qualite = 0 if "--basse" in OS.get_cmdline_user_args() else 2
	super._ready()

func jouer() -> void:
	h = Monde.heros as Heros
	s = (h.corps as CorpsAnime).squelette
	f = get_tree().root.find_children("*","Foule",true,false)[0]
	if "--choc" in OS.get_cmdline_user_args():
		sol.free()
		await _choc()
		return
	sol.enabled = false
	sol.collision_mask = Monde.COUCHE_DECOR
	sol.target_position = Vector3.DOWN * 1.1
	add_child(sol)
	pieds = Vector2i(s.find_bone("piedG"),s.find_bone("piedD"))
	for nom: String in ["torse","brasG","brasD","avantBrasG","avantBrasD","tibiaG","tibiaD","piedG","piedD"]:
		os.append(s.find_bone(nom))
		angles.append(Quaternion.IDENTITY)
	s.skeleton_updated.connect(_lire)
	cout.resize(N)
	scripts.resize(N)
	charge.resize(N)
	Heure.regler(10.0)
	Heure.set_process(false)
	var textures := 0
	for nom: String in ["sillons","tissages"]:
		for im in (load("res://corps/donnees/"+nom+".res") as Planches).images:
			textures += im.get_data_size()
	print("Textures partagées (octets) ",textures)
	voir("marches de la ville indexées",not (h.corps as CorpsAnime)._pieds._marches.cases.is_empty(),(h.corps as CorpsAnime)._pieds._marches.cases.size())
	await _trajet("marché", Vector3(30,12,72),0.0)
	voir("appuis mesurés",pas_lus > 3,pas_lus)
	voir("dérive maximale en mm",glisse < 0.02,glisse*1000)
	voir("pénétration en mm",profondeur < 0.02,profondeur*1000)
	voir("articulations, rad/s",pic < 35.0,pic)
	voir("contacts humains distincts",chocs==0,chocs)
	if "--court" in OS.get_cmdline_user_args():
		return
	await _trajet("escalier",Vector3(20.6,12,70.95),PI/2)
	if f.priere:
		h.placer(Vector3(35,12,32))
		var aucun: Array[PassantFoule] = []
		f.priere.appeler(aucun)
		await pas(300)
		f.priere.temps = PriereFoule.Temps.PRIE
		f.priere._depuis = 0
		f.priere._prier()
		voir("places occupées dans la salle",f.priere.presents()>0,f.priere.presents())
	await _trajet("salle",Vector3(-18,12,-8),PI)
	if f.priere:
		await _choc()

func _trajet(nom: String, p: Vector3, cap: float) -> void:
	h.placer(p,cap)
	await pas(100)
	var details: Node = get_viewport().get_meta(&"details_corps")
	var triangles := 0
	var appels := 0
	var ombres := 0
	var compteur := f.total_us
	var temps := Time.get_ticks_usec()
	var total := 0
	for i in N:
		var instant := i % (300 if Reglages.qualite == 0 else 600) * (2 if Reglages.qualite == 0 else 1)
		if instant == 30 or instant == 330:
			Input.action_press(&"avancer")
		if instant == 240 or instant == 540:
			Input.action_release(&"avancer")
		if instant == 330 or instant == 0:
			h.camera.lacet = cap + (PI if instant == 330 else 0.0)
		mesure = nom == "marché"
		await get_tree().process_frame
		var fin := Time.get_ticks_usec()
		cout[i] = fin-temps
		temps = fin
		scripts[i] = f.cout_us
		charge[i] = f.total_us-compteur
		compteur = f.total_us
		var contact := false
		for j in h.get_slide_collision_count():
			if h.get_slide_collision(j).get_collider() is PassantFoule:
				contact = true
		if contact and not touche:
			chocs += 1
		touche = contact
		if i%10 == 0:
			triangles += int(details.dernier_total)
			appels += int(details.appels)
			for figure in details.figures:
				var m: MeshInstance3D = figure.chair
				if m.is_visible_in_tree() and m.cast_shadow != GeometryInstance3D.SHADOW_CASTING_SETTING_OFF:
					ombres += 1
			total += 1
	mesure = false
	cout.sort()
	scripts.sort()
	charge.sort()
	print(nom," ",h.position," moyennes triangles/couleur/ombres ",roundi(float(triangles)/total)," ",float(appels)/total," ",float(ombres)/total," µs médiane/p95/max jeu ",Vector3i(cout[300],cout[569],cout[-1]), " foule/pas ",Vector3i(scripts[300],scripts[569],scripts[-1]))

	if f.priere:
		var us := Vector3i(charge[300],charge[569],charge[-1])
		print("Scripts de la foule par image, µs ",us)
		if us.z>1500:
			print("Hors budget de 1,5 ms dès les scripts de la foule. Images au-dessus du seuil ",N-charge.bsearch(1501))

func _lire() -> void:
	var maintenant := Engine.get_physics_frames()
	var hz := 60.0/maxi(1,maintenant-precedent)
	precedent = maintenant
	for j in os.size():
		var q := s.get_bone_pose_rotation(os[j])
		if mesure:
			if trace and angles[j].angle_to(q)*hz > maxf(15,pic):
				print("pic ",h.position, " ",s.get_bone_name(os[j])," ",angles[j].angle_to(q)*hz)
			pic = maxf(pic,angles[j].angle_to(q)*hz)
		angles[j] = q
	if not mesure:
		return
	for i in 2:
		var t := s.global_transform*s.get_bone_global_pose(pieds[i])
		var a := t*PiedsAuSol.TALON
		var b := t*PiedsAuSol.PLANTE
		var q := a if a.y < b.y else b
		sol.global_position = q + Vector3.UP*0.45
		sol.force_raycast_update()
		if not sol.is_colliding():
			continue
		var y := q.y-sol.get_collision_point().y
		profondeur = maxf(profondeur,-y)
		var point := int(a.y >= b.y)
		if y > 0.012:
			appui[i] = -1
		elif appui[i] != point:
			appui[i] = point
			origine[i] = q
			pas_lus += 1
		else:
			if trace and a_plat(q,origine[i])>maxf(glisse,0.008):
				var c := (h.corps as CorpsAnime)._pieds
				print("dérive ",h.position," ",i," ",y," ",q," ",origine[i]," ",c._ecart[i]," ",c._pas," ",c._progression," ",c._pose[i]," ",c._cap[i])
			glisse = maxf(glisse,a_plat(q,origine[i]))

## Séparer le refus de passage imposé des contacts de la marche normale.
func _choc() -> void:
	var p := PassantFoule.new()
	add_child(p)
	p.preparer(191,{"profil":&"marchand"})
	bloc(Vector3(0,249.5,0),Vector3(10,1,10))
	h.global_transform = Transform3D(Basis.IDENTITY,Vector3(0,250.02,1.4))
	h.camera.rejoindre(0)
	h.velocity = Vector3.ZERO
	h.reset_physics_interpolation()
	p.paraitre(Vector3(0.09,250,0),PI)
	p.etat = PassantFoule.Etat.PAUSE
	var equilibre := (h.corps as CorpsAnime).equilibre
	var reprises := 0
	var duree := 0.0
	var perte := 0.0
	var contacts := 0
	await pas(20)
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	for i in 72:
		var v := h.get_real_velocity().length()
		var avant := equilibre._impact
		await get_tree().physics_frame
		p.vivre(1.0/60)
		if trace and i<30:
			print(i," ",h.position," v ", v," ",h.get_real_velocity()," ",h.is_on_wall()," ",h.get_slide_collision_count()," ",equilibre._impact)
		if equilibre._impact>avant:
			reprises += 1
		if equilibre._impact>0:
			duree += 1.0/60
		for j in h.get_slide_collision_count():
			if h.get_slide_collision(j).get_collider()==p:
				contacts+=1
				perte = maxf(perte,v-h.get_real_velocity().length())
				if equilibre._impact>0 or contacts>5:
					lacher()
	lacher()
	voir("choc forcé, perte m/s, reprises, durée s", contacts>0 and reprises==1 and duree<0.4,Vector3(perte,reprises,duree))
	p.queue_free()
