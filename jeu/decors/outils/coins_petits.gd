class_name CoinsPetits
## Six groupes de moins d'un mètre pour les renfoncements des rues, et l'oranger de la place.


static func faire(a: AtelierDecor, nom: StringName) -> void:
	match nom:
		&"basilic": _basilic(a)
		&"fagot": _fagot(a)
		&"linge": _linge(a)
		&"grenades": _grenades(a)
		&"couture": _couture(a)
		&"chaussures": _chaussures(a)
		&"oranger": _oranger(a)


## Trois pots de basilic sur le pas de la porte, un arrosoir de fortune.
static func _basilic(a: AtelierDecor) -> void:
	var c: Array[Color] = [AtelierDecor.TERRE_CUITE, Color("d8a878"), Color("a85f3e")]
	for i in 3:
		var p := Vector3(-0.26 + i * 0.25, 0, 0.16 - 0.12 * (i % 2))
		var e: float = [1.15, 0.85, 1.0][i]
		a.objet(&"pot_evase", AtelierDecor.ou(p, i * 2.0, e), a.varier(c[i]))
		a.dome(p + Vector3.UP * 0.2 * e, 0.13 * e, 0.17 * e, Color("355a28"), LotDecor.TAPIS, 0.16)
		_feuilles(a, p + Vector3.UP * 0.24 * e, 0.17 * e, 60, 0.045, AtelierDecor.VERT, false)
	a.objet(&"bouteille", AtelierDecor.ou(Vector3(0.18, 0, -0.26), 1.0, 0.9), a.varier(c[2]))


static func _fagot(a: AtelierDecor) -> void:
	# Deux fagots liés, appuyés l'un à l'autre ; des brindilles tombées.
	for k in 2:
		for i in 13:
			var r := 0.085 * sqrt(i / 13.0)
			var an := i * 2.4
			var o := Vector3(-0.2 + k * 0.36, 0.09 + sin(an) * r, 0.12 - k * 0.2)
			var d := Vector3(0.12 - k * 0.3, 0.02, 0.36 - k * 0.04).normalized() * a.alea(0.26, 0.34)
			a.gros.tube(o - d + Vector3(cos(an) * r, 0, 0), o + d + Vector3(cos(an) * r, 0, 0), 0.014, 0.009, LotDecor.BOIS, a.varier(Color("7d6248"), 0.2), Vector3(a.alea(-0.02, 0.02), 0, 0), 5, 3, false)
	for i in 5:
		var p := Vector3(a.alea(-0.35, 0.35), 0.008, a.alea(-0.38, -0.2))
		a.petits.tube(p, p + Vector3(a.alea(-0.14, 0.14), 0.0, a.alea(-0.05, 0.1)), 0.007, 0.004, LotDecor.BOIS, a.varier(Color("8a6e50")), Vector3.ZERO, 4, 2, false)


## La corbeille de linge, une chemise qui déborde.
static func _linge(a: AtelierDecor) -> void:
	a.objet(&"corbeille", AtelierDecor.ou(Vector3(0, 0, 0.08), 0.2, 1.7), Color(0.95, 0.88, 0.76))
	var c: Array[Color] = [Color("ddd0b8"), AtelierDecor.INDIGO, Color("d9c7a3"), AtelierDecor.GARANCE]
	for i in 4:
		a.molle(AtelierDecor.ou(Vector3(-0.12 + 0.08 * i, 0.1 + 0.045 * i, 0.08 + 0.05 * (i % 2)), i * 0.8), Vector3(0.36 - 0.03 * i, 0.1, 0.26), LotDecor.LAINE, a.varier(c[i]), 2, false, 0.55)
	var f := func(u: float, v: float) -> Vector3:
		var z := -0.12 - v * 0.24
		return Vector3(0.12 + (u - 0.5) * 0.26 + 0.03 * sin(v * 5.0), maxf(0.24 * (1.0 - v * 1.35), 0.012) + 0.012 * sin(u * 15.0 + v * 4.0) * (0.4 + v) + 0.012, z)
	a.gros.grille(10, 6, f, LotDecor.LAINE, a.varier(c[0]), {"double": true})


static func _grenades(a: AtelierDecor) -> void:
	# Un couffin renversé : personne n'a tout ramassé.
	a.objet(&"panier", AtelierDecor.ou(Vector3(-0.2, 0.17, 0.12), 2.2, 1.5, PI / 2.0), Color(0.95, 0.88, 0.75))
	for i in 8:
		a.produit(&"grenade", AtelierDecor.ou(Vector3(0.02 + a.alea(-0.12, 0.32), 0.0, -0.1 + a.alea(-0.26, 0.14)), i * 1.3, a.alea(0.85, 1.05), a.alea(-1.2, 1.2)))
	a.tesson(Vector3(0.28, 0, -0.32), 0.07, Color("a03028"))
	a.tesson(Vector3(0.2, 0, -0.36), 0.05, Color("a03028"))


## Un banc bas, l'ouvrage laissé dessus, les pelotes par terre.
static func _couture(a: AtelierDecor) -> void:
	a.objet(&"banc", AtelierDecor.ou(Vector3(0.02, 0, 0.14), 0.1, 2.0))
	a.molle(AtelierDecor.ou(Vector3(0.0, 0.36, 0.14), 0.3), Vector3(0.3, 0.07, 0.2), LotDecor.LAINE, a.varier(AtelierDecor.PRUNE), 2, false, 0.5)
	var c: Array[Color] = [AtelierDecor.GARANCE, AtelierDecor.SAFRAN, AtelierDecor.INDIGO]
	for i in 3:
		var q := Vector3([-0.28, -0.14, 0.25][i], 0, [-0.12, -0.27, -0.2][i])
		a.petits.tour(PackedVector2Array([Vector2(0, 0), Vector2(0.045, 0.012), Vector2(0.062, 0.055), Vector2(0.045, 0.1), Vector2(0, 0.112)]), 9, Transform3D(Basis.IDENTITY, q), LotDecor.TAPIS, c[i], 0.03)
	a.petits.tube(Vector3(0.25, 0.01, -0.2), Vector3(-0.02, 0.01, -0.36), 0.004, 0.004, LotDecor.LAINE, c[2], Vector3(0.06, 0, 0.05), 4, 7, false)


