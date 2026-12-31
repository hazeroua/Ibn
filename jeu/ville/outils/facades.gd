extends RefCounted
## Habille chaque maison : murs percés d'embrasures profondes, portes, boutiques, étages, acrotères, toits.

const Plan := preload("res://ville/outils/plan_tunis.gd")
const Maille := preload("res://ville/outils/maille.gd")
const Socle := preload("res://ville/outils/socle.gd")
const Parcelles := preload("res://ville/outils/parcelles.gd")
const O := preload("res://ville/outils/ouvrages.gd")
const GROS := Maille.Couche.GROS
const MOYEN := Maille.Couche.MOYEN
const FRUIT := 0.12
const METIERS: Array[StringName] = [&"epices", &"tissus", &"poteries", &"cuivres", &"babouches", &"olives", &"dattes", &"paniers", &"tapis", &"lanternes", &"pain", &"fruits", &"menthe", &"laine", &"cuir"]


class Baie:
	var x := 0.0
	var l := 1.0
	var y := 0.0
	## Hauteur jusqu'à la naissance de l'arc, ou jusqu'au linteau si `arc` vaut 0.
	var h := 1.0
	var arc := 0.0
	var prof := 0.35
	var genre := &"volets"
	var teinte := Color.WHITE

	func haut() -> float:
		return y + h + arc * l / 2.0


var m: Maille
var o: O
var s: Socle
var des: RandomNumberGenerator
var boutiques := 0
var toiles := 0
var sabats := 0
## Plus long mur de rue sans porte, baie, banc ni contrefort.
var plus_nu := 0.0

var _e: Parcelles.Arete
var _long := 0.0
var _mur := Color.WHITE
var _bas := Color.WHITE
var _hsb := 0.9


func _init(maille: Maille, ouvrages: O, socle: Socle, hasard: RandomNumberGenerator) -> void:
	m = maille
	o = ouvrages
	s = socle
	des = hasard


func maison(p: Parcelles.Parcelle) -> void:
	var v := des.randf()
	_mur = o.varier(O.CHAUX if v < 0.66 else (O.ROSEE if v < 0.87 else O.OCRE.lerp(O.CHAUX, 0.35)), 0.06)
	p.teinte = _mur
	_bas = _mur * 0.86
	if des.randf() < 0.4:
		_bas = [O.BLEU.lerp(_mur, 0.55), O.OCRE.lerp(_mur, 0.35), O.ROSEE, O.VERT.lerp(_mur, 0.6)][des.randi() % 4]
	_bas.a = 1.0
	_hsb = des.randf_range(0.7, 1.15)
	var principale: Parcelles.Arete
	for e in p.aretes:
		if e.rue and not e.nu and (principale == null or e.a.distance_to(e.b) > principale.a.distance_to(principale.b)):
			principale = e
	for e in p.aretes:
		_e = e
		_long = e.a.distance_to(e.b)
		var milieu := (e.a + e.b) / 2.0
		m.ici(milieu.x, milieu.y)
		var x := (e.a - e.b).normalized()
		m.repere = Transform3D(Basis(Vector3(x.x, 0, x.y), Vector3.UP, Vector3(-x.y, 0, x.x)), Vector3(e.b.x, Plan.SOL, e.b.y))
		if e.rue:
			_facade(p, e == principale)
		elif e.voisin < p.h + p.acrotere:
			_mur_mitoyen(p)
		if e.rue or e.voisin < p.h + p.acrotere:
			_acrotere(p)
	m.ici(p.centre.x, p.centre.y)
	m.repere = Transform3D(Basis.IDENTITY, Vector3(0, Plan.SOL, 0))
	_toit(p)
	m.repere = Transform3D(Basis.IDENTITY, Vector3(0, Plan.SOL, 0))
	_au_loin(p)


## La même maison en une poignée de triangles, un doigt en retrait : elle attend dans la vraie et prend sa place au loin.
func _au_loin(p: Parcelles.Parcelle) -> void:
	m.viser(Maille.Couche.LOIN, &"chaux")
	var ombre := _mur.lerp(O.OMBRE, 0.7)
	for e in p.aretes:
		var haut := p.h + p.acrotere - 0.04
		if e.voisin >= haut:
			continue
		var u := (e.b - e.a).normalized()
		var n := Vector3(u.y, 0, -u.x)
		var a := Vector3(e.a.x, maxf(0.0, e.voisin - 0.1), e.a.y) - n * 0.05
		var b := Vector3(e.b.x, a.y, e.b.y) - n * 0.05
		var y := Vector3.UP * (haut - a.y)
		m.quad(b, a, a + y, b + y, _mur * (0.86 if e.rue else 0.95), _mur)
		if not e.rue:
			continue
		var l := e.a.distance_to(e.b)
		for i in roundi(l / 2.6):
			var c := a + Vector3(u.x, 0, u.y) * (i + 0.5) * l / roundi(l / 2.6) + n * 0.04
			var t := Vector3(u.x, 0, u.y) * 0.4
			for v: float in ([4.0] if p.h > 5.0 else [1.0]):
				m.quad(c + t + Vector3.UP * v, c - t + Vector3.UP * v, c - t + Vector3.UP * (v + 1.1), c + t + Vector3.UP * (v + 1.1), ombre)
	m.dalle(p.contour, p.h - 0.05, p.teinte.lerp(O.ECRUE, 0.45))


