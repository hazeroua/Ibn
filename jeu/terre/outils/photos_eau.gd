extends Node3D
## Ouvrir la scène seule. VUES indique le dossier des six tirages du jeu.

const PRINCIPAL := preload("res://principal/principal.tscn")
const TEMPS := preload("res://lumiere/temps.gd")
const IMAGES := 60
const DELAI_MS := 48000

var _depart := Time.get_ticks_msec()
var _dossier := OS.get_environment("VUES")
var _sans_image := DisplayServer.get_name() == "headless"
var _echec := false

@onready var _camera: Camera3D = $Camera


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not _sans_image and (_dossier.is_empty() or DirAccess.make_dir_recursive_absolute(_dossier) != OK):
		push_error("Photos eau : le dossier VUES est absent ou inaccessible.")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - _depart >= DELAI_MS:
		push_error("Photos eau : délai dépassé.")
		get_tree().quit(1)


func _prendre() -> void:
	var jeu := PRINCIPAL.instantiate()
	jeu.set(&"reportage", true)
	Heure.set_process(false)
	Heure.regler(12.0)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	var menu := jeu.get_node(^"Menu") as Menu
	menu.jouer()
	menu.veille.fermer()
	for calque in jeu.find_children("*", "CanvasLayer", true, false):
		(calque as CanvasLayer).hide()
	var terre := jeu.get_node_or_null(^"Terre")
	var mer := terre.get_node_or_null(^"Mer") as MeshInstance3D if terre else null
	var source := terre.get_node_or_null(^"Source") as MeshInstance3D if terre else null
	if not mer or not source or not Monde.hauteur_terrain.is_valid():
		push_error("Photos eau : les surfaces du monde ou le relief sont absents.")
		get_tree().quit(1)
		return
	_camera.far = get_viewport().get_camera_3d().far
	_camera.make_current()
	var vues := _vues(mer.global_position.y, source)
	if vues.size() != 6:
		push_error("Photos eau : impossible de trouver les six cadrages dans le relief.")
		get_tree().quit(1)
		return

	var rid := get_viewport().get_viewport_rid()
	if not _sans_image:
		RenderingServer.viewport_set_measure_render_time(rid, true)
	for i in vues.size():
		var vue: Dictionary = vues[i]
		Heure.regler(vue.heure)
		_camera.look_at_from_position(vue.oeil, vue.cible)
		_camera.reset_physics_interpolation()
		# Laisser le terrain, la météo et l'exposition suivre le nouveau cadre.
		await get_tree().create_timer(0.65, true).timeout
		if _sans_image:
			print("eau-%d.jpg %s, vise de %s vers %s, GPU indisponible en mode sans fenêtre" % [i + 1, vue.nom, vue.oeil, vue.cible])
		else:
			await _tirage(rid, i + 1, vue.nom)
	if not _sans_image:
		RenderingServer.viewport_set_measure_render_time(rid, false)
	print("Photos eau terminées en %.2f s" % ((Time.get_ticks_msec() - _depart) * 0.001))
	get_tree().quit(int(_echec))


func _tirage(rid: RID, numero: int, nom: String) -> void:
	var gpu := PackedFloat64Array()
	var cpu := PackedFloat64Array()
	gpu.resize(IMAGES)
	cpu.resize(IMAGES)
	# Les premières images ont encore les mesures du cadrage précédent en vol.
	for i in 4:
		await RenderingServer.frame_post_draw
	for i in IMAGES:
		await RenderingServer.frame_post_draw
		gpu[i] = RenderingServer.viewport_get_measured_render_time_gpu(rid)
		cpu[i] = RenderingServer.viewport_get_measured_render_time_cpu(rid)
	var image := get_viewport().get_texture().get_image()
	var chemin := _dossier.path_join("eau-%d.jpg" % numero)
	if not image or image.is_empty() or image.save_jpg(chemin, 0.95) != OK:
		push_error("Photos eau : prise impossible pour " + chemin)
		_echec = true
	gpu.sort()
	cpu.sort()
	var mediane_gpu := 0.5 * (gpu[29] + gpu[30])
	var mediane_cpu := 0.5 * (cpu[29] + cpu[30])
	var dessin := RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE
	var triangles := RenderingServer.viewport_get_render_info(rid, dessin, RenderingServer.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME)
	var appels := RenderingServer.viewport_get_render_info(rid, dessin, RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME)
	var mesure := "%.3f ms" % mediane_gpu if mediane_gpu > 0.0 else "indisponible sur ce pilote"
	print("eau-%d.jpg %s, GPU médian sur %d images %s, CPU rendu %.3f ms, %d primitives, %d appels visibles" % [numero, nom, IMAGES, mesure, mediane_cpu, triangles, appels])


