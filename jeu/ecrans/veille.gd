extends "res://ecrans/plume.gd"
## Le décor et les glyphes sont mis en cache par CanvasItem. Aucune boucle par image.

const LIEUX := {
	&"trois_meules": "Les Trois Meules",
	&"tunis": "Tunis", &"lac": "Lac de Tunis", &"carthage": "Carthage",
	&"sebkha": "La sebkha", &"oliveraie": "L’oliveraie", &"village": "L’Ariana",
	&"puits": "Le Vieux Puits", &"montagne": "Djebel Zaghouan",
	&"campement_armee": "Le campement", &"marabout": "Le marabout",
	&"nomades": "Le camp nomade", &"oasis": "L’oasis",
}
const INVITES := ["", "Monter Barq", "Descendre", "Se relever"]
const TOUCHES := ["", "F", "F", "C"]
const MANETTE := ["", "Y", "Y", "B"]
const VEILLE := 0.125
const Quartiers := preload("res://ecrans/quartiers.gd")
var repere := Vector2.INF
var a_peindre: Dictionary[StringName, bool] = {}

var _minute := -1
var _angle := 0.0
var _invite := 0
var _pad := false
var _masquer := false
var _lieu: StringName
var decouverts: Dictionary[StringName, bool] = {}
var _nom := ""
var _detail := ""
var _position := Vector3.INF
var _cheval := Vector3.INF
var _etat := -1
var _rappel := false
var _lecture_priere := false
var _proche := false
var _reste := 0.0
var _lecture: Tween
var _retrait: Tween
var _rayon := PhysicsRayQueryParameters3D.new()

@onready var _signet := Node2D.new()
@onready var _aiguille := Node2D.new()
@onready var _cap := Node2D.new()
@onready var _horaire := Node2D.new()
@onready var _cartouche := Node2D.new()
@onready var _titre := Node2D.new()
@onready var _minuterie := Timer.new()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_PAUSABLE
	_rayon.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	add_child(_signet)
	_signet.add_child(_aiguille)
	_signet.add_child(_cap)
	_cap.position = Vector2(0,105)
	_cap.draw.connect(_dessiner_cap)
	_cap.hide()
	_signet.add_child(_horaire)
	_horaire.position = Vector2(344, 76)
	_horaire.draw.connect(_dessiner_horaire)
	_horaire.hide()
	add_child(_cartouche)
	add_child(_titre)
	_signet.draw.connect(_dessiner_signet)
	_aiguille.draw.connect(_dessiner_aiguille)
	_cartouche.draw.connect(_dessiner_invite)
	_titre.draw.connect(_dessiner_titre)
	_cartouche.hide()
	_titre.hide()
	_aiguille.position = Vector2(0, 105)
	_minuterie.process_callback = Timer.TIMER_PROCESS_PHYSICS
	add_child(_minuterie)
	_minuterie.timeout.connect(_observer)
	Heure.priere.connect(_priere)
	hide()


func adapter(taille: Vector2, echelle: float) -> void:
	facteur = echelle
	_signet.position.x = 120.0*facteur
	_signet.scale = Vector2.ONE*0.79*facteur
	_cartouche.position = taille-Vector2(70, 91)
	_titre.position = Vector2(taille.x*0.5, 145*facteur)
	_cartouche.queue_redraw()
	_titre.queue_redraw()


func commandes(mode: int, pad: bool) -> void:
	_pad = mode == 2 or (mode == 0 and pad)
	_masquer = mode == 3
	_cartouche.visible = _invite != 0 and not _masquer
	_cartouche.queue_redraw()


func jouer() -> void:
	show()
	if Monde.heros:
		_lire_lieu(Monde.heros.global_position)
		_guider(Monde.heros.global_position, (Monde.heros as Heros).camera.lacet)
	_minuterie.start(VEILLE)
	_reveler()


func fermer() -> void:
	_minuterie.stop()
	hide()


func message(nom: String, detail := "") -> void:
	_nom = nom
	_detail = detail
	if _lecture:
		_lecture.kill()
	_titre.queue_redraw()
	_titre.show()
	_horaire.hide()
	_titre.modulate.a = 0.0
	_lecture = create_tween().set_pause_mode(Tween.TWEEN_PAUSE_BOUND)
	_lecture.tween_property(_titre, "modulate:a", 1.0, 0.37)
	_lecture.tween_interval(2.35)
	_lecture.tween_property(_titre, "modulate:a", 0.0, 0.68)
	_lecture.tween_callback(_titre.hide)


