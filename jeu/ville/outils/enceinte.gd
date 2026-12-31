extends "res://ville/outils/atelier.gd"
## Rempart crénelé, tours, trois portes, escaliers du rempart et des terrasses.

const EP := Plan.EPAISSEUR
const H := Plan.HAUTEUR
const PALIER := 2.2
## Côté, z du pied et z du haut : escaliers contre la face intérieure du rempart.
const MONTEES: Array[Vector3] = [Vector3(-1, 72, 59), Vector3(1, 44, 31)]


func batir() -> void:
	depart()
	for c: Array in [[170.0, 0.0, PI / 2.0, 150.0, true], [0.0, 150.0, 0.0, 170.0, true], [0.0, -150.0, PI, 170.0, true], [-170.0, 0.0, -PI / 2.0, 150.0, false]]:
		pose(c[0], 0, c[1], c[2])
		var creux := 5.4 if c[4] else 0.0
		var longue: float = c[3] - creux
		var n := roundi(longue / 29.0)
		for cote: float in [-1.0, 1.0]:
			for i in n:
				pose(cote * (creux + (i + 0.5) * longue / n), 0, 0)
				_courtine(longue / n)
				fin()
				if i < n - 1:
					pose(cote * (creux + (i + 1) * longue / n), 0, EP / 2.0 + 1.9)
					ici()
					tour(6.4, 11.2, 4.4)
					fin()
		if not c[4]:
			pose(0, 0, EP / 2.0 + 1.9)
			ici()
			tour(7.0, 13.0, 4.4)
			fin()
		fin()
	for x: float in [-171.2, 171.2]:
		for z: float in [-151.2, 151.2]:
			pose(x, 0, z)
			ici()
			tour(8.6, 13.5, 8.6)
			fin()
	var teintes: Array[Color] = [O.BLEU, O.VERT, O.GARANCE.lerp(O.BOIS, 0.4)]
	var i := 0
	for nom in Plan.PORTES:
		var p: Array = Plan.PORTES[nom]
		pose(p[0].x, 0, p[0].y, atan2(p[1].x, p[1].y))
		_porte(teintes[i])
		fin()
		i += 1
	for q in MONTEES:
		pose(q.x * 166.9, 0, q.y)
		ici(0, -6)
		var l := q.y - q.z
		volee(1.8, l, H, PISE_PIED, O.PIERRE)
		m.viser(GROS, &"chaux")
		m.bloc(0, -0.1, -l - 1.0, 1.8, H + 0.1, 2.0, PISE_PIED, PISE_CLAIR, 0.04)
		solide(0, 0, -l - 1.0, 1.9, H, 2.0, true)
		fin()
	for t in Plan.TERRASSES:
		_escalier(t)


## Coupée en morceaux de moins de 15 m, pour suivre les îlots.
func _courtine(l: float) -> void:
	var e := EP / 2.0
	var n := ceili(l / 15.0)
	var w := l / n
	var a := w / 2.0
	for i in n:
		pose(-l / 2.0 + (i + 0.5) * w, 0, 0)
		ici()
		peau(w, H + 0.9, e, &"chaux", PISE_CLAIR, PISE, PISE_PIED, false)
		m.viser(GROS, &"chaux")
		m.quad(Vector3(-a, H, e - 0.6), Vector3(a, H, e - 0.6), Vector3(a, H, -e), Vector3(-a, H, -e), PISE_CLAIR * 0.85)
		m.quad(Vector3(a, H, e - 0.6), Vector3(-a, H, e - 0.6), Vector3(-a, H + 0.9, e - 0.6), Vector3(a, H + 0.9, e - 0.6), PISE * 0.8, PISE_CLAIR)
		m.quad(Vector3(-a, H + 0.9, e), Vector3(a, H + 0.9, e), Vector3(a, H + 0.9, e - 0.6), Vector3(-a, H + 0.9, e - 0.6), PISE_CLAIR)
		o.merlons(-a, a, H + 0.9, e - 0.3, 0.95, 0.78, 0.85, 0.5, PISE_CLAIR)
		solide(0, 0, 0, w, H, EP, true, true)
		solide(0, H, e - 0.3, w, 1.7, 0.6)
		pose(0, 0, 0, PI)
		_dedans(w, e)
		fin()
		fin()


## Face vers la ville : arcades en retrait, bancs, auvents, muret du chemin de ronde.
func _dedans(w: float, e: float) -> void:
	var g := m.repere * Vector3(0, 0, e)
	var pris := false
	# Le terre-plein de la Kasbah couvre le pied de ce mur-là, et les tours des portes débordent
	var enterre := (g.x < -160.0 and g.z > -70.0 and g.z < 30.0) or minf(absf(g.x), absf(g.z)) < 16.0
	for q in MONTEES:
		pris = pris or (signf(g.x) == q.x and absf(g.x) > 160.0 and g.z > q.z - w / 2.0 - 4.0 and g.z < q.y + w / 2.0 + 1.0)
	var n := maxi(1, roundi(w / 3.0))
	var l := w / n
	var ouv := minf(l - 0.8, 2.3)
	for i in n:
		pose(-w / 2.0 + (i + 0.5) * l, 0, e)
		m.viser(GROS, &"chaux")
		pose(0, 0, -0.2)
		m.mur_arc(l, H, 0.4, ouv, 2.0, PISE_PIED, PISE_CLAIR, 8, 1.0)
		fin()
		m.quad(Vector3(-ouv / 2.0, 0, -0.38), Vector3(ouv / 2.0, 0, -0.38), Vector3(ouv / 2.0, 3.3, -0.38), Vector3(-ouv / 2.0, 3.3, -0.38), PISE_PIED * 0.75, PISE * 0.8)
		if i % 2 == 0:
			m.viser(GROS, &"pierre_taillee")
			m.bloc(0, -0.1, -0.12, ouv - 0.05, 0.56, 0.5, O.PIERRE * 0.7, O.PIERRE * 0.9, 0.05)
		if not pris and not enterre:
			if i % 4 == 1:
				repere(&"coin", 0, 0, 0.75, {"taille": 1.2})
			elif i % 4 == 3:
				repere(&"flanerie", 0, 0, 0.7)
			if des.randf() < 0.3:
				o.auvent(0, 3.6, l - 0.2, 1.3)
		fin()
	if not pris:
		m.viser(GROS, &"chaux")
		m.bloc(0, H - 0.05, e - 0.16, w, 0.55, 0.3, PISE, PISE_CLAIR, 0.06)
		solide(0, H, e - 0.16, w, 0.5, 0.3)


