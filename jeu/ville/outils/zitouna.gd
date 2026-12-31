extends "res://ville/outils/kasbah.gd"
## Grande mosquée : galerie sur la place, cour à portiques, salle à colonnes ouverte, minaret.
## Le mur du mihrab est celui du sud dans le plan de la ville : les rangs lui font face. Aucune écriture nulle part.

const NIV := 0.4
const SX0 := -45.2
const SX1 := 8.6
const SZ0 := -1.2
const SZ1 := 21.2
const AXE := -18.3
const LARGE := 4.6
const TRAVEE := 3.48
const PLAFOND := 6.3
const TOIT := 7.2
const CZ0 := -29.2
const GALERIE := -5.6
const PORTES_Z: Array[float] = [-15.54, -4.0]
## Un orant n'est pas posé à moins de ça d'une colonne.
const MARGE := 0.62

var _nefs := PackedFloat32Array()
var _colonnes: Array[Vector2] = []


func batir() -> void:
	depart()
	var cote := (SX1 - SX0 - LARGE) / 14.0
	_nefs.append(SX0)
	for i in 15:
		_nefs.append(_nefs[i] + (LARGE if i == 7 else cote))
	_socle()
	_murs()
	_salle()
	_mihrab()
	m.massif = false
	_tapis()
	m.massif = true
	_cour_portiques()
	_facade_place()
	pose(-41.6, NIV, -25.6)
	_minaret()
	fin()
	pose(0, NIV, 0)
	for z: float in [1.6, 17.4]:
		m.ici(AXE, z)
		o.coupole(Vector3(AXE, TOIT - 0.05, z), 2.7 if z < 5.0 else 2.3, O.PIERRE.lerp(O.CHAUX, 0.5), O.CHAUX, 1.05, 0.07)
	_orants()
	fin()


func _socle() -> void:
	# On monte par les marches, pas par les bouts du soubassement
	for z: float in [-30.0, 22.0]:
		s.reserver(m.repere * Transform3D(Basis.IDENTITY, Vector3(-16.3, 0, z)), 59.8, 0.1, 0.1)
	solide(-16.3, -0.6, -4.0, 59.4, NIV + 0.6, 52.0, true)
	# Dalles de la cour et des galeries, usées et jamais tout à fait de niveau à l'œil
	for i in 22:
		for j in 11:
			var x := SX0 + (i + 0.5) * 53.8 / 22.0
			var z := CZ0 + (j + 0.5) * 28.0 / 11.0
			m.ici(x, z)
			m.viser(GROS, &"pierre_taillee")
			m.bloc(x, NIV - 0.2, z, 53.8 / 22.0 - 0.03, 0.2 + des.randf_range(-0.012, 0.012), 28.0 / 11.0 - 0.03, O.PIERRE * 0.6, o.varier(O.PIERRE.lerp(O.CHAUX, 0.35), 0.08), 0.02)
	m.ici(-20, 10)
	m.viser(GROS, &"pierre_taillee")
	m.quad(Vector3(-46, NIV - 0.05, SZ1 + 0.8), Vector3(9.4, NIV - 0.05, SZ1 + 0.8), Vector3(9.4, NIV - 0.05, -30), Vector3(-46, NIV - 0.05, -30), O.PIERRE * 0.65)


