extends "res://ville/outils/kasbah.gd"
## Souk couvert (axe x = 30, de z = 24 à 88) et place de la Zitouna.

const TRAVEES := 16
const PAS := 4.0
const DEBUT := 24.0
const HAUT := 5.6
## Travées remplacées par une rue : à l'ouest, à l'est.
const OUVERT_O: Array[int] = [3, 11]
const OUVERT_E: Array[int] = [5, 14]
const METIERS: Array[StringName] = [&"epices", &"tissus", &"lanternes", &"poteries", &"cuivres", &"tapis", &"olives", &"dattes", &"babouches", &"paniers", &"cuir", &"parfums"]


func batir() -> void:
	depart()
	var k := 0
	for i in TRAVEES:
		var z := DEBUT + (i + 0.5) * PAS
		for c: float in [-1.0, 1.0]:
			var ouvert := i in (OUVERT_O if c < 0.0 else OUVERT_E)
			pose(30.0 + c * 3.0, 0, z, -c * PI / 2.0)
			ici()
			if ouvert:
				_passage()
			else:
				_echoppe(k)
				k += 1
			fin()
		m.ici(30, z)
		_voute(i, z)
	for q: Array in [[DEBUT, PI], [DEBUT + TRAVEES * PAS, 0.0]]:
		pose(30, 0, q[0], q[1])
		ici(0, -0.5)
		m.viser(GROS, &"pierre_taillee")
		m.mur_arc(14.4, 7.8, 0.9, 5.2, 3.2, O.PIERRE, O.CHAUX, 12, 1.05)
		for c: float in [-1.0, 1.0]:
			solide(c * 4.9, 0, 0, 4.6, 7.8, 0.9)
			m.viser(GROS, &"pierre_taillee")
			m.bloc(c * 5.6, -0.1, 0.62, 2.0, 0.55, 0.45, O.PIERRE * 0.75, O.PIERRE, 0.05)
		solide(0, 5.9, 0, 5.2, 1.9, 0.9)
		lampe(0, 4.4, 0.2, 1.5)
		parure(5.2, 3.2, 8.2, 6.4, 0.45, O.BLEU, O.VERT, 1.05)
		m.viser(GROS, &"chaux")
		o.merlons(-7.2, 7.2, 7.8, 0.1, 0.6, 0.55, 0.45, 0.4, O.CHAUX)
		fin()
	_place()


func _passage() -> void:
	m.viser(GROS, &"chaux")
	pose(0, 0, -2.1)
	m.mur_arc(4.0, HAUT, 4.2, 3.4, 2.7, O.CHAUX * 0.8, O.CHAUX, 10, 1.05)
	fin()
	for c: float in [-1.0, 1.0]:
		solide(c * 1.85, 0, -2.1, 0.3, HAUT, 4.2)
	solide(0, 4.5, -2.1, 3.4, 1.1, 4.2)


