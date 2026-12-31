extends RefCounted
## Menuiserie, ferronnerie et étoffes posées sur les murs. Tout se dessine dans le repère du mur : +X à droite, +Z vers la rue.

const Maille := preload("res://ville/outils/maille.gd")
const GROS := Maille.Couche.GROS
const MOYEN := Maille.Couche.MOYEN
const FIN := Maille.Couche.FIN

const CHAUX := Color("ede4d3")
const ROSEE := Color("e2c4a8")
const OCRE := Color("c98b4a")
const PIERRE := Color("b9a489")
const BOIS := Color("7a4b2b")
const BLEU := Color("1f5f8b")
const VERT := Color("2e7355")
const GARANCE := Color("b5322d")
const SAFRAN := Color("e3a02b")
const INDIGO := Color("2c3f8c")
const PRUNE := Color("7b3358")
const ECRUE := Color("d9c7a3")
const FER := Color("4a443e")
const LAITON := Color("b98a45")
const OMBRE := Color("3a2f28")
const TERRE := Color("a4623a")
const PORTES: Array[Color] = [BLEU, BLEU, VERT, BOIS, GARANCE, Color("2a7a86")]
const ETOFFES: Array[Color] = [GARANCE, SAFRAN, INDIGO, PRUNE, VERT, ECRUE]

var m: Maille
var des: RandomNumberGenerator


## Ce qui avance au-dessus de la rue : x et z du monde, et en y le rayon à laisser libre.
var saillies := PackedVector3Array()


func _init(maille: Maille, hasard: RandomNumberGenerator) -> void:
	m = maille
	des = hasard


func varier(c: Color, k := 0.1) -> Color:
	var f := 1.0 + des.randf_range(-k, k)
	return Color(minf(c.r * f, 0.95), minf(c.g * f, 0.95), minf(c.b * f, 0.95))


func parmi(t: Array[Color]) -> Color:
	return t[des.randi() % t.size()]


## Deux vantaux cloutés au fond de l'embrasure, seuil, heurtoir. h : hauteur du vantail.
func porte(x: float, l: float, h: float, z: float, teinte: Color) -> void:
	m.viser(MOYEN, &"bois")
	var d := l / 2.0
	for s: float in [-1.0, 1.0]:
		m.boite(x + s * d / 2.0, 0.05, z + 0.04, d - 0.02, h, 0.08, teinte * 0.8, teinte, "BRH")
		for y: float in [0.12, 0.5, 0.9]:
			m.boite(x + s * d / 2.0, h * y - 0.02, z + 0.1, d - 0.06, 0.11, 0.04, teinte * 0.72, teinte * 0.85, "BR")
	m.boite(x, 0.05, z + 0.1, 0.07, h, 0.05, teinte * 0.65, teinte * 0.7, "BR")
	# Caissons moulurés entre les traverses
	m.viser(FIN, &"bois")
	for s: float in [-1.0, 1.0]:
		for i in 2:
			for y: Vector2 in [Vector2(0.17, 0.47), Vector2(0.55, 0.87)]:
				var c := x + s * d * (0.29 + 0.42 * i)
				var g := h * (y.y - y.x)
				m.boite(c, h * y.x + 0.05, z + 0.08, d * 0.34, g, 0.05, teinte * 0.72, teinte * 0.95, "BR")
				m.boite(c, h * y.x + 0.12, z + 0.11, d * 0.2, g - 0.14, 0.03, teinte * 0.85, teinte, "BR")
	m.viser(FIN, &"metal")
	for s: float in [-1.0, 1.0]:
		for i in 3:
			for j in 7:
				var cx := x + s * (0.13 + i * (d - 0.22) / 2.0)
				var cy := 0.3 + j * (h - 0.5) / 6.0
				_clou(Vector3(cx, cy, z + (0.12 if j in [0, 3, 6] else 0.08)), 0.028)
		var c := Vector3(x + s * 0.15, h * 0.56, z + 0.13)
		for i in 6:
			var a := TAU * i / 6.0
			var b := TAU * (i + 1) / 6.0
			m.poutre(c + Vector3(sin(a), cos(a), 0) * 0.07, c + Vector3(sin(b), cos(b), 0) * 0.07, 0.018, LAITON)
	m.viser(GROS, &"pierre_taillee")
	m.bloc(x, -0.1, 0.05, l + 0.35, 0.165, 0.5, PIERRE * 0.8, PIERRE * 0.95, 0.03)