## Mur vu de dehors et de dedans, rythmé d'arcs aveugles. Dehors vers +Z, axe du mur au milieu du repère.
func _paroi(l: float, h: float) -> void:
	var n := maxi(1, roundi(l / 3.1))
	var w := l / n
	var bas := O.PIERRE * 0.9
	var haut := O.PIERRE.lerp(O.CHAUX, 0.55)
	for i in n:
		pose(-l / 2.0 + (i + 0.5) * w, 0, 0)
		ici()
		for a: float in [0.0, PI]:
			pose(0, 0, 0, a)
			m.viser(GROS, &"pierre_taillee")
			pose(0, 0, 0.3)
			m.mur_arc(w, h, 0.2, minf(w - 0.9, 2.1), 2.3, bas, haut, 8, 1.05)
			fin()
			var e := minf(w - 0.9, 2.1) / 2.0
			m.quad(Vector3(-e, 0, 0.21), Vector3(e, 0, 0.21), Vector3(e, 3.6, 0.21), Vector3(-e, 3.6, 0.21), bas * 0.85, haut * 0.92)
			if i % 2 == 1 and a == 0.0:
				o.fenetre(0, 1.35, 0.7, 1.1, 0.215, O.VERT, 2)
			else:
				m.viser(GROS, &"pierre_taillee")
				m.bloc(0, -0.05, 0.34, e * 2.0 - 0.04, 0.5, 0.26, bas * 0.8, bas, 0.04)
			fin()
		m.viser(GROS, &"pierre_taillee")
		m.quad(Vector3(-w / 2.0, h, 0.4), Vector3(w / 2.0, h, 0.4), Vector3(w / 2.0, h, -0.4), Vector3(-w / 2.0, h, -0.4), haut)
		o.merlons(-w / 2.0, w / 2.0, h, 0.12, 0.62, 0.6, 0.45, 0.4, O.CHAUX)
		fin()
	solide(0, -0.4, 0, l, h + 0.4, 0.8, false, true)


func _murs() -> void:
	pose(-18.3, NIV, -29.6, PI)
	_paroi(55.4, 6.0)
	fin()
	pose(-45.6, NIV, -15.6, -PI / 2.0)
	_paroi(28.8, 6.0)
	fin()
	pose(-45.6, NIV, 10.4, -PI / 2.0)
	_paroi(23.2, TOIT)
	fin()
	pose(-18.3, NIV, 21.6)
	_paroi(55.4, TOIT)
	fin()
	for q: Vector3 in [Vector3(-30, -17.54, 6.0), Vector3(-13.54, -6, 6.0), Vector3(-2, 22, TOIT)]:
		pose(9.0, NIV, (q.x + q.y) / 2.0, PI / 2.0)
		_paroi(q.y - q.x, q.z)
		fin()
	for z in PORTES_Z:
		pose(9.0, NIV, z, PI / 2.0)
		ici()
		m.viser(GROS, &"pierre_taillee")
		m.mur_arc(4.0, 6.6, 0.9, 2.3, 2.4, O.PIERRE, O.CHAUX, 12, 1.1)
		for c: float in [-1.0, 1.0]:
			solide(c * 1.6, -0.4, 0, 0.8, 7.0, 0.9)
			# Vantaux ouverts
			pose(c * 1.12, 0, -0.42, c * PI / 2.0 * -1.0)
			m.viser(MOYEN, &"bois")
			m.boite(-c * 0.55, 0.04, 0.0, 1.1, 2.6, 0.08, O.VERT * 0.75, O.VERT, "")
			fin()
		solide(0, 4.0, 0, 2.4, 2.6, 0.9)
		parure(2.3, 2.4, 3.9, 5.0, 0.45, O.VERT, O.BLEU, 1.1)
		fin()


func _colonne(x: float, z: float, haut: float, teinte: Color) -> void:
	m.massif = false
	m.viser(GROS, &"pierre_taillee")
	var r := des.randf_range(0.17, 0.215)
	m.bloc(x, NIV - 0.02, z, 0.56, 0.18, 0.56, O.PIERRE * 0.8, O.PIERRE, 0.03)
	m.tour(Vector3(x, NIV, z), PackedVector2Array([Vector2(r + 0.07, 0.16), Vector2(r + 0.08, 0.22), Vector2(r + 0.01, 0.28), Vector2(r + 0.01, haut * 0.5), Vector2(r - 0.02, haut - 0.62), Vector2(r + 0.03, haut - 0.6), Vector2(r, haut - 0.55), Vector2(r + 0.05, haut - 0.34), Vector2(r + 0.13, haut - 0.2)]), 14, teinte, teinte.lerp(O.CHAUX, 0.2))
	m.boite(x, NIV + haut - 0.21, z, 0.6, 0.23, 0.6, O.PIERRE, O.CHAUX, "")
	solide(x, NIV, z, 0.44, haut, 0.44)
	_colonnes.append(Vector2(x, z))
	m.massif = true