## Niche profonde, ouverte sur l'allée vers +Z, banquette et étagères ; la marchandise vient de `decors`.
func _echoppe(k: int) -> void:
	var p := 4.2
	var c := o.varier([O.CHAUX, O.ROSEE, O.ECRUE][k % 3])
	var fond: Color = [O.BLEU, O.SAFRAN, O.VERT, O.GARANCE][k % 4].lerp(c, 0.4)
	m.viser(GROS, &"chaux")
	pose(0, 0, -0.2)
	m.mur_arc(4.0, HAUT, 0.4, 3.3, 1.95, c * 0.85, c, 8, 0.9)
	fin()
	m.quad(Vector3(-1.9, 0, -p + 0.3), Vector3(1.9, 0, -p + 0.3), Vector3(1.9, 3.7, -p + 0.3), Vector3(-1.9, 3.7, -p + 0.3), fond * 0.65, fond * 0.8)
	m.quad(Vector3(-1.9, 0, -0.3), Vector3(-1.9, 0, -p + 0.3), Vector3(-1.9, 3.7, -p + 0.3), Vector3(-1.9, 3.7, -0.3), c * 0.75, c * 0.85)
	m.quad(Vector3(1.9, 0, -p + 0.3), Vector3(1.9, 0, -0.3), Vector3(1.9, 3.7, -0.3), Vector3(1.9, 3.7, -p + 0.3), c * 0.75, c * 0.85)
	m.quad(Vector3(-1.9, 3.7, -p + 0.3), Vector3(1.9, 3.7, -p + 0.3), Vector3(1.9, 3.7, -0.3), Vector3(-1.9, 3.7, -0.3), O.BOIS * 0.55)
	m.quad(Vector3(-2, HAUT, 0), Vector3(2, HAUT, 0), Vector3(2, HAUT, -p), Vector3(-2, HAUT, -p), c * 0.95)
	m.viser(GROS, &"pierre_taillee")
	m.quad(Vector3(-1.9, 0.04, 0.05), Vector3(1.9, 0.04, 0.05), Vector3(1.9, 0.04, -p + 0.3), Vector3(-1.9, 0.04, -p + 0.3), O.PIERRE * 0.7)
	m.bloc(0, 0, -p + 0.65, 3.7, 0.5, 0.7, O.PIERRE * 0.7, O.PIERRE * 0.9, 0.04)
	m.viser(MOYEN, &"bois")
	for y: float in [1.2, 1.75, 2.3]:
		m.boite(0, y, -p + 0.48, 3.5, 0.05, 0.34, O.BOIS * 0.85, O.BOIS, "R")
	for i in 5:
		m.boite(-1.6 + i * 0.8, 3.52, -p / 2.0, 0.14, 0.16, p - 0.6, O.BOIS * 0.75, O.BOIS, "H")
	o.zellige(-1.9, -1.68, 0.9, 0.0, 0.22, O.BLEU, O.VERT)
	o.zellige(1.68, 1.9, 0.9, 0.0, 0.22, O.VERT, O.BLEU)
	if k % 3 != 1:
		o.auvent(0, 3.75, 3.4, 0.85)
	solide(0, 0, -p + 0.5, 4.0, HAUT, 1.0)
	for x: float in [-1.92, 1.92]:
		solide(x, 0, -p / 2.0, 0.42 if absf(x) > 1.0 else 0.2, HAUT, p)
	solide(0, 3.4, -p / 2.0, 4.0, HAUT - 3.4, p)
	s.boite(m.repere * Transform3D(Basis.IDENTITY, Vector3(0, -0.21, -p / 2.0)), Vector3(4.0, 0.5, p), true)
	repere(&"etal", 0, 0.04, -2.3, {"metier": METIERS[k % METIERS.size()], "large": 3.2})


## Au-dessus de l'allée : une travée voûtée sur deux, une toile sur l'autre.
func _voute(i: int, z: float) -> void:
	var c := O.CHAUX * 0.92
	m.viser(GROS, &"chaux")
	if i % 2 == 0:
		var a := Maille.arc(6.0, 4.4, 10, 0.75)
		for k in 10:
			var p := a[k]
			var q := a[k + 1]
			var x0 := 30.0 + p.x
			var x1 := 30.0 + q.x
			m.quad(Vector3(x0, p.y, z - 2), Vector3(x1, q.y, z - 2), Vector3(x1, q.y, z + 2), Vector3(x0, p.y, z + 2), c * 0.8)
			m.quad(Vector3(x0, p.y + 0.3, z + 2), Vector3(x1, q.y + 0.3, z + 2), Vector3(x1, q.y + 0.3, z - 2), Vector3(x0, p.y + 0.3, z - 2), c)
			for s_z: float in [-1.0, 1.0]:
				var w := z + s_z * 2.0
				if s_z > 0.0:
					m.quad(Vector3(x0, p.y, w), Vector3(x1, q.y, w), Vector3(x1, q.y + 0.3, w), Vector3(x0, p.y + 0.3, w), c * 0.9)
				else:
					m.quad(Vector3(x1, q.y, w), Vector3(x0, p.y, w), Vector3(x0, p.y + 0.3, w), Vector3(x1, q.y + 0.3, w), c * 0.9)
		if i % 4 == 0:
			lampe(30, 4.2, z, 2.4)
	else:
		var t := o.varier(o.parmi(O.ETOFFES))
		m.viser(MOYEN, &"etoffe")
		m.etoffe(Vector3(26.9, 5.2, z + 1.9), Vector3(33.1, 5.3, z + 1.9), Vector3(33.1, 5.2, z - 1.9), Vector3(26.9, 5.35, z - 1.9), 0.45, t, t.lerp(O.ECRUE, 0.6), 10, 4)
		m.viser(MOYEN, &"bois")
		for d: float in [-1.95, 1.95]:
			m.poutre(Vector3(26.8, 5.3, z + d), Vector3(33.2, 5.38, z + d), 0.16, O.BOIS)


