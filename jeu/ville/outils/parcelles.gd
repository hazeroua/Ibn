extends RefCounted
## Découpe la ville : ce qui n'est ni rue ni monument devient îlot, chaque îlot devient des maisons mitoyennes.
## Les contours sont en (x, z), aire de lacet positive ; le dehors d'une arête (dx, dz) est (dz, -dx).

const Plan := preload("res://ville/outils/plan_tunis.gd")
const MAILLE := 16.0


class Arete:
	var a := Vector2.ZERO
	var b := Vector2.ZERO
	## Hauteur de ce qui est contre ce mur ; 0 : la rue.
	var voisin := 0.0
	var rue := true
	## Mur sans ouverture (contre un escalier).
	var nu := false
	## Mètres libres devant la façade, et ce qui est en face.
	var recul := 99.0
	var en_face: Parcelle
	## Décalage du pied aux deux bouts, par mètre de fruit.
	var biais_a := 0.0
	var biais_b := 0.0


class Parcelle:
	var contour := PackedVector2Array()
	var centre := Vector2.ZERO
	var aire := 0.0
	var h := 6.0
	var acrotere := 0.7
	var genre := &"maison"
	var aretes: Array[Arete] = []
	## Renfoncements ouverts au sol (boutiques), à retirer des collisions.
	var creux: Array[PackedVector2Array] = []
	var teinte := Color.WHITE
	## Passage dans l'acrotère, en haut d'un escalier.
	var acces := Vector2.INF


var des := RandomNumberGenerator.new()
var maisons: Array[Parcelle] = []
var rues: Array[PackedVector2Array] = []
var _index: Dictionary[Vector2i, Array] = {}


func decouper() -> void:
	des.seed = 1347
	var ilots: Array[PackedVector2Array] = [Plan.rectangle(Rect2(-Plan.LIMITE, Plan.LIMITE * 2.0))]
	for r in Plan.RUES:
		for p in Geometry2D.offset_polyline(Plan.points(r), r[0] / 2.0, Geometry2D.JOIN_MITER, Geometry2D.END_BUTT):
			rues.append(p)
			ilots = _retirer(ilots, p)
	for r: Rect2 in [Plan.ZITOUNA, Plan.PLACE, Plan.KASBAH, Plan.SOUK]:
		ilots = _retirer(ilots, Plan.rectangle(r))
	for t in Plan.TERRASSES:
		var q := Plan.rectangle(t[3])
		ilots = _retirer(_retirer(ilots, Plan.emprise_escalier(t)), q)
		var m := _ajouter(q)
		m.genre = &"terrasse"
		m.h = Plan.TERRASSE
		m.acces = t[0] + t[1] * (Plan.ESCALIER.x - 1.15) + t[2] * Plan.ESCALIER.y
	for i in ilots:
		# Ouvrir puis refermer : les languettes trop minces redeviennent de la rue.
		for mince in Geometry2D.offset_polygon(i, -1.5, Geometry2D.JOIN_MITER):
			for net in Geometry2D.offset_polygon(mince, 1.5, Geometry2D.JOIN_MITER):
				for juste in Geometry2D.intersect_polygons(net, i):
					var c := _nettoyer(juste)
					if c.size() > 2 and absf(aire(c)) > 14.0:
						_partager(c, 0)
	_hauteurs()
	for m in maisons:
		_border(m)
	for m in maisons:
		for e in m.aretes:
			if e.rue:
				_mesurer(m, e)


static func aire(p: PackedVector2Array) -> float:
	var s := 0.0
	for i in p.size():
		s += p[i].cross(p[(i + 1) % p.size()])
	return s / 2.0


func _retirer(liste: Array[PackedVector2Array], trou: PackedVector2Array) -> Array[PackedVector2Array]:
	var r: Array[PackedVector2Array] = []
	for p in liste:
		var morceaux := Geometry2D.clip_polygons(p, trou)
		var perce := false
		for m in morceaux:
			perce = perce or Geometry2D.is_polygon_clockwise(m) != Geometry2D.is_polygon_clockwise(morceaux[0])
		if not perce:
			r.append_array(morceaux)
			continue
		# Un trou au milieu : on coupe l'îlot en deux à cet endroit, puis on recommence.
		var x := _boite(trou).get_center().x
		var moities: Array[PackedVector2Array] = []
		for q: Rect2 in [Rect2(x - 500.0, -500, 500, 1000), Rect2(x, -500, 500, 1000)]:
			moities.append_array(Geometry2D.intersect_polygons(p, Plan.rectangle(q)))
		r.append_array(_retirer(moities, trou))
	return r


