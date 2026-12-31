extends Node3D
## Ouvrir cette scène seule. VUES est le dossier des huit tirages.
const Principal := preload("res://principal/principal.tscn")
const Reportage := preload("res://foule/outils/jeu_reportage.gd")
const Piste := preload("res://terre/outils/piste.gd")
var _piste := Piste.new()
var _jeu: Reportage
var _foule: Foule
var _camera: Camera3D
var _dossier := OS.get_environment("VUES")
var _sans_image := DisplayServer.get_name() == "headless"
var _debut := Time.get_ticks_msec()
var _echecs := 0

func _ready() -> void:
	if not _sans_image and (_dossier.is_empty() or DirAccess.make_dir_recursive_absolute(_dossier) != OK):
		push_error("Le dossier VUES est absent ou inaccessible.")
		get_tree().quit(1)
		return
	_photographier.call_deferred()

func _process(_delta: float) -> void:
	if get_tree().paused or Time.get_ticks_msec()-_debut > 57000:
		push_error("La prise de vues est arrêtée ou dépasse son délai.")
		get_tree().quit(1)

func _photographier() -> void:
	Heure.set_process(false)
	Heure.regler(9.0)
	var jeu := Principal.instantiate()
	jeu.set_script(Reportage)
	_jeu = jeu as Reportage
	_jeu.depart_reportage = _piste.centre + Vector2(1.0, 0)
	_jeu.lacet_reportage = -PI/2
	add_child(_jeu)
	_camera = Camera3D.new()
	add_child(_camera)
	await Monde.pret
	_foule = _jeu.get_node(^"Foule")
	_foule.hameaux._hasard.seed = 1347
	_camera.near = 0.05
	_camera.far = 4500.0
	# Préparer les postes derrière le cadrage d'ouverture, dans le déroulement normal du jeu.
	_camera.look_at_from_position(Monde.heros.position + Vector3.UP*2.7, Monde.heros.position + Vector3(0, 9, 0.3))
	_camera.make_current()
	await _attendre(2.6)
	await _cadre(1, Vector3(14, 2.8, 3.4), Vector3(-12, 1.15, 1.25), 63.0)
	await _cadre(2, Vector3(1.7, 1.64, 5.2), Vector3(4.5, 0.95, 8.6), 49.0, &"puits")
	await _cadre(3, Vector3(0.35, 1.66, 6.3), Vector3(-2.2, 1.02, 10.8), 49.0, &"four")
	await _cadre(5, Vector3(13.45, 1.77, -4.8), Vector3(10.65, 1.23, -7.5), 45.0, &"conversation")
	Heure.regler(13.0)
	await _cadre(4, Vector3(-15, 1.68, 3.95), Vector3(-17.7, 1.0, 7.7), 48.0, &"banc")
	await _priere()
	Heure.regler(18.25)
	_camera.look_at_from_position(_point(Vector3(0, 2.1, 0)), _point(Vector3(0, 25, 0.1)))
	await _attendre(2.2)
	await _cadre(7, Vector3(-7.6, 2.15, 6.1), Vector3(-0.2, 1.1, 9.2), 66.0, &"veille_four")
	await _route()
	print("Photos village ", Time.get_ticks_msec()-_debut, " ms, ", "cadrages sans pixels" if _sans_image else _dossier)
	get_tree().quit(int(_echecs > 0))

func _point(p: Vector3) -> Vector3:
	var q := _piste.centre + Vector2(p.x, p.z)
	return Vector3(q.x, Monde.hauteur(q.x, q.y) + p.y, q.y)

func _cadre(i: int, camera: Vector3, cible: Vector3, fov: float, poste := &"") -> void:
	_camera.fov = fov
	_camera.look_at_from_position(_point(camera), _point(cible))
	await _attendre(0.85)
	if poste in [&"puits", &"four"]:
		var geste := &"puiser" if poste == &"puits" else &"petrir"
		for j in 35:
			var sujet := _poste_visible(poste)
			if sujet and sujet.geste.nom == geste and sujet.geste.temps > 0.35:
				break
			await _attendre(0.12)
	var valide := poste == &"" or _poste_visible(poste) != null
	await _tirer(i, valide)

