extends RefCounted
## Ce que la ville a d'invisible : collisions simples, faces pour la navigation, écrans d'occlusion, repères.

const PAS := 34.0
const MUR_NAV := 24.0

var formes: Dictionary[Vector2i, Array] = {}
var ecrans: Dictionary[Vector2i, Array] = {}
var sols: Dictionary[Vector2i, PackedVector3Array] = {}
var nav := PackedVector3Array()
var reperes: Array[Dictionary] = []


static func case(x: float, z: float) -> Vector2i:
	return Vector2i(floori(x / PAS), floori(z / PAS))


func _ranger(ou: Dictionary[Vector2i, Array], x: float, z: float, quoi: Variant) -> void:
	var c := case(x, z)
	if not ou.has(c):
		ou[c] = []
	ou[c].append(quoi)


## Boîte orientée. `marche` : on peut monter dessus ; `cache` : elle cache ce qui est derrière.
func boite(t: Transform3D, taille: Vector3, marche := false, cache := false) -> void:
	var f := BoxShape3D.new()
	f.size = taille
	_ranger(formes, t.origin.x, t.origin.z, [f, t])
	var c: Array[Vector3] = []
	for y: float in [-0.5, 0.5]:
		for s: Vector2 in [Vector2(-0.5, 0.5), Vector2(0.5, 0.5), Vector2(0.5, -0.5), Vector2(-0.5, -0.5)]:
			c.append(t * (Vector3(s.x, y, s.y) * taille))
	# Un obstacle bas compte plus haut qu'il n'est : on le contourne au lieu de l'enjamber.
	var hausse := Vector3.ZERO if marche else Vector3.UP * 1.2
	for i in 4:
		var m := (i + 1) % 4
		_face(c[i], c[m], c[m + 4] + hausse, c[i + 4] + hausse)
	# Un plafond se marche aussi pour le calcul : seul le dessus déclaré est gardé.
	if marche:
		_face(c[4], c[5], c[6], c[7])
	if cache:
		_ranger(ecrans, t.origin.x, t.origin.z, [t, taille - Vector3(0.3, 0.2, 0.3)])


