extends "res://ville/outils/atelier.gd"
## Kasbah : cour basse, rampe cavalière, terre-plein à 5 m, donjon, palais aux tuiles vertes. Souk couvert et place.

const X0 := -167.9
const X1 := -95.0
const Z0 := -61.0
const Z1 := 21.0
const XT := -122.0
const PH := 5.0
const ZP := -8.0


func batir() -> void:
	depart()
	_terre_plein()
	for c: Array in [[(X0 + X1) / 2.0, Z0, PI, X1 - X0, 10.0], [(X0 + X1) / 2.0, Z1, 0.0, X1 - X0, 10.0], [X1, (Z0 + ZP - 5.4) / 2.0, PI / 2.0, ZP - 5.4 - Z0, 9.0], [X1, (ZP + 5.4 + Z1) / 2.0, PI / 2.0, Z1 - ZP - 5.4, 9.0]]:
		pose(c[0], 0, c[1], c[2])
		_mur(c[3], c[4])
		fin()
	for t: Array in [[X1 + 0.4, Z0, 13.0], [X1 + 0.4, Z1, 13.0], [XT, Z0 - 0.4, 14.0], [XT, Z1 + 0.4, 14.0]]:
		pose(t[0], 0, t[1])
		ici()
		tour(6.0, t[2], 6.0)
		fin()
	_porte()
	pose(-152, PH, -42)
	_donjon()
	fin()
	pose(-148, PH, 3, PI / 2.0)
	_palais()
	fin()
	_cour()


func _mur(l: float, h: float) -> void:
	var n := ceili(l / 17.0)
	for i in n:
		pose(-l / 2.0 + (i + 0.5) * l / n, 0, 0)
		var w := l / n
		ici()
		peau(w, h, 0.9)
		m.viser(GROS, &"chaux")
		m.quad(Vector3(-w / 2.0, h, 0.9), Vector3(w / 2.0, h, 0.9), Vector3(w / 2.0, h, -0.9), Vector3(-w / 2.0, h, -0.9), PISE_CLAIR * 0.9)
		o.merlons(-w / 2.0, w / 2.0, h, 0.6, 0.9, 0.85, 0.75, 0.5, PISE_CLAIR)
		solide(0, 0, 0, w, h, 1.8, false, true)
		var k := roundi(w / 3.0)
		for j in k:
			pose(w / 2.0 - (j + 0.5) * w / k, 0, -0.7, PI)
			m.viser(GROS, &"chaux")
			m.mur_arc(w / k, h, 0.4, 2.0, 2.0 if m.repere.origin.x > XT else 6.6, PISE_PIED, PISE_CLAIR, 7)
			m.quad(Vector3(-1, 0, -0.15), Vector3(1, 0, -0.15), Vector3(1, h * 0.8, -0.15), Vector3(-1, h * 0.8, -0.15), PISE_PIED * 0.75, PISE * 0.85)
			fin()
		fin()


