extends "res://essais/parcours.gd"
## Barq au galop dans la vraie ville et sur la montée du lac ; à chaque arrêt, dit ce qui l'a retenu.
##   node outils/godot.mjs lancer res://cheval/outils/essai_conduite.tscn 600

const MONTEE := Vector3(236, 0, 75)
const TOURS := 2

var _vise := Vector3.ZERO


func jouer() -> void:
	var h := Monde.heros as Heros
	var reperes := _reperes()
	# Même suite de hasard que le parcours complet : les trajets à pied sont tirés, pas courus.
	await _ville(h, reperes, false)
	_bloques.clear()
	await _lac(h)
	for k in TOURS:
		await _ville(h, reperes, true)
		_bilan("tour %d" % (k + 1))


func _suivre(h: Heros, chemin: PackedVector3Array) -> void:
	if h.etat != Heros.Etat.EN_SELLE:
		return
	var avant := _bloques.size()
	await super(h, chemin)
	if _bloques.size() == avant:
		return
	# Arrêté : repart-il seul si le joueur insiste, sans rien changer ?
	var ici := h.global_position
	var vers := ici
	for p in chemin:
		if a_plat(p, ici) > 2.0:
			vers = p
	for p in chemin:
		if a_plat(p, _vise) < 0.1:
			vers = p
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	var t := 0
	while t < 480 and a_plat(ici, h.global_position) < 3.0:
		viser(vers)
		await get_tree().physics_frame
		t += 1
	lacher()
	_bloques[-1] += "\n       insister : %s" % ("repart en %.1f s" % (t / 60.0) if t < 480 else "RESTE PRIS")


func _obstacle(h: Heros, vers: Vector3) -> String:
	_vise = vers
	var b := Monde.barq as Barq
	var d := vers - b.global_position
	var voulu := atan2(-d.x, -d.z)
	var libres := []
	for i in 12:
		libres.append(1 if b._tient(b.global_position, Basis(Vector3.UP, i * TAU / 12.0)) else 0)
	var axe := -b.global_basis.z
	return "%s ; allure %.2f, cap %.0f°, voulu %.0f°, au sol %s, tient %s, tours libres %s, devant %.2f / %.2f / %.2f m" % [super(h, vers),
		b._allure, rad_to_deg(b.rotation.y), rad_to_deg(voulu), b.is_on_floor(), b._tient(b.global_position, b.global_basis), libres,
		b._voir(b.global_position + Vector3.UP * 0.42, axe, 4.0, 0.2), b._voir(b.global_position + Vector3.UP * 1.05, axe, 4.0, 0.38), b._voir(b.global_position + Vector3.UP * 2.2, axe, 4.0, 0.3)]


## La montée où Barq s'arrêtait : on la prend au galop par huit côtés.
func _lac(h: Heros) -> void:
	for i in 8:
		var axe := Vector3(sin(i * TAU / 8.0), 0, cos(i * TAU / 8.0))
		var p := MONTEE - axe * 25.0
		p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 6.0)
		await _partir(h, p, MONTEE, true)
		viser(MONTEE + axe * 60.0)
		Input.action_press(&"avancer")
		Input.action_press(&"courir")
		await secondes(2.0)
		var lent := INF
		var b := Monde.barq as Barq
		var signale := false
		for t in 210:
			await get_tree().physics_frame
			lent = minf(lent, b._allure)
			if not signale and b._retenu:
				var sonde := b._terrain._gens
				var obstacle := sonde.get_collider(0) if sonde.is_colliding() else null
				print("  Lac, côté %d, freinage en %s, obstacle %s" % [i, b.global_position, obstacle])
				signale = true
		lacher()
		var fait := (h.global_position - p).dot(axe)
		voir("lac, côté %d" % i, fait > 35.0 and lent > 4.0, "%.0f m parcourus, au plus lent %.1f m/s, fini en %s" % [fait, lent, h.global_position.round()])
