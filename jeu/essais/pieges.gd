extends EssaiBase
## Montages fabriqués loin de tout : les pièges où un joueur tombe en cinq minutes, avec le vrai héros et le vrai Barq.

const Y := 400.0

var _h: Heros
var _b: CharacterBody3D
var _blocs: Array[Node] = []


func jouer() -> void:
	_h = Monde.heros as Heros
	_b = Monde.barq
	bloc(Vector3(0, Y - 0.5, 0), Vector3(400, 1, 400))
	await pas(2)
	await _mur_a_pied()
	await _marche()
	await _ruelle()
	if _b == null:
		absent("Barq")
		return
	await _descendre_contre_un_mur()
	await _monter_a_travers_un_mur()
	await _linteau()
	await _passage_monture()
	await _tourner_contre_un_mur()
	await _apparaitre_en_ville()
	await _tomber_a_cheval()


func _bloc(centre: Vector3, taille: Vector3) -> void:
	_blocs.append(bloc(centre, taille))


## Range le montage précédent et pose héros et Barq, à l'arrêt, face au nord.
func _place(heros: Vector3, barq: Vector3) -> void:
	lacher()
	for n in _blocs:
		n.queue_free()
	_blocs.clear()
	if _h.etat == Heros.Etat.EN_SELLE:
		_b.call(&"liberer")
		_h.monture = null
		_h._changer(Heros.Etat.A_PIED)
	_poser(_h, heros)
	if _b:
		_b.set(&"_appelant", null)
		_poser(_b, barq)
	await pas(3)


func _poser(c: CharacterBody3D, p: Vector3) -> void:
	c.global_transform = Transform3D(Basis.IDENTITY, p)
	c.velocity = Vector3.ZERO
	c.reset_physics_interpolation()


func _en_selle() -> bool:
	await appuyer(&"monter")
	return _h.etat == Heros.Etat.EN_SELLE


func _avancer(vers: Vector3, s: float, court := true) -> void:
	viser(vers)
	Input.action_press(&"avancer")
	if court:
		Input.action_press(&"courir")
	await secondes(s)
	lacher()


func _mur_a_pied() -> void:
	await _place(Vector3(0, Y, 0), Vector3(50, Y, 50))
	if not sabote:
		_bloc(Vector3(0, Y + 1.5, -6), Vector3(12, 3, 0.2))
	await _avancer(Vector3(0, Y, -20), 3.0)
	voir("un mur de 20 cm arrête un coureur", _h.global_position.z > -6.0, "z = %.2f, mur à -6" % _h.global_position.z)


func _marche() -> void:
	await _place(Vector3(0, Y, 0), Vector3(50, Y, 50))
	_bloc(Vector3(0, Y + (0.6 if sabote else 0.04), -10), Vector3(6, 1.2 if sabote else 0.08, 14))
	await _avancer(Vector3(0, Y, -20), 2.5, false)
	voir("une marche de 8 cm se passe en marchant", _h.global_position.z < -3.6, "z = %.2f, marche à -3" % _h.global_position.z)


func _ruelle() -> void:
	await _place(Vector3(0.3, Y, 0), Vector3(50, Y, 50))
	var d := 0.7 if not sabote else 0.25
	for c: float in [-1.0, 1.0]:
		_bloc(Vector3(c * (d + 0.5), Y + 1.5, -8), Vector3(1, 3, 12))
	await _avancer(Vector3(0, Y, -30), 3.5)
	voir("un passage de 1,4 m se prend en courant", _h.global_position.z < -14.0, "z = %.2f, sortie à -14" % _h.global_position.z)


func _descendre_contre_un_mur() -> void:
	await _place(Vector3(1.4, Y, 0), Vector3(0, Y, 0))
	if not await _en_selle():
		voir("monter sur Barq", false, "refusé à 1,4 m")
		return
	if not sabote:
		# Mur mince à gauche, là où l'on descend d'abord : 25 cm, comme un mur de jardin.
		_bloc(Vector3(-0.62, Y + 1.5, 0), Vector3(0.25, 3, 8))
	await pas(3)
	await appuyer(&"monter")
	await pas(5)
	var x := _h.global_position.x
	voir("on ne descend pas de cheval à travers un mur", x > -0.5, "x = %.2f, mur entre -0,75 et -0,50" % x)


func _monter_a_travers_un_mur() -> void:
	await _place(Vector3(2.4, Y, 0), Vector3(0, Y, 0))
	if not sabote:
		_bloc(Vector3(1.2, Y + 1.5, 0), Vector3(0.25, 3, 8))
	await pas(3)
	var monte := await _en_selle()
	voir("on ne monte pas à cheval à travers un mur", not monte, "monté" if monte else "refusé")