func _clou(p: Vector3, r: float) -> void:
	var o := p + Vector3(0, 0, r)
	var c: Array[Vector3] = [Vector3(-r, -r, 0), Vector3(r, -r, 0), Vector3(r, r, 0), Vector3(-r, r, 0)]
	for i in 4:
		m.tri(p + c[i], p + c[(i + 1) % 4], o, LAITON * 0.8)


## Fenêtre à volets : fond sombre, grille ou claustra, volets ouverts contre le mur ou fermés.
func fenetre(x: float, y: float, l: float, h: float, z: float, teinte: Color, genre: int) -> void:
	m.viser(MOYEN, &"bois")
	if genre == 0:
		for s: float in [-1.0, 1.0]:
			m.boite(x + s * l / 4.0, y + 0.02, z + 0.05, l / 2.0 - 0.02, h - 0.04, 0.06, teinte * 0.85, teinte, "BHR")
			for k: float in [0.18, 0.75]:
				m.boite(x + s * l / 4.0, y + h * k, z + 0.1, l / 2.0 - 0.08, 0.07, 0.03, teinte * 0.7, teinte * 0.7, "BR")
		return
	m.quad(Vector3(x - l / 2.0, y, z), Vector3(x + l / 2.0, y, z), Vector3(x + l / 2.0, y + h, z), Vector3(x - l / 2.0, y + h, z), OMBRE)
	if genre == 1:
		# Volets rabattus, un peu de travers
		for s: float in [-1.0, 1.0]:
			var o := des.randf_range(0.05, 0.2)
			var a := Vector3(x + s * (l / 2.0 + 0.03), y, 0.05)
			var b := Vector3(x + s * l * 0.98, y - 0.01, 0.05 + o)
			var t := Vector3(0, h, 0)
			var e := Vector3(0, 0, 0.05)
			if s > 0.0:
				m.quad(a + e, b + e, b + e + t, a + e + t, teinte * 0.88, teinte)
				m.quad(b + e, b, b + t, b + e + t, teinte * 0.7)
			else:
				m.quad(b + e, a + e, a + e + t, b + e + t, teinte * 0.88, teinte)
				m.quad(b, b + e, b + e + t, b + t, teinte * 0.7)
			# Cadre et traverses des volets
			m.viser(FIN, &"bois")
			for k: float in [0.04, 0.35, 0.65, 0.96]:
				m.poutre(a + e + t * k, b + e + t * k, 0.045, teinte * 0.8)
			for k: float in [0.05, 0.95]:
				m.poutre(a.lerp(b, k) + e, a.lerp(b, k) + e + t, 0.045, teinte * 0.8)
			m.viser(MOYEN, &"bois")
			m.quad(a + e + t, b + e + t, b + t, a + t, teinte * 0.8) if s > 0.0 else m.quad(b + e + t, a + e + t, a + t, b + t, teinte * 0.8)
		m.viser(FIN, &"metal")
		for i in 4:
			var u := x + l * ((i + 1) / 5.0 - 0.5)
			m.poutre(Vector3(u, y, -0.08), Vector3(u, y + h, -0.08), 0.022, FER)
		for j in 3:
			var v := y + h * (j + 1) / 4.0
			m.poutre(Vector3(x - l / 2.0, v, -0.08), Vector3(x + l / 2.0, v, -0.08), 0.022, FER)
	else:
		# Claustra de plâtre : losanges à jour
		m.viser(FIN, &"chaux")
		var n := maxi(2, roundi(h / 0.3))
		for i in range(-n, n + 1):
			for s: float in [-1.0, 1.0]:
				var u0 := x + i * 0.3
				var u1 := u0 + s * h
				var a := Vector3(clampf(u0, x - l / 2.0, x + l / 2.0), 0, z + 0.1)
				var b := Vector3(clampf(u1, x - l / 2.0, x + l / 2.0), 0, z + 0.1)
				a.y = y + absf(a.x - u0)
				b.y = y + absf(b.x - u0)
				if a.y < y + h and b.y <= y + h + 0.01 and a.distance_to(b) > 0.12:
					m.poutre(a, b, 0.05, CHAUX * 0.95)


