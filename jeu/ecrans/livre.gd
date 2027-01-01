extends CanvasLayer
## Un seul livre pour le chargement, le titre, la pause et la carte.

const Composition := preload("res://ecrans/composition.gd")
const Page := Composition.Page
const TRAITS := ["Qualité", "Distance d’affichage", "Couleurs", "Plein écran", "Taille du texte", "Son", "Ambiances",
	"Sensibilité", "Axe vertical", "Aides en jeu"]

@onready var _lecture := preload("res://ecrans/preferences.gd").new()
@onready var _fond := ColorRect.new()
@onready var _colonne := Control.new()
@onready var _papier := preload("res://ecrans/papier.gd").new()
@onready var _page := Composition.new()
@onready var _feuillet := preload("res://ecrans/feuillet.gd").new()
@onready var veille := preload("res://ecrans/veille.gd").new()
@onready var _mesures := Label.new()
@onready var _chrono := Timer.new()
var _marque := preload("res://ecrans/marque.gd").new()
var _boutons: Array[Button] = []
var _charge := true
var _preparation := false
var _partie := false
var _ancien := 0
var _axe_x := 0
var _axe_y := 0
var _reflet := Vector2(0.36,0.26)
var demonstration := false
var atlas: Node2D
var _depuis_pause := false


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	layer = 10
	add_child(_lecture)
	_marque.lire()
	add_child(_fond)
	_fond.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(_colonne)
	_colonne.add_child(_papier)
	_colonne.add_child(_page)
	_page.preparer()
	_papier.planche = _page.planche
	_fond.material = _papier.table
	_feuillet.texture = _page.planche
	_colonne.add_child(_feuillet)
	veille.preparer()
	add_child(veille)
	add_child(_mesures)
	_mesures.add_theme_font_override(&"font", Composition.kufi)
	_mesures.position = Vector2(20, 12)
	_mesures.add_theme_font_size_override(&"font_size", 25)
	_mesures.add_theme_constant_override(&"outline_size", 7)
	_mesures.hide()
	add_child(_chrono)
	_chrono.timeout.connect(_compter)
	get_viewport().size_changed.connect(_adapter)
	_adapter()


func _adapter() -> void:
	var taille := get_viewport().get_visible_rect().size
	_papier.placer(taille, _partie)
	_page.marge = _partie
	_page.centre = _papier.largeur*0.5
	_page.position = _papier.position
	_page.scale = _papier.scale
	_colonne.size = taille
	_feuillet.position = _page.position
	_feuillet.scale = _page.scale
	_page.facteur = Composition.FORMAT[_lecture.corps]
	veille.adapter(taille, _page.facteur)
	if atlas:
		atlas.call(&"adapter",taille)
	_actualiser_aides()
	_page.queue_redraw()
	for i in _boutons.size():
		var b := _boutons[i]
		var reglage := _page.page == Page.REGLAGES and i < TRAITS.size()
		var hauteur := 61.0 if reglage else (76.0 if _page.page==Page.PAUSE else 90.0)
		var largeur := 640.0 if _partie else 712.0
		b.size = Vector2(largeur, hauteur)*_page.scale
		b.position = _page.position+Vector2(_page.centre, _page.ligne(i))*_page.scale-b.size*0.5


func _actualiser_aides() -> void:
	veille.commandes(_lecture.invites, _page.manette)


func avancer(quoi: String, part: float) -> void:
	if _page.chapitre == quoi and is_equal_approx(_page.part, part):
		return
	_page.chapitre = quoi
	_page.part = clampf(part, 0.0, 1.0)
	_page.queue_redraw()


func ouvrir() -> void:
	_charge = false
	_axe_x = 0
	_axe_y = 0
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	veille.fermer()
	_fond.show()
	_colonne.show()
	_afficher(Page.PAUSE if _partie else Page.TITRE, 0, false)


