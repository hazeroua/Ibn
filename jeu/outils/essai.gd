extends Node
## Joue tout seul et contrôle les gestes de base : `node outils/godot.mjs lancer 60 --essai`.

var _rates := 0


func _ready() -> void:
	_jouer.call_deferred()


func _jouer() -> void:
	var h := Monde.heros as Heros
	await _attendre(0.5)
	_voir("posé au sol", h.is_on_floor(), h.global_position)
	var p := h.global_position
	await _tenir([&"avancer"], 2.0)
	_voir("marcher", _loin(p, h) > 2.5 and _loin(p, h) < 4.5, _loin(p, h))
	p = h.global_position
	await _tenir([&"avancer", &"courir"], 1.5)
	_voir("courir", _loin(p, h) > 5.0, _loin(p, h))
	await _attendre(0.4)
	var y := h.global_position.y
	await _tenir([&"sauter"], 0.3)
	_voir("sauter", h.global_position.y > y + 0.5, h.global_position.y - y)
	await _attendre(1.0)
	_voir("retomber", h.is_on_floor(), h.global_position.y - y)
	await _tenir([&"asseoir"], 0.1)
	_voir("s'asseoir", h.etat == Heros.Etat.ASSIS, h.etat)
	await _tenir([&"avancer"], 0.4)
	_voir("se relever", h.etat == Heros.Etat.A_PIED, h.etat)
	if Monde.barq:
		await _chevaucher(h)
	print("essai : ", "tout passe" if _rates == 0 else "%d raté(s)" % _rates)
	get_tree().quit(1 if _rates else 0)


func _chevaucher(h: Heros) -> void:
	await _tenir([&"siffler"], 0.1)
	await _attendre(6.0)
	_voir("Barq vient", _loin(Monde.barq.global_position, h) < 4.0, _loin(Monde.barq.global_position, h))
	# Près des étals et des gens, Barq reste au pas exprès : le galop s'éprouve hors les murs, vers le lac.
	var ville := Monde.LIEUX[&"tunis"]
	var lac := Monde.LIEUX[&"lac"]
	var route := Vector2(lac.x - ville.x, lac.y - ville.y).normalized() * (ville.z + 30.0)
	var dehors := Vector3(ville.x + route.x, 0.0, ville.y + route.y)
	dehors.y = Monde.sol_sous(Vector3(dehors.x, Monde.hauteur(dehors.x, dehors.z), dehors.z), 3.0) + 0.1
	Monde.barq.global_transform = Transform3D(Basis(Vector3.UP, -PI / 2.0), dehors)
	Monde.barq.reset_physics_interpolation()
	await _attendre(0.5)
	h.placer(Monde.barq.global_position + Monde.barq.global_basis.x * 1.6)
	await _attendre(0.2)
	await _tenir([&"monter"], 0.1)
	await _attendre(3.0) # le temps du geste
	_voir("monter", h.etat == Heros.Etat.EN_SELLE, h.etat)
	h.camera.lacet = -PI / 2.0
	var v := 0.0
	var trajet := PackedStringArray()
	for i in 10:
		await _tenir([&"avancer", &"courir"], 0.5)
		var allure := Monde.barq.get_real_velocity().length()
		v = maxf(v, allure)
		var p := Monde.barq.global_position
		trajet.append("%.0f, %.1f, %.0f à %.1f" % [p.x, p.y, p.z, allure])
	_voir("galoper", v > 9.0, "%.1f m/s ; %s" % [v, " | ".join(trajet)])
	_voir("rester en selle", _loin(Monde.barq.global_position, h) < 0.8, _loin(Monde.barq.global_position, h))
	await _attendre(3.0)
	await _tenir([&"monter"], 0.1)
	await _attendre(3.0) # le temps du geste
	await _attendre(0.5)
	_voir("descendre", h.etat == Heros.Etat.A_PIED and h.is_on_floor(), h.global_position)


func _loin(p: Vector3, h: Heros) -> float:
	return Vector2(p.x - h.global_position.x, p.z - h.global_position.z).length()


func _attendre(s: float) -> void:
	await get_tree().create_timer(s, false, true).timeout


func _tenir(actions: Array[StringName], s: float) -> void:
	for a in actions:
		Input.action_press(a)
	await _attendre(s)
	for a in actions:
		Input.action_release(a)


func _voir(quoi: String, bon: bool, valeur: Variant) -> void:
	if bon:
		print("essai, %s : oui (%s)" % [quoi, valeur])
	else:
		_rates += 1
		printerr("ERREUR essai, %s : non (%s)" % [quoi, valeur])
