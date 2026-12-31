extends Node3D
## Contrôle les causes des sons avec un faux héros, un faux étal, de faux passants. Personne n'écoute : on compte.
## `node outils/godot.mjs lancer res://sons/outils/bilan_sons.tscn 60`

class FauxHeros extends CharacterBody3D:
	var monture: CharacterBody3D

var _rates := 0
var _heros: FauxHeros
var _sons: Sons


func _ready() -> void:
	_heros = FauxHeros.new()
	var sol := StaticBody3D.new()
	var f := CollisionShape3D.new()
	f.shape = WorldBoundaryShape3D.new()
	sol.add_child(f)
	sol.position.y = Monde.SOL_TUNIS
	add_child(sol)
	var c := CollisionShape3D.new()
	c.shape = CapsuleShape3D.new()
	c.position.y = 1.0
	_heros.add_child(c)
	add_child(_heros)
	_heros.global_position = Vector3(0, Monde.SOL_TUNIS + 0.05, 0)
	Monde.heros = _heros
	_repere(&"etal", Vector3(10, Monde.SOL_TUNIS, 0)).set_meta(&"metier", &"cuivres")
	_repere(&"coin", Vector3(6, Monde.SOL_TUNIS, 9)).set_meta(&"arbre", true)
	_repere(&"fontaine", Vector3(-60, Monde.SOL_TUNIS, 0))
	_repere(&"lampe", Vector3(-41, 42, -25))
	Heure.regler(10.0)
	Heure.duree_jour = 1e9
	_sons = (load("res://sons/sons.tscn") as PackedScene).instantiate() as Sons
	add_child(_sons)
	_controler()


func _controler() -> void:
	await _avancer(Vector3.ZERO, 1.0)
	var n := await _compter(_sons._pas, Vector3(1.9, 0, 0), 5.0)
	_voir("pas en marchant 9,5 m", n >= 11 and n <= 15, n)
	n = await _compter(_sons._pas, Vector3(-5.4, 0, 0), 3.0)
	_voir("pas en courant 16 m", n >= 11 and n <= 17, n)
	n = await _compter(_sons._pas, Vector3.ZERO, 2.0)
	_voir("silence à l'arrêt", n == 0, n)
	_voir("oiseaux le jour, pas de grillons", _sons._oiseaux.playing and not _sons._grillons.playing, Heure.heure)
	_voir("vent", _sons._vent.playing, _sons._vent.volume_linear)
	_voir("pas de fontaine à 50 m", not _sons._fontaine.playing, 0)
	_voir("pas de foule sans gens", not _sons._foule.playing and not _sons._rumeur.playing, 0)
	n = await _compter(_sons._marteau, Vector3.ZERO, 8.0)
	_voir("aucun marteau sans dinandier", n == 0, n)
	_passant(Vector3(10, Monde.SOL_TUNIS, 0.2))
	n = await _compter(_sons._marteau, Vector3.ZERO, 22.0)
	_voir("marteau quand l'étal est tenu", n >= 4 and n <= 18, n)
	for i in 16:
		_passant(Vector3(4 + i % 4, Monde.SOL_TUNIS, 4 + i / 4))
	_heros.global_position.x = -45.0
	await _avancer(Vector3.ZERO, 1.5)
	_voir("fontaine à 15 m", _sons._fontaine.playing, 0)
	_heros.global_position.x = 0.0
	await _avancer(Vector3.ZERO, 2.0)
	_voir("foule entendue avec 17 personnes", _sons._foule.playing, _sons._foule.volume_linear)
	await _appeler()
	Heure.regler(23.0)
	await _avancer(Vector3.ZERO, 3.0)
	_voir("grillons la nuit, plus d'oiseaux", _sons._grillons.playing and not _sons._oiseaux.playing, Heure.heure)
	print("essai : ", "tout passe" if _rates == 0 else "%d raté(s)" % _rates)
	# Une lecture en cours garderait ses fichiers ouverts à la sortie.
	_sons.queue_free()
	await get_tree().process_frame
	OS.delay_msec(400)
	await get_tree().process_frame
	get_tree().quit(1 if _rates else 0)


func _appeler() -> void:
	var a := _sons.appel
	Heure.priere.emit(&"asr")
	await _avancer(Vector3.ZERO, 2.0)
	_voir("l'appel part du minaret", a.playing and a.global_position.y > 40.0, a.global_position)
	_voir("à sa vitesse, sans filtre ni boucle", a.pitch_scale == 1.0 and a.attenuation_filter_cutoff_hz >= 20500.0 and not (a.stream as AudioStreamMP3).loop, a.stream.get_length())
	var avant := a.get_playback_position()
	Heure.priere.emit(&"maghrib")
	await _avancer(Vector3.ZERO, 0.5)
	_voir("un second appel ne coupe pas le premier", a.playing and a.get_playback_position() >= avant and _sons._appel_en_attente, a.get_playback_position())
	var n := await _compter(_sons._marteau, Vector3.ZERO, 4.0)
	_voir("le marteau se tait pendant l'appel", n == 0, n)
	var source := ProjectSettings.globalize_path("res://").path_join("../ressources/sons/adhan/marrakech.mp3").simplify_path()
	_voir("enregistrement intact", FileAccess.get_md5(source) == FileAccess.get_md5("res://sons/prises/appel_marrakech.mp3"), FileAccess.get_md5(source))


## Compte les départs d'un son pendant qu'on avance.
func _compter(s: AudioStreamPlayer3D, v: Vector3, duree: float) -> int:
	var n := 0
	var avant := s.global_position
	var volume := s.volume_linear
	s.stop()
	for i in int(duree * 60.0):
		await _pas(v)
		# Un départ change la place ou la force ; on regarde aussi la lecture qui reprend du début.
		if s.playing and (s.global_position != avant or s.volume_linear != volume):
			n += 1
		avant = s.global_position
		volume = s.volume_linear
	return n


func _avancer(v: Vector3, duree: float) -> void:
	for i in int(duree * 60.0):
		await _pas(v)


func _pas(v: Vector3) -> void:
	_heros.velocity = v + Vector3.DOWN * 0.5
	_heros.move_and_slide()
	await get_tree().physics_frame


func _repere(groupe: StringName, p: Vector3) -> Marker3D:
	var m := Marker3D.new()
	m.add_to_group(groupe)
	add_child(m)
	m.global_position = p
	return m


func _passant(p: Vector3) -> void:
	_repere(&"passant", p)


func _voir(quoi: String, bon: bool, valeur: Variant) -> void:
	_rates += int(not bon)
	if bon:
		print("sons, %s : oui (%s)" % [quoi, valeur])
	else:
		printerr("ERREUR sons, %s : non (%s)" % [quoi, valeur])
