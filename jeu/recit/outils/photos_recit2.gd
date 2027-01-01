extends Node
## Ouvrir la scène seule. VUES reçoit les huit JPEG, sans modifier le signet.
const Recit := preload("res://recit/recit.gd")
const Galop := preload("res://recit/outils/galop.gd")
var r: Recit
var h: Heros
var b: Barq
var debut := Time.get_ticks_msec()
var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name()=="headless"
var vues := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if sans_image:
		# Même projection que la prise de vue 1080p, même sans fenêtre.
		get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
		get_window().size = Vector2i(1920,1080)
	if not sans_image and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK):
		push_error("Dossier VUES indisponible")
		get_tree().quit(1)
		return
	_reportage.call_deferred()

func _process(_dt: float) -> void:
	if Time.get_ticks_msec()-debut>94000:
		push_error("Délai des huit vues dépassé")
		get_tree().quit(1)

func _attendre(secondes: float) -> void:
	await get_tree().create_timer(secondes,true,false,true).timeout

func _point(v: Array) -> Vector3:
	return Vector3(v[0],Monde.SOL_TUNIS+.1,v[1])

func _monture() -> void:
	Input.action_press(&"monter")
	await get_tree().physics_frame
	await get_tree().physics_frame
	Input.action_release(&"monter")
	await _attendre(.48)

