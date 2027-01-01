extends Node
## Observateur ajouté uniquement dans la copie de contrôle, avec la vraie scène principale.
var dossier := OS.get_environment("VUES")
var defauts := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if DisplayServer.get_name() == "headless" or dossier.is_empty():
		push_error("Le parcours demande un écran et un dossier VUES.")
		get_tree().quit(1)
		return
	await get_tree().process_frame
	var menu := get_tree().current_scene.get_node("Menu") as Menu
	await _photo("titre")
	# Mémorisation du clic pendant le montage, puis lancement différé.
	_verifier(menu._preparation and get_tree().paused, "livre en préparation")
	_appuyer(menu, "Histoire")
	await _partie(menu, true)
	menu.ouvrir()
	_appuyer(menu, "Histoire")
	_appuyer(menu, "Abandonner")
	await get_tree().scene_changed
	menu = get_tree().current_scene.get_node("Menu") as Menu
	while menu._charge:
		await get_tree().process_frame
	_verifier(get_tree().paused and not menu.en_recit and not menu._partie, "retour au titre")
	await _photo("retour")
	_appuyer(menu, "Balade libre")
	await _partie(menu, false)
	print("VERDICT parcours titre ", "OK" if defauts == 0 else "ÉCHEC", " · ", defauts, " défaut(s)")
	get_tree().quit(1 if defauts else 0)

func _process(_delta: float) -> void:
	if Time.get_ticks_msec() > 900000:
		push_error("Parcours bloqué")
		get_tree().quit(1)

func _appuyer(menu: Menu, choix: String) -> void:
	var i := menu._page.choix.find(choix)
	if i < 0 or not menu._boutons[i].is_visible_in_tree():
		_verifier(false, "bouton absent " + choix)
		get_tree().quit(1)
		return
	menu._boutons[i].pressed.emit()
	print("Clic ", choix)

func _partie(menu: Menu, histoire: bool) -> void:
	while menu._charge or menu._preparation:
		await get_tree().process_frame
	var jeu := get_tree().current_scene
	var terre := jeu.get_node("Terre")
	_verifier(menu.en_recit == histoire and jeu.has_node("Recit") == histoire, "mode choisi")
	if histoire:
		# La tente du prologue a sa propre caméra. La ville dort volontairement.
		for i in 4:
			await RenderingServer.frame_post_draw
		var recit := jeu.get_node("Recit")
		var film: Node = recit.get("damas").film
		_verifier(recit.get("id") == "m1_prologue" and not get_tree().paused, "prologue")
		_verifier(film != null and (film.get("vue") as SubViewport).get_camera_3d() != null, "caméra de la tente")
		await _photo("prologue")
		recit.call("avancer")
		recit.call("avancer")
		for i in 4:
			await RenderingServer.frame_post_draw
		_verifier(recit.get("id") == "m1_terrasse", "réveil de la ville")
	for i in 12:
		await RenderingServer.frame_post_draw
		_verifier(menu._partie and not get_tree().paused and terre.can_process(), "partie active")
		_verifier(not get_viewport().disable_3d and get_viewport().get_camera_3d() != null, "caméra active")
	_verifier(is_instance_valid(Monde.heros) and Monde.heros.can_process(), "héros actif")
	var camera := get_viewport().get_camera_3d()
	if camera:
		var oeil := Vector2(camera.global_position.x, camera.global_position.z)
		var sol := terre.get("_tuiles") as TuilesSol
		var semis := terre.get("_semis") as SemisTerre
		_verifier(sol._lot.visible_instance_count > 0 and
				maxf(absf(oeil.x - sol._oeil.x), absf(oeil.y - sol._oeil.y)) <= TuilesSol.JEU, "sol sous la caméra")
		_verifier(semis._oeil.distance_to(oeil) <= TuilesSol.JEU, "semis autour de la caméra")
	await _photo("histoire" if histoire else "balade")

func _photo(nom: String) -> void:
	await RenderingServer.frame_post_draw
	var vue := get_viewport().get_texture().get_image()
	_verifier(vue != null and not vue.is_empty() and vue.save_jpg(dossier.path_join(nom + ".jpg"), 0.96) == OK, "capture " + nom)
	print("Vue ", nom, " · pause ", get_tree().paused, " · ", Time.get_ticks_msec(), " ms")

func _verifier(ok: bool, raison: String) -> void:
	if not ok:
		defauts += 1
		push_error(raison)