func _porte(teinte: Color) -> void:
	var l := 11.0
	var h := 12.0
	var p := 9.0
	var ouv := 5.4
	ici()
	m.viser(GROS, &"pierre_taillee")
	m.mur_arc(l, h, p, ouv, 4.0, O.PIERRE.lerp(PISE, 0.4), O.PIERRE.lerp(PISE_CLAIR, 0.5), 12, 1.1)
	for c: float in [-1.0, 1.0]:
		solide(c * (l + ouv) / 4.0, 0, 0, (l - ouv) / 2.0, h, p, false, true)
	solide(0, 6.4, 0, ouv, h - 6.4, p)
	for a: float in [0.0, PI]:
		pose(0, 0, 0, a)
		parure(ouv, 4.0, 9.4, 8.7, p / 2.0, teinte, O.VERT if teinte != O.VERT else O.SAFRAN)
		o.zellige(-4.4, 4.4, 9.7, p / 2.0, 0.8, teinte, O.SAFRAN)
		m.viser(GROS, &"chaux")
		o.merlons(-l / 2.0, l / 2.0, h, p / 2.0 - 0.35, 0.95, 1.1, 0.65, 0.65, PISE_CLAIR)
		# Pendue à la clé, au bord du passage : elle éclaire la rue et la voûte, au-dessus d'un cavalier
		lampe(0, 4.7, p / 2.0 - 0.2, 2.2)
		fin()
	# Vantaux cloutés rabattus dans le passage
	for c: float in [-1.0, 1.0]:
		pose(c * (ouv / 2.0 - 0.03), 0, 1.4, -c * PI / 2.0)
		m.viser(MOYEN, &"bois")
		m.boite(0, 0.05, 0.07, 2.5, 4.4, 0.14, teinte * 0.7, teinte, "BR")
		m.viser(MOYEN, &"metal")
		for j in 6:
			m.boite(0, 0.35 + j * 0.78, 0.15, 2.45, 0.13, 0.03, O.FER, O.FER, "BR")
			for i in 9:
				o._clou(Vector3(-1.1 + i * 0.275, 0.72 + j * 0.78, 0.14), 0.045)
		fin()
		pose(c * 8.1, 0, 1.5)
		tour(5.4, 14.2, 8.4)
		fin()
	repere(&"flanerie", 3.6, 0, -p / 2.0 - 1.2)
	repere(&"flanerie", -3.8, 0, p / 2.0 + 2.2)


## Escalier d'une terrasse ouverte : volée le long de la rue, palier, garde-corps.
func _escalier(t: Array) -> void:
	var pied: Vector2 = t[0]
	var u: Vector2 = t[1]
	var n: Vector2 = t[2]
	var l := Plan.ESCALIER.x
	var w := Plan.ESCALIER.y
	var h := Plan.TERRASSE
	var c := pied + n * w / 2.0
	var longue := l - PALIER
	pose(c.x, 0, c.y, atan2(-u.x, -u.y))
	ici(0, -4)
	volee(w - 0.1, longue, h, O.CHAUX * 0.8, O.PIERRE)
	m.viser(GROS, &"chaux")
	m.bloc(0, -0.1, -longue - PALIER / 2.0, w - 0.02, h + 0.1, PALIER - 0.02, O.CHAUX * 0.8, O.CHAUX, 0.03, 0.03)
	solide(0, 0, -longue - PALIER / 2.0, w, h, PALIER, true)
	m.bloc(0, h - 0.05, -l + 0.12, w, 1.0, 0.24, O.CHAUX * 0.9, O.CHAUX, 0.07)
	solide(0, h, -l + 0.12, w, 1.0, 0.24)
	var rue := signf((m.repere.basis.inverse() * Vector3(-n.x, 0, -n.y)).x)
	m.bloc(rue * (w / 2.0 - 0.1), h - 0.05, -longue - PALIER / 2.0, 0.2, 1.0, PALIER, O.CHAUX * 0.9, O.CHAUX, 0.06)
	solide(rue * (w / 2.0 - 0.1), h, -longue - PALIER / 2.0, 0.2, 1.0, PALIER)
	pose(rue * w / 2.0, 0, -longue - PALIER / 2.0, rue * PI / 2.0)
	o.fenetre(0, 1.3, 0.7, 0.9, 0.03, O.BLEU, 0)
	fin()
	fin()
	var q := (t[3] as Rect2).get_center()
	var haut := Vector3(q.x, Plan.SOL + h, q.y)
	s.repere(&"flanerie", haut, -n)
	s.repere(&"coin", haut + Vector3(n.x, 0, n.y) * 3.0, -n, {"taille": 2.0})
