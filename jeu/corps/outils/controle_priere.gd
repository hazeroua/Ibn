extends "res://corps/outils/controle.gd"
## La prière en rang : node outils/godot.mjs lancer res://corps/outils/controle_priere.tscn 40
## Six personnes partent ensemble, une septième arrive en retard : tous doivent être dans la même attitude au même instant.

const INSTANTS: Array[Array] = [[7.0, "debout", 1.5, 1.9], [15.0, "incliné", 0.75, 1.15], [24.5, "prosterné", 0.0, 0.35], [29.0, "assis", 0.7, 1.05], [33.0, "prosterné", 0.0, 0.35], [39.0, "debout", 1.5, 1.9]]


func _ready() -> void:
	_dalle(Vector3(300.0, -0.5, 300.0), Vector3.ZERO)
	_faire.call_deferred()


func _faire() -> void:
	await get_tree().physics_frame
	var rang: Array[CorpsAnime] = []
	for i in 7:
		var c := Corps.passant(i, {"femme": false, "age": &"adulte" if i % 2 else &"vieux"}) as CorpsAnime
		c.position = DEPART + Vector3(i * 0.7, 0.0, 0.0)
		add_child(c)
		rang.append(c)
	for i in 6:
		rang[i].prier(0.0)
	var t := 0.0
	var d := 1.0 / 30.0
	var retard := false
	for x: Array in INSTANTS:
		while t < x[0]:
			t += d
			if t > 12.0 and not retard:
				retard = true
				rang[6].prier(t - d)
			for i in 7 if retard else 6:
				rang[i].animer(Vector3.ZERO, true, d)
		await get_tree().physics_frame
		var bas := 9.0
		var haut := 0.0
		for i in 7 if retard else 6:
			var s := rang[i].squelette
			var y := s.get_bone_global_pose(s.find_bone("tete")).origin.y
			bas = minf(bas, y)
			haut = maxf(haut, y)
		_voir("prière à %.0f s, %s" % [x[0], x[1]], bas >= x[2] and haut <= x[3] and haut - bas < 0.03, "têtes de %.2f à %.2f m (taille ramenée à 1,77)" % [bas, haut])
	print("contrôle de la prière : ", "tout passe" if _fautes == 0 else "%d défaut(s)" % _fautes)
	get_tree().quit(1 if _fautes else 0)