## Point du mur : pied élargi, raccordé aux angles de rue.
func _p(x: float, y: float, z := 0.0) -> Vector3:
	var f := FRUIT * maxf(0.0, 1.0 - y / 3.0) if _e.rue else 0.0
	var t := x / maxf(_long, 0.01)
	return Vector3(x + f * (t * _e.biais_a - (1.0 - t) * _e.biais_b), y, z + f)


func _couleur(y: float) -> Color:
	var c := _bas if y < _hsb - 0.01 else _mur
	return c * lerpf(0.76, 1.0, smoothstep(0.0, 1.4, y)) if _e.rue else c


func _pan(x0: float, x1: float, y0: float, y1: float) -> void:
	if x1 - x0 < 0.015 or y1 - y0 < 0.015:
		return
	var hs := PackedFloat32Array([y0])
	for y: float in [_hsb, 3.0]:
		if y > y0 + 0.05 and y < y1 - 0.05:
			hs.append(y)
	hs.append(y1)
	for i in hs.size() - 1:
		m.quad(_p(x0, hs[i]), _p(x1, hs[i]), _p(x1, hs[i + 1]), _p(x0, hs[i + 1]), _couleur(hs[i]), _couleur(hs[i + 1] - 0.02))


## Pan de mur de y0 à y1 sur toute la longueur, percé de baies rangées de gauche à droite.
func _bande(y0: float, y1: float, baies: Array[Baie]) -> void:
	m.viser(GROS, &"chaux")
	var x := 0.0
	for k in baies.size() + 1:
		var fin := baies[k].x - baies[k].l / 2.0 if k < baies.size() else _long
		var n := maxi(1, ceili((fin - x) / 2.6))
		for i in n:
			_pan(lerpf(x, fin, float(i) / n), lerpf(x, fin, float(i + 1) / n), y0, y1)
		if k < baies.size():
			_percer(baies[k], y0, y1)
			x = fin + baies[k].l


func _percer(b: Baie, y0: float, y1: float) -> void:
	var g := b.x - b.l / 2.0
	var d := b.x + b.l / 2.0
	var h := b.y + b.h
	_pan(g, d, y0, b.y)
	var c := _mur * 0.88
	var z := -b.prof
	m.quad(_p(g, b.y), Vector3(g, b.y, z), Vector3(g, h, z), _p(g, h), c * 0.85, c)
	m.quad(Vector3(d, b.y, z), _p(d, b.y), _p(d, h), Vector3(d, h, z), c * 0.85, c)
	if b.y > 0.01:
		m.quad(_p(g, b.y), _p(d, b.y), Vector3(d, b.y, z), Vector3(g, b.y, z), c)
	if b.arc <= 0.0:
		_pan(g, d, h, y1)
		m.quad(Vector3(g, h, z), Vector3(d, h, z), _p(d, h), _p(g, h), c * 0.8)
	else:
		var a := Maille.arc(b.l, h, 8, b.arc)
		for i in 8:
			var p0 := a[i] + Vector2(b.x, 0)
			var p1 := a[i + 1] + Vector2(b.x, 0)
			m.quad(_p(p0.x, p0.y), _p(p1.x, p1.y), _p(p1.x, y1), _p(p0.x, y1), _mur)
			m.quad(Vector3(p0.x, p0.y, z), Vector3(p1.x, p1.y, z), _p(p1.x, p1.y), _p(p0.x, p0.y), c * 0.85)
			# Fond au-dessus de la naissance
			if b.genre != &"boutique":
				m.quad(Vector3(p0.x, h, z), Vector3(p1.x, h, z), Vector3(p1.x, p1.y, z), Vector3(p0.x, p0.y, z), c * 0.7 if b.genre != &"porte" else O.OMBRE)
	if b.genre in [&"porte", &"volets", &"claustra"]:
		# Fond peint : de loin, quand la menuiserie n'est plus dessinée, la couleur reste
		var f := b.teinte * 0.62 if b.genre != &"claustra" else O.OMBRE
		m.quad(Vector3(g, b.y, z - 0.02), Vector3(d, b.y, z - 0.02), Vector3(d, h, z - 0.02), Vector3(g, h, z - 0.02), f)
	if b.genre == &"niche" or b.genre == &"aveugle":
		m.quad(Vector3(g, b.y, z), Vector3(d, b.y, z), Vector3(d, h, z), Vector3(g, h, z), c * 0.8, c)


