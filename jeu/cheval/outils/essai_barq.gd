extends EssaiBase
## Mesure Barq en vrai jeu : `node outils/godot.mjs lancer res://cheval/outils/essai_barq.tscn 90`.
## Glissement des sabots à chaque allure, écart du cavalier à la selle, muret, mur, chemin derrière un mur.

const Y := 420.0

var _h: Heros
var _b: Barq
var _poses := 0
## Mesure en cours : pour chaque sabot, où il s'est posé et de combien il a bougé depuis.
var _mesure := false
var _ancre := PackedVector3Array([Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO])
var _pose: Array[bool] = [false, false, false, false]
var _glisse := 0.0
var _enfonce := 0.0
var _appuis := 0
var _selle := 0.0
var _fer := 0.0
var _rene := 0.0
var _prise := 0.0
var _hauteur := Vector2(INF, -INF)
var _bassin := -1
var _pied := PackedInt32Array()
var _main := PackedInt32Array()


func jouer() -> void:
	_h = Monde.heros as Heros
	_b = Monde.barq as Barq
	bloc(Vector3(0, Y - 0.5, 0), Vector3(900, 1, 900))
	_b.corps.appuis.modification_processed.connect(_mesurer)
	_b.foulee.connect(func(_s: int, _sol: StringName) -> void: _poses += 1)
	await _gestes()
	await _allures()
	await _pente()
	await _muret_et_mur()
	await _precautions()
	await _derriere_un_mur()


## Contrôle la botte, la semelle et les paumes sur les os corrigés, des deux côtés.
func _gestes() -> void:
	var s := (_h.corps as CorpsAnime).squelette
	_bassin = s.find_bone("bassin")
	_pied = PackedInt32Array([s.find_bone("piedG"), s.find_bone("piedD")])
	_main = PackedInt32Array([s.find_bone("mainG"), s.find_bone("mainD")])
	for cote: float in [-1.0, 1.0]:
		await _placer(Vector3(cote * 1.3, Y, 230), Vector3(0, Y, 230))
		for monter in [true, false]:
			await appuyer(&"monter")
			if not _b._geste.modification_processed.is_connected(_contacts):
				_b._geste.modification_processed.connect(_contacts)
			voir("transfert engagé", _h.passage.actif, _h.passage.phase)
			await secondes(2.5)
			var ecart := _h.global_position.distance_to(_b.selle.global_position)
			var juste := _h.etat == Heros.Etat.EN_SELLE and ecart < 0.05 and _b._geste.active if monter else (
					_h.etat == Heros.Etat.A_PIED and absf(_h.position.y - Y) < 0.1 and not _b._geste.active)
			voir("arrivée en selle" if monter else "arrivée à pied", juste, _h.global_position)
			await secondes(0.45)
			voir("contrôle rendu", not _h.passage.actif and _h.forme.disabled == monter, _h.passage.phase)


func _contacts() -> void:
	if not _mesure:
		return
	var s := (_h.corps as CorpsAnime).squelette
	var t := _b.corps.get_global_transform_interpolated().affine_inverse() * s.get_global_transform_interpolated()
	var dos := _b.corps.dos()
	var hanche := dos.affine_inverse() * (t * s.get_bone_global_pose(_bassin).origin)
	var y := hanche.y - CorpsCheval.SIEGE.y
	_hauteur = Vector2(minf(_hauteur.x, y), maxf(_hauteur.y, y))
	for i in 2:
		var cote := -1.0 if i == 0 else 1.0
		var semelle := t * (s.get_bone_global_pose(_pied[i]) * Vector3(0, -0.085, -0.095))
		var paume := t * (s.get_bone_global_pose(_main[i]) * Vector3(0, -0.085, 0))
		var ecart := semelle.distance_to(dos * Vector3(cote * 0.32, 0.815, -0.09))
		_fer = maxf(_fer, ecart)
		var ancre := Vector3(cote * 0.03, 1.655, -0.19)
		_rene = maxf(_rene, paume.distance_to(dos * ancre))
		_prise = maxf(_prise, paume.distance_to(dos * (ancre + _b.corps.main)))