func _linteau() -> void:
	await _place(Vector3(1.4, Y, 0), Vector3(0, Y, 0))
	await _en_selle()
	# Un auvent : passage libre de 2 m, bien plus bas que la tête du cavalier.
	_bloc(Vector3(0, Y + (3.6 if sabote else 2.2), -12), Vector3(8, 0.4, 1))
	await pas(3)
	var pire := 0.0
	viser(_h.global_position + Vector3.FORWARD * 40.0)
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	for i in 150:
		await get_tree().physics_frame
		if absf(_h.global_position.z + 12.0) < 0.5:
			pire = maxf(pire, _h.global_position.y - Y + 1.6 - 2.0)
	lacher()
	# Saboté : l'auvent est haut, passer dessous est normal, et la mesure doit quand même voir le passage.
	voir("la tête du cavalier ne traverse pas un auvent à 2 m", pire <= 0.0, "tête %.2f m trop haut au passage" % pire)


func _passage_monture() -> void:
	await _place(Vector3(1.4, Y, 0), Vector3(0, Y, 0))
	await _en_selle()
	var d := 1.3 if not sabote else 0.3
	for c: float in [-1.0, 1.0]:
		_bloc(Vector3(c * (d + 0.5), Y + 1.5, -18), Vector3(1, 3, 16))
	await _avancer(_h.global_position + Vector3.FORWARD * 60.0, 5.0)
	voir("Barq passe au galop dans 2,6 m", _b.global_position.z < -26.0, "z = %.2f, sortie à -26" % _b.global_position.z)


## Le tronc est long de 2,2 m : en tournant sur place contre un mur, il ne doit ni entrer dedans ni rester pris.
func _tourner_contre_un_mur() -> void:
	await _place(Vector3(1.4, Y, 0), Vector3(0, Y, 0))
	await _en_selle()
	if not sabote:
		_bloc(Vector3(-1.05, Y + 1.5, 0), Vector3(1, 3, 30))
	await pas(3)
	var pire := 0.0
	viser(_b.global_position + Vector3(20, 0, 20))
	Input.action_press(&"avancer")
	for i in 180:
		await get_tree().physics_frame
		for bout: float in [-1.1, 1.1]:
			pire = maxf(pire, -0.55 - (_b.global_position + _b.global_basis.z * bout).x)
	lacher()
	voir("Barq ne met ni tête ni croupe dans un mur en tournant", pire < 0.15, "%.2f m dans le mur" % pire)
	voir("Barq se dégage d'un mur", a_plat(_b.global_position, Vector3.ZERO) > 4.0, "%.1f m parcourus en 3 s" % a_plat(_b.global_position, Vector3.ZERO))


## Une rue de 4 m entre deux rangées de maisons pleines : Barq, sifflé de loin, doit arriver dans la rue.
func _apparaitre_en_ville() -> void:
	await _place(Vector3(0, Y, 0), Vector3(0, Y, 120))
	if not sabote:
		for c: float in [-1.0, 1.0]:
			_bloc(Vector3(c * 14.0, Y + 3.0, 0), Vector3(24, 6, 80))
	await pas(3)
	var dedans := 0
	for angle: float in [0.0, 0.6, 1.2, 1.57, 2.2, 3.0, 4.0, 5.2]:
		_poser(_b, Vector3(0, Y, 120))
		_h.camera.lacet = angle
		await get_tree().process_frame
		await get_tree().process_frame
		await appuyer(&"siffler")
		await pas(20)
		var p := _b.global_position
		if absf(p.x) > 1.9 and absf(p.z) < 40.0 and not sabote:
			dedans += 1
		_b.set(&"_appelant", null)
	voir("Barq sifflé n'arrive ni dans un mur ni sur un toit", dedans == 0 and not sabote, "%d fois sur 8" % dedans)


func _tomber_a_cheval() -> void:
	await _place(Vector3(1.4, Y, 0), Vector3(0, Y, 0))
	await _en_selle()
	# Un trou dans le monde : on les met tous les deux sous le terrain.
	_poser(_b, Vector3(-900, Monde.hauteur(-900, -900) - 5.0, -900))
	await secondes(5.0 if not sabote else 0.5)
	var profond := Monde.hauteur(_b.global_position.x, _b.global_position.z) - _b.global_position.y
	voir("tombé sous le monde à cheval, on est ramené", profond < 2.0, "%.0f m sous le sol" % profond)