## À la porte de la mosquée : des rangs de babouches et de sandales, les dernières jetées en hâte.
static func _chaussures(a: AtelierDecor) -> void:
	var c: Array[Color] = [Color("d29a3c"), AtelierDecor.CUIR_FAUVE, Color("8e2f28"), Color("c8a67a"), Color("6b3f24")]
	for rang in 3:
		for i in 5:
			var p := Vector3(-0.42 + i * 0.2 + a.alea(-0.02, 0.02), 0, 0.32 - rang * 0.33)
			var tourne := a.alea(-0.25, 0.25) if rang < 2 else a.alea(-1.3, 1.3)
			if (i + rang) % 3 == 0:
				a.sandale(AtelierDecor.ou(p + Vector3(-0.05, 0, 0), tourne))
				a.sandale(AtelierDecor.ou(p + Vector3(0.05, 0, 0.02), tourne + a.alea(-0.15, 0.15)))
			else:
				var t := a.varier(c[(i * 2 + rang) % 5])
				a.babouche(AtelierDecor.ou(p + Vector3(-0.05, 0, 0), tourne), t)
				a.babouche(AtelierDecor.ou(p + Vector3(0.05, 0, 0.015), tourne + a.alea(-0.15, 0.15)), t)


## Un oranger amer, taillé en boule irrégulière : tronc fourchu, feuillage plein, feuilles vraies au bord.
static func _oranger(a: AtelierDecor) -> void:
	var b := Color("7a6650")
	a.gros.tube(Vector3(0, -0.05, 0), Vector3(0.05, 1.5, 0.03), 0.11, 0.075, LotDecor.TAPIS, b, Vector3(0.05, 0, -0.03), 9, 6)
	var houppes: Array[Array] = [[Vector3(0.0, 2.75, 0.0), 0.85], [Vector3(0.6, 2.35, 0.25), 0.6], [Vector3(-0.5, 2.4, 0.35), 0.62], [Vector3(-0.2, 2.35, -0.6), 0.58], [Vector3(0.35, 2.5, -0.45), 0.55]]
	for h in houppes:
		var c: Vector3 = h[0]
		var r: float = h[1]
		a.gros.tube(Vector3(0.05, 1.45, 0.03), c, 0.05, 0.02, LotDecor.TAPIS, b, Vector3.UP * 0.08, 6, 3, false)
		var profil := PackedVector2Array()
		for i in 8:
			var an := PI * i / 7.0
			profil.append(Vector2(sin(an) * r * 0.86, -cos(an) * r * 0.78))
		a.gros.tour(profil, 14, Transform3D(Basis.IDENTITY, c), LotDecor.TAPIS, Color("2f4f25"), 0.09)
		_feuilles(a, c, r, int(420 * r), 0.1, Color("4a7a34"), true)
		for i in 5:
			var an := i * 2.4 + r * 9.0
			var y := a.alea(-0.6, 0.35)
			var q := c + Vector3(cos(an) * sqrt(1.0 - y * y), y * 0.92, sin(an) * sqrt(1.0 - y * y)) * r * 0.95
			a.gros.tour(PackedVector2Array([Vector2(0, -0.045), Vector2(0.034, -0.03), Vector2(0.046, 0.0), Vector2(0.034, 0.03), Vector2(0, 0.045)]), 8,
				Transform3D(Basis.IDENTITY, q), LotDecor.CUIR, a.varier(Color("e08a2b")), 0.0, {"pas": [1, 2, 4]})
	for i in 4:
		a.produit(&"orange", AtelierDecor.ou(Vector3(cos(i * 1.9) * a.alea(0.35, 0.9), -0.0, sin(i * 1.9) * a.alea(0.35, 0.9)), i))


## Des feuilles en losange plié, couchées sur une boule. `gros` : elles portent l'ombre.
static func _feuilles(a: AtelierDecor, c: Vector3, r: float, n: int, l: float, teinte: Color, gros: bool) -> void:
	for i in n:
		var y := 1.0 - 2.0 * (i + 0.5) / n
		var an := i * 2.39996
		var d := Vector3(cos(an) * sqrt(1.0 - y * y), y, sin(an) * sqrt(1.0 - y * y))
		if not gros and y < -0.2:
			continue
		var p := c + d * r * a.alea(0.82, 1.04) * Vector3(1, 0.92, 1)
		var cote := d.cross(Vector3(a.alea(-1, 1), a.alea(0.2, 1), a.alea(-1, 1))).normalized()
		var long := (cote.cross(d) + d * a.alea(0.2, 0.8)).normalized() * l * a.alea(0.8, 1.25)
		var f := func(u: float, v: float) -> Vector3:
			var large := sin(clampf(v, 0.0, 1.0) * PI) * 0.24 * l
			return p + long * (v - 0.3) + cote * (u * 2.0 - 1.0) * large + d * absf(u - 0.5) * l * 0.16
		(a.gros if gros else a.petits).grille(2, 2, f, LotDecor.CUIR, a.varier(teinte.lightened(0.12 * maxf(y, 0.0)), 0.18), {"double": true, "pas": [1, 2, 2] if i % 3 == 0 else [1, 0, 0]})