func _baie(genre: StringName, x: float, l: float, y: float, h: float, arc: float, prof: float) -> Baie:
	var b := Baie.new()
	b.genre = genre
	b.x = x
	b.l = l
	b.y = y
	b.h = h
	b.arc = arc
	b.prof = prof
	return b


func _facade(p: Parcelles.Parcelle, principale: bool) -> void:
	var sommet := p.h + p.acrotere - 0.07
	if _long < 1.5 or _e.nu:
		_bande(0.0, sommet, [])
		return
	var n := maxi(1, roundi(_long / 2.5))
	var w := _long / n
	var bois := o.varier(o.parmi(O.PORTES))
	var rdc := 3.15 if p.h > 5.0 else sommet
	var baies: Array[Baie] = []
	var dessins: Array[Baie] = []
	var ou_porte := des.randi() % n
	for i in n:
		var x := (i + 0.5) * w + des.randf_range(-0.08, 0.08) * w
		var b := _choisir(p, x, w, principale and i == ou_porte)
		b.teinte = bois
		if b.genre == &"contrefort" or b.genre == &"banc":
			dessins.append(b)
			if b.genre == &"banc" and w > 1.3:
				b = _baie(&"claustra", x, 0.55, 1.75, 0.6, 0.0, 0.3)
				b.teinte = bois
			else:
				continue
		baies.append(b)
		dessins.append(b)
	_bande(0.0, rdc, baies)
	var bout := 0.0
	for b in dessins:
		_garnir(p, b, w)
		plus_nu = maxf(plus_nu, b.x - b.l / 2.0 - bout)
		bout = maxf(bout, b.x + b.l / 2.0)
	plus_nu = maxf(plus_nu, _long - bout)
	if rdc < sommet:
		_etages(p, n, w, rdc, sommet, bois)
	if des.randf() < 0.45:
		var x := des.randf_range(0.4, maxf(0.5, _long - 0.4))
		var libre := true
		for b in baies:
			libre = libre and absf(b.x - x) > b.l / 2.0 + 0.55
		if libre:
			o.plaie(x, des.randf_range(0.5, 0.95), des.randf_range(0.2, 0.42), FRUIT + 0.012)
	_traverser(p)


## On vend dans les rues larges et sur la place, pas contre le rempart.
func _marchande() -> bool:
	var c := (_e.a + _e.b) / 2.0
	return _e.recul > 3.9 and absf(c.x) < 160.0 and absf(c.y) < 140.0


func _choisir(p: Parcelles.Parcelle, x: float, w: float, porte: bool) -> Baie:
	var grande := p.genre != &"maison"
	if porte:
		var l := clampf(w - 0.7, 0.95, 1.9 if grande else des.randf_range(1.15, 1.45))
		return _baie(&"porte", x, l, 0.0, minf(1.95 + (0.25 if grande else 0.0), 2.95 - l * 0.55), 1.0, 0.42)
	var v := des.randf()
	if w > 2.2 and _marchande() and boutiques < 36 and v < 0.55 and not grande:
		# Le renfoncement doit tenir entier dans la maison
		var l := clampf(w - 0.35, 2.05, 2.7)
		var ok := true
		for q: Vector2 in [Vector2(x - l / 2.0 - 0.3, -2.3), Vector2(x + l / 2.0 + 0.3, -2.3), Vector2(x - l / 2.0 - 0.3, -0.1), Vector2(x + l / 2.0 + 0.3, -0.1)]:
			var g := m.repere * Vector3(q.x, 0, q.y)
			ok = ok and Geometry2D.is_point_in_polygon(Vector2(g.x, g.z), p.contour)
		if ok:
			boutiques += 1
			return _baie(&"boutique", x, l, 0.0, 2.45, 0.0, 1.9)
	if w < 1.2:
		return _baie(&"niche", x, w * 0.45, 0.9, 0.8, 1.0, 0.2)
	if v < 0.55:
		return _baie(&"volets", x, des.randf_range(0.65, 0.85), 1.05, 1.05, 0.0, 0.34)
	if v < 0.7 and w > 1.9:
		return _baie(&"aveugle", x, minf(w - 0.6, 1.7), 0.0, 1.55, 1.15, 0.2)
	if v < 0.8:
		return _baie(&"niche", x, 0.6, 0.85, 0.8, 1.2, 0.26)
	if v < 0.9 and _e.recul > 3.4:
		return _baie(&"banc", x, minf(w - 0.4, 1.9), 0.0, 0.45, 0.0, 0.4)
	if _e.recul > 3.4:
		return _baie(&"contrefort", x, des.randf_range(0.6, 0.9), 0.0, des.randf_range(1.9, 2.6), 0.0, 0.32)
	return _baie(&"claustra", x, 0.6, 1.35, 0.9, 1.0, 0.32)