func _terre_plein() -> void:
	var l := XT - X0
	for q in 3:
		for r in 5:
			var a := Vector2(X0 + l * q / 3.0, Z0 + (Z1 - Z0) * r / 5.0)
			m.ici(a.x + 7.0, a.y + 8.0)
			m.viser(GROS, &"terre")
			for i in 4:
				for j in 4:
					var x := a.x + l / 3.0 * i / 4.0
					var z := a.y + (Z1 - Z0) / 5.0 * j / 4.0
					var b := x + l / 12.0
					var c := z + (Z1 - Z0) / 20.0
					var y := func(px: float, pz: float) -> float: return PH + 0.03 * sin(px * 0.7) * cos(pz * 0.6)
					m.quad(Vector3(x, y.call(x, c), c), Vector3(b, y.call(b, c), c), Vector3(b, y.call(b, z), z), Vector3(x, y.call(x, z), z), o.varier(O.TERRE.lerp(O.ECRUE, 0.5), 0.05))
	solide((X0 + XT) / 2.0, 0, (Z0 + Z1) / 2.0, l, PH, Z1 - Z0, true, true)
	# Allée dallée, de la rampe au palais
	m.ici(-130, ZP)
	m.viser(GROS, &"pierre_taillee")
	for i in 8:
		for j in 3:
			m.bloc(XT - 1.4 - i * 2.3, PH - 0.05, ZP - 2.3 + j * 2.3, 2.2, 0.08, 2.2, O.PIERRE * 0.7, O.PIERRE * des.randf_range(0.8, 0.95), 0.03)
	# Soutènement et parapet vers la cour basse
	for q: Vector2 in [Vector2(Z0, ZP - 3.5), Vector2(ZP + 3.5, Z1)]:
		var w := q.y - q.x
		pose(XT - 0.3, 0, (q.x + q.y) / 2.0, PI / 2.0)
		ici()
		m.viser(GROS, &"chaux")
		peau(w, PH, 0.3)
		m.viser(GROS, &"chaux")
		m.bloc(0, PH - 0.05, 0, w, 0.85, 0.6, PISE, PISE_CLAIR, 0.08)
		o.merlons(-w / 2.0, w / 2.0, PH + 0.8, 0.0, 0.9, 0.7, 0.8, 0.5, PISE_CLAIR)
		solide(0, PH, 0, w, 1.4, 0.6)
		fin()
	# Rampe cavalière, 14 degrés
	var xr := -102.0
	pose(xr, 0, ZP, PI / 2.0)
	ici(0, -10)
	m.viser(GROS, &"pierre_taillee")
	var n := 20
	for i in n:
		var z0 := -20.0 * i / n
		var z1 := -20.0 * (i + 1) / n
		var y0 := PH * i / n
		var y1 := PH * (i + 1) / n
		for j in 4:
			var x0 := -3.5 + j * 1.75
			var c := O.PIERRE * des.randf_range(0.72, 0.9)
			m.quad(Vector3(x0, y0 + 0.02, z0), Vector3(x0 + 1.75, y0 + 0.02, z0), Vector3(x0 + 1.75, y1 + 0.02, z1), Vector3(x0, y1 + 0.02, z1), c)
		m.boite(0, y1 - 0.03, z1, 6.8, 0.07, 0.14, O.PIERRE * 0.6, O.PIERRE * 0.7, "BR")
		m.quad(Vector3(3.5, 0, z0), Vector3(3.5, 0, z1), Vector3(3.5, y1, z1), Vector3(3.5, y0, z0), PISE_PIED, PISE)
		m.quad(Vector3(-3.5, 0, z1), Vector3(-3.5, 0, z0), Vector3(-3.5, y0, z0), Vector3(-3.5, y1, z1), PISE_PIED, PISE)
	s.rampe(m.repere, 7.0, 20.0, PH)
	fin()


func _porte() -> void:
	pose(X1, 0, ZP, PI / 2.0)
	ici()
	m.viser(GROS, &"pierre_taillee")
	m.mur_arc(7.6, 10.5, 4.0, 4.6, 3.6, O.PIERRE.lerp(PISE, 0.5), PISE_CLAIR, 12, 1.1)
	for c: float in [-1.0, 1.0]:
		solide(c * 3.05, 0, 0, 1.5, 10.5, 4.0, false, true)
		pose(c * 5.8, 0, 0.6)
		tour(4.6, 12.5, 5.4)
		fin()
		repere(&"lampe", c * 2.9, 3.0, 2.4)
	solide(0, 5.6, 0, 4.6, 4.9, 4.0)
	parure(4.6, 3.6, 7.0, 7.6, 2.0, O.VERT, O.SAFRAN)
	m.viser(GROS, &"chaux")
	o.merlons(-3.7, 3.7, 10.5, 1.7, 0.8, 0.9, 0.6, 0.5, PISE_CLAIR)
	repere(&"flanerie", 3.4, 0, 4.4)
	fin()


func _donjon() -> void:
	ici()
	tour(15.0, 21.0, 15.0)
	m.viser(GROS, &"chaux")
	m.boite(0, 21, 0, 8.4, 5.5, 8.4, PISE, PISE_CLAIR)
	for i in 4:
		pose(0, 0, 0, i * PI / 2.0)
		m.viser(GROS, &"chaux")
		o.merlons(-4.2, 4.2, 26.5, 3.9, 0.8, 0.9, 0.6, 0.5, PISE_CLAIR)
		o.zellige(-7, 7, 17.6, 7.5, 0.9, O.VERT, O.GARANCE)
		for x: float in [-4.0, 0.0, 4.0]:
			pose(x, 0, 7.5)
			m.viser(MOYEN, &"pierre_taillee")
			m.claveaux(1.2, 14.4, 0.25, 0.0, 0.12, O.PIERRE, O.ROSEE, 9)
			o.fenetre(0, 12.6, 1.2, 1.8, 0.02, O.VERT, 1)
			m.viser(GROS, &"pierre_taillee")
			m.bloc(0, -0.1, 0.4, 2.0, 0.55, 0.5, O.PIERRE * 0.7, O.PIERRE, 0.05)
			if x == 0.0:
				o.porte(0, 1.4, 2.1, 0.02, O.VERT)
				m.viser(MOYEN, &"pierre_taillee")
				m.claveaux(1.4, 2.1, 0.3, 0.02, 0.1, O.PIERRE, O.GARANCE.lerp(O.PIERRE, 0.5), 11)
			fin()
		fin()