func _priere(nom: StringName) -> void:
	if visible:
		message(String(nom).capitalize(), "Heure de la prière")
		_reveler()


func _reveler() -> void:
	_reste = 4.0
	if _retrait and _retrait.is_running():
		_retrait.kill()
	if not _signet.visible or _signet.modulate.a < 1.0:
		_signet.show()
		_signet.modulate.a = 1.0
	_actualiser()


func _actualiser() -> void:
	var minute := floori(Heure.heure*60.0)
	if _minute != minute:
		_minute = minute
		_signet.queue_redraw()
		_horaire.queue_redraw()
		_proche = false
		for cle: StringName in Heure.PRIERES:
			var ecart := Heure.PRIERES[cle]-Heure.heure
			if ecart > 0.0 and ecart < 1.0/6.0:
				_proche = true
				break
	_horaire.visible = (_proche or _lecture_priere) and not _titre.visible


func _observer() -> void:
	var h := Monde.heros as Heros
	if not h:
		return
	var angle := h.camera.lacet
	_guider(h.global_position, angle)
	_lecture_priere = Input.is_action_pressed(&"regarder")
	if absf(angle_difference(_angle, angle)) > 0.18 or _lecture_priere:
		_angle = angle
		_reveler()
	if _reste > 0.0 or _cap.visible:
		if not _cap.visible:
			_reste -= VEILLE
		_actualiser()
		if _reste <= 0.0:
			_retrait = create_tween().set_pause_mode(Tween.TWEEN_PAUSE_BOUND)
			_retrait.tween_property(_signet, "modulate:a", 0.0, 0.67)
			_retrait.tween_callback(_signet.hide)
	var p := h.global_position
	var b := Monde.barq.global_position if Monde.barq else Vector3.INF
	var bouge := p.distance_squared_to(_position) > 0.0004
	if bouge:
		_lire_lieu(p)
	if bouge or _cheval != b or _etat != h.etat or _rappel:
		_position = p
		_cheval = b
		_etat = h.etat
		_proposer(h)


func _lire_lieu(p: Vector3) -> void:
	var q := Vector2(p.x,p.z)
	if absf(q.x)<190 and absf(q.y)<170:
		for nom: StringName in Quartiers.NOMS:
			if not decouverts.has(nom) and Quartiers.visite(nom,q):
				decouverts[nom] = true
				a_peindre[nom] = true
				if _lieu == &"tunis":
					message(Quartiers.NOMS[nom], "Lieu découvert")
	var ici: StringName = &""
	for cle: StringName in Monde.LIEUX:
		var lieu := Monde.LIEUX[cle]
		var dx := p.x-lieu.x
		var dz := p.z-lieu.y
		var rayon := lieu.z + (6.0 if _lieu == cle else 0.0)
		if dx*dx+dz*dz < rayon*rayon:
			ici = cle
			break
	if ici == _lieu:
		return
	_lieu = ici
	if ici != &"" and LIEUX.has(ici):
		var nouveau := not decouverts.has(ici)
		if nouveau:
			a_peindre[ici] = true
		decouverts[ici] = true
		message(LIEUX[ici], "Lieu découvert" if nouveau else "")
		_reveler()


func _guider(p: Vector3, lacet: float) -> void:
	_cap.visible = repere.is_finite()
	_aiguille.rotation = lacet
	if _cap.visible:
		var delta := repere-Vector2(p.x,p.z)
		_cap.rotation = lacet+delta.angle()+PI/2
		if delta.length_squared()<9:
			repere = Vector2.INF
			_cap.hide()


func _dessiner_cap() -> void:
	_cap.draw_colored_polygon(PackedVector2Array([Vector2(0,-68),Vector2(-12,-47),
		Vector2(0,-51),Vector2(12,-47)]), CLAIR)
	_cap.draw_circle(Vector2(0,-56),4,ROUGE)


func _proposer(h: Heros) -> void:
	var action := 0
	_rappel = false
	if h.etat == Heros.Etat.EN_SELLE:
		if h.monture and h.monture.velocity.length_squared() < 9.0:
			action = 2
		_rappel = true
	elif h.etat == Heros.Etat.ASSIS:
		action = 3
	elif Monde.barq and _position.distance_squared_to(_cheval) < Heros.PORTEE_MONTURE*Heros.PORTEE_MONTURE:
		if _libre(0.6) and _libre(1.3):
			action = 1
	if _invite != action:
		_invite = action
		_cartouche.visible = action != 0 and not _masquer
		_cartouche.queue_redraw()
		_reveler()