func _place() -> void:
	var f := Plan.FONTAINES[0]
	m.ici(f.x, f.y)
	bassin(f.x, f.y, 2.5)
	for k in 6:
		var a := TAU * k / 6.0 + 0.3
		s.repere(&"flanerie", Vector3(f.x + sin(a) * 3.6, Plan.SOL, f.y + cos(a) * 3.6), Vector2(-sin(a), -cos(a)))
	for q: Vector2 in Plan.FONTAINES.slice(1):
		m.ici(q.x, q.y)
		bassin(q.x, q.y, 1.6)
	# Bancs ronds autour des arbres que pose `decors`
	for q: Vector2 in [Vector2(20.5, 8), Vector2(48, 17), Vector2(45, -14)]:
		m.ici(q.x, q.y)
		m.viser(GROS, &"pierre_taillee")
		m.tour(Vector3(q.x, 0, q.y), PackedVector2Array([Vector2(1.62, -0.1), Vector2(1.52, 0.1), Vector2(1.5, 0.42), Vector2(1.58, 0.5), Vector2(1.1, 0.52), Vector2(1.08, 0.3), Vector2(0, 0.3)]), 20, O.CHAUX * 0.8, O.CHAUX)
		var rond := PackedVector2Array()
		for k in 12:
			rond.append(q + Vector2.from_angle(TAU * k / 12.0) * 1.52)
		s.prisme(rond, Plan.SOL, Plan.SOL + 0.5, false, false)
		repere(&"coin", q.x, 0.3, q.y, {"taille": 1.0, "arbre": true})
		for a: float in [0.4, 2.6, 4.4]:
			s.repere(&"flanerie", Vector3(q.x + sin(a) * 2.2, Plan.SOL, q.y + cos(a) * 2.2), Vector2(sin(a), cos(a)), {"assise": true})
	# Marchands de plein air sous leurs toiles
	var metiers: Array[StringName] = [&"jus", &"pain", &"fruits", &"menthe", &"oranges", &"laine", &"eau", &"figues"]
	var k := 0
	for q: Vector2 in [Vector2(23, -21), Vector2(35, -23), Vector2(51.5, -7), Vector2(25, 19), Vector2(51.5, 8), Vector2(38, 20), Vector2(21, -7), Vector2(41, 3)]:
		m.ici(q.x, q.y)
		var vers := (Vector2(35, -3) - q).normalized()
		pose(q.x, 0, q.y, atan2(vers.x, vers.y))
		m.viser(MOYEN, &"bois")
		for p: Vector2 in [Vector2(-1.5, -1.1), Vector2(1.5, -1.1), Vector2(1.5, 1.1), Vector2(-1.5, 1.1)]:
			m.poutre(Vector3(p.x, -0.1, p.y), Vector3(p.x, 2.5 if p.y < 0.0 else 2.3, p.y), 0.08, O.BOIS)
			solide(p.x, 0, p.y, 0.12, 2.3, 0.12)
		m.viser(MOYEN, &"etoffe")
		var c := o.varier(O.ETOFFES[k % O.ETOFFES.size()])
		m.etoffe(Vector3(-1.75, 2.2, 1.4), Vector3(1.75, 2.24, 1.4), Vector3(1.65, 2.5, -1.2), Vector3(-1.65, 2.52, -1.2), 0.22, c, O.ECRUE, 8, 4)
		repere(&"etal", 0, 0, -0.4, {"metier": metiers[k], "large": 2.6})
		fin()
		k += 1
	for q: Vector2 in [Vector2(30, 4), Vector2(36, 10), Vector2(44, -21), Vector2(18, 1), Vector2(33, 16), Vector2(49, 1)]:
		s.repere(&"flanerie", Vector3(q.x, Plan.SOL, q.y), (Vector2(34, -2) - q).normalized())