func _teinte_colonne() -> Color:
	return o.varier([O.PIERRE, Color("cfc0a8"), Color("a9988a"), Color("c7a58e")][des.randi() % 4], 0.08)


func _salle() -> void:
	# Façade de la cour : un grand arc par nef
	for i in 15:
		var x0 := _nefs[i]
		var x1 := _nefs[i + 1]
		pose((x0 + x1) / 2.0, NIV, SZ0 + 0.3)
		ici()
		var l := x1 - x0
		m.viser(GROS, &"pierre_taillee")
		m.mur_arc(l, TOIT, 0.6, l - 0.9, 2.7, O.PIERRE.lerp(O.CHAUX, 0.4), O.CHAUX, 10, 1.05)
		m.viser(MOYEN, &"pierre_taillee")
		pose(0, 0, 0, PI)
		m.claveaux(l - 0.9, 2.7, 0.24, 0.3, 0.06, O.PIERRE, O.GARANCE.lerp(O.PIERRE, 0.5), 11, 1.05)
		m.viser(GROS, &"pierre_taillee")
		o.merlons(-l / 2.0, l / 2.0, TOIT, 0.05, 0.6, 0.55, 0.45, 0.35, O.CHAUX)
		fin()
		fin()
	for i in range(0, 16):
		solide(_nefs[i], NIV - 0.4, SZ0 + 0.3, 0.9, TOIT, 0.6)
	# Files de colonnes : arcs dans la longueur des nefs
	for i in range(1, 15):
		var x := _nefs[i]
		var z0 := SZ0 + 0.6
		for j in 6:
			var z1 := SZ0 + (j + 1) * TRAVEE if j < 5 else SZ1
			m.ici(x, (z0 + z1) / 2.0)
			if j < 5:
				_colonne(x, z1, 3.0, _teinte_colonne())
			pose(x, NIV + 3.0, (z0 + z1) / 2.0, PI / 2.0)
			var l := z1 - z0
			m.viser(GROS, &"chaux_lisse")
			m.mur_arc(l, PLAFOND - 3.0, 0.42, l - 0.36, 0.0, O.CHAUX * 0.92, O.CHAUX, 10, 1.0)
			m.viser(MOYEN, &"pierre_taillee")
			for a: float in [0.0, PI]:
				pose(0, 0, 0, a)
				m.claveaux(l - 0.36, 0.0, 0.22, 0.21, 0.025, O.PIERRE, O.GARANCE.lerp(O.PIERRE, 0.45), 11)
				fin()
			fin()
			z0 = z1
	# Plafond de bois peint et terrasse
	for i in 15:
		var a := _nefs[i]
		var b := _nefs[i + 1]
		for j in 2:
			var z0 := lerpf(SZ0 + 0.3, SZ1 + 0.4, j / 2.0)
			var z1 := lerpf(SZ0 + 0.3, SZ1 + 0.4, (j + 1) / 2.0)
			m.ici((a + b) / 2.0, (z0 + z1) / 2.0)
			m.viser(GROS, &"bois")
			m.quad(Vector3(a, NIV + PLAFOND, z0), Vector3(b, NIV + PLAFOND, z0), Vector3(b, NIV + PLAFOND, z1), Vector3(a, NIV + PLAFOND, z1), O.BOIS * 0.8)
			m.viser(GROS, &"chaux")
			m.quad(Vector3(a, NIV + TOIT, z1), Vector3(b, NIV + TOIT, z1), Vector3(b, NIV + TOIT, z0), Vector3(a, NIV + TOIT, z0), o.varier(O.CHAUX, 0.05))
			m.viser(MOYEN, &"bois")
			for k in 9:
				m.boite((a + b) / 2.0, NIV + PLAFOND - 0.2, lerpf(z0, z1, (k + 0.5) / 9.0), b - a - 0.42, 0.2, 0.16, O.VERT.lerp(O.BOIS, 0.6) if k % 3 == 0 else O.BOIS * 0.85, O.BOIS, "HDG")
	solide(-18.3, NIV + PLAFOND, 10.2, 54.0, 0.8, 22.5, false, true)
	for i: int in [1, 4, 7, 10, 13]:
		for z: float in [5.0, 13.4]:
			lampe((_nefs[i] + _nefs[i + 1]) / 2.0, NIV + 3.6, z, PLAFOND - 3.7)