func jouer() -> void:
	_charge = false
	_partie = true
	_colonne.hide()
	# Les commandes historiques restent appelables par les essais pendant la partie.
	_page.choix.assign(["Reprendre", "Qualité", "Couleurs", "Son", "Quitter"])
	_valeurs()
	_zones()
	_fond.hide()
	get_tree().paused = false
	if not demonstration:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	veille.jouer()


func _reprendre() -> void:
	if _partie or not _marque.existe or demonstration:
		jouer()
		return
	_charge = true
	Heure.jour = _marque.jour
	Heure.regler(_marque.heure)
	veille.decouverts.assign(_marque.lieux)
	veille.repere = _marque.repere
	get_tree().paused = false
	await get_tree().physics_frame
	var h := Monde.heros as Heros
	if h:
		h.placer(h.secours.reprise(_marque.position), _marque.angle)
		if Monde.barq:
			var p := h.global_position + Vector3(3.5, 0, 2.5)
			p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x,p.z), p.z), 3.0)+0.1
			Monde.barq.global_position = p
			Monde.barq.reset_physics_interpolation()
	jouer()


func _quitter() -> void:
	if _partie and not demonstration:
		_marque.garder(Monde.heros as Heros, veille.decouverts, veille.repere)
	get_tree().quit()


func reglages() -> void:
	_ancien = _page.selection
	_afficher(Page.REGLAGES, 0)


func carte() -> void:
	if not _partie or atlas:
		return
	_depuis_pause = _colonne.visible
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	veille.fermer()
	_colonne.hide()
	_fond.hide()
	# Les deux planches compressées n'occupent de mémoire que le temps de la lecture.
	atlas = (load("res://ecrans/carte.gd") as GDScript).new() as Node2D
	add_child(atlas)
	atlas.call(&"ouvrir",veille,_page.manette,_page.facteur)


func retour() -> void:
	if atlas:
		atlas.hide()
		atlas.queue_free()
		atlas = null
		if _depuis_pause:
			ouvrir()
			_choisir(1)
		else:
			jouer()
	elif _page.page == Page.COMMANDES:
		_afficher(Page.REGLAGES, TRAITS.size(), true, true)
	elif _page.page == Page.REGLAGES:
		_afficher(Page.PAUSE if _partie else Page.TITRE, _ancien, true, true)
	else:
		_reprendre()


func _afficher(numero: Composition.Page, indice: int, tourner := true, retour_page := false) -> void:
	_page.page = numero
	_page.choix.clear()
	match numero:
		Page.TITRE:
			if _marque.existe or demonstration:
				_page.choix.append("Continuer")
			_page.choix.append_array(["Nouvelle partie", "Réglages", "Quitter"])
		Page.PAUSE:
			_page.choix.append_array(["Reprendre", "Carte", "Réglages", "Quitter", "Revenir à la rue"])
		Page.REGLAGES:
			_page.choix.assign(TRAITS)
			_page.choix.append("Commandes")
			_page.choix.append("Retour")
			_valeurs()
		Page.COMMANDES:
			_page.choix.append("Retour")
	_zones()
	_adapter()
	_choisir(indice)
	if tourner:
		_feuillet.tourner(_page.position.x, _papier.largeur, retour_page, _papier.vertical)
	_page.deposer(0.22 if tourner else 0.0)


func _zones() -> void:
	# Les contrôles transparents apportent le focus natif et la navigation accessible.
	# Le papier, le texte et la marque de sélection ont un seul peintre.
	while _boutons.size() > _page.choix.size():
		var dernier: Button = _boutons.pop_back()
		dernier.hide()
		dernier.queue_free()
	for i in _page.choix.size():
		if i >= _boutons.size():
			var zone := Button.new()
			zone.flat = true
			zone.add_theme_font_override(&"font", Composition.romain)
			zone.add_theme_font_size_override(&"font_size", 16)
			zone.self_modulate.a = 0.0
			zone.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
			zone.focus_entered.connect(_marquer.bind(i))
			zone.mouse_entered.connect(_survol.bind(i))
			zone.pressed.connect(_cliquer.bind(i))
			_colonne.add_child(zone)
			_boutons.append(zone)
		var nom := _page.choix[i]
		var reglage := TRAITS.find(nom)
		_boutons[i].text = nom if reglage < 0 else nom + "   " + _page.valeurs[reglage]