func _garnir(p: Parcelles.Parcelle, b: Baie, w: float) -> void:
	var devant := FRUIT * maxf(0.0, 1.0 - b.y / 3.0)
	var grand := p.genre != &"maison"
	match b.genre:
		&"porte":
			o.porte(b.x, b.l, b.h, -b.prof, b.teinte)
			var r := m.repere
			m.repere = r * Transform3D(Basis.IDENTITY, Vector3(b.x, 0, 0.0))
			m.viser(MOYEN, &"pierre_taillee")
			var une := O.PIERRE
			var deux := O.GARANCE.lerp(O.PIERRE, 0.55) if grand else O.CHAUX * 0.95
			m.claveaux(b.l, b.h, 0.26, 0.02, 0.07, une, deux, 11)
			for c: float in [-1.0, 1.0]:
				m.boite(c * (b.l / 2.0 + 0.13), 0.0, 0.07, 0.26, b.h, 0.16, une * 0.85, une, "BR")
			m.repere = r
			if grand:
				o.zellige(b.x - b.l / 2.0 - 0.3, b.x + b.l / 2.0 + 0.3, minf(b.haut() + 0.34, 3.4), 0.02, 0.3, O.VERT, O.BLEU)
			elif des.randf() < 0.3:
				o.auvent(b.x, b.haut() + 0.8, b.l + 0.8, 0.95)
			for c: float in [1.0, -1.0]:
				var x := b.x + c * (b.l / 2.0 + 0.45)
				if x > 0.2 and x < _long - 0.2:
					_repere(&"lampe_porte", Vector3(x, 0.0, 0.0), {})
					break
			if _e.recul > 3.0 and des.randf() < 0.5:
				_repere(&"flanerie", Vector3(b.x + (0.9 if b.x < _long / 2.0 else -0.9), 0.0, 0.75), {})
		&"volets":
			o.fenetre(b.x, b.y, b.l, b.h, -b.prof, b.teinte, 1 if b.l * 2.0 < w else 0)
			m.viser(MOYEN, &"pierre_taillee")
			m.bloc(b.x, b.y - 0.1, devant + 0.03, b.l + 0.24, 0.1, 0.2, O.PIERRE * 0.9, O.PIERRE, 0.02)
			m.boite(b.x, b.y + b.h, devant * 0.4 + 0.02, b.l + 0.3, 0.14, 0.1, O.BOIS * 0.9, O.BOIS, "R")
		&"claustra":
			o.fenetre(b.x, b.y, b.l, b.h, -b.prof, b.teinte, 2)
		&"aveugle":
			var r := m.repere
			m.repere = r * Transform3D(Basis.IDENTITY, Vector3(b.x, 0, 0))
			m.viser(MOYEN, &"pierre_taillee")
			m.claveaux(b.l, b.h, 0.2, 0.05, 0.05, O.PIERRE * 0.95, O.ROSEE, 11, b.arc)
			m.repere = r
			m.viser(GROS, &"pierre_taillee")
			m.bloc(b.x, -0.05, -0.04, b.l - 0.04, 0.42, 0.3, O.PIERRE * 0.75, O.PIERRE * 0.95, 0.04)
		&"banc":
			m.viser(GROS, &"chaux")
			m.bloc(b.x, -0.05, 0.28, b.l, 0.5, 0.46, _bas * 0.8, _mur, 0.05)
			s.boite(m.repere * Transform3D(Basis.IDENTITY, Vector3(b.x, 0.2, 0.25)), Vector3(b.l, 0.5, 0.5))
			_repere(&"flanerie", Vector3(b.x, 0.0, 0.95), {"assise": true})
		&"contrefort":
			m.viser(GROS, &"chaux")
			m.bloc(b.x, -0.05, 0.18, b.l, b.h, 0.3, _bas * 0.78, _mur, 0.22, 0.12)
			s.boite(m.repere * Transform3D(Basis.IDENTITY, Vector3(b.x, 1.0, 0.18)), Vector3(b.l + 0.16, 2.0, 0.44))
			if _e.recul > 4.5 and w > 2.0:
				_repere(&"coin", Vector3(b.x + b.l / 2.0 + 0.6, 0.0, 0.6), {"taille": 0.8})
		&"boutique":
			_boutique(p, b)