func _mihrab() -> void:
	pose(AXE, NIV, SZ1 - 0.02, PI)
	ici(0, 0.5)
	m.viser(GROS, &"pierre_taillee")
	pose(0, 0, 0.55)
	m.mur_arc(4.0, 5.6, 0.5, 1.6, 2.2, O.CHAUX * 0.92, O.CHAUX, 12, 1.1)
	fin()
	# Niche en demi-cercle, godrons au plafond
	m.viser(GROS, &"chaux_lisse")
	for i in 8:
		var a := PI - PI * i / 8.0
		var b := PI - PI * (i + 1) / 8.0
		var p := Vector3(cos(a) * 0.8, 0, 0.32 - sin(a) * 0.28)
		var q := Vector3(cos(b) * 0.8, 0, 0.32 - sin(b) * 0.28)
		var c := O.VERT.lerp(O.CHAUX, 0.45) if i % 2 == 0 else O.CHAUX
		m.quad(p, q, q + Vector3(0, 2.2, 0), p + Vector3(0, 2.2, 0), c * 0.8, c)
		m.tri(p + Vector3(0, 2.2, 0), q + Vector3(0, 2.2, 0), Vector3(0, 3.1, 0.42), O.CHAUX * 0.95)
	pose(0, 0, 0.8)
	m.viser(MOYEN, &"pierre_taillee")
	m.claveaux(1.6, 2.2, 0.36, 0.0, 0.06, O.CHAUX, O.VERT.lerp(O.PIERRE, 0.3), 13, 1.1)
	o.zellige(-1.9, 1.9, 4.5, 0.0, 0.5, O.VERT, O.BLEU)
	o.zellige(-1.9, 1.9, 3.95, 0.0, 0.4, O.BLEU, O.SAFRAN)
	for c: float in [-1.0, 1.0]:
		_colonnette(c * 0.95)
	fin()
	solide(0, 0, 0.4, 4.0, 5.6, 0.8)
	fin()
	# Chaire de bois, à droite quand on fait face au mur
	pose(-21.95, NIV, 17.4, PI)
	ici()
	m.viser(GROS, &"bois")
	for i in 8:
		m.boite(0, 0, -0.45 * (i + 0.5), 0.95, 0.24 * (i + 1), 0.45, O.BOIS * 0.75, O.BOIS * des.randf_range(0.9, 1.05))
	m.viser(MOYEN, &"bois")
	for c: float in [-1.0, 1.0]:
		m.poutre(Vector3(c * 0.48, 0.95, 0), Vector3(c * 0.48, 2.85, -3.5), 0.08, O.BOIS * 0.9)
		for i in 8:
			m.poutre(Vector3(c * 0.48, 0.24 * i, -0.45 * i - 0.1), Vector3(c * 0.48, 0.24 * i + 1.0, -0.45 * i - 0.1), 0.05, O.BOIS)
	solide(0, 0, -1.9, 1.1, 2.6, 3.8)
	fin()


func _colonnette(x: float) -> void:
	m.viser(MOYEN, &"pierre_taillee")
	m.tour(Vector3(x, 0, 0.1), PackedVector2Array([Vector2(0.12, 0), Vector2(0.12, 0.14), Vector2(0.075, 0.2), Vector2(0.07, 1.9), Vector2(0.09, 1.95), Vector2(0.14, 2.2), Vector2(0, 2.2)]), 10, O.CHAUX, O.PIERRE)