## Corps blanc, galerie à arcs, pavillon et toits de tuiles vertes, bassin.
func _palais() -> void:
	ici()
	m.viser(GROS, &"chaux")
	m.boite(0, -0.1, -5, 28, 8.6, 16, O.CHAUX * 0.85, O.CHAUX)
	solide(0, 0, -5, 28, 8.5, 16, false, true)
	m.boite(0, 8.5, -5, 10, 3.6, 10, O.CHAUX * 0.9, O.CHAUX)
	_tuiles(0, 12.1, -5, 10, 10, 4.0)
	_tuiles(-9.5, 8.6, -6, 7.5, 9.5, 2.6)
	_tuiles(9.5, 8.6, -6, 7.5, 9.5, 2.6)
	for i in range(-3, 4):
		pose(i * 3.7, 0, 6.2)
		m.viser(GROS, &"pierre_taillee")
		m.mur_arc(3.7, 5.2, 0.55, 2.7, 2.7, O.CHAUX * 0.88, O.CHAUX, 10, 1.1)
		o.zellige(-1.8, 1.8, 4.6, 0.28, 0.42, O.VERT, O.BLEU)
		fin()
		solide(i * 3.7 + 1.85, 0, 6.2, 1.0, 5.2, 0.55)
		pose(i * 3.7, 0, 3.0)
		if i % 2 == 0:
			o.porte(0, 1.5, 2.4, 0.02, O.VERT if i % 4 == 0 else O.BLEU)
			m.viser(MOYEN, &"pierre_taillee")
			m.claveaux(1.5, 2.4, 0.3, 0.02, 0.1, O.PIERRE, O.CHAUX, 11)
			repere(&"lampe", 1.3, 2.7, 0.3)
		else:
			o.fenetre(0, 1.0, 0.9, 1.4, 0.02, O.BLEU, 1)
			o.moucharabieh(0, 5.9, 1.9, 0.6, O.VERT)
		fin()
	solide(-14.8, 0, 6.2, 1.0, 5.2, 0.55)
	for c: float in [-1.0, 1.0]:
		pose(c * 14.0, 0, -5, c * PI / 2.0)
		for x: float in [-6.0, -3.0, 0.0, 3.0, 6.0]:
			o.fenetre(x, 1.3, 0.8, 1.3, 0.02, O.BLEU, 1)
			o.moucharabieh(x, 5.0, 1.5, 0.5, O.VERT) if int(x) % 2 == 0 else o.fenetre(x, 5.2, 0.8, 1.2, 0.02, O.BLEU, 2)
		fin()
	m.viser(GROS, &"chaux_lisse")
	m.quad(Vector3(-13.2, 5.2, 6.7), Vector3(13.2, 5.2, 6.7), Vector3(13.2, 5.9, 3), Vector3(-13.2, 5.9, 3), O.VERT * 0.85, O.VERT)
	m.viser(MOYEN, &"bois")
	m.quad(Vector3(-13.2, 5.1, 3), Vector3(13.2, 5.1, 3), Vector3(13.2, 5.1, 6.5), Vector3(-13.2, 5.1, 6.5), O.BOIS * 0.6)
	solide(0, 5.2, 4.8, 26.4, 0.7, 3.8)
	bassin(0, 11.5, 2.4)
	for x: float in [-10.0, -5.0, 5.0, 10.0]:
		repere(&"flanerie", x, 0, 9.2)
	for x: float in [-7.5, 7.5]:
		repere(&"coin", x, 0, 13.0, {"taille": 2.0})


func _tuiles(x: float, y: float, z: float, l: float, p: float, h: float) -> void:
	m.viser(GROS, &"chaux_lisse")
	for i in 4:
		pose(x, y, z, i * PI / 2.0)
		var a := (l if i % 2 == 0 else p) / 2.0 + 0.4
		var b := (p if i % 2 == 0 else l) / 2.0 + 0.4
		for k in 4:
			var t := k / 4.0
			var u := (k + 1) / 4.0
			m.quad(Vector3(-a * (1 - t), h * t - 0.06, b * (1 - t)), Vector3(a * (1 - t), h * t - 0.06, b * (1 - t)), Vector3(a * (1 - u), h * u, b * (1 - u)), Vector3(-a * (1 - u), h * u, b * (1 - u)), O.VERT * (0.8 + k * 0.06), O.VERT)
		m.quad(Vector3(-a, -0.07, 0), Vector3(a, -0.07, 0), Vector3(a, -0.07, b), Vector3(-a, -0.07, b), O.BOIS * 0.6)
		fin()