## À chaque image dessinée, après toutes les corrections du squelette.
func _mesurer() -> void:
	if not _mesure:
		return
	var a := _b.corps.appuis
	for i in 4:
		var p := _b.corps.appuis.pinces[i]
		if a.poses[i] and _pose[i]:
			_glisse = maxf(_glisse, a_plat(p, _ancre[i]) if not sabote else 1.0)
			_enfonce = maxf(_enfonce, absf(p.y - a.sols[i]))
		elif a.poses[i]:
			_ancre[i] = p
			_appuis += 1
		_pose[i] = a.poses[i]
	_selle = maxf(_selle, _h.get_global_transform_interpolated().origin.distance_to(_b.corps.siege_vu()
		- _b.selle.get_global_transform_interpolated().basis.y * CorpsCheval.SOUS_SIEGE))


func _placer(heros: Vector3, barq: Vector3) -> void:
	lacher()
	if _h.etat == Heros.Etat.EN_SELLE:
		_b.liberer()
		_h.monture = null
		_h._changer(Heros.Etat.A_PIED)
	_h.global_transform = Transform3D(Basis.IDENTITY, heros)
	_h.velocity = Vector3.ZERO
	_h.reset_physics_interpolation()
	_b._appelant = null
	_b._poser_a(barq, 0.0)
	await pas(5)


func _monter() -> void:
	await _placer(Vector3(1.3, Y, 300), Vector3(0, Y, 300))
	await appuyer(&"monter")
	await secondes(2.5)


func _relever(nom: String, s: float, limite := 0.05) -> void:
	_glisse = 0.0
	_enfonce = 0.0
	_appuis = 0
	_selle = 0.0
	_fer = 0.0
	_rene = 0.0
	_prise = 0.0
	_hauteur = Vector2(INF, -INF)
	_pose.fill(false)
	var de := _b.global_position
	_mesure = true
	await secondes(s)
	_mesure = false
	var v := a_plat(de, _b.global_position) / s
	voir("%s, %.1f m/s, %d appuis : glissement" % [nom, v, _appuis], _glisse < limite and _appuis > 3, "%.1f cm (hauteur %.1f cm)" % [_glisse * 100.0, _enfonce * 100.0])
	voir("%s : cavalier et selle" % nom, _selle < 0.05, "écart %.1f cm" % (_selle * 100.0))
	voir(nom + " : étriers et rênes", _fer < 0.035 and _rene < 0.06, "écarts max %.1f et %.1f cm" % [_fer * 100.0, _rene * 100.0])
	voir(nom + " : assiette et prise mobile", _hauteur.x > 0.07 and _hauteur.x < 0.13 and _hauteur.y < 0.18 and _prise < 0.015,
			"bassin à %.1f–%.1f cm du siège, écart aux rênes %.1f cm" % [_hauteur.x * 100, _hauteur.y * 100, _prise * 100])
	var os := _b.corps.os
	var base := os.global_transform.affine_inverse() * Vector3.ZERO
	var q := os.get_bone_global_pose(os.find_bone("queue5")).origin
	var c := os.get_bone_global_pose(os.find_bone("crinC3")).origin - os.get_bone_global_pose(os.find_bone("crinA3")).origin
	voir("%s : crins et queue tenus" % nom, q.is_finite() and base.is_finite() and q.y > 0.3 and q.z > 0.5 and c.length() < 0.35, "bout de queue %s, mèche %s" % [q, c])


func _allures() -> void:
	await _monter()
	voir("monter", _h.etat == Heros.Etat.EN_SELLE, _h.etat)
	for allure: Array in [["pas", 1.7, 0.0], ["trot", 4.0, 0.0], ["galop", 9.0, 0.0], ["charge", 12.0, 0.0]]:
		await _tenir_allure(allure[1])
		await _relever(allure[0], 1.6)
		if allure[0] == "pas":
			var cadre := _b.to_local(_h.camera.global_position)
			voir("caméra basse et décalée", cadre.y < 2.4 and cadre.x > 0.35 and cadre.z > 3.8 and cadre.z < 5.0, cadre)
		elif allure[0] == "charge":
			voir("champ ouvert au galop", _h.camera.fov > 68.0, _h.camera.fov)
	# Les passages d'une allure à l'autre, arrêt compris, puis un virage au trot.
	_mesure = false
	viser(_b.global_position + Vector3(0, 0, 100))
	Input.action_press(&"avancer")
	Input.action_release(&"courir")
	await secondes(0.5)
	await _relever("virage et ralenti", 2.5)
	lacher()
	await secondes(2.0)
	voir("arrêt franc", _b.velocity.length() < 0.6, "%.2f m/s" % _b.velocity.length())
	voir("le signal foulee sonne", _poses > 40, "%d posers" % _poses)