func _face(a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	# La navigation veut les faces dans le sens des aiguilles, vues de dehors.
	nav.append_array([a, c, b, a, d, c])


## Prisme droit sur un contour quelconque, coupé en morceaux convexes.
func prisme(contour: PackedVector2Array, y0: float, y1: float, marche := false, cache := true) -> void:
	for p in Geometry2D.decompose_polygon_in_convex(contour):
		var pts := PackedVector3Array()
		var o := Vector2.ZERO
		for q in p:
			pts.append(Vector3(q.x, y0, q.y))
			pts.append(Vector3(q.x, y1, q.y))
			o += q / p.size()
		var f := ConvexPolygonShape3D.new()
		f.points = pts
		_ranger(formes, o.x, o.y, [f, Transform3D.IDENTITY])
		if marche:
			for i in range(1, p.size() - 1):
				_haut(p[0], p[i], p[i + 1], y1)
	for i in contour.size():
		var a := contour[i]
		var b := contour[(i + 1) % contour.size()]
		var h := y1 if marche else y0 + MUR_NAV
		_face(Vector3(b.x, y0, b.y), Vector3(a.x, y0, a.y), Vector3(a.x, h, a.y), Vector3(b.x, h, b.y))
	if cache:
		var centre := Vector2.ZERO
		for q in contour:
			centre += q / contour.size()
		_ranger(ecrans, centre.x, centre.y, [contour, y0 - 1.0, y1 - 0.2])


func _haut(a: Vector2, b: Vector2, c: Vector2, y: float) -> void:
	if (b - a).cross(c - a) < 0.0:
		var t := b
		b = c
		c = t
	nav.append_array([Vector3(a.x, y, a.y), Vector3(b.x, y, b.y), Vector3(c.x, y, c.y)])


## Rampe pleine : `t` au milieu du pied, monte vers -Z local. `bords` : la navigation n'y entre pas par le côté.
func rampe(t: Transform3D, large: float, longue: float, haut: float, bords := true) -> void:
	var l := large / 2.0
	var c: Array[Vector3] = [Vector3(-l, 0, 0), Vector3(l, 0, 0), Vector3(l, 0, -longue), Vector3(-l, 0, -longue), Vector3(l, haut, -longue), Vector3(-l, haut, -longue)]
	var pts := PackedVector3Array()
	for i in 6:
		c[i] = t * c[i]
		pts.append(c[i])
	for p: Vector3 in [Vector3(-l, -0.3, 0), Vector3(l, -0.3, 0)]:
		pts.append(t * p)
	var f := ConvexPolygonShape3D.new()
	f.points = pts
	_ranger(formes, t.origin.x, t.origin.z, [f, Transform3D.IDENTITY])
	_face(c[0], c[1], c[4], c[5])
	_face(c[2], c[3], c[5], c[4])
	nav.append_array([c[1], c[4], c[2], c[0], c[3], c[5]])
	if bords:
		var y := Vector3.UP * (haut + 2.0)
		for x: float in [-l - 0.05, l + 0.05]:
			var a := t * Vector3(x, 0, 0)
			var b := t * Vector3(x, 0, -longue)
			_face(a, b, b + y, a + y)
			_face(b, a, a + y, b + y)


## Place prise par ce que `decors` posera : personne n'y passe, et rien n'est bâti. z0 à z1 : de l'arrière à l'avant du repère.
func reserver(t: Transform3D, large: float, z0: float, z1: float) -> void:
	var l := large / 2.0
	var c: Array[Vector3] = [Vector3(-l, -0.3, z0), Vector3(l, -0.3, z0), Vector3(l, -0.3, -z1), Vector3(-l, -0.3, -z1)]
	var y := Vector3.UP * 2.0
	for i in 4:
		var a := t * c[i]
		var b := t * c[(i + 1) % 4]
		_face(a, b, b + y, a + y)


## Triangle de sol affiché, repris tel quel pour marcher dessus.
func sol(a: Vector3, b: Vector3, c: Vector3) -> void:
	var k := case(a.x, a.z)
	if not sols.has(k):
		sols[k] = PackedVector3Array()
	sols[k].append_array([a, b, c])
	nav.append_array([a, b, c])


## Repère au sol, tourné vers `avant` (x, z).
func repere(groupe: StringName, p: Vector3, avant: Vector2, metas := {}) -> void:
	reperes.append({"groupe": groupe, "p": p, "angle": atan2(-avant.x, -avant.y), "metas": metas})


func ecran(c: Vector2i) -> ArrayOccluder3D:
	var v := PackedVector3Array()
	var ids := PackedInt32Array()
	for e: Array in ecrans.get(c, []):
		if e[0] is Transform3D:
			var k := v.size()
			for x: float in [-0.5, 0.5]:
				for y: float in [-0.5, 0.5]:
					for z: float in [-0.5, 0.5]:
						v.append((e[0] as Transform3D) * (Vector3(x, y, z) * (e[1] as Vector3)))
			for f: Array in [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]:
				ids.append_array([k + f[0], k + f[1], k + f[2], k + f[0], k + f[2], k + f[3]])
			continue
		for p in Geometry2D.offset_polygon(e[0], -0.2, Geometry2D.JOIN_MITER):
			var k := v.size()
			var n := p.size()
			for q in p:
				v.append(Vector3(q.x, e[1], q.y))
				v.append(Vector3(q.x, e[2], q.y))
			for i in n:
				var m := (i + 1) % n
				ids.append_array([k + i * 2, k + m * 2, k + m * 2 + 1, k + i * 2, k + m * 2 + 1, k + i * 2 + 1])
			for t in Geometry2D.triangulate_polygon(p):
				ids.append(k + t * 2 + 1)
	if v.is_empty():
		return null
	var o := ArrayOccluder3D.new()
	o.set_arrays(v, ids)
	return o
