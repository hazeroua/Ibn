class_name EtalsSuite
## Trois métiers de plus, demandés par les échoppes de la ville : olives et dattes, vannerie, tapis.

const TABLE := EtalsDecor.TABLE


static func olives(a: AtelierDecor, v: int) -> void:
	EtalsDecor._reserves(a, AtelierDecor.ECRU)
	# Bols d'olives vertes, violettes et noires devant ; dattes et figues en corbeilles derrière ; jarres d'huile au sol.
	var teintes: Array[Color] = [Color("7f8a3c"), Color("4a2f3c"), Color("3a3324"), Color("9a8f45")]
	for i in 5:
		var p := Vector3(-0.86 + i * 0.43, TABLE, -1.03 + a.alea(-0.02, 0.02))
		a.objet(&"ecuelle_a", AtelierDecor.ou(p, a.alea(0, 6), 1.2))
		var c := teintes[(i + v) % 4]
		a.dome(p + Vector3.UP * 0.05, 0.145, 0.075, c.darkened(0.25), LotDecor.CUIR)
		for k in 34:
			var q := sqrt((k + 0.5) / 34.0)
			var an := k * 2.39996
			var o := p + Vector3(cos(an) * q * 0.14, 0.05 + 0.075 * (1.0 - q * q), sin(an) * q * 0.14)
			a.petits.tour(PackedVector2Array([Vector2(0, -0.013), Vector2(0.011, -0.004), Vector2(0.011, 0.006), Vector2(0, 0.014)]), 5,
				AtelierDecor.ou(o, an, a.alea(0.9, 1.2), a.alea(0.6, 1.6)), LotDecor.CUIR, a.varier(c, 0.2), 0.0, {"pas": [1, 0, 0]})
	a.gros.planche(AtelierDecor.ou(Vector3(0, TABLE + 0.07, -0.65)), Vector3(2.1, 0.14, 0.26), LotDecor.BOIS, a.varier(AtelierDecor.BOIS))
	for i in 4:
		var figue := (i + v) % 2 == 0
		var p := Vector3(-0.74 + i * 0.5, TABLE + 0.14, -0.66)
		a.corbeille(p + Vector3.UP * 0.035, 1.12, 0.2)
		a.amas(p + Vector3.UP * 0.1, 0.17, 0.12, &"figue" if figue else &"datte", 0.064 if figue else 0.044, Color("5b2f4a") if figue else Color("7d4a24"), not figue)
	for i in 4:
		a.objet(&"jarre" if i % 2 else &"bouteille", AtelierDecor.ou(Vector3(-0.85 + i * 0.5, 0, -1.42), i * 1.7, 1.75 - 0.1 * i), a.varier([AtelierDecor.TERRE_CUITE, Color("d8a878")][i % 2]))
	# La louche oubliée sur le bord, quelques olives perdues.
	a.objet(&"cuillere", AtelierDecor.ou(Vector3(0.2, TABLE + 0.11, -1.06), 0.7, 1.1, 0.5), Color.WHITE, true, 0)
	for i in 6:
		a.produit(&"olive", AtelierDecor.ou(Vector3(0.75 + a.alea(-0.15, 0.2), 0, -1.45 + a.alea(-0.1, 0.1)), i, 1.1, PI / 2.0))