## Bassin rond à vasque.
func bassin(x: float, z: float, r: float) -> void:
	m.viser(GROS, &"pierre_taillee")
	m.tour(Vector3(x, 0, z), PackedVector2Array([Vector2(r + 0.12, -0.1), Vector2(r, 0.12), Vector2(r, 0.5), Vector2(r + 0.08, 0.56), Vector2(r + 0.05, 0.64), Vector2(r - 0.35, 0.64), Vector2(r - 0.38, 0.2)]), 28, O.PIERRE * 0.8, O.PIERRE)
	m.tour(Vector3(x, 0, z), PackedVector2Array([Vector2(0.34, 0.2), Vector2(0.2, 0.5), Vector2(0.17, 1.1), Vector2(0.75, 1.35), Vector2(0.8, 1.42), Vector2(0.7, 1.42), Vector2(0.1, 1.3), Vector2(0, 1.3)]), 20, O.PIERRE * 0.9, O.PIERRE)
	m.viser(MOYEN, &"eau")
	var c := PackedVector2Array()
	for i in 20:
		c.append(Vector2(x, z) + Vector2.from_angle(TAU * i / 20.0) * (r - 0.36))
	m.dalle(c, 0.5, Color("4f8f94"))
	var q := PackedVector2Array()
	for i in 10:
		var d := m.repere * (Vector3(x, 0, z) + Vector3(cos(TAU * i / 10.0), 0, sin(TAU * i / 10.0)) * r)
		q.append(Vector2(d.x, d.z))
	if Geometry2D.is_polygon_clockwise(q) != Geometry2D.is_polygon_clockwise(Plan.rectangle(Plan.PLACE)):
		q.reverse()
	s.prisme(q, m.repere.origin.y, m.repere.origin.y + 1.3, false, false)
	repere(&"fontaine", x, 0, z, {"rayon": r})


func puits(x: float, z: float) -> void:
	m.viser(GROS, &"pierre_taillee")
	m.tour(Vector3(x, 0, z), PackedVector2Array([Vector2(1.0, -0.1), Vector2(0.92, 0.1), Vector2(0.9, 0.72), Vector2(0.96, 0.78), Vector2(0.94, 0.88), Vector2(0.62, 0.88), Vector2(0.6, 0.1), Vector2(0, 0.1)]), 18, O.PIERRE * 0.75, O.PIERRE)
	m.viser(MOYEN, &"bois")
	for c: float in [-1.0, 1.0]:
		m.poutre(Vector3(x + c * 0.8, 0.8, z), Vector3(x + c * 0.72, 2.25, z), 0.12, O.BOIS)
	m.poutre(Vector3(x - 1.0, 2.2, z), Vector3(x + 1.0, 2.24, z), 0.13, O.BOIS * 0.9)
	m.tour(Vector3(x, 1.95, z), PackedVector2Array([Vector2(0.0, -0.06), Vector2(0.13, -0.05), Vector2(0.1, 0.0), Vector2(0.13, 0.05), Vector2(0, 0.06)]), 10, O.BOIS)
	m.poutre(Vector3(x + 0.12, 1.95, z), Vector3(x + 0.1, 0.4, z), 0.025, O.ECRUE)
	solide(x, 0, z, 1.7, 1.2, 1.7)
	repere(&"puits", x, 0, z)


func _cour() -> void:
	# Écurie basse à arcades, au nord ; repères de garnison
	pose(-109, 0, Z0 + 3.2)
	ici()
	for i in range(-2, 3):
		pose(i * 4.2, 0, 1.6)
		m.viser(GROS, &"chaux")
		m.mur_arc(4.2, 3.7, 0.5, 3.0, 1.9, PISE, PISE_CLAIR, 8)
		fin()
		repere(&"coin", i * 4.2, 0, 0, {"taille": 2.0})
	for i in 6:
		solide(-10.5 + i * 4.2, 0, 1.6, 1.0, 3.7, 0.5)
	m.viser(MOYEN, &"bois")
	for i in 22:
		m.boite(-10.4 + i * 0.99, 3.7, -0.1, 0.16, 0.16, 4.2, O.BOIS * 0.8, O.BOIS, "")
	m.viser(GROS, &"chaux_lisse")
	m.quad(Vector3(-10.8, 3.86, 2.2), Vector3(10.8, 3.86, 2.2), Vector3(10.8, 4.4, -2.3), Vector3(-10.8, 4.4, -2.3), O.VERT * 0.8, O.VERT * 0.95)
	solide(0, 3.7, -0.1, 21.2, 0.6, 4.2)
	fin()
	for p in Plan.PUITS:
		m.ici(p.x, p.y)
		pose(0, PH if p.x < XT else 0.0, 0)
		puits(p.x, p.y)
		fin()
	for q: Vector2 in [Vector2(-100, 12), Vector2(-116, -28), Vector2(-118, 14), Vector2(-100, -30)]:
		repere(&"flanerie", q.x, 0, q.y)