static func _boite(p: PackedVector2Array) -> Rect2:
	var r := Rect2(p[0], Vector2.ZERO)
	for q in p:
		r = r.expand(q)
	return r


func _nettoyer(p: PackedVector2Array) -> PackedVector2Array:
	var r := PackedVector2Array()
	for q in p:
		if r.is_empty() or r[-1].distance_to(q) > 0.12:
			r.append(q)
	while r.size() > 3 and r[0].distance_to(r[-1]) <= 0.12:
		r.remove_at(r.size() - 1)
	var i := 0
	while r.size() > 3 and i < r.size():
		var a := r[i - 1]
		var b := r[i]
		var c := r[(i + 1) % r.size()]
		if absf((b - a).normalized().cross((c - b).normalized())) < 0.004:
			r.remove_at(i)
		else:
			i += 1
	if aire(r) < 0.0:
		r.reverse()
	return r


## Coupe en travers du plus long, jusqu'à la taille d'une maison.
func _partager(p: PackedVector2Array, rang: int) -> void:
	var s := aire(p)
	if rang > 9 or s < des.randf_range(85.0, 175.0):
		_ajouter(p)
		return
	var u := Vector2.RIGHT
	var long := 0.0
	for i in p.size():
		var d := p[(i + 1) % p.size()] - p[i]
		if d.length() > long:
			long = d.length()
			u = d.normalized()
	var v := u.orthogonal()
	var eu := _etendue(p, u)
	var ev := _etendue(p, v)
	if ev.y - ev.x > eu.y - eu.x:
		var w := u
		u = v
		v = w
		eu = ev
	for essai in 7:
		var c := lerpf(eu.x, eu.y, 0.5 + des.randf_range(-0.17, 0.17))
		var g := Geometry2D.intersect_polygons(p, _demi(u, v, c, -1.0))
		var d := Geometry2D.intersect_polygons(p, _demi(u, v, c, 1.0))
		var bon := true
		var tout: Array[PackedVector2Array] = []
		for m: PackedVector2Array in g + d:
			var q := _orienter(m)
			var w := _etendue(q, u)
			var z := _etendue(q, v)
			bon = bon and aire(q) > 24.0 and w.y - w.x > 3.4 and z.y - z.x > 3.4
			tout.append(q)
		if bon:
			for m in tout:
				_partager(m, rang + 1)
			return
	_ajouter(p)


static func _orienter(p: PackedVector2Array) -> PackedVector2Array:
	var q := p.duplicate()
	if aire(q) < 0.0:
		q.reverse()
	return q


static func _etendue(p: PackedVector2Array, u: Vector2) -> Vector2:
	var r := Vector2(INF, -INF)
	for q in p:
		r = Vector2(minf(r.x, q.dot(u)), maxf(r.y, q.dot(u)))
	return r


static func _demi(u: Vector2, v: Vector2, c: float, sens: float) -> PackedVector2Array:
	var a := u * c - v * 900.0
	var b := u * c + v * 900.0
	return _orienter(PackedVector2Array([a, b, b + u * 900.0 * sens, a + u * 900.0 * sens]))


func _ajouter(p: PackedVector2Array) -> Parcelle:
	var m := Parcelle.new()
	m.contour = _orienter(p)
	m.aire = aire(m.contour)
	for q in m.contour:
		m.centre += q / m.contour.size()
	maisons.append(m)
	var b := _boite(m.contour).grow(0.5)
	for x in range(floori(b.position.x / MAILLE), floori(b.end.x / MAILLE) + 1):
		for z in range(floori(b.position.y / MAILLE), floori(b.end.y / MAILLE) + 1):
			var k := Vector2i(x, z)
			if not _index.has(k):
				_index[k] = []
			_index[k].append(m)
	return m


func en(p: Vector2) -> Parcelle:
	for m: Parcelle in _index.get(Vector2i(floori(p.x / MAILLE), floori(p.y / MAILLE)), []):
		if Geometry2D.is_point_in_polygon(p, m.contour):
			return m
	return null


