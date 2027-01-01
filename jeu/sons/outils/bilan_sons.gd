extends Node3D
## node outils/godot.mjs lancer res://sons/outils/bilan_sons.tscn 60

class CavalierEssai extends CharacterBody3D:
	var monture: CharacterBody3D

class MontureEssai extends CharacterBody3D:
	signal foulee(sabot: int, sol: StringName)
	signal ebroue

const PLACE := Vector3(30, 12, -14)
const SOUK := Vector3(30, 12, 55)
const RUELLE := Vector3(120, 12, 0)
const CHAMP := Vector3(397, 12, 96)
const LAC := Vector3(565, 1, 25)

var _heros := CavalierEssai.new()
var _barq := MontureEssai.new()
var _foule: Array[Node3D] = []
var _troupeau: Node3D
var _rive: Node3D
var _minaret: Node3D
var _fontaine: Node3D
var _arbre: Node3D
var _pre: Node3D
var _marteau: Node3D
var _sons: Sons
var _rates := 0
var _maximum := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	seed(737)
	add_child(_heros)
	add_child(_barq)
	Monde.heros = _heros
	Monde.barq = _barq
	_barq.global_position = CHAMP
	_fontaine = _repere(&"fontaine", PLACE + Vector3(3, 0, 0))
	_marteau = _repere(&"marteau_sonore", SOUK + Vector3(4, 1, 0))
	_minaret = _repere(&"minaret", Vector3(-16, 41, 12))
	_arbre = _repere(&"coin", CHAMP + Vector3(7, 0, 2))
	_arbre.set_meta(&"arbre", true)
	_pre = _repere(&"herbe_sonore", CHAMP + Vector3(3, 0, 0))
	_troupeau = _repere(&"troupeau", CHAMP + Vector3(7, 0, 0))
	_rive = _repere(&"rive_sonore", LAC + Vector3(4, -0.95, 0))
	for i in 12:
		var ecart := Vector3(float(i % 3) - 1.0, 0, float(i / 3.0) + 2.0)
		_foule.append(_repere(&"passant", SOUK + ecart))
		_foule.append(_repere(&"passant", RUELLE + ecart))
	_mur(RUELLE + Vector3(-2, 1.8, 0))
	_mur(RUELLE + Vector3(2, 1.8, 0))
	Heure.duree_jour = 1e9
	_sons = preload("res://sons/sons.tscn").instantiate() as Sons
	add_child(_sons)
	_sons._ranger(_sons._buissons, CHAMP + Vector3(-4, 0, 0))
	_sons.regler_vent(Vector4(0.8, 0.6, 2.8, 0.94))
	_controler()