func _vues(niveau: float, source: MeshInstance3D) -> Array[Dictionary]:
	var lac := Monde.LIEUX[&"lac"]
	var centre := Vector2(lac.x, lac.y)
	var depart := Vector2(Monde.DEPART.x, Monde.DEPART.z)
	var rive := _rive(centre, centre.direction_to(depart), niveau, lac.z * 1.6)
	var coucher := 17.93
	var soir := Jour.direction_soleil(coucher)
	var cap_soir := -Vector2(soir.x, soir.z).normalized()
	var rive_soir := _rive(centre, cap_soir, niveau, lac.z * 1.6)
	var nuit := _heure_lune()
	var lune := TEMPS.lune(Heure.jour - 1 + nuit / 24.0, nuit)
	var cap_nuit := -Vector2(lune.x, lune.z).normalized()
	var rive_nuit := _rive(centre, cap_nuit, niveau, lac.z * 1.6)
	var mer := _vue_mer(niveau)
	var centre_source := Vector2(source.global_position.x, source.global_position.z)
	var niveau_source := source.global_position.y
	var plan := source.mesh as PlaneMesh
	if not plan:
		return []
	var cap_source := centre_source.direction_to(depart)
	var rive_source := _rive(centre_source, cap_source, niveau_source, 0.5 * plan.size.length())
	if not rive.is_finite() or not rive_soir.is_finite() or not rive_nuit.is_finite() or not rive_source.is_finite() or mer.is_empty():
		return []
	var cap_rive := centre.direction_to(rive)
	return [
		_vue("lac de haut", 12.0, rive + cap_rive * 0.18 * lac.z, 0.51 * lac.z, _point(rive.lerp(centre, 0.60), niveau)),
		_vue("rive au ras du sol", 12.0, rive + cap_rive * 2.8, 0.69, _point(rive.lerp(centre, 0.48), niveau + 0.45)),
		_vue("lac au couchant", coucher, rive_soir + cap_soir * 4.5, 1.8, _point(centre, niveau + 1.4)),
		_vue("lac à la lune", nuit, rive_nuit + cap_nuit * 3.8, 2.3, _point(centre, niveau + 0.7)),
		mer,
		_vue("source de près", 12.0, rive_source + cap_source * 1.9, 1.9, _point(rive_source.lerp(centre_source, 0.55), niveau_source)),
	]


func _heure_lune() -> float:
	var heure := 22.0
	var ecart := INF
	for i in 15:
		var h := 20.25 + 0.25 * i
		var lune := TEMPS.lune(Heure.jour - 1 + h / 24.0, h)
		var distance := absf(lune.y - 0.26)
		if distance < ecart:
			heure = h
			ecart = distance
	return heure


func _vue_mer(niveau: float) -> Dictionary:
	var lieu := Monde.LIEUX[&"carthage"]
	var repere := Vector2(lieu.x, lieu.y)
	# Chercher l'eau réellement profonde autour du repère côtier.
	for pas in range(2, 30):
		for i in 16:
			var cap := Vector2.from_angle(TAU * i / 16.0)
			var eau := repere + cap * (lieu.z * 0.25 * pas)
			if maxf(absf(eau.x), absf(eau.y)) >= DonneesRelief.DEMI or Monde.hauteur(eau.x, eau.y) > niveau - 1.8:
				continue
			var rive := _rive(eau, -cap, niveau, eau.distance_to(repere))
			if rive.is_finite():
				return _vue("mer au loin", 14.0, rive - cap * lieu.z, 0.29 * lieu.z, _point(rive + cap * lieu.z * 4.0, niveau))
	return {}


func _rive(eau: Vector2, cap: Vector2, niveau: float, portee: float) -> Vector2:
	if Monde.hauteur(eau.x, eau.y) >= niveau:
		return Vector2.INF
	var mouille := eau
	for i in range(1, 49):
		var sec := eau + cap * (portee * i / 48.0)
		if Monde.hauteur(sec.x, sec.y) < niveau:
			mouille = sec
			continue
		for j in 10:
			var milieu := mouille.lerp(sec, 0.5)
			if Monde.hauteur(milieu.x, milieu.y) < niveau:
				mouille = milieu
			else:
				sec = milieu
		return sec
	return Vector2.INF


func _vue(nom: String, heure: float, p: Vector2, altitude: float, cible: Vector3) -> Dictionary:
	return {"nom": nom, "heure": heure, "oeil": _point(p, Monde.hauteur(p.x, p.y) + altitude), "cible": cible}


func _point(p: Vector2, y: float) -> Vector3:
	return Vector3(p.x, y, p.y)