func _boutique(p: Parcelles.Parcelle, b: Baie) -> void:
	var g := b.x - b.l / 2.0
	var d := b.x + b.l / 2.0
	var z := -b.prof
	var fond: Color = o.parmi([O.BLEU, O.SAFRAN, O.VERT, O.ROSEE]).lerp(_mur, 0.5)
	m.quad(Vector3(g, 0, z), Vector3(d, 0, z), Vector3(d, b.h, z), Vector3(g, b.h, z), fond * 0.7, fond * 0.85)
	m.viser(GROS, &"pierre_taillee")
	m.quad(Vector3(g, 0.03, 0.14), Vector3(d, 0.03, 0.14), Vector3(d, 0.03, z), Vector3(g, 0.03, z), O.PIERRE * 0.7)
	m.viser(MOYEN, &"bois")
	for y: float in [1.15, 1.75]:
		m.boite(b.x, y, z + 0.15, b.l, 0.05, 0.3, O.BOIS * 0.9, O.BOIS, "R")
	m.boite(b.x, b.h - 0.02, 0.05, b.l + 0.3, 0.22, 0.2, O.BOIS * 0.85, O.BOIS, "R")
	for c: float in [-1.0, 1.0]:
		m.boite(b.x + c * (b.l / 2.0 - 0.05), 0.0, 0.06, 0.12, b.h, 0.14, O.BOIS * 0.75, O.BOIS, "BR")
	o.auvent(b.x, b.h + 0.95, b.l + 0.3, 1.25)
	var t := m.repere
	var creux := PackedVector2Array()
	for q: Vector2 in [Vector2(g, 0.3), Vector2(d, 0.3), Vector2(d, z), Vector2(g, z)]:
		var w := t * Vector3(q.x, 0, q.y)
		creux.append(Vector2(w.x, w.z))
	if Parcelles.aire(creux) < 0.0:
		creux.reverse()
	p.creux.append(creux)
	s.boite(t * Transform3D(Basis.IDENTITY, Vector3(b.x, -0.22, z / 2.0)), Vector3(b.l, 0.5, b.prof), true)
	_repere(&"etal", Vector3(b.x, 0.03, z + 0.95), {"metier": METIERS[boutiques % METIERS.size()], "large": snappedf(b.l, 0.1)})


func _repere(groupe: StringName, p: Vector3, metas: Dictionary) -> void:
	s.repere(groupe, m.repere * p, Vector2(m.repere.basis.z.x, m.repere.basis.z.z), metas)


func _etages(p: Parcelles.Parcelle, n: int, w: float, y0: float, sommet: float, bois: Color) -> void:
	var niveaux := 2 if p.h > 8.5 else 1
	var pas := (sommet - y0) / niveaux
	var grille := clampi(roundi(n * 0.9), 1, n)
	var u := _long / grille
	for k in niveaux:
		var y := y0 + k * pas
		var baies: Array[Baie] = []
		var balcon := des.randi() % grille if des.randf() < 0.5 else -1
		for i in grille:
			var x := (i + 0.5) * u + des.randf_range(-0.1, 0.1)
			if u < 1.3 or des.randf() < 0.14:
				continue
			if i == balcon and u > 1.9 and y + 0.75 + 2.1 < p.h and _e.recul > 2.7:
				o.moucharabieh(x, y + 0.75, minf(u - 0.5, 1.8), 0.45 if _e.recul < 3.3 else 0.65, bois)
				continue
			var haut := y + 0.85
			if haut + 1.2 > p.h:
				continue
			var genre := des.randf()
			var b := _baie(&"volets" if genre < 0.72 else &"claustra", x, des.randf_range(0.62, 0.85), haut, des.randf_range(0.9, 1.15), 0.0 if genre < 0.5 else 1.0, 0.3)
			if b.haut() > y + pas - 0.15:
				b.arc = 0.0
				b.h = minf(b.h, pas - 1.05)
			b.teinte = bois
			baies.append(b)
		_bande(y, y + pas, baies)
		for b in baies:
			o.fenetre(b.x, b.y, b.l, b.h, -b.prof, b.teinte, (1 if des.randf() < 0.75 and b.l * 2.0 < u else 0) if b.genre == &"volets" else 2)
		# Bandeau d'étage : il marque l'ombre et couvre le raccord
		m.viser(GROS, &"chaux")
		m.boite(_long / 2.0, y - 0.06, 0.035, _long, 0.13, 0.09, _mur * 0.92, _mur, "R")
	var c := des.randf()
	if c >= 0.62:
		o.denticules(_long, p.h - 0.2)
	if c < 0.3:
		m.viser(MOYEN, &"chaux_lisse")
		var k := roundi(_long / 0.24)
		for i in k:
			var x := (i + 0.5) * _long / k
			var y := p.h - 0.05
			m.quad(Vector3(x - 0.12, y - 0.02, 0.3), Vector3(x, y + 0.05, 0.32), Vector3(x, y + 0.2, 0.0), Vector3(x - 0.12, y + 0.13, 0.0), O.VERT * 0.85, O.VERT)
			m.quad(Vector3(x, y + 0.05, 0.32), Vector3(x + 0.12, y - 0.02, 0.3), Vector3(x + 0.12, y + 0.13, 0.0), Vector3(x, y + 0.2, 0.0), O.VERT * 0.75, O.VERT * 0.9)
		m.viser(MOYEN, &"bois")
		m.boite(_long / 2.0, p.h - 0.16, 0.12, _long, 0.09, 0.24, O.BOIS * 0.7, O.BOIS, "R")
	elif c < 0.62:
		m.viser(MOYEN, &"bois")
		for i in roundi(_long / 0.8):
			m.boite((i + 0.5) * 0.8, p.h - 0.42, 0.16, 0.13, 0.13, 0.34, O.BOIS * 0.8, O.BOIS, "R")


