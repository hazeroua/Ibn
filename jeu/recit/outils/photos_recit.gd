extends Node
## Ouvrir cette scène seule. Sans affichage, parcourir les mêmes cadres sans écrire d'images.
const Recit := preload("res://recit/recit.gd")
const Pilote := preload("res://recit/outils/pilote.gd")
var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name()=="headless"
var depart := Time.get_ticks_msec()
var vues := 0
var r: Recit
var menu: Menu
var h: Heros

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not sans_image and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK):
		push_error("Dossier VUES indisponible")
		get_tree().quit(1)
		return
	_reportage.call_deferred()

func _process(_dt: float) -> void:
	if Time.get_ticks_msec()-depart>99000:
		push_error("Délai des huit vues dépassé")
		get_tree().quit(1)

func _attendre(secondes: float) -> void:
	await get_tree().create_timer(secondes,true,false,true).timeout

func _reportage() -> void:
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.reportage = true
	add_child(jeu)
	menu = jeu.get_node("Menu")
	while menu._charge:
		await get_tree().process_frame
	await _attendre(.72)
	await _photo(1)
	menu.sauvegarde = ""
	menu._action(0)
	while get_tree().paused:
		await get_tree().process_frame
	r = jeu.get_node_or_null("Recit")
	if not r:
		get_tree().quit(1)
		return
	h = Monde.heros
	await _attendre(.68)
	await _photo(2)
	r.avancer()
	r.avancer()
	await _attendre(.4)
	r.avancer()
	await _attendre(.96)
	await _photo(3)
	r.ouvrir(r.lire("m1_suivre"))
	var rue := r.lieux.marche.find("rue_maison")
	r.rachid.poser("rue_maison")
	r.rachid.partir(r.lieux.marche,rue+1)
	var axe := r.lieux.points.rue_maison as Vector3
	var vers := axe-r.lieux.points.souk_entree
	h.placer(axe+vers.normalized()*2.2,atan2(vers.x,vers.z))
	Input.action_press(&"avancer")
	await _attendre(1.35)
	await _photo(4)
	Input.action_release(&"avancer")
	r.ouvrir(r.lire("m1_distraction"))
	r.avancer()
	await _attendre(.91)
	await _photo(5)
	r.ouvrir(r.lire("m1_figues"))
	await _attendre(.46)
	r.avancer()
	while r.prise and r.mise.prise.temps<.45:
		await get_tree().physics_frame
	await _photo(6)
	r.ouvrir(r.lire("m1_poursuite"))
	await _attendre(.72)
	var pilote := Pilote.new()
	pilote.commencer(h,r.lieux,r.lieux.course)
	while pilote.sauts<2:
		if pilote.conduire(1.0/60):
			push_error("Élan manqué "+pilote.erreur)
			get_tree().quit(1)
			return
		await get_tree().physics_frame
	for i in 20:
		pilote.conduire(1.0/60)
		await get_tree().physics_frame
	pilote.relacher()
	var sujet := h.global_position+Vector3.UP*.87
	var guide := r.rachid.global_position+Vector3.UP*.83
	var camera := r.mise.camera
	camera.global_position = sujet+Vector3(2.4,.74,4.35)
	camera.fov = 52
	camera.look_at(sujet.lerp(guide,.43))
	camera.make_current()
	await _photo(7)
	r.ouvrir(r.lire("m1_serment"))
	for i in 7:
		r.avancer()
	await _attendre(1.05)
	await _photo(8)
	print("Vues parcourues ",vues," en ",Time.get_ticks_msec()-depart," ms")
	get_tree().quit(0 if vues==8 else 1)

func _cadre(n: int) -> bool:
	match n:
		1: return not menu._partie and menu._page.choix.front() in ["Histoire","Reprendre"]
		2: return r.damas.film!=null or (r.ecran.livre and not r.ecran.encre.page.is_empty())
		3: return r.ecran.encre.options.size()==3
		4:
			# Au niveau du héros, le rayon qui va au visage de Rachid
			# doit passer en dehors du volume de ses épaules.
			var vue := h.camera.get_camera_transform().affine_inverse()
			var lui := vue*(r.rachid.global_position+Vector3.UP*r.rachid.hauteur)
			var moi := vue*(h.global_position+Vector3.UP*1.55)
			var degagement := absf(lui.x*moi.z/lui.z-moi.x)
			print("Vue de rue, passage latéral ",degagement," m")
			return h.velocity.length()>.12 and r.rachid.velocity.length()>.12 and lui.z<moi.z and degagement>.29
		5: return r.dialogue[r.ligne].qui=="hamdan"
		6: return r.etal.visible and r.prise and r.mise.prise.temps>.4 and r.mise.prise.temps<.7
		7:
			var avance := (r.rachid.global_position-h.global_position).dot(h.velocity.normalized())
			print("Avance de Rachid ",avance," m")
			return not h.is_on_floor() and avance>0
		8:
			var pose := r.mise.pose_rachid
			var jointes := pose.paume.distance_to(r.mise.pose_ibn.paume)
			return r.mise.assis and pose.poids>.99 and jointes<.07 and pose.ouverture<=.33
	return false

func _photo(n: int) -> void:
	await get_tree().process_frame
	var nom := "his-%d.jpg" % n
	if not _cadre(n) or not preload("res://recit/outils/cadre.gd").visible(r,true):
		push_error("Instant manqué "+nom)
		return
	if sans_image:
		if n in [3,4,5,7,8]:
			var cam := get_viewport().get_camera_3d()
			var acteurs := [r.acteurs.hamdan.corps] if n==5 else [r.rachid.corps]
			if n==8 or n==7:
				acteurs.append(r.mise.ibn)
			for c: CorpsAnime in acteurs:
				var s := c.squelette
				var oeil := s.to_global(s.get_bone_global_pose(s.find_bone("oeilG")).origin)
				var place := cam.unproject_position(oeil)/get_viewport().get_visible_rect().size
				print("Oeil ",c.get_parent().name," ",oeil," dans le cadre ",place)
		print("Sans image ",nom," ",r.id if r else "menu")
		vues += 1
		return
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	if image and not image.is_empty() and image.save_jpg(dossier.path_join(nom),.96)==OK:
		print(nom)
		vues += 1
	else:
		push_error("Impossible d’enregistrer "+nom)
