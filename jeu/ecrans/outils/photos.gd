extends Node
## Même monde, même livre et mêmes invites que pendant la partie.
## La prise de vues ne touche ni aux options, ni au point de reprise.

const PRINCIPAL := preload("res://principal/principal.tscn")
var _dossier := OS.get_environment("VUES")
var _depart := Time.get_ticks_msec()
var _sans_image := DisplayServer.get_name() == "headless"
var _erreur := false


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not _sans_image and (_dossier.is_empty() or DirAccess.make_dir_recursive_absolute(_dossier) != OK):
		push_error("Photos : dossier VUES absent ou inaccessible.")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - _depart > 55000:
		push_error("Photos : délai dépassé.")
		get_tree().quit(1)


func _prendre() -> void:
	var jeu := PRINCIPAL.instantiate()
	jeu.set(&"reportage", true)
	Heure.regler(17.0 + 26.0/60)
	add_child(jeu)
	var menu := jeu.get_node("Menu") as Menu
	while menu._charge and menu._page.part < 0.25:
		await get_tree().process_frame
	await _photo("chargement")
	while menu._charge:
		await get_tree().process_frame
	await _attendre(0.65)
	await _photo("titre")
	menu.reglages()
	await _attendre(0.85)
	await _photo("reglages")
	menu.jouer()
	await get_tree().physics_frame
	var h := Monde.heros as Heros
	h.placer(Vector3(24,12,-6), -PI/2)
	if Monde.barq:
		jeu.call(&"_placer_barq", h.global_position + Vector3(1.7,0,2.4))
	await _attendre(0.65)
	menu.ouvrir()
	await _attendre(0.65)
	await _photo("pause")
	menu.jouer()
	await _attendre(3.55)
	menu.veille.jouer()
	await _attendre(0.23)
	if _sans_image:
		print("Invite près de Barq : ", menu.veille.INVITES[menu.veille._invite])
	await _photo("jeu")
	menu.veille.message("Tunis", "Lieu découvert")
	await _attendre(0.72)
	await _photo("message")
	await _cartes(menu)
	if _sans_image:
		print("Photos : parcours sans affichage terminé, le pilote factice ne produit pas de pixels.")
	get_tree().quit(1 if _erreur else 0)


func _cartes(menu: Menu) -> void:
	# Un voyage déjà bien avancé, avec deux étapes encore au crayon.
	# Le reportage ne lit ni n'écrit les découvertes de la partie.
	for cle: StringName in Monde.LIEUX:
		if cle!=&"nomades" and cle!=&"marabout":
			menu.veille.decouverts[cle] = true
	for cle: StringName in preload("res://ecrans/quartiers.gd").NOMS:
		menu.veille.decouverts[cle] = true
	menu.ouvrir()
	menu._action(1)
	var carte := menu.atlas
	if not carte:
		push_error("La rubrique Carte ne s'ouvre pas.")
		_erreur = true
		return
	carte.call(&"poser",Vector2(-120,-1080))
	await _attendre(1.0)
	await _photo("carte-pays")
	var tirage: Node2D
	if _sans_image and OS.has_environment("EPREUVES_CARTE"):
		tirage = preload("res://ecrans/outils/epreuve.gd").new()
		tirage.call(&"prendre",carte,"carte-pays")
	carte.call(&"basculer")
	await _attendre(1.15)
	await _photo("carte-ville")
	if tirage:
		tirage.call(&"prendre",carte,"carte-ville")
		tirage.free()
	if _sans_image:
		# Vérifier l'ancrage sous la souris et les noms au plus fort grossissement.
		var point := Vector2(837,440)
		var attendu: Vector2 = carte.call(&"monde",point)
		if attendu.distance_to(Vector2(120,-58)/2.55)>0.01:
			push_error("La projection du plan de Tunis est décalée.")
			_erreur = true
		carte.call(&"_agrandir",point,2.0)
		await _attendre(1.1)
		var obtenu: Vector2 = carte.call(&"monde",point)
		if attendu.distance_to(obtenu)>0.01:
			push_error("La molette a déplacé le point visé.")
			_erreur = true
	menu.retour()
	await get_tree().process_frame
	if _sans_image:
		_raccourcis(menu)


func _raccourcis(menu: Menu) -> void:
	if not get_tree().paused or menu._page.selection!=1:
		push_error("Retour de carte vers la pause.")
		_erreur = true
	menu.jouer()
	var touche := InputEventKey.new()
	touche.keycode = KEY_M
	touche.pressed = true
	menu._input(touche)
	if not menu.atlas or not get_tree().paused:
		push_error("Ouverture par M.")
		_erreur = true
		return
	var select := InputEventJoypadButton.new()
	select.button_index = JOY_BUTTON_BACK
	select.pressed = true
	menu._input(select)
	if menu.atlas or get_tree().paused or not menu.veille.repere.is_finite():
		push_error("Retour par Select ou repère perdu.")
		_erreur = true


func _attendre(duree: float) -> void:
	await get_tree().create_timer(duree, true, false, true).timeout


func _photo(nom: String) -> void:
	await get_tree().process_frame
	if _sans_image:
		print("Écran parcouru : ", nom)
		return
	await RenderingServer.frame_post_draw
	var vue := get_viewport().get_texture().get_image()
	var cible := _dossier.path_join("ecran-" + nom + ".jpg")
	if vue == null or vue.is_empty() or vue.save_jpg(cible, 0.95) != OK:
		push_error("Échec de la prise de vue : " + cible)
		_erreur = true
	else:
		print("Photo : ", cible)