## Corniche vue de près : dents de brique sous le bandeau, une sur deux en retrait.
func denticules(long: float, y: float) -> void:
	m.viser(FIN, &"chaux")
	var n := maxi(1, roundi(long / 0.22))
	for i in n:
		m.boite((i + 0.5) * long / n, y, 0.05, long / n * 0.55, 0.12, 0.12, CHAUX * 0.82, CHAUX, "RH")
	m.boite(long / 2.0, y + 0.12, 0.07, long, 0.05, 0.16, CHAUX * 0.88, CHAUX, "R")


## Balcon clos de bois : consoles, caisson à lattes, petit toit.
func moucharabieh(x: float, y: float, l: float, p: float, teinte: Color) -> void:
	var h := 1.75
	avancer(x - l / 4.0, p / 2.0, l / 4.0 + 0.35)
	avancer(x + l / 4.0, p / 2.0, l / 4.0 + 0.35)
	m.viser(MOYEN, &"bois")
	m.boite(x, y, p / 2.0, l, 0.6, p, teinte * 0.75, teinte * 0.9, "RH")
	m.boite(x, y + 0.6, p / 2.0, l - 0.1, h - 0.6, p - 0.05, OMBRE, OMBRE * 1.2, "RHB")
	for s: float in [-1.0, 1.0]:
		m.boite(x + s * (l / 2.0 - 0.05), y + 0.6, p - 0.05, 0.1, h - 0.6, 0.1, teinte * 0.85, teinte, "HB")
		m.poutre(Vector3(x + s * (l / 2.0 - 0.18), y - 0.45, -0.05), Vector3(x + s * (l / 2.0 - 0.18), y + 0.02, p - 0.08), 0.12, BOIS * 0.8)
	m.boite(x, y + h * 0.66, p - 0.02, l, 0.08, 0.07, teinte * 0.9, teinte, "R")
	# Petit toit en pente
	var g := y + h
	var o := l / 2.0 + 0.14
	m.quad(Vector3(x - o, g, p + 0.16), Vector3(x + o, g, p + 0.16), Vector3(x + o, g + 0.3, -0.02), Vector3(x - o, g + 0.3, -0.02), BOIS * 0.8, BOIS)
	m.quad(Vector3(x - o, g - 0.06, 0), Vector3(x + o, g - 0.06, 0), Vector3(x + o, g - 0.06, p + 0.16), Vector3(x - o, g - 0.06, p + 0.16), BOIS * 0.55)
	m.quad(Vector3(x - o, g - 0.06, p + 0.16), Vector3(x + o, g - 0.06, p + 0.16), Vector3(x + o, g, p + 0.16), Vector3(x - o, g, p + 0.16), BOIS * 0.7)
	for s: float in [-1.0, 1.0]:
		var a := Vector3(x + s * o, g - 0.06, 0)
		var b := Vector3(x + s * o, g - 0.06, p + 0.16)
		m.tri(b, a, Vector3(a.x, g + 0.3, 0), BOIS * 0.65) if s > 0.0 else m.tri(a, b, Vector3(a.x, g + 0.3, 0), BOIS * 0.65)
	m.viser(FIN, &"bois")
	var n := roundi(l / 0.13)
	# Fuseaux tournés, un renflement entre deux traverses
	var fuseau := PackedVector2Array([Vector2(0.012, 0.0)])
	for j in 3:
		fuseau.append(Vector2(0.03, (h - 0.6) * (j + 0.5) / 3.0))
		if j < 2:
			fuseau.append(Vector2(0.013, (h - 0.6) * (j + 1.0) / 3.0))
	fuseau.append(Vector2(0.012, h - 0.6))
	for i in range(1, n):
		m.tour(Vector3(x - l / 2.0 + l * i / n, y + 0.6, p + 0.005), fuseau, 4, teinte * 0.9, teinte)
	for j in 7:
		m.boite(x, y + 0.68 + j * 0.15, p + 0.02, l - 0.1, 0.035, 0.03, teinte * 0.8, teinte * 0.9, "R")
	for i in 3:
		m.boite(x + (i - 1) * l / 3.2, y + 0.12, p + 0.01, l / 4.2, 0.36, 0.04, teinte * 0.85, teinte, "R")