## Tient une vitesse précise par le contrat de conduite, sans passer par les touches.
func _tenir_allure(v: float) -> void:
	viser(_b.global_position + Vector3(0, 0, -100))
	Input.action_press(&"avancer")
	if v > 4.5:
		Input.action_press(&"courir")
	if v < 2.0:
		Input.action_press(&"avancer", 0.5)
		await secondes(1.2)
	else:
		await secondes(4.5 if v > 10.0 else (1.9 if v > 5.0 else 2.0))


func _pente() -> void:
	bloc(Vector3(60, Y + 2.0, 0), Vector3(20, 1, 80), deg_to_rad(12.0))
	await _placer(Vector3(61.3, Y, 19), Vector3(60, Y, 19))
	await appuyer(&"monter")
	await secondes(2.5)
	viser(_b.global_position + Vector3(0, 0, -100))
	Input.action_press(&"avancer")
	await pas(6)
	Input.action_release(&"avancer")
	await pas(4)
	Input.action_press(&"avancer")
	await secondes(8.0)
	await _relever("trot en pente", 2.0)
	voir("il monte la pente", _b.global_position.y > Y + 1.0, "%.1f m plus haut, penché de %.0f degrés" % [_b.global_position.y - Y, rad_to_deg(_b.corps.rotation.x)])
	lacher()


func _muret_et_mur() -> void:
	bloc(Vector3(-60, Y + 0.4, -30), Vector3(12, 0.8, 0.5))
	bloc(Vector3(-60, Y + 2.0, -90), Vector3(30, 4, 1))
	await _placer(Vector3(-58.7, Y, 0), Vector3(-60, Y, 0))
	await appuyer(&"monter")
	await secondes(2.5)
	viser(_b.global_position + Vector3(0, 0, -100))
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	var haut := 0.0
	var pire := 0.0
	var lent := 99.0
	for i in 60 * 11:
		await get_tree().physics_frame
		var z := _b.global_position.z
		haut = maxf(haut, _b.global_position.y - Y)
		if z < -20.0 and z > -40.0:
			lent = minf(lent, _b.velocity.length())
		if z < -86.0:
			pire = maxf(pire, _b.get_real_velocity().length())
	voir("muret de 80 cm sauté au galop", _b.global_position.z < -40.0 and haut > 0.8, "saut de %.2f m, jamais sous %.1f m/s" % [haut, lent])
	var reste := _b.global_position.z + 89.5
	voir("il s'arrête devant le mur sans s'y coller", reste > 1.0 and reste < 3.0 and pire < 7.0, "à %.2f m, arrivé à %.1f m/s au plus" % [reste, pire])
	lacher()


func _precautions() -> void:
	# Un passant de côté, hors de la trajectoire de collision, suffit à faire ralentir Barq.
	var voisin := bloc(Vector3(-148.5, Y + 0.9, -32), Vector3(0.55, 1.8, 0.55))
	voisin.collision_layer = Monde.COUCHE_PASSANTS
	await _placer(Vector3(-148.7, Y, 0), Vector3(-150, Y, 0))
	await appuyer(&"monter")
	await secondes(2.5)
	viser(_b.global_position + Vector3.FORWARD * 100.0)
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	var pres := INF
	for i in 420:
		await get_tree().physics_frame
		if absf(_b.global_position.z + 32.0) < 0.55:
			pres = minf(pres, _b.velocity.length())
	voir("au pas près des passants", pres <= 1.8 and _b.global_position.z < -33.0, pres)
	lacher()
	voisin.queue_free()


## Un mur en U entre lui et nous : il doit en faire le tour.
func _derriere_un_mur() -> void:
	bloc(Vector3(150, Y + 1.5, 0), Vector3(24, 3, 1))
	bloc(Vector3(138, Y + 1.5, -5), Vector3(1, 3, 10))
	bloc(Vector3(162, Y + 1.5, -5), Vector3(1, 3, 10))
	await _placer(Vector3(150, Y, 12), Vector3(150, Y, -6))
	_h.camera.lacet = 0.0
	await appuyer(&"siffler")
	var t := 0.0
	var saut := 0.0
	var avant := _b.global_position
	while t < 20.0 and a_plat(_b.global_position, _h.global_position) > 3.2:
		await get_tree().physics_frame
		t += 1.0 / 60.0
		saut = maxf(saut, a_plat(avant, _b.global_position))
		avant = _b.global_position
	voir("il vient de derrière un mur", t < 20.0, "%.1f s%s" % [t, ", en réapparaissant" if saut > 1.0 else ", en faisant le tour"])