func _survol(i: int) -> void:
	if i < _boutons.size() and _colonne.visible and (not _charge or _preparation):
		_choisir(i)


func _marquer(i: int) -> void:
	if _page.selection != i:
		_page.selection = i
		_page.queue_redraw()


func _choisir(i: int) -> void:
	i = wrapi(i, 0, _boutons.size())
	_marquer(i)
	_boutons[i].grab_focus()


func _cliquer(i: int) -> void:
	var sens := 1
	if _colonne.visible and _page.page == Page.REGLAGES:
		var x := _page.get_local_mouse_position().x
		if x > _page.centre and x < _page.axe_valeur():
			sens = -1
	_action(i, sens)


func _action(i: int, sens := 1) -> void:
	if (_charge and not _preparation) or i >= _page.choix.size():
		return
	if _colonne.visible:
		_choisir(i)
	match _page.choix[i]:
		"Continuer", "Reprendre": _reprendre()
		"Revenir à la rue":
			var h := Monde.heros as Heros
			if h: h.revenir_rue()
			jouer()
		"Nouvelle partie": jouer()
		"Réglages": reglages()
		"Quitter": _quitter()
		"Carte": carte()
		"Commandes": _afficher(Page.COMMANDES, 0)
		"Retour": retour()
		_: _changer(TRAITS.find(_page.choix[i]), sens)


func _valeurs() -> void:
	_page.valeurs.assign([String(Reglages.niveau()["nom"]), Reglages.DISTANCES[Reglages.distance],
		Reglages.COULEURS[Reglages.couleurs],
		"Oui" if _lecture.plein else "Non", Composition.TAILLES[_lecture.corps],
		"%d %%" % roundi(Reglages.volume*100.0), "%d %%" % roundi(_lecture.ambiance*100.0),
		"%d %%" % roundi(Reglages.souris*100.0), "Inversé" if _lecture.inverse else "Normal",
		_lecture.INVITES[_lecture.invites]])


func _changer(i: int, sens: int) -> void:
	match i:
		0: Reglages.qualite = wrapi(Reglages.profil+sens, 0, Reglages.QUALITES.size())
		1: Reglages.distance = wrapi(Reglages.distance+sens,0,Reglages.DISTANCES.size())
		2: Reglages.couleurs = wrapi(Reglages.couleurs+sens, 0, Reglages.COULEURS.size())
		3:
			_lecture.plein = not _lecture.plein
			_lecture.afficher()
		4:
			_lecture.corps = wrapi(_lecture.corps+sens, 0, Composition.FORMAT.size())
			_adapter()
		5: Reglages.volume = clampi(roundi(Reglages.volume*10)+sens, 0, 10)*0.1
		6:
			_lecture.ambiance = clampi(roundi(_lecture.ambiance*10)+sens, 0, 10)*0.1
			_lecture.mixer()
		7:
			Reglages.souris = clampi(roundi(Reglages.souris*10)+sens, 2, 30)*0.1
			_lecture.orienter()
		8:
			_lecture.inverse = not _lecture.inverse
			_lecture.orienter()
		9:
			_lecture.invites = wrapi(_lecture.invites+sens, 0, _lecture.INVITES.size())
			_actualiser_aides()
		_: return
	if i in [0,1,2,5,7]:
		Reglages.appliquer(not demonstration)
	elif not demonstration:
		_lecture.sauver()
	_valeurs()
	if i==0 and _page.page==Page.REGLAGES:
		_boutons[1].text = TRAITS[1] + "   " + _page.valeurs[1]
	_boutons[_page.choix.find(TRAITS[i])].text = TRAITS[i] + "   " + _page.valeurs[i]
	_page.queue_redraw()


func _pas(x: int, y: int) -> void:
	if y:
		_choisir(_page.selection+y)
	elif x and _page.page == Page.REGLAGES and _page.selection < TRAITS.size():
		_changer(_page.selection, x)