## Auvent d'étoffe rayée sur deux jambes de force.
func auvent(x: float, y: float, l: float, p: float) -> void:
	avancer(x - l / 4.0, p / 2.0, l / 4.0 + 0.35)
	avancer(x + l / 4.0, p / 2.0, l / 4.0 + 0.35)
	var c := varier(parmi(ETOFFES))
	var a := y - des.randf_range(0.25, 0.42)
	m.viser(MOYEN, &"etoffe")
	m.etoffe(Vector3(x - l / 2.0, a, p), Vector3(x + l / 2.0, a - 0.04, p), Vector3(x + l / 2.0, y, 0.02), Vector3(x - l / 2.0, y, 0.02), 0.07, c, ECRUE if des.randf() < 0.6 else c * 0.85, 8, 2)
	# Retombée en feston
	for i in 8:
		var u0 := x - l / 2.0 + l * i / 8.0
		var u1 := u0 + l / 8.0
		m.quad(Vector3(u0 + 0.03, a - 0.24, p + 0.03), Vector3(u1 - 0.03, a - 0.24, p + 0.03), Vector3(u1, a - 0.03, p), Vector3(u0, a - 0.01, p), c * 0.9 if i % 2 == 0 else ECRUE * 0.9)
	m.viser(MOYEN, &"bois")
	for s: float in [-1.0, 1.0]:
		m.poutre(Vector3(x + s * (l / 2.0 - 0.06), a - 0.75, 0.0), Vector3(x + s * (l / 2.0 - 0.06), a - 0.05, p - 0.05), 0.06, BOIS)
	m.poutre(Vector3(x - l / 2.0 - 0.05, a - 0.03, p), Vector3(x + l / 2.0 + 0.05, a - 0.07, p), 0.055, BOIS * 0.9)


func avancer(x: float, z: float, rayon: float) -> void:
	var p := m.repere * Vector3(x, 0, z)
	saillies.append(Vector3(p.x, rayon, p.z))


## Lanterne de fer et de laiton à six pans autour de p ; tige au-dessus, potence vers le mur (-Z) si `bras`.
func lanterne(p: Vector3, tige: float, bras := 0.0) -> void:
	m.viser(MOYEN, &"metal")
	m.tour(p, PackedVector2Array([Vector2(0.0, -0.24), Vector2(0.1, -0.2), Vector2(0.13, -0.16)]), 6, LAITON * 0.7, LAITON)
	m.tour(p, PackedVector2Array([Vector2(0.17, 0.13), Vector2(0.13, 0.19), Vector2(0.04, 0.27), Vector2(0.0, 0.3)]), 6, LAITON * 0.8, LAITON)
	for i in 6:
		var a := TAU * i / 6.0
		var c := Vector3(sin(a), 0, cos(a))
		m.poutre(p + c * 0.125 + Vector3(0, -0.17, 0), p + c * 0.15 + Vector3(0, 0.14, 0), 0.016, FER)
	m.poutre(p + Vector3(0, 0.28, 0), p + Vector3(0, tige, 0), 0.02, FER)
	if bras > 0.0:
		var h := p + Vector3(0, tige, 0)
		m.poutre(h + Vector3(0, 0, 0.08), h + Vector3(0, 0, -bras - 0.05), 0.045, FER)
		m.poutre(h + Vector3(0, 0, -bras * 0.35), h + Vector3(0, -0.45, -bras - 0.02), 0.032, FER)