## Tapis dans les nefs du milieu, nattes de part et d'autre ; bordures et losanges seulement.
func _tapis() -> void:
	for i in 15:
		var a := _nefs[i] + 0.34
		var b := _nefs[i + 1] - 0.34
		var riche := absi(i - 7) < 4
		var z := SZ0 + 0.95
		while z < SZ1 - 1.6:
			var l := minf(des.randf_range(2.4, 3.6), SZ1 - 0.95 - z)
			var x := (a + b) / 2.0 + des.randf_range(-0.05, 0.05)
			var w := (b - a) * des.randf_range(0.94, 1.0)
			var fond := o.varier([O.GARANCE, O.INDIGO, O.PRUNE, O.GARANCE, O.VERT][des.randi() % 5]) if riche else o.varier(Color("c9ad74"), 0.12)
			var bord := (O.SAFRAN if des.randf() < 0.5 else O.ECRUE) if riche else Color("a5834d")
			m.ici(x, z + l / 2.0)
			m.viser(GROS, &"tapis")
			var c := z + l / 2.0
			m.boite(x, NIV - 0.01, c, w, 0.03, l - 0.06, bord * 0.9, bord)
			m.viser(MOYEN, &"tapis")
			m.boite(x, NIV + 0.01, c, w - 0.24, 0.014, l - 0.3, fond, fond)
			var k := maxi(1, roundi(l / 0.8))
			for q in k:
				var u := c - l / 2.0 + (q + 0.5) * l / k
				var r := minf(w * 0.32, l / k * 0.38)
				var y := NIV + 0.027
				m.quad(Vector3(x, y, u + r), Vector3(x + r, y, u), Vector3(x, y, u - r), Vector3(x - r, y, u), bord if riche else bord * 1.15)
				if riche:
					m.quad(Vector3(x, y + 0.002, u + r * 0.5), Vector3(x + r * 0.5, y + 0.002, u), Vector3(x, y + 0.002, u - r * 0.5), Vector3(x - r * 0.5, y + 0.002, u), fond * 0.75)
			z += l


## Galerie à colonnes entre deux points ; le toit part vers +Z local sur `p` mètres.
func _portique(a: Vector2, b: Vector2, p: float) -> void:
	var u := b - a
	var n := roundi(u.length() / 3.4)
	var w := u.length() / n
	var h := 5.0
	for i in n + 1:
		var q := a.lerp(b, float(i) / n)
		m.ici(q.x, q.y)
		_colonne(q.x, q.y, 2.7, _teinte_colonne())
	for i in n:
		var q := a.lerp(b, (i + 0.5) / n)
		pose(q.x, NIV + 2.7, q.y, atan2(-u.y, u.x))
		ici()
		m.viser(GROS, &"chaux_lisse")
		m.mur_arc(w, h - 2.7, 0.44, w - 0.42, 0.0, O.CHAUX * 0.9, O.CHAUX, 10, 1.0)
		m.viser(MOYEN, &"pierre_taillee")
		for f: float in [0.0, PI]:
			pose(0, 0, 0, f)
			m.claveaux(w - 0.42, 0.0, 0.22, 0.22, 0.04, O.PIERRE, O.GARANCE.lerp(O.PIERRE, 0.5), 11)
			fin()
		m.viser(GROS, &"bois")
		m.quad(Vector3(-w / 2.0, 2.1, 0.2), Vector3(w / 2.0, 2.1, 0.2), Vector3(w / 2.0, 2.1, p), Vector3(-w / 2.0, 2.1, p), O.BOIS * 0.65)
		m.viser(MOYEN, &"bois")
		for k in 4:
			m.boite(-w / 2.0 + (k + 0.5) * w / 4.0, 1.94, p / 2.0, 0.14, 0.16, p, O.BOIS * 0.8, O.BOIS, "H")
		m.viser(GROS, &"chaux_lisse")
		m.quad(Vector3(w / 2.0, 2.2, -0.45), Vector3(-w / 2.0, 2.2, -0.45), Vector3(-w / 2.0, 2.75, p), Vector3(w / 2.0, 2.75, p), O.VERT * 0.85, O.VERT)
		m.quad(Vector3(w / 2.0, 2.08, -0.45), Vector3(-w / 2.0, 2.08, -0.45), Vector3(-w / 2.0, 2.2, -0.45), Vector3(w / 2.0, 2.2, -0.45), O.BOIS * 0.7)
		if i % 4 == 2:
			lampe(0, 0.8, 0, 0.72)
		fin()