func _mur_mitoyen(p: Parcelles.Parcelle) -> void:
	var y0 := maxf(0.0, _e.voisin - 0.1)
	var y1 := p.h + p.acrotere - 0.07
	var baies: Array[Baie] = []
	if y1 - y0 > 3.0 and _long > 2.4:
		var b := _baie(&"claustra", _long / 2.0, 0.6, y0 + 1.5, 0.8, 0.0, 0.25)
		b.teinte = O.BLEU
		baies.append(b)
	_bande(y0, y1, baies)
	for b in baies:
		o.fenetre(b.x, b.y, b.l, b.h, -b.prof, b.teinte, 0)


## Muret de terrasse : dessus rabattu, face intérieure ; ouvert en haut d'un escalier.
func _acrotere(p: Parcelles.Parcelle) -> void:
	m.viser(GROS, &"chaux")
	var y := p.h + p.acrotere
	var morceaux: Array[Vector2] = [Vector2(0, _long)]
	if _e.nu and p.acces != Vector2.INF:
		var c := (p.acces - _e.b).dot((_e.a - _e.b).normalized())
		if c > 0.0 and c < _long:
			morceaux = [Vector2(0, c - 0.92), Vector2(c + 0.92, _long)]
	for q in morceaux:
		var n := maxi(1, ceili((q.y - q.x) / 2.6))
		for i in n:
			var a := lerpf(q.x, q.y, float(i) / n)
			var b := lerpf(q.x, q.y, float(i + 1) / n)
			m.quad(Vector3(a, y - 0.07, 0), Vector3(b, y - 0.07, 0), Vector3(b, y, -0.07), Vector3(a, y, -0.07), _mur)
			m.quad(Vector3(a, y, -0.07), Vector3(b, y, -0.07), Vector3(b, y - 0.03, -0.28), Vector3(a, y - 0.03, -0.28), _mur)
			m.quad(Vector3(b, p.h - 0.02, -0.28), Vector3(a, p.h - 0.02, -0.28), Vector3(a, y - 0.03, -0.28), Vector3(b, y - 0.03, -0.28), _mur * 0.8, _mur)
	if p.genre != &"terrasse":
		return
	# Les terrasses ouvertes : le muret arrête, et l'on ne tombe pas chez les voisins
	var haut := p.acrotere if _e.rue and not _e.nu else 2.4
	for q in morceaux:
		if q.y - q.x > 0.05:
			s.boite(m.repere * Transform3D(Basis.IDENTITY, Vector3((q.x + q.y) / 2.0, p.h + haut / 2.0, -0.14)), Vector3(q.y - q.x, haut, 0.28))


## Toile, linge ou passage couvert au-dessus de la rue.
func _traverser(p: Parcelles.Parcelle) -> void:
	if _e.en_face == null or _e.recul < 2.5 or _e.recul > 5.8 or _long < 3.4:
		return
	var v := des.randf()
	var x := _long / 2.0
	var bas := minf(p.h, _e.en_face.h)
	if v < 0.05 and bas > 6.0 and sabats < 14 and _long > 5.0 and _e.recul < 4.6:
		sabats += 1
		_sabat(x, _e.recul)
	elif v < 0.24:
		toiles += 1
		var y := minf(bas - 0.1, des.randf_range(3.5, 4.6))
		var c := o.varier(o.parmi(O.ETOFFES))
		var l := minf(_long - 0.6, des.randf_range(2.2, 4.0)) / 2.0
		var z := _e.recul + 0.1
		o.avancer(x, z / 2.0, l + 0.2)
		m.viser(MOYEN, &"etoffe")
		m.etoffe(Vector3(x - l, y - 0.2, z), Vector3(x + l, y, z), Vector3(x + l + 0.2, y + 0.1, 0), Vector3(x - l, y, 0), 0.32, c, c.lerp(O.ECRUE, 0.55), 8, 5)


