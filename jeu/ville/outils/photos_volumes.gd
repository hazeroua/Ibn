extends Node3D
## Ouvrir seule. Les points sont ceux du relevé témoin, en mètres du monde.
const PRINCIPAL := preload("res://principal/principal.tscn")
var debut := Time.get_ticks_msec()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_prendre.call_deferred()


func _process(_dt: float) -> void:
	# Réserver aussi le temps de décharger la ville après le dernier tirage.
	if Time.get_ticks_msec()-debut>46000:
		push_error("Délai du reportage dépassé")
		get_tree().quit(1)


func _point(l: Array) -> Vector3:
	return Vector3(l[0],l[1],l[2])


func _prendre() -> void:
	var dossier := OS.get_environment("VUES")
	var muet := DisplayServer.get_name()=="headless"
	if not muet and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK):
		push_error("Dossier VUES inaccessible")
		get_tree().quit(1)
		return
	var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(get_meta(&"lieu")))
	Reglages.qualite = 2
	Reglages.appliquer(false)
	# Ressources témoins locales. Les garder vivantes en mémoire le temps
	# du reportage, sans remplacer de fichier ni changer la partie en cours.
	var temoins: Array[PackedScene] = []
	if OS.get_environment("ETAPE")=="jeu-avant":
		for f: String in ["quartiers_lies","decors_lies","series_liees","assises"]:
			var vieux := load("res://ville/.banc/initial_"+f+".scn") as PackedScene
			if not vieux:
				push_error("Scène témoin absente "+f)
				get_tree().quit(1)
				return
			vieux.take_over_path("res://ville/"+f+".scn")
			temoins.append(vieux)
	var jeu := PRINCIPAL.instantiate()
	jeu.get_node("Menu").set("sauvegarde","")
	jeu.set(&"reportage",true)
	Heure.set_process(false)
	Heure.regler(10.5)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	var menu := jeu.get_node(^"Menu") as Menu
	menu.jouer()
	menu.veille.fermer()
	for n: CanvasLayer in jeu.find_children("*","CanvasLayer",true,false):
		n.hide()
	get_tree().paused = false
	var h := Monde.heros as Heros
	h.set_physics_process(false)
	h.camera.set_process(false)
	h.camera.set_physics_process(false)
	var cam := $Camera as Camera3D
	# La fenêtre peut être occultée ou minimisée. Lire une cible indépendante
	# qui partage le monde et conserve un pas de pixel fixe.
	var cible_photo := SubViewport.new()
	cible_photo.size = Vector2i(832,832)
	cible_photo.world_3d = get_world_3d()
	cible_photo.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(cible_photo)
	cam.reparent(cible_photo,false)
	cam.make_current()
	Monde.camera = cam
	for i in lieu.vues.size():
		var v: Array = lieu.vues[i]
		var cible := _point(v[0])
		h.visible = false
		cam.fov = v[2]
		cam.look_at_from_position(cible+_point(v[1]),cible)
		cam.reset_physics_interpolation()
		var nom := "%s-%d.jpg" % [OS.get_environment("ETAPE"),int(v[3])]
		for j in 6:
			await get_tree().process_frame
		if not cam.current or get_tree().paused:
			push_error("Caméra inactive")
			get_tree().quit(1)
			return
		if not muet:
			await RenderingServer.frame_post_draw
			var image := cible_photo.get_texture().get_image()
			if image.get_pixel(10,10)==image.get_pixel(410,410) and image.get_pixel(50,720)==image.get_pixel(410,410):
				push_error("Image uniforme")
				get_tree().quit(1)
				return
			var largeur := int(image.get_height()*float(v[4]))
			image = image.get_region(Rect2((image.get_width()-largeur)>>1,0,largeur,image.get_height()))
			if not image or image.save_jpg(dossier.path_join(nom),.96)!=OK:
				push_error("Échec du tirage "+nom)
				get_tree().quit(1)
				return
		print(nom," ",cam.position," sans rendu" if muet else "")
	print("Vues en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit()