func _cour_portiques() -> void:
	_portique(Vector2(-37.2, -25.8), Vector2(5.2, -25.8), -3.4)
	_portique(Vector2(5.2, -25.8), Vector2(5.2, GALERIE), -3.4)
	_portique(Vector2(5.2, GALERIE), Vector2(-41.8, GALERIE), -4.4)
	_portique(Vector2(-41.8, GALERIE), Vector2(-41.8, -21.4), -3.4)
	pose(0, NIV, 0)
	m.ici(-18, -15.5)
	bassin(-18, -15.5, 1.9)
	# Deux mâts à lanterne : les galeries n'éclairent pas le milieu de la cour
	for x: float in [-30.0, -8.0]:
		m.ici(x, -16.5)
		m.viser(GROS, &"pierre_taillee")
		m.bloc(x, 0, -16.5, 0.5, 0.4, 0.5, O.PIERRE * 0.8, O.PIERRE, 0.06)
		m.viser(MOYEN, &"bois")
		m.poutre(Vector3(x, 0.3, -16.5), Vector3(x, 3.75, -16.5), 0.12, O.BOIS)
		solide(x, 0, -16.5, 0.5, 3.6, 0.5)
		lampe(x, 3.3, -15.9, 0.32, 0.6)
	for k in 10:
		var a := TAU * k / 10.0
		s.repere(&"ablution", Vector3(-18 + sin(a) * 2.75, Plan.SOL + NIV, -15.5 + cos(a) * 2.75), Vector2(-sin(a), -cos(a)))
	for q: Vector2 in [Vector2(-34, -12), Vector2(-28, -20), Vector2(-6, -11), Vector2(0, -20), Vector2(-10, -23.5)]:
		repere(&"flanerie", q.x, 0, q.y)
	repere(&"coin", 6.9, 0, -8.5, {"taille": 1.2, "chaussures": true})
	repere(&"coin", 6.9, 0, -20, {"taille": 1.2})
	repere(&"coin", -20.0, 0, -7.2, {"taille": 1.2})
	fin()


func _facade_place() -> void:
	_portique(Vector2(12.9, -29.2), Vector2(12.9, 21.2), -3.5)
	for i in 4:
		pose(14.9, 0, -29.2 + 50.4 * (i + 0.5) / 4.0, PI / 2.0)
		ici()
		volee(12.6, 1.5, NIV, O.PIERRE * 0.7, O.PIERRE, false)
		m.quad(Vector3(-6.3, NIV - 0.02, -1.5), Vector3(6.3, NIV - 0.02, -1.5), Vector3(6.3, NIV - 0.02, -5.5), Vector3(-6.3, NIV - 0.02, -5.5), O.PIERRE.lerp(O.CHAUX, 0.2))
		fin()
	for z: float in [-24, -9.8, 3, 10, 17]:
		s.repere(&"flanerie", Vector3(11.2, Plan.SOL + NIV, z), Vector2(1, 0), {"assise": true})


