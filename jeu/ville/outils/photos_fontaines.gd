extends Node3D
## Ouvrir seule, avec le dossier de tirage dans VUES.
const VUES := [
	[0,10.0,Vector3(0,1.77,4),Vector3(0,0.66,0),58.0],
	[0,10.0,Vector3(0.42,1.24,1.44),Vector3(0.19,1.06,0.91),70.0],
	[0,17.0,Vector3(-2.6,1.63,3.04),Vector3(0,0.72,0),58.0],
	[0,22.0,Vector3(-0.95,2.14,3.85),Vector3(0,0.71,0),58.0],
	[1,10.0,Vector3(4.5,2.1,0),Vector3(0,0.61,0),58.0],
	[2,10.0,Vector3(0.38,1.45,2.42),Vector3(0,0.49,0),54.0]
]
const PRINCIPAL := preload("res://principal/principal.tscn")
var _debut := Time.get_ticks_msec()
var _dossier := OS.get_environment("VUES")
var _sans_image := DisplayServer.get_name() == "headless"
var _gpu := PackedFloat64Array()
var _cpu := PackedFloat64Array()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not _sans_image and (_dossier.is_empty() or DirAccess.make_dir_recursive_absolute(_dossier) != OK):
		push_error("Dossier VUES absent ou inaccessible")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - _debut > 44000:
		push_error("Délai des six photos dépassé")
		get_tree().quit(1)


func _prendre() -> void:
	var jeu := PRINCIPAL.instantiate()
	jeu.set(&"reportage", true)
	Heure.set_process(false)
	Heure.regler(10.0)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	var menu := jeu.get_node(^"Menu") as Menu
	menu.jouer()
	menu.veille.fermer()
	for calque in jeu.find_children("*", "CanvasLayer", true, false):
		(calque as CanvasLayer).hide()
	get_tree().paused = false
	var centres: PackedVector3Array = get_meta(&"centres")
	var camera := $Camera as Camera3D
	camera.far = get_viewport().get_camera_3d().far
	camera.make_current()
	var rid := get_viewport().get_viewport_rid()
	if not _sans_image:
		RenderingServer.viewport_set_measure_render_time(rid, true)
	_gpu.resize(21)
	_cpu.resize(21)
	for i in VUES.size():
		var v: Array = VUES[i]
		var centre: Vector3 = centres[v[0]]
		Heure.regler(v[1])
		camera.fov = v[4]
		camera.look_at_from_position(centre + v[2], centre + v[3])
		camera.reset_physics_interpolation()
		var nom := "font-%d.jpg" % (i + 1)
		await get_tree().create_timer(0.65).timeout
		if get_tree().paused or not camera.current:
			push_error("Jeu en pause ou caméra inactive pendant " + nom)
			get_tree().quit(1)
			return
		if _sans_image:
			print(nom, " ", camera.position, " GPU indisponible")
			continue
		for j in 4:
			await RenderingServer.frame_post_draw
		for j in _gpu.size():
			await RenderingServer.frame_post_draw
			_gpu[j] = RenderingServer.viewport_get_measured_render_time_gpu(rid)
			_cpu[j] = RenderingServer.viewport_get_measured_render_time_cpu(rid)
		_gpu.sort()
		_cpu.sort()
		var image := get_viewport().get_texture().get_image()
		if not image or image.save_jpg(_dossier.path_join(nom), 0.96) != OK:
			push_error("Échec du tirage " + nom)
			get_tree().quit(1)
			return
		print("%s médianes GPU %.3f ms, CPU %.3f ms" % [nom, _gpu[10], _cpu[10]])
	print("Six vues en %.2f s" % ((Time.get_ticks_msec() - _debut) * 0.001))
	get_tree().quit()
