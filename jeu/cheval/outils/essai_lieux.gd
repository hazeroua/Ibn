extends EssaiBase
## Les endroits où Barq s'est déjà arrêté : il en part au galop par huit côtés, le joueur insiste. Dit aussi la place libre.
##   node outils/godot.mjs lancer res://cheval/outils/essai_lieux.tscn 200

## Virages manqués par l'essai des trajets : départ, cap en degrés, prochain point du chemin.
const VIRAGES: Array[Array] = [[Vector3(35.75, 12, 19.75), -6.0, Vector3(37.2, 12, 17.2)], [Vector3(32.65, 12, 43.15), 150.0, Vector3(37.5, 12, 46.2)]]
const LIEUX: Array[Vector3] = [Vector3(-96.7, 12, 144.6), Vector3(49.2, 12, 18.6), Vector3(52.3, 12, 8.6)]


func jouer() -> void:
	var h := Monde.heros as Heros
	var b := Monde.barq as Barq
	h.monture = b
	b.recevoir(h)
	h._changer(Heros.Etat.EN_SELLE)
	await secondes(1.0)
	for lieu in LIEUX:
		var pris := 0
		var detail := ""
		for i in 8:
			var axe := Vector3(sin(i * TAU / 8.0), 0, cos(i * TAU / 8.0))
			var p := lieu
			p.y = Monde.sol_sous(lieu, 1.5, 3.0) + 0.1
			b.global_transform = Transform3D(Basis(Vector3.UP, atan2(-axe.x, -axe.z)), p)
			b.velocity = Vector3.ZERO
			b._allure = 0.0
			b.reset_physics_interpolation()
			var r := rayon(p + Vector3.UP * 1.05, p + Vector3.UP * 1.05 + axe * 12.0, Barq.DECOR)
			var libre := a_plat(r.position, p) if r else 12.0
			await pas(5)
			viser(p + axe * 60.0)
			Input.action_press(&"avancer")
			Input.action_press(&"courir")
			var loin := 0.0
			for t in 300:
				await get_tree().physics_frame
				loin = maxf(loin, a_plat(b.global_position, p))
			lacher()
			detail += " %.0f/%.0f" % [loin, libre]
			# Un mur à moins de 5 m droit devant : s'arrêter est juste.
			if loin < minf(4.0, libre - 2.5) and libre > 5.0:
				pris += 1
			if not b.selle.global_position.is_finite():
				pris += 100
		voir("%s : il repart" % lieu, pris == 0, "%d côté(s) pris ; parcouru/libre en m :%s" % [pris, detail])
	for x: Array in VIRAGES:
		var p: Vector3 = x[0]
		var but: Vector3 = x[2]
		p.y = Monde.sol_sous(p, 1.5, 3.0) + 0.1
		b.global_transform = Transform3D(Basis(Vector3.UP, deg_to_rad(x[1])), p)
		b.velocity = Vector3.ZERO
		b._allure = 0.0
		b.reset_physics_interpolation()
		await pas(5)
		Input.action_press(&"avancer")
		Input.action_press(&"courir")
		var duree := 0
		while duree < 480 and a_plat(b.global_position, but) > 1.2:
			viser(but)
			await get_tree().physics_frame
			duree += 1
		lacher()
		voir("virage en %s" % x[0], duree < 240, "%.1f s, fini en %s" % [duree / 60.0, b.global_position.snappedf(0.1)])