func _reportage() -> void:
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.reportage = true
	add_child(jeu)
	var menu: Menu = jeu.get_node("Menu")
	while menu._charge:
		await get_tree().process_frame
	menu.sauvegarde = ""
	jeu.ouvrir_histoire("m1_terrasse")
	while get_tree().paused:
		await get_tree().process_frame
	r = jeu.get_node_or_null("Recit")
	if not r:
		get_tree().quit(1)
		return
	h = Monde.heros as Heros
	b = Monde.barq as Barq
	await _attendre(.45)
	r.avancer()
	await _attendre(.91)
	await _photo(1,r.ecran.encre.options.size()==3,r.rachid.corps)
	r.ouvrir(r.lire("m1_serment"))
	for i in 7: r.avancer()
	await _attendre(1.05)
	await _photo(2,r.mise.assis and r.mise.pose_rachid.poids>.99,r.rachid.corps)
	r.ouvrir(r.lire("m2_lecon"))
	var t: Dictionary = r.lieux.ville.matin
	var c := r.matin.cercle
	var entree := r.lieux.points.zitouna_porte
	var seuil := _point(t.vers_cour[-2])
	h.placer(seuil,PI*.5)
	r.mise.viser(seuil+Vector3(3.2,1.94,-2.14),entree+Vector3.UP*2.35,57,6,0)
	await _attendre(.78)
	await _photo(3,c.eleves)
	r.mise.liberer()
	h.placer(_point(t.vers_nattes.back()),PI)
	await _attendre(.35)
	r.avancer()
	r.avancer()
	r.avancer()
	await _attendre(.84)
	var maitre := c.gens.abd_salam
	var m := maitre.global_position
	r.mise.viser(m+Vector3(2.3,1.32,-1.8),m+Vector3(0,.46,-.79),36,5,.65)
	await _attendre(.64)
	await _photo(4,c.assis and c.eleves,maitre.corps)
	r.avancer()
	r.avancer()
	await _attendre(.94)
	await _photo(5,c.plans=="maitre",maitre.corps)
	r.ouvrir(r.lire("m2_conteur"))
	h.placer(_point(t.vers_conteur.back()),-PI*.5)
	await _attendre(.51)
	r.avancer()
	await _attendre(1.25)
	await _photo(6,c.rue and r.ligne==0,c.gens.bousaid.corps)
	r.ouvrir(r.lire("m2_barq"))
	h.placer(_point(t.vers_barq.back()),PI*.5)
	await _attendre(.4)
	await _monture()
	r.mise.viser(b.global_position+Vector3(-2.2,1.71,4.35),b.global_position+Vector3.UP*1.35,42,4,.48)
	await _attendre(.19)
	await _photo(7,h.monture==b,r.mise.ibn)
	await _attendre(.6)
	await _monture()
	await _porte(t)
	print("Vues parcourues ",vues," en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(0 if vues==8 else 1)

func _porte(t: Dictionary) -> void:
	# Autre prise. Poser les deux sujets à pied dans la rue du rempart,
	# puis monter et franchir le passage avec les commandes du jeu.
	r.ouvrir(r.lire("m2_porte"))
	var depart := _point(t.vers_porte[-3])
	b.global_position = depart
	b.rotation.y = PI*.5
	b.reset_physics_interpolation()
	h.placer(depart+Vector3.BACK*1.25,0)
	await _attendre(.33)
	await _monture()
	var g := Galop.new()
	g.commencer(h,t.vers_porte.slice(-2))
	while b.global_position.z<t.fin_porche-1.4 and not g.conduire(1.0/60):
		await get_tree().physics_frame
	g.relacher()
	var ici := b.global_position
	r.mise.viser(ici+Vector3(3.1,1.65,5.62),ici+Vector3.UP*1.79,49,6,.47)
	await _photo(8,h.monture==b and ici.z>t.seuil[1] and not r.matin.carton,r.mise.ibn)

func _horizon() -> int:
	# La silhouette des toits doit laisser passer les rayons du haut du cadre.
	var camera := r.mise.camera
	var taille := get_viewport().get_visible_rect().size
	var origine := camera.global_position
	var espace := camera.get_world_3d().direct_space_state
	var libres := 0
	for i in 9:
		var rayon := camera.project_ray_normal(Vector2(.1+.1*i,.16)*taille)
		var sonde := PhysicsRayQueryParameters3D.create(origine,origine+rayon*180,Monde.COUCHE_DECOR)
		if espace.intersect_ray(sonde).is_empty():
			libres += 1
	print("Ciel dégagé au serment ",libres," rayons sur neuf")
	return libres

func _photo(n: int, bon: bool, corps: CorpsAnime = null) -> void:
	await get_tree().process_frame
	var nom := "mis-%d.jpg" % n
	if n==2:
		var soleil := _horizon()
		bon = bon and soleil>0 and r.mise.pose_ibn.paume.distance_to(r.mise.pose_rachid.paume)<.07
	if n==4 or n==6:
		var c := r.matin.cercle
		var visibles := 0
		for id: String in (c.ECOLE if n==4 else c.PLACE):
			var acteur := c.gens[id]
			var tete := acteur.global_position+Vector3.UP*(.7 if n==4 or id in c.ENFANTS else acteur.hauteur)
			var axe := PhysicsRayQueryParameters3D.create(r.mise.camera.global_position,tete,Monde.COUCHE_DECOR)
			axe.hit_from_inside = true
			if acteur.visible and r.mise.camera.is_position_in_frustum(tete) and h.get_world_3d().direct_space_state.intersect_ray(axe).is_empty():
				visibles += 1
		print("Personnes cadrées ",nom," ",visibles)
		bon = bon and visibles>=(5 if n==4 else 6)
	if corps:
		var s := corps.squelette
		var oeil := s.to_global(s.get_bone_global_pose(s.find_bone("oeilG")).origin)
		var cam := get_viewport().get_camera_3d()
		var uv := cam.unproject_position(oeil)/get_viewport().get_visible_rect().size
		var rayon := PhysicsRayQueryParameters3D.create(cam.global_position,oeil,Monde.COUCHE_DECOR)
		rayon.hit_from_inside = true
		var libre := cam.get_world_3d().direct_space_state.intersect_ray(rayon).is_empty()
		print("Œil ",nom," ",uv," dégagé ",libre)
		bon = bon and cam.is_position_in_frustum(oeil) and libre
	if not preload("res://recit/outils/cadre.gd").visible(r,true) or not bon:
		push_error("Instant manqué "+nom)
		return
	if sans_image:
		print("Sans image ",nom," ",r.id)
		if bon: vues += 1
		return
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	if image and not image.is_empty() and image.save_jpg(dossier.path_join(nom),.96)==OK:
		print(nom)
		if bon: vues += 1
	else:
		push_error("Impossible d’enregistrer "+nom)