func _libre(y: float) -> bool:
	_rayon.from = _position + Vector3.UP*y
	_rayon.to = _cheval + Vector3.UP*y
	_rayon.hit_from_inside = true
	return Monde.heros.get_world_3d().direct_space_state.intersect_ray(_rayon).is_empty()


func _dessiner_signet() -> void:
	var p := _signet
	p.draw_texture_rect_region(motifs, Rect2(-88,-4,184,299), RUBAN, OMBRE)
	p.draw_texture_rect_region(motifs, Rect2(-92,-8,184,298), RUBAN)
	p.draw_texture_rect_region(motifs, Rect2(-96,9,192,192), SCEAU)
	_centrer(p, cadran(Heure.heure), 0, 220, 40, CREME, chiffres)


func _dessiner_horaire() -> void:
	var r := Rect2(-234,-64,468,128)
	_horaire.draw_texture_rect_region(motifs, r, BANDE)
	_centrer(_horaire, "Prochaine prière", 0, -24, 39, ENCRE, italique)
	_centrer(_horaire, prochaine(), 0, 23, 33, LAPIS, chiffres)


func _dessiner_aiguille() -> void:
	_centrer(_aiguille, "N", 0, -33, 21, CREME, chiffres)
	_aiguille.draw_colored_polygon(PackedVector2Array([Vector2(0,-21),Vector2(-9,0),Vector2(9,0)]), ROUGE)
	_aiguille.draw_colored_polygon(PackedVector2Array([Vector2(0,29),Vector2(-9,0),Vector2(9,0)]), CREME)
	_aiguille.draw_circle(Vector2.ZERO, 4.5, CLAIR)


func _centrer(p: Node2D, mot: String, x: float, y: float, corps: int, couleur: Color, police: Font) -> void:
	var l := police.get_string_size(mot, HORIZONTAL_ALIGNMENT_LEFT, -1, corps).x
	var base := y + base_encre(police, corps)
	p.draw_string(police, Vector2(roundf(x-l*0.5),roundf(base)), mot, HORIZONTAL_ALIGNMENT_LEFT, -1, corps, couleur)


func _dessiner_invite() -> void:
	if not _invite:
		return
	var t := _cartouche
	var mot: String = INVITES[_invite]
	var taille := roundi(49*facteur)
	var l := gras.get_string_size(mot, HORIZONTAL_ALIGNMENT_LEFT, -1, taille).x
	var largeur := l+176*facteur
	var cadre := Rect2(-largeur,-53*facteur,largeur,106*facteur)
	t.draw_texture_rect_region(motifs, Rect2(cadre.position+Vector2(3,5),cadre.size), BANDE, OMBRE)
	t.draw_texture_rect_region(motifs, cadre, BANDE)
	var x := -largeur+78*facteur
	if _pad:
		t.draw_circle(Vector2(x,0), 26*facteur, LAPIS, false, 2.5, true)
	else:
		t.draw_rect(Rect2(x-24*facteur,-24*facteur,48*facteur,48*facteur), LAPIS, false, 2.5, true)
	_centrer(t, MANETTE[_invite] if _pad else TOUCHES[_invite], x, 0, roundi(32*facteur), LAPIS, chiffres)
	_centrer(t, mot, -l*0.5-49*facteur, 0, taille, ROUGE, gras)


func _dessiner_titre() -> void:
	if _nom.is_empty():
		return
	var t := _titre
	var taille := roundi(77*facteur)
	var l := gras.get_string_size(_nom, HORIZONTAL_ALIGNMENT_LEFT, -1, taille).x
	var detail := not _detail.is_empty()
	var largeur := maxf(524*facteur, l+216*facteur)
	var hauteur := (181 if detail else 126)*facteur
	var cadre := Rect2(-largeur/2, -hauteur/2, largeur, hauteur)
	t.draw_texture_rect_region(motifs, Rect2(cadre.position+Vector2(1,5),cadre.size), BANDE, OMBRE)
	t.draw_texture_rect_region(motifs, cadre, BANDE)
	var y := 27*facteur if detail else 0.0
	if detail:
		_centrer(t, _detail, 0, -42*facteur, roundi(41*facteur), ROUGE, italique)
	_centrer(t, _nom, 0, y, taille, LAPIS, gras)
	var d := Vector2.ONE*44*facteur
	for sens: int in [-1,1]:
		var x := sens*(largeur/2-69*facteur)
		t.draw_texture_rect_region(motifs, Rect2(Vector2(x,0)-d/2,d), FLEUR)
