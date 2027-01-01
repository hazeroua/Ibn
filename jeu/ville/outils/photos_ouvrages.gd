extends Node3D
## Cadrages de contrôle. Prise sur la fenêtre principale du jeu.
var debut := Time.get_ticks_msec()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-debut>49000:
		get_tree().quit(1)


func _v(a: Array) -> Vector3:
	return Vector3(a[0],a[1],a[2])


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_ouvrir.call_deferred()


func _ouvrir() -> void:
	var dossier := OS.get_environment("VUES")
	if DisplayServer.get_name()=="headless" or dossier.is_empty():
		get_tree().quit(2)
		return
	get_tree().physics_interpolation = false
	Engine.max_physics_steps_per_frame = 2
	get_window().mode = Window.MODE_WINDOWED
	get_window().size = Vector2i(1152,648)
	get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
	Reglages.qualite = 2
	Reglages.couleurs = 0
	Reglages.appliquer(false)
	get_window().scaling_3d_scale = 1.0
	Heure.set_process(false)
	Heure.jour = 1
	Heure.regler(10.5)
	RenderingServer.render_loop_enabled = false
	var cam := $Camera as Camera3D
	cam.make_current()
	Monde.camera = cam
	Monde.heros = $Observateur
	var lumiere := load("res://lumiere/lumiere.tscn").instantiate() as Lumiere
	add_child(lumiere)
	lumiere.process_mode = Node.PROCESS_MODE_DISABLED
	lumiere._meteo._graine.seed = 1347
	for nom in _modules():
		add_child(load("res://%s/%s.tscn"%[nom,nom]).instantiate())
	_regler_vue()
	lumiere._lampes.recenser()
	var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(get_meta(&"lieu")))
	for v: Array in _vues(lieu.vues):
		var cible := _v(v[1])
		cam.fov = v[3]
		cam.look_at_from_position(cible+_v(v[2]),cible)
		cam.reset_physics_interpolation()
		Monde.heros.position = cam.position
		lumiere._tout_refaire(Heure.heure)
		lumiere._ouvrir_l_oeil()
		for j in 3:
			await get_tree().process_frame
		for j in 5:
			RenderingServer.force_draw(false,0.0)
			await get_tree().process_frame
		var vp := get_viewport()
		print("Tirage ",v[0]," ",vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME)," triangles ",vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME)," appels")
		var im := get_viewport().get_texture().get_image()
		if not cam.current or im.is_empty() or (im.get_pixel(8,8)==im.get_pixel(310,270) and im.get_pixel(500,340)==im.get_pixel(8,8)):
			push_error("Image invalide "+str(v[0])+" "+str(im.get_size())+" "+str(im.get_pixel(10,10)))
			get_tree().quit(1)
			return
		var nom := "%s-%s.jpg"%[v[0],OS.get_environment("ETAPE")]
		im.convert(Image.FORMAT_RGB8)
		_comparer(im,v[0],dossier)
		if im.save_jpg(dossier.path_join(nom),.96)!=OK:
			get_tree().quit(1)
			return
		print(nom," ",im.get_size()," ",Time.get_ticks_msec()-debut)
	get_tree().quit(_resultat)


var _resultat := 0


func _modules() -> Array:
	return ["terre","ville"]


func _regler_vue() -> void:
	pass


func _comparer(_im: Image,_cle: String,_dossier: String) -> void:
	pass


func _vues(vues: Array) -> Array:
	return vues