## Frise de carreaux vernissés : étoiles et losanges, aucune lettre.
func zellige(x0: float, x1: float, y: float, z: float, h: float, une: Color, deux: Color) -> void:
	m.viser(MOYEN, &"chaux_lisse")
	m.boite((x0 + x1) / 2.0, y, z + 0.02, x1 - x0, h, 0.04, CHAUX * 0.92, CHAUX, "RB")
	var n := maxi(1, roundi((x1 - x0) / h))
	var w := (x1 - x0) / n
	for i in n:
		var c := Vector3(x0 + (i + 0.5) * w, y + h / 2.0, z + 0.048)
		var r := minf(w, h) * 0.42
		m.quad(c + Vector3(0, -r, 0), c + Vector3(r, 0, 0), c + Vector3(0, r, 0), c + Vector3(-r, 0, 0), une if i % 2 == 0 else deux)
		var q := r * 0.45
		var d := c + Vector3(0, 0, 0.006)
		m.quad(d + Vector3(-q, -q, 0), d + Vector3(q, -q, 0), d + Vector3(q, q, 0), d + Vector3(-q, q, 0), SAFRAN if i % 2 == 0 else CHAUX)


## Merlons à tête rabattue, de x0 à x1, posés sur le bord z.
func merlons(x0: float, x1: float, y: float, z: float, l: float, h: float, vide: float, e: float, c: Color) -> void:
	var n := maxi(1, roundi((x1 - x0 + vide) / (l + vide)))
	var pas := (x1 - x0 + vide) / n
	for i in n:
		var k := 1.0 + des.randf_range(-0.12, 0.06)
		if des.randf() < 0.05:
			k = 0.45 # un merlon ébréché
		m.bloc(x0 + i * pas + (pas - vide) / 2.0, y - 0.05, z, pas - vide, h * k + 0.05, e, c * 0.93, c, 0.12)


## Coupole à côtes sur son tambour carré puis rond. r : rayon.
func coupole(o: Vector3, r: float, bas: Color, haut: Color, haute := 1.0, cotes := 0.05) -> void:
	m.viser(GROS, &"chaux")
	m.bloc(o.x, o.y, o.z, r * 2.25, r * 0.4, r * 2.25, bas * 0.92, bas, 0.08)
	var p := PackedVector2Array([Vector2(r * 1.02, r * 0.35), Vector2(r * 1.02, r * 0.72), Vector2(r * 1.08, r * 0.76), Vector2(r * 1.08, r * 0.82)])
	for i in 7:
		var a := i * PI / 12.0
		p.append(Vector2(r * cos(a) if i < 6 else 0.0, r * 0.84 + sin(a) * r * haute))
	m.tour(o, p, 20, bas * 0.95, haut, cotes)
	m.viser(MOYEN, &"metal")
	var s := o + Vector3.UP * (r * (0.82 + haute))
	m.poutre(s, s + Vector3.UP * r * 0.75, 0.05, LAITON)
	for k in 3:
		var t := r * (0.13 - k * 0.03)
		m.tour(s + Vector3.UP * r * (0.12 + k * 0.22), PackedVector2Array([Vector2(0, -t), Vector2(t, 0), Vector2(0, t)]), 8, LAITON)


## Morceau d'enduit tombé : briques à nu, bord irrégulier.
func plaie(x: float, y: float, r: float, z: float) -> void:
	m.viser(MOYEN, &"pierre_taillee")
	var c := varier(Color("b07a55"), 0.15)
	var n := 7
	var pts: Array[Vector3] = []
	for i in n:
		var a := TAU * i / n
		var k := r * des.randf_range(0.6, 1.15)
		pts.append(Vector3(x + cos(a) * k * 1.25, y + sin(a) * k, z))
	for i in n:
		m.tri(Vector3(x, y, z), pts[i], pts[(i + 1) % n], c)