func _controler() -> void:
	Heure.regler(10.0)
	_heros.global_position = PLACE
	await _attendre(1.2)
	_voir("place, une fontaine proche", _sons._fontaine.playing and _sons._fontaine.cause.distance_to(_fontaine.global_position) <= 1.0)
	_voir("place, aucun marteau", not _sons._marteau.playing)
	_heros.global_position = Vector3(30, 12, 23)
	await _attendre(0.45)
	var seuil := _sons._couvert
	_heros.global_position = SOUK
	await _attendre(1.2)
	_voir("les gens se taisent par défaut", not _sons._foule.playing)
	_sons.rumeur = true
	await _attendre(1.2)
	var gain_jour := _sons._foule.voulu
	_voir("souk, foule unique et marteau proche", _sons._foule.playing and gain_jour > 0.08 and _sons._marteau.cause == _marteau.global_position)
	_voir("entrée du souk progressive", seuil > 0.0 and seuil < _sons._couvert and _sons._couvert < 1.0)
	var filtre_souk := _sons._foule.attenuation_filter_cutoff_hz
	_heros.global_position = RUELLE
	await _attendre(1.2)
	_voir("ruelle plus sourde", _sons._couvert > 0.9 and _sons._foule.attenuation_filter_cutoff_hz < filtre_souk)
	_voir("sortie de portée, plus de marteau", not _sons._marteau.playing)
	Heure.regler(23.0)
	_heros.global_position = SOUK
	await _attendre(0.8)
	_voir("souk nocturne", _sons._foule.voulu > 0.0 and _sons._foule.voulu < gain_jour * 0.3 and not _sons._marteau.playing)
	_heros.global_position = PLACE
	await _attendre(0.6)
	_voir("place nocturne, fontaine et aucun oiseau", _sons._fontaine.playing and not _sons._oiseaux.playing)
	_heros.global_position = RUELLE
	await _attendre(0.75)
	_voir("ruelle nocturne toujours feutrée", _sons._couvert > 0.9 and _sons._foule.voulu < gain_jour * 0.3)
	_heros.global_position = CHAMP
	await _attendre(1.2)
	_voir("champ nocturne, grillons et aucun oiseau", _sons._grillons.playing and not _sons._oiseaux.playing)
	_voir("mouton situé dans le troupeau", _sons._mouton.cause.distance_to(_troupeau.global_position) < 1.0)
	Heure.regler(10.0)
	await _attendre(0.8)
	_voir("champ diurne, oiseaux à l'arbre", _sons._oiseaux.playing and _sons._oiseaux.cause.distance_to(_arbre.global_position) < 3.0 and not _sons._grillons.playing)
	_voir("vent dans l'herbe", _sons._vent.playing and _sons._vent.cause == _pre.global_position)
	_sons.regler_vent(Vector4.ZERO)
	await _attendre(0.7)
	_voir("vent réel tombé", _sons._vent.voulu == 0.0 and _sons._vent.volume_linear < 0.002)
	_troupeau.hide()
	_sons._ecouter(_heros.global_position)
	await _attendre(0.25)
	_voir("troupeau masqué, aucun mouton", not _sons._mouton.playing)
	_heros.global_position = LAC
	await _attendre(1.0)
	_voir("lac diurne, eau à la rive", _sons._rivage.playing and _sons._rivage.cause == _rive.global_position)
	Heure.regler(23.0)
	await _attendre(0.65)
	_voir("lac nocturne, eau seule", _sons._rivage.playing and not _sons._vent.playing and not _sons._oiseaux.playing)
	_rive.hide()
	_sons._ecouter(_heros.global_position)
	await _attendre(0.6)
	_voir("hors de toute source, silence", _voix_actives() == 0)
	await _galoper()
	await _mixage()
	print("essai : %d échec(s), %d voix simultanées au maximum" % [_rates, _maximum])
	_sons.queue_free()
	await get_tree().process_frame
	OS.delay_msec(300)
	await get_tree().process_frame
	get_tree().quit(int(_rates > 0))

func _galoper() -> void:
	_heros.global_position = CHAMP
	_heros.monture = _barq
	_barq.velocity = Vector3(1.7, 0, 0)
	await _attendre(0.35)
	_voir("cheval sans appui, aucun sabot", _sons._index_sabot == 0)
	var avant: AudioStream
	var eau_avant := -100.0
	for heure: float in [10.0, 23.0]:
		Heure.regler(heure)
		for sol: StringName in [&"dalle", &"terre", &"herbe", &"eau"]:
			var allure := 1.7 if sol == &"dalle" and heure < 12.0 else (4.0 if sol == &"terre" and heure < 12.0 else 9.0)
			_barq.velocity.x = allure
			for i in 8:
				var s := _sons._sabots[_sons._index_sabot]
				_barq.foulee.emit(i % 4, sol)
				_voir("appui %s audible à sa source" % sol, s.playing and s.cause == _barq.global_position and s.volume_linear > 0.0 and s.volume_linear <= 0.28)
				var famille := "pluie" if sol == &"eau" else ("galop_terre" if sol == &"herbe" else ("galop_pierre" if sol == &"dalle" and allure > 7.0 else ("sabot_pierre" if sol == &"dalle" else "sabot_terre")))
				_voir("prise adaptée", s.stream.resource_path.contains(famille))
				_voir("prises de sabot sans répétition immédiate", sol == &"eau" or s.stream != avant)
				avant = s.stream
				if sol == &"eau":
					_voir("extraits d'eau distincts", absf(s.debut - eau_avant) >= 2.0)
					eau_avant = s.debut
				await _attendre(0.11)
	_voir("souffle au galop", _sons._souffle.cause.is_finite() and _sons._souffle.gain == 0.15)
	_voir("tapis de selle discret", _sons._harnais.cause.is_finite() and _sons._harnais.gain <= 0.07)
	_heros.monture = null