func _manette(e: InputEventJoypadMotion) -> void:
	var sens := signi(roundi(e.axis_value)) if absf(e.axis_value) > 0.62 else 0
	if e.axis == JOY_AXIS_LEFT_X or e.axis == JOY_AXIS_RIGHT_X:
		_reflet.x = 0.5 + 0.48*e.axis_value
		if e.axis == JOY_AXIS_LEFT_X and (_axe_x == 0 or absf(e.axis_value) < 0.34):
			_axe_x = sens
			_pas(sens, 0)
	elif e.axis == JOY_AXIS_LEFT_Y or e.axis == JOY_AXIS_RIGHT_Y:
		_reflet.y = 0.5 + 0.48*e.axis_value
		if e.axis == JOY_AXIS_LEFT_Y and (_axe_y == 0 or absf(e.axis_value) < 0.34):
			_axe_y = sens
			_pas(0, sens)
	_eclairer()


func _eclairer() -> void:
	_papier.vernis.set_shader_parameter(&"lumiere", _reflet)
	_page._encrage.set_shader_parameter(&"lumiere", _reflet)


func _input(e: InputEvent) -> void:
	if _charge and not _preparation:
		return
	var pad := e is InputEventJoypadButton or (e is InputEventJoypadMotion and absf(e.axis_value) > 0.4)
	if pad != _page.manette and (pad or e is InputEventKey or e is InputEventMouseButton or e is InputEventMouseMotion):
		_page.manette = pad
		_actualiser_aides()
		_page.queue_redraw()
	if atlas:
		get_viewport().set_input_as_handled()
		if e.is_action_pressed(&"pause") or e.is_action_pressed(&"carte") or e.is_action_pressed(&"ui_cancel") or atlas.call(&"lire",e,_page.manette):
			retour()
	elif e.is_action_pressed(&"carte") and _partie and (not _colonne.visible or _page.page==Page.PAUSE):
		get_viewport().set_input_as_handled()
		carte()
	elif e.is_action_pressed(&"pause"):
		get_viewport().set_input_as_handled()
		if _colonne.visible:
			retour()
		else:
			ouvrir()
	elif e.is_action_pressed(&"mesures"):
		_mesures.visible = not _mesures.visible
		if _mesures.visible:
			_compter()
			_chrono.start(0.33)
		else:
			_chrono.stop()
	elif _colonne.visible:
		_navigation(e)
	elif e is InputEventMouseMotion:
		_lecture.orienter_souris(e)


func _navigation(e: InputEvent) -> void:
	if e is InputEventMouseMotion:
		_reflet = e.position / _colonne.size
		_eclairer()
		return
	if e is InputEventJoypadMotion:
		_manette(e)
	elif e.is_action_pressed(&"ui_cancel"):
		retour()
	elif e.is_action_pressed(&"ui_accept"):
		_action(_page.selection)
	elif e.is_action_pressed(&"ui_up") or e.is_action_pressed(&"avancer"):
		_pas(0,-1)
	elif e.is_action_pressed(&"ui_down") or e.is_action_pressed(&"reculer"):
		_pas(0,1)
	elif e.is_action_pressed(&"ui_left") or e.is_action_pressed(&"gauche"):
		_pas(-1,0)
	elif e.is_action_pressed(&"ui_right") or e.is_action_pressed(&"droite"):
		_pas(1,0)
	else:
		return
	get_viewport().set_input_as_handled()


func _notification(quoi: int) -> void:
	if quoi == NOTIFICATION_WM_CLOSE_REQUEST and _partie and not demonstration:
		_marque.garder(Monde.heros as Heros, veille.decouverts, veille.repere)
	if quoi == NOTIFICATION_APPLICATION_FOCUS_OUT and not _charge and is_inside_tree() and not get_tree().paused and not demonstration:
		ouvrir()


func _compter() -> void:
	_mesures.text = "%d images/s   %d appels   %d k triangles   %d Mo" % [
		Engine.get_frames_per_second(),
		Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),
		int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)/1000.0),
		int(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)/1048576.0)]
