extends SceneTree
## Les points d'essais/decors.gd (même tirage), comparés à toutes les plantes et pierres semées.


func _initialize() -> void:
	var s := load("res://terre/donnees/semis.res") as DonneesSemis
	var cases := {}
	for nom in s.places:
		var p := s.places[nom]
		for i in range(0, p.size(), 12):
			var v := Vector2(p[i + 3], p[i + 11])
			var c := Vector2i((v / 15.0).floor())
			if not cases.has(c):
				cases[c] = PackedVector2Array()
			cases[c].append(v)
	var r := RandomNumberGenerator.new()
	r.seed = load("res://essais/essai_base.gd").get_script_constant_map()["GRAINE"]
	var nus := []
	var nus_pres := 0
	var total := 0
	for i in 400:
		var a := r.randf() * TAU
		var d := r.randf_range(230.0, 900.0)
		var p := Vector2(cos(a) * d, sin(a) * d)
		if p.distance_to(Vector2(620, 40)) <= 190.0:
			continue
		total += 1
		if _seul(cases, p):
			nus.append(p.round())
			if maxf(absf(p.x) - 170.0, absf(p.y) - 150.0) < 500.0:
				nus_pres += 1
	print("points nus : %d sur %d, dont %d à moins de 500 m des murs : %s" % [nus.size(), total, nus_pres, nus])
	for p: Vector2 in [Vector2(-255, -286), Vector2(-79, 834), Vector2(264, 269), Vector2(-757, -214), Vector2(100, -789), Vector2(489, 659)]:
		print(p, " : ", "nu" if _seul(cases, p) else "garni")
	quit()


func _seul(cases: Dictionary, p: Vector2) -> bool:
	var c := Vector2i((p / 15.0).floor())
	for dj in range(-1, 2):
		for di in range(-1, 2):
			for q: Vector2 in cases.get(c + Vector2i(di, dj), PackedVector2Array()):
				if q.distance_to(p) < 15.0:
					return false
	return true
