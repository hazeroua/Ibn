extends Node3D
## Ouvrir seule. Les points sont ceux du relevé témoin, en mètres du monde.
const PRINCIPAL := preload("res://principal/principal.tscn")
var debut := Time.get_ticks_msec()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_prendre.call_deferred()


func _process(_dt: float) -> void:
	# Réserver aussi le temps de décharger la ville après le dernier tirage.
	if Time.get_ticks_msec()-debut>98000:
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
	var jeu := PRINCIPAL.instantiate()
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
	cam.make_current()
	for i in lieu.vues.size():
		var v: Array = lieu.vues[i]
		var cible := _point(v[0])
		h.visible = v.size()>3
		if h.visible:
			h.global_position = _point(v[3])
			h.rotation.y = float(v[4])
			h.reset_physics_interpolation()
			if h.corps.has_method(&"reinitialiser"):
				h.corps.call(&"reinitialiser")
		cam.fov = v[2]
		cam.look_at_from_position(cible+_point(v[1]),cible)
		cam.reset_physics_interpolation()
		var nom := "int-%d.jpg" % (i+1)
		for j in 6:
			await get_tree().process_frame
		if not cam.current or get_tree().paused:
			push_error("Caméra inactive")
			get_tree().quit(1)
			return
		if not muet:
			await RenderingServer.frame_post_draw
			var image := get_viewport().get_texture().get_image()
			if not image or image.save_jpg(dossier.path_join(nom),.96)!=OK:
				push_error("Échec du tirage "+nom)
				get_tree().quit(1)
				return
		print(nom," ",cam.position," sans rendu" if muet else "")
	print("Huit vues en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit()