static func paniers(a: AtelierDecor, v: int) -> void:
	EtalsDecor._reserves(a, AtelierDecor.ECRU)
	var paille: Array[Color] = [Color(0.98, 0.92, 0.82), Color(0.82, 0.76, 0.66), Color(1.0, 0.84, 0.62)]
	for pile in 4:
		for i in 3 + (pile * 2 + v) % 3:
			var p := Vector3(-0.82 + pile * 0.53, TABLE + i * 0.085, -0.78 + a.alea(-0.02, 0.02))
			a.objet(&"corbeille", AtelierDecor.ou(p, a.alea(0, 6), 1.25 - i * 0.05, a.alea(-0.06, 0.06)), a.varier(paille[(pile + v) % 3], 0.08), false, 1 if i % 2 == 0 else 2)
	for i in 5:
		a.objet(&"panier" if (i + v) % 2 else &"panier_couvercle", AtelierDecor.ou(Vector3(-0.88 + i * 0.44, TABLE, -1.08), i * 1.3, 0.95), a.varier(paille[i % 3], 0.08))
	for i in 4:
		a.objet(&"panier", AtelierDecor.ou(Vector3(-0.8 + i * 0.52, 0, -1.41), i * 2.1, 1.7 + 0.12 * ((i + v) % 3)), a.varier(paille[(i + 1) % 3], 0.08))
	# Pendus à la traverse, de face, comme des boucliers ; un autre a roulé.
	for i in 5:
		a.objet(&"corbeille", AtelierDecor.ou(Vector3(-0.86 + i * 0.43, 1.98 - 0.05 * (i % 2), -1.25), 0.0, 1.0, PI / 2.0, a.alea(-0.4, 0.4)), a.varier(paille[(i + v) % 3], 0.1))
	a.objet(&"corbeille", AtelierDecor.ou(Vector3(0.05, 0.18, -1.52), 0.6, 1.0, 1.75), a.varier(paille[0]))


static func tapis(a: AtelierDecor, v: int) -> void:
	var c: Array[Color] = [AtelierDecor.GARANCE, AtelierDecor.INDIGO, AtelierDecor.SAFRAN, AtelierDecor.PRUNE, AtelierDecor.PORTE_VERTE]
	# Roulés sous le comptoir et debout au coin, pliés dessus, pendus derrière, un déroulé jusqu'au sol.
	for i in 4:
		a.rouleau(Vector3(-1.0, 0.27 + 0.2 * (i / 2), -0.68 - 0.24 * (i % 2)), Vector3(1.0, 0.27 + 0.2 * (i / 2), -0.68 - 0.24 * (i % 2)), 0.095, a.varier(c[(i + v) % 5]), LotDecor.TAPIS)
	for pile in 3:
		var y := TABLE
		for i in 3 + (pile + v) % 3:
			var h := a.alea(0.07, 0.1)
			a.molle(AtelierDecor.ou(Vector3(-0.76 + pile * 0.62, y, -0.78), a.alea(-0.06, 0.06)), Vector3(0.52, h, 0.42), LotDecor.TAPIS, a.varier(c[(i + pile * 2 + v) % 5]), 2, false, 0.26)
			y += h * 0.97
	for i in 2:
		var x := -0.52 + i * 1.04
		a.pan(Vector3(x - 0.44, 2.4, -0.47), Vector3(x + 0.44, 2.4, -0.47), 1.05, a.varier(c[(i * 2 + v) % 5]), 0.7, 0.02, LotDecor.TAPIS)
	var bande := c[(v + 3) % 5]
	var f := func(u: float, w: float) -> Vector3:
		var s := w * 1.12
		var x := 0.1 + (u - 0.5) * 0.7
		if s < 0.3:
			return Vector3(x, TABLE + 0.018, -0.98 - s)
		return Vector3(x, maxf(TABLE + 0.01 - (s - 0.3), 0.01), -1.29 - 0.12 * pow(s - 0.3, 1.5) - 0.02 * sin(w * 14.0))
	a.gros.grille(10, 12, f, LotDecor.TAPIS, a.varier(bande), {"double": true, "nuance": func(u: float, w: float) -> float: return 0.5 if absf(u - 0.5) > 0.38 or sin(w * 34.0) > 0.8 else 1.0})
	for i in 3:
		a.rouleau(Vector3(0.82 + 0.1 * i, 0.02, -1.44), Vector3(0.86 + 0.08 * i, 1.15 + 0.14 * i, -1.3), 0.07, a.varier(c[(i + 1 + v) % 5]), LotDecor.TAPIS)