func _mixage() -> void:
	_heros.global_position = SOUK
	Heure.regler(10.0)
	var prefs := preload("res://ecrans/preferences.gd").new()
	add_child(prefs)
	prefs.ambiance = 0.4
	prefs.mixer()
	var preference := AudioServer.get_bus_index(&"Volume des ambiances")
	var amb := AudioServer.get_bus_index(&"Ambiance")
	var volume := Reglages.volume
	Reglages.volume = 0.5
	Reglages.appliquer(false)
	Heure.priere.emit(&"asr")
	await _attendre(1.1)
	var a := _sons.appel
	var url := "res://sons/prises/appel_marrakech.mp3"
	_voir("appel intact au minaret", a.playing and a.global_position == _minaret.global_position and a.pitch_scale == 1.0 and not (a.stream as AudioStreamMP3).loop and FileAccess.get_sha256(url) == "1a47d3ceb2064d2e2191c9dcbcf6c0a072160df546af00f504750de195be3b4a")
	_voir("appel prioritaire et réglages cumulés", AudioServer.get_bus_volume_db(amb) <= -11.9 and is_equal_approx(AudioServer.get_bus_volume_db(preference), linear_to_db(0.4)) and is_equal_approx(AudioServer.get_bus_volume_db(0), linear_to_db(0.5)))
	Heure.priere.emit(&"maghrib")
	_voir("second appel en attente", _sons._appel_en_attente and a.playing)
	get_tree().paused = true
	await _attendre(0.6)
	_voir("menu et carte, baisse progressive", AudioServer.get_bus_volume_db(amb) < -27.9 and a.playing and a.pitch_scale == 1.0)
	get_tree().paused = false
	await _attendre(0.65)
	_voir("retour de la carte, priorité retrouvée", is_equal_approx(AudioServer.get_bus_volume_db(amb), -12.0))
	prefs.ambiance = 0.0
	prefs.mixer()
	_voir("ambiances muettes à zéro", AudioServer.is_bus_mute(preference) and not AudioServer.is_bus_mute(AudioServer.get_bus_index(&"Appel")))
	Reglages.volume = volume
	Reglages.appliquer(false)

func _attendre(secondes: float) -> void:
	for i in roundi(secondes * 60.0):
		await get_tree().physics_frame
		var n := _voix_actives()
		_maximum = maxi(_maximum, n)
		_voir("au plus douze voix", n <= 12)
		for s in _sons._voix:
			if s.playing:
				_voir("voix spatialisée, prise réelle et volume borné", _cause_visible(s) and s.stream is AudioStreamOggVorbis and not s.stream.loop and s.volume_linear <= s.gain + 0.001)

func _cause_visible(s: Sons.Voix) -> bool:
	match s.name:
		&"fontaine": return _fontaine.visible and s.cause.distance_to(_fontaine.global_position) <= 1.0
		&"marteau", &"Marteau": return _marteau.visible and s.cause == _marteau.global_position
		&"vent": return _pre.visible and s.cause == _pre.global_position
		&"oiseaux": return _arbre.visible and s.cause.distance_to(_arbre.global_position) <= 3.0
		&"grillons": return s.cause.distance_to(CHAMP + Vector3(-4, 0, 0)) <= 0.4
		&"rivage": return _rive.visible and s.cause == _rive.global_position
		&"Mouton": return _troupeau.visible and s.cause.distance_to(_troupeau.global_position) <= 0.75
		&"foule_proche":
			for passant in _foule:
				if passant.visible and s.cause.distance_to(passant.global_position) <= 1.5:
					return true
			return false
		&"Pas", &"Reception": return s.cause.distance_to(_heros.global_position) < 3.0
	return _barq.visible and s.cause.distance_to(_barq.global_position) < 3.0

func _voix_actives() -> int:
	var n := int(_sons.appel.playing)
	for s in _sons._voix:
		n += int(s.playing)
	return n

func _repere(groupe: StringName, p: Vector3) -> Node3D:
	var n := Marker3D.new()
	n.add_to_group(groupe)
	add_child(n)
	n.global_position = p
	return n

func _mur(p: Vector3) -> void:
	var mur := StaticBody3D.new()
	var forme := CollisionShape3D.new()
	var boite := BoxShape3D.new()
	boite.size = Vector3(0.4, 3.6, 18)
	forme.shape = boite
	mur.add_child(forme)
	add_child(mur)
	mur.global_position = p

func _voir(quoi: String, bon: bool) -> void:
	if not bon:
		_rates += 1
		if _rates <= 30:
			printerr("ERREUR sons, ", quoi)