func _hauteurs() -> void:
	for m in maisons:
		m.acrotere = des.randf_range(0.5, 0.95)
		if m.genre == &"terrasse":
			m.acrotere = 0.95
			continue
		var v := des.randf()
		m.h = des.randf_range(3.5, 4.4) if v < 0.26 or m.aire < 30.0 else (des.randf_range(6.1, 7.8) if v < 0.84 else des.randf_range(9.0, 10.6))
		for t in Plan.TERRASSES:
			if (t[3] as Rect2).grow(9.0).has_point(m.centre):
				m.h = des.randf_range(3.5, 4.1)
	for r in Plan.REMARQUABLES:
		var proche: Parcelle
		var note := 1e9
		for m in maisons:
			var d := m.centre.distance_to(r[1]) - sqrt(m.aire) * 0.4
			if m.genre == &"maison" and m.aire > 45.0 and d < note:
				note = d
				proche = m
		proche.genre = r[0]
		proche.h = 6.6 if r[0] != &"oratoire" else 5.0


func _border(m: Parcelle) -> void:
	var n := m.contour.size()
	for i in n:
		var a := m.contour[i]
		var b := m.contour[(i + 1) % n]
		var u := (b - a).normalized()
		var dehors := Vector2(u.y, -u.x)
		var coupes: Array[float] = [0.0, a.distance_to(b)]
		for k: Vector2i in _cases(a, b):
			for v: Parcelle in _index.get(k, []):
				if v == m:
					continue
				for q in v.contour:
					var t := (q - a).dot(u)
					if t > 0.1 and t < coupes[1] - 0.1 and absf((q - a).dot(dehors)) < 0.05 and not coupes.has(t):
						coupes.append(t)
		coupes.sort()
		for j in coupes.size() - 1:
			if coupes[j + 1] - coupes[j] < 0.03:
				continue
			var e := Arete.new()
			e.a = a + u * coupes[j]
			e.b = a + u * coupes[j + 1]
			var milieu := (e.a + e.b) / 2.0 + dehors * 0.12
			var v := en(milieu)
			if v:
				e.rue = false
				e.voisin = v.h
			elif Plan.SOUK.has_point(milieu):
				e.rue = false
				e.voisin = 5.0
			elif Plan.KASBAH.grow(0.3).has_point(milieu) and milieu.x < -96.0:
				# Contre le mur de la Kasbah
				e.rue = false
				e.voisin = 8.5
			else:
				for t in Plan.TERRASSES:
					if Geometry2D.is_point_in_polygon(milieu, Plan.emprise_escalier(t)):
						e.nu = true
			m.aretes.append(e)
	var k := m.aretes.size()
	for i in k:
		var e := m.aretes[i]
		var s := m.aretes[(i + 1) % k]
		if not e.rue or not s.rue:
			continue
		var u := (e.b - e.a).normalized()
		var w := (s.b - s.a).normalized()
		var b := tan(clampf(u.angle_to(w), -1.8, 1.8) / 2.0)
		e.biais_b = b
		s.biais_a = b


func _cases(a: Vector2, b: Vector2) -> Array[Vector2i]:
	var r: Array[Vector2i] = []
	var q := Rect2(a, Vector2.ZERO).expand(b).grow(0.2)
	for x in range(floori(q.position.x / MAILLE), floori(q.end.x / MAILLE) + 1):
		for z in range(floori(q.position.y / MAILLE), floori(q.end.y / MAILLE) + 1):
			r.append(Vector2i(x, z))
	return r


## Largeur libre devant une façade, au milieu et aux quarts.
func _mesurer(m: Parcelle, e: Arete) -> void:
	var u := (e.b - e.a).normalized()
	var dehors := Vector2(u.y, -u.x)
	for f: float in [0.25, 0.5, 0.75]:
		var o := e.a.lerp(e.b, f)
		var d := 0.3
		while d < 9.0:
			var v := en(o + dehors * d)
			if v:
				if d < e.recul:
					e.recul = d
					e.en_face = v
				break
			d += 0.3


## Contour au sol, renfoncements des boutiques retirés.
func pieces(m: Parcelle) -> Array[PackedVector2Array]:
	var liste: Array[PackedVector2Array] = [m.contour]
	for c in m.creux:
		liste = _retirer(liste, c)
	return liste