func _sabat(x: float, large: float) -> void:
	var t := m.repere
	m.repere = t * Transform3D(Basis(Vector3.UP, PI / 2.0), Vector3(x, 0, large / 2.0))
	var l := large + 0.7
	m.viser(GROS, &"chaux")
	for z: float in [-1.7, 1.7]:
		var r := m.repere
		m.repere = r * Transform3D(Basis.IDENTITY, Vector3(0, 0, z))
		m.mur_arc(l, 6.0, 0.4, large - 0.5, 2.7, _mur * 0.85, _mur, 10, 0.55)
		m.repere = r
		for c: float in [-1.0, 1.0]:
			s.boite(r * Transform3D(Basis.IDENTITY, Vector3(c * (large / 2.0 - 0.05), 2.0, z)), Vector3(0.4, 4.0, 0.4))
	m.quad(Vector3(-l / 2.0, 6.0, 1.7), Vector3(l / 2.0, 6.0, 1.7), Vector3(l / 2.0, 6.0, -1.7), Vector3(-l / 2.0, 6.0, -1.7), _mur)
	m.viser(MOYEN, &"bois")
	m.quad(Vector3(-l / 2.0, 4.0, -1.6), Vector3(l / 2.0, 4.0, -1.6), Vector3(l / 2.0, 4.0, 1.6), Vector3(-l / 2.0, 4.0, 1.6), O.BOIS * 0.6)
	for i in 6:
		m.boite(0, 3.84, -1.35 + i * 0.54, large, 0.16, 0.15, O.BOIS * 0.75, O.BOIS, "H")
	s.boite(m.repere * Transform3D(Basis.IDENTITY, Vector3(0, 5.0, 0)), Vector3(large, 2.0, 3.8))
	for c: float in [0.0, PI]:
		m.repere = t * Transform3D(Basis(Vector3.UP, PI / 2.0 + c), Vector3(x, 0, large / 2.0)) * Transform3D(Basis.IDENTITY, Vector3(0, 0, 1.9))
		o.moucharabieh(0, 4.45 - 0.45, 1.3, 0.4, O.VERT)
	m.repere = t
	o.avancer(x, large / 2.0, 2.2)
	o.lanterne(Vector3(x, 3.3, large / 2.0), 0.55)
	_repere(&"lampe", Vector3(x, 3.3, large / 2.0), {"suspendue": true})


func _toit(p: Parcelles.Parcelle) -> void:
	m.viser(GROS, &"chaux")
	var sol := o.varier(p.teinte.lerp(O.ECRUE, 0.45), 0.08)
	var u := Vector2.RIGHT
	var long := 0.0
	for e in p.aretes:
		if e.a.distance_to(e.b) > long:
			long = e.a.distance_to(e.b)
			u = (e.b - e.a).normalized()
	var v := u.orthogonal()
	var c := p.centre
	var tenir := func(r: float) -> bool:
		for q: Vector2 in [u + v, u - v, -u - v, v - u, u, -u, v, -v]:
			if not Geometry2D.is_point_in_polygon(c + q * r, p.contour):
				return false
		return true
	var libre := p.genre != &"terrasse"
	if libre and p.genre != &"oratoire" and p.aire > 70.0 and des.randf() < 0.45 and tenir.call(3.2):
		_cour(p, u, v, sol)
		return
	m.dalle(p.contour, p.h, sol)
	if not libre or not tenir.call(1.7):
		return
	m.repere = Transform3D(Basis(Vector3(u.x, 0, u.y), Vector3.UP, Vector3(-u.y, 0, u.x)), Vector3(c.x, Plan.SOL + p.h, c.y))
	m.massif = p.genre == &"oratoire" or p.genre == &"hammam"
	if p.genre == &"oratoire":
		o.coupole(Vector3(-0.2, 0, 0), minf(1.9, sqrt(p.aire) * 0.22), _mur * 0.95, O.CHAUX)
		_minaret(p)
		m.massif = false
		return
	if p.genre == &"hammam":
		o.coupole(Vector3.ZERO, 1.8, _mur * 0.95, O.CHAUX, 0.8, 0.0)
		m.massif = false
		return
	var t := des.randf()
	if t < 0.34:
		var h := des.randf_range(2.0, 2.4)
		m.bloc(0, -0.05, 0, 2.2, h, 2.0, _mur * 0.88, _mur, 0.08)
		m.viser(MOYEN, &"bois")
		m.boite(0, 0, 1.01, 0.8, 1.7, 0.06, O.OMBRE, o.parmi(O.PORTES), "BR")
	elif t < 0.46:
		o.coupole(Vector3.ZERO, 1.35, _mur * 0.95, O.CHAUX, 0.8, 0.0)
	elif t < 0.66:
		m.viser(MOYEN, &"bois")
		for q: Vector2 in [Vector2(-1.5, -1.1), Vector2(1.5, -1.1), Vector2(1.5, 1.1), Vector2(-1.5, 1.1)]:
			m.poutre(Vector3(q.x, 0, q.y), Vector3(q.x, 2.1, q.y), 0.09, O.BOIS)
		m.viser(MOYEN, &"etoffe")
		var k := o.varier(o.parmi(O.ETOFFES))
		m.etoffe(Vector3(-1.6, 2.1, 1.2), Vector3(1.6, 2.05, 1.2), Vector3(1.6, 2.15, -1.2), Vector3(-1.6, 2.1, -1.2), 0.2, k, O.ECRUE, 6, 3)