func _poste_visible(nom: StringName) -> PassantFoule:
	var l := _foule.hameaux.lieu
	if not l:
		return null
	for poste in l.postes:
		if poste.options[&"nom"] != nom:
			continue
		for p in poste.gens:
			if p and p.visible and _camera.is_position_in_frustum(p.tete()):
				return p
	return null

func _priere() -> void:
	var l := _foule.hameaux.lieu
	Heure.regler(15.7)
	var t: Transform3D = _piste.lieu.priere()
	t.origin.y = Monde.hauteur(_piste.centre.x,_piste.centre.y) + _piste.lieu.butte.z
	var o := Monde.heros.position + Vector3.UP*2.7
	_camera.look_at_from_position(o, o + Vector3(0, 5, 0.15))
	await _attendre(1.3)
	Heure.regler(Heure.PRIERES[&"asr"])
	Heure.priere.emit(&"asr")
	var salle: PriereFoule = l.priere if l else null
	if salle:
		Engine.time_scale = 3.5
		for i in 22:
			await _attendre(4.0)
			if salle.temps == PriereFoule.Temps.PRIE and salle.arrives >= 2:
				break
		Engine.time_scale = 1.0
	_camera.look_at_from_position(t * Vector3(0.4, 1.72, 2.65), t * Vector3(-0.2, 0.88, -1.5))
	_camera.fov = 77.0
	await _attendre(1.6)
	await _tirer(6, salle != null and salle.arrives > 0 and salle.temps == PriereFoule.Temps.PRIE)

func _route() -> void:
	var h := Monde.heros as Heros
	var b := Monde.barq as Barq
	var s := _piste.longueur * 0.52
	var p := _piste.point(s)
	var axe := _piste.tangente(s)
	var lacet := atan2(-axe.x, -axe.y)
	Heure.regler(10.1)
	await get_tree().physics_frame
	_jeu.call(&"_placer_barq", Vector3(p.x,0,p.y))
	b.rotation.y = lacet
	b.reset_physics_interpolation()
	h.placer(b.position + b.basis.x*1.1, lacet)
	h.call(&"_chercher_monture")
	_camera.look_at_from_position(b.position + Vector3.UP*3, b.position + Vector3(0, 20, 0.2))
	await _attendre(1.45)
	var rencontre: PassantFoule
	var distance := 50.0
	for r in _foule.hameaux.rencontres:
		if not r.p:
			continue
		var d: float = b.position.distance_to(r.p.position)
		if d < distance:
			rencontre = r.p
			distance = d
	if rencontre:
		await get_tree().physics_frame
		var q := _piste.projection(Vector2(rencontre.position.x,rencontre.position.z))
		p = _piste.point(q.x-9)
		axe = p.direction_to(Vector2(rencontre.position.x,rencontre.position.z))
		lacet = atan2(-axe.x,-axe.y)
		_jeu.call(&"_placer_barq", Vector3(p.x,0,p.y))
		b.rotation.y = lacet
		b.reset_physics_interpolation()
		h.reset_physics_interpolation()
	h.camera.make_current()
	h.camera.rejoindre(lacet)
	h.camera.tangage = -0.13
	await _attendre(0.85)
	Input.action_press(&"avancer")
	await _attendre(0.82)
	await _tirer(8, h.monture == b and rencontre != null and h.camera.is_position_in_frustum(rencontre.tete()))
	Input.action_release(&"avancer")

func _attendre(secondes: float) -> void:
	await get_tree().create_timer(secondes, false).timeout

func _tirer(i: int, cadre: bool) -> void:
	await get_tree().process_frame
	var bon := cadre
	if not _sans_image:
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		bon = (image != null and not image.is_empty() and image.save_jpg(_dossier.path_join("hab-%d.jpg" % i), 0.96) == OK) and bon
	_echecs += int(not bon)
	print("hab-", i, " à ", Heure.heure, " h : ", "prêt" if bon else "cadrage ou sujet à vérifier")