func _minaret() -> void:
	ici()
	var h := 27.0
	m.viser(GROS, &"pierre_taillee")
	m.boite(0, -0.4, 0, 8, h + 0.4, 8, O.PIERRE * 0.85, O.PIERRE.lerp(O.CHAUX, 0.35))
	m.boite(0, h, 0, 4.4, 5.6, 4.4, O.CHAUX * 0.92, O.CHAUX)
	solide(0, -0.4, 0, 8.2, h + 0.4, 8.2, false, true)
	for i in 4:
		pose(0, 0, 0, i * PI / 2.0)
		pose(0, 0, 4.0)
		m.viser(MOYEN, &"pierre_taillee")
		for y: float in [0.0, 6.4, 13.0, 19.4, 23.9]:
			m.boite(0, y, 0.07, 8.3, 0.34, 0.24, O.PIERRE, O.CHAUX, "R")
		# Chaînes d'angle : une pierre longue, une courte
		for j in 26:
			var w := 0.55 if j % 2 == 0 else 0.9
			for c: float in [-1.0, 1.0]:
				m.boite(c * (4.0 - w / 2.0), j + 0.02, 0.02, w, 0.94, 0.06, o.varier(O.PIERRE, 0.1), O.PIERRE, "RB")
		for x: float in [-2.0, 0.0, 2.0]:
			m.viser(GROS, &"pierre_taillee")
			pose(x, 0, 0.02)
			m.viser(MOYEN, &"pierre_taillee")
			m.claveaux(1.2, 2.0, 0.2, 0.0, 0.1, O.PIERRE, O.ROSEE, 9)
			m.bloc(0, 0, 0.2, 1.2, 0.5, 0.34, O.PIERRE * 0.8, O.PIERRE, 0.04)
			fin()
		for y: float in [8.2, 14.8, 20.6]:
			for x: float in [-1.2, 1.2]:
				pose(x, y, 0.0)
				o.fenetre(0, 0, 1.0, 1.7, 0.02, O.CHAUX, 2)
				m.viser(MOYEN, &"pierre_taillee")
				m.claveaux(1.0, 1.7, 0.22, 0.0, 0.12, O.CHAUX, O.PIERRE, 9)
				fin()
		o.zellige(-3.9, 3.9, 25.0, 0.0, 0.85, O.VERT, O.BLEU)
		m.viser(GROS, &"pierre_taillee")
		o.merlons(-4, 4, h, -0.3, 0.8, 0.9, 0.5, 0.45, O.CHAUX)
		fin()
		pose(0, h, 2.2)
		o.fenetre(0, 0.3, 1.2, 2.4, 0.02, O.VERT, 2)
		o.zellige(-2.1, 2.1, 4.7, 0.0, 0.5, O.VERT, O.SAFRAN)
		m.viser(GROS, &"chaux")
		o.merlons(-2.2, 2.2, 5.6, -0.25, 0.45, 0.5, 0.3, 0.3, O.CHAUX)
		fin()
		fin()
	o.coupole(Vector3(0, h + 5.5, 0), 1.7, O.CHAUX * 0.95, O.CHAUX, 1.1, 0.06)
	repere(&"lampe", 0, h + 3.0, 2.8)


## Places de prière, par rangs serrés autour de l'axe du mihrab ; les premiers repères sont les premiers rangs.
func _orants() -> void:
	repere(&"priere", AXE, 0.03, 19.2, {"rang": 0, "imam": true})
	s.reperes[-1]["angle"] = PI
	for r in 13:
		var z := 17.2 - r * 1.35
		var demi := 13.0 if r < 6 else 9.0
		var n := int(demi / 0.72)
		for i in range(-n, n + 1):
			var p := Vector2(AXE + i * 0.72, z)
			var libre := absf(p.x + 21.95) > 0.95 or z < 15.9
			for c in _colonnes:
				libre = libre and not (absf(c.x - p.x) < MARGE and c.y > p.y - 0.75 and c.y < p.y + 1.2)
			if libre and z > SZ0 + 1.2:
				repere(&"priere", p.x, 0.03, z, {"rang": r + 1})
				s.reperes[-1]["angle"] = PI