## Cour intérieure vue d'en haut : puits de lumière, bord de tuiles, dallage.
func _cour(p: Parcelles.Parcelle, u: Vector2, v: Vector2, sol: Color) -> void:
	var c := p.centre
	var r := 1.9
	var reste: Array[PackedVector2Array] = []
	reste.append_array(Geometry2D.intersect_polygons(p.contour, Parcelles._demi(u, v, c.dot(u) + r, 1.0)))
	reste.append_array(Geometry2D.intersect_polygons(p.contour, Parcelles._demi(u, v, c.dot(u) - r, -1.0)))
	for q in Geometry2D.intersect_polygons(p.contour, Parcelles._demi(u, v, c.dot(u) + r, -1.0)):
		for w in Geometry2D.intersect_polygons(q, Parcelles._demi(u, v, c.dot(u) - r, 1.0)):
			reste.append_array(Geometry2D.intersect_polygons(w, Parcelles._demi(v, u, c.dot(v) + r, 1.0)))
			reste.append_array(Geometry2D.intersect_polygons(w, Parcelles._demi(v, u, c.dot(v) - r, -1.0)))
	for q in reste:
		m.dalle(q, p.h, sol)
	m.repere = Transform3D(Basis(Vector3(u.x, 0, u.y), Vector3.UP, Vector3(-u.y, 0, u.x)), Vector3(c.x, Plan.SOL + p.h, c.y))
	var f := -2.9
	m.quad(Vector3(-r, f, r), Vector3(r, f, r), Vector3(r, f, -r), Vector3(-r, f, -r), O.PIERRE * 0.8)
	var t := m.repere
	for i in 4:
		m.repere = t * Transform3D(Basis(Vector3.UP, i * PI / 2.0), Vector3.ZERO)
		m.viser(GROS, &"chaux")
		m.quad(Vector3(-r, f, -r), Vector3(r, f, -r), Vector3(r, 0, -r), Vector3(-r, 0, -r), _mur * 0.6, _mur * 0.95)
		m.viser(MOYEN, &"chaux_lisse")
		m.quad(Vector3(-r + 0.3, -0.08, -r + 0.35), Vector3(r - 0.3, -0.08, -r + 0.35), Vector3(r + 0.1, 0.14, -r - 0.1), Vector3(-r - 0.1, 0.14, -r - 0.1), O.VERT * 0.85, O.VERT)
		m.viser(MOYEN, &"bois")
		m.boite(0, f, -r + 0.03, 0.9, 1.9, 0.06, o.parmi(O.PORTES) * 0.7, O.BLEU, "BR")


## Petit minaret carré d'oratoire, à l'angle du toit.
func _minaret(p: Parcelles.Parcelle) -> void:
	var t := m.repere
	var q := p.contour[0].lerp(p.centre, 0.36)
	m.repere = Transform3D(t.basis, Vector3(q.x, t.origin.y, q.y))
	var h := des.randf_range(5.2, 6.8)
	m.viser(GROS, &"pierre_taillee")
	m.boite(0, -0.1, 0, 2.3, h, 2.3, O.PIERRE * 0.95, O.PIERRE.lerp(O.CHAUX, 0.4))
	for y: float in [h * 0.35, h - 0.35]:
		m.bloc(0, y, 0, 2.5, 0.2, 2.5, O.CHAUX * 0.9, O.CHAUX, 0.04)
	m.boite(0, h, 0, 1.1, 1.9, 1.1, O.CHAUX * 0.9, O.CHAUX)
	var base := m.repere
	for i in 4:
		m.repere = base * Transform3D(Basis(Vector3.UP, i * PI / 2.0), Vector3.ZERO) * Transform3D(Basis.IDENTITY, Vector3(0, 0, 1.15))
		o.zellige(-1.1, 1.1, h - 0.95, 0.0, 0.45, O.VERT, O.BLEU)
		for x: float in [-0.45, 0.45]:
			o.fenetre(x, h * 0.55, 0.4, 0.95, 0.01, O.CHAUX, 2)
		m.viser(GROS, &"chaux")
		o.merlons(-1.15, 1.15, h, -0.15, 0.4, 0.5, 0.25, 0.25, O.CHAUX)
	m.repere = base
	o.coupole(Vector3(0, h + 1.8, 0), 0.52, O.CHAUX * 0.95, O.CHAUX, 1.1, 0.0)
	m.repere = t
