extends EssaiBase
## Ce que l'auteur verra en ouvrant : chargement, première image, menu, pause, qualité, fenêtre qui change de taille.
## Le jeu est lancé comme avec une fenêtre. Ses réglages gardés sur l'ordinateur sont remis tels quels à la fin.

const FENETRES: Array[Vector2i] = [Vector2i(1920, 1080), Vector2i(2880, 1800), Vector2i(3440, 1440), Vector2i(1280, 720), Vector2i(1024, 768)]

var _menu: Menu
var _jeu: Node
var _gele := 0.0
var _garde := PackedByteArray()


func _derouler() -> void:
	_garde = FileAccess.get_file_as_bytes(Reglages.FICHIER)
	_jeu = (load("res://principal/principal.tscn") as PackedScene).instantiate()
	_jeu.set(&"_sans_fenetre", false)
	add_child(_jeu)
	_menu = _jeu.get_node("Menu") as Menu
	var fond: ColorRect = _menu.get(&"_fond")
	voir("dès la première image, un fond couvre tout", fond.visible and fond.color.a > 0.99 and fond.size.x >= get_viewport().get_visible_rect().size.x, "%s, opacité %.2f" % [fond.size, fond.color.a])
	var debut := Time.get_ticks_msec()
	var avant := Time.get_ticks_usec()
	while bool(_menu.get(&"_charge")) and Time.get_ticks_msec() - debut < 40000:
		await get_tree().process_frame
		_gele = maxf(_gele, (Time.get_ticks_usec() - avant) / 1000000.0)
		avant = Time.get_ticks_usec()
	voir("le menu s'ouvre après le chargement", not _menu.get(&"_charge"), "%.1f s, plus long arrêt %.1f s" % [(Time.get_ticks_msec() - debut) / 1000.0, _gele])
	voir("le chargement ne fige pas plus de 2 s d'affilée", _gele < 2.0, "%.1f s" % _gele)
	await jouer()
	_remettre()
	finir()


func _remettre() -> void:
	if _garde.is_empty():
		DirAccess.remove_absolute(ProjectSettings.globalize_path(Reglages.FICHIER))
		return
	var f := FileAccess.open(Reglages.FICHIER, FileAccess.WRITE)
	f.store_buffer(_garde)


func _boutons() -> Array[Button]:
	var r: Array[Button] = []
	r.assign(_menu.get(&"_boutons"))
	return r


func jouer() -> void:
	await get_tree().process_frame
	var h := Monde.heros as Heros
	if sabote:
		h.camera.global_position = Vector3.ZERO
		(_menu.get(&"_colonne") as Control).position.y -= 900.0
	var d := h.camera.global_position.distance_to(h.global_position)
	voir("derrière le menu, la caméra est déjà près du héros", d < 8.0, "%.1f m" % d)
	voir("le menu arrête le jeu", get_tree().paused, get_tree().paused)
	voir("le menu rend la souris", Input.mouse_mode == Input.MOUSE_MODE_VISIBLE, Input.mouse_mode)
	voir("un bouton est choisi pour la manette", _boutons()[0].has_focus(), _boutons()[0].text)
	var vides := _boutons().filter(func(b: Button) -> bool: return b.text.is_empty() or not b.visible)
	voir("tous les boutons ont un nom", vides.is_empty(), vides.size())
	await _fenetres()
	await _pause(h)
	await _qualites()


func _fenetres() -> void:
	var w := get_window()
	var avant := w.size
	var dehors: Array[String] = []
	for t in FENETRES:
		w.size = t
		await get_tree().process_frame
		await get_tree().process_frame
		var cadre := get_viewport().get_visible_rect()
		for b in _boutons():
			if not cadre.encloses(b.get_global_rect()):
				dehors.append("%s en %s (cadre %s)" % [b.text, t, cadre.size])
		var fond: ColorRect = _menu.get(&"_fond")
		if not fond.get_global_rect().grow(1.0).encloses(cadre):
			dehors.append("fond en %s" % t)
	w.size = avant
	voir("menu entier à toutes les tailles de fenêtre", dehors.is_empty(), dehors.slice(0, 4))


func _touche(action: StringName) -> void:
	var e := InputEventAction.new()
	e.action = action
	e.pressed = true
	Input.parse_input_event(e)
	await get_tree().process_frame
	await get_tree().process_frame
	e = InputEventAction.new()
	e.action = action
	Input.parse_input_event(e)
	await get_tree().process_frame


func _pause(h: Heros) -> void:
	_boutons()[0].pressed.emit()
	await secondes(0.3)
	voir("« Jouer » lance le jeu", not get_tree().paused and not (_menu.get(&"_colonne") as Control).visible, "pause %s" % get_tree().paused)
	if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		voir("« Jouer » prend la souris", true, Input.mouse_mode)
	else:
		absent("souris prise par « Jouer » (sans fenêtre, le moteur répond toujours « visible »)")
	await _touche(&"pause")
	voir("Échap ouvre le menu et rend la souris", get_tree().paused and Input.mouse_mode == Input.MOUSE_MODE_VISIBLE, "pause %s, souris %d" % [get_tree().paused, Input.mouse_mode])
	var p := h.global_position
	Input.action_press(&"avancer")
	for i in 30:
		await get_tree().process_frame
	Input.action_release(&"avancer")
	voir("le héros ne bouge pas pendant la pause", p.distance_to(h.global_position) < 0.01, p.distance_to(h.global_position))
	await _touche(&"pause")
	voir("Échap reprend", not get_tree().paused, get_tree().paused)
	get_tree().root.propagate_notification(NOTIFICATION_APPLICATION_FOCUS_OUT)
	await get_tree().process_frame
	voir("quitter la fenêtre met en pause", get_tree().paused, get_tree().paused)
	_menu.jouer()


func _qualites() -> void:
	var echelles: Array[float] = []
	var rates: Array[String] = []
	for k in Reglages.QUALITES.size():
		_boutons()[1].pressed.emit()
		await secondes(0.2)
		var n := Reglages.niveau()
		echelles.append(get_window().scaling_3d_scale)
		if not is_equal_approx(get_window().scaling_3d_scale, float(n["echelle"])):
			rates.append("échelle " + String(n["nom"]))
		if not _boutons()[1].text.contains(String(n["nom"])):
			rates.append("texte " + String(n["nom"]))
		for l in tous(get_tree().root, &"DirectionalLight3D"):
			var s := l as DirectionalLight3D
			if s.shadow_enabled and not is_equal_approx(s.directional_shadow_max_distance, float(n["portee"])):
				rates.append("ombres " + String(n["nom"]))
	voir("chaque qualité s'applique tout de suite", rates.is_empty(), "%s %s" % [echelles, rates])
	var f := ConfigFile.new()
	voir("les réglages sont gardés", f.load(Reglages.FICHIER) == OK and int(f.get_value("image", "qualite", -1)) == Reglages.qualite, Reglages.qualite)
