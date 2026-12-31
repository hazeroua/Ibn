extends RefCounted
## Tire la peau du volume : une seule maille fermée (surface nets), puis simplifiée par le moteur.
## Grille plus fine sur la tête et les membres. Tout est calculé d'un côté et recopié de l'autre.

const Chair := preload("res://cheval/outils/chair.gd")
const BLOC := 4

var chair: Chair
var points := PackedVector3Array()
var normales := PackedVector3Array()
var triangles := PackedInt32Array()
var niveaux_tires: Array[PackedInt32Array] = []

var _x := PackedFloat32Array()
var _y := PackedFloat32Array()
var _z := PackedFloat32Array()
var _champ := PackedFloat32Array()
var _blocs: Array[Vector3i] = []
var _resultats: Array = []


func _init(c: Chair) -> void:
	chair = c


func tirer() -> void:
	_x = _axe(0.0025, [[0.2, 0.0058], [0.34, 0.014]])
	_y = _axe(-0.0225, [[0.62, 0.0064], [1.35, 0.014], [1.97, 0.006]])
	_z = _axe(-1.0, [[-0.73, 0.014], [-0.5, 0.007], [0.33, 0.015], [0.55, 0.0068], [0.78, 0.013], [1.33, 0.0058]])
	_mesurer()
	_mailler()
	_lisser_sur_chair()


func _axe(debut: float, zones: Array) -> PackedFloat32Array:
	var r := PackedFloat32Array([debut])
	for zone: Array in zones:
		while r[-1] < zone[0]:
			r.append(r[-1] + zone[1])
	return r


func _rang(i: int, j: int, k: int) -> int:
	return (k * _y.size() + j) * _x.size() + i


func _mesurer() -> void:
	_champ.resize(_x.size() * _y.size() * _z.size())
	_champ.fill(1.0)
	for k in range(0, _z.size(), BLOC):
		for j in range(0, _y.size(), BLOC):
			for i in range(0, _x.size(), BLOC):
				_blocs.append(Vector3i(i, j, k))
	_resultats.resize(_blocs.size())
	_en_parallele(_mesurer_bloc, _blocs.size())
	for b in _blocs.size():
		var v: PackedFloat32Array = _resultats[b]
		var o := _blocs[b]
		var n := 0
		var seul := v.size() == 1
		for k in range(o.z, mini(o.z + BLOC, _z.size())):
			for j in range(o.y, mini(o.y + BLOC, _y.size())):
				for i in range(o.x, mini(o.x + BLOC, _x.size())):
					_champ[_rang(i, j, k)] = v[0] if seul else v[n]
					n += 1


func _mesurer_bloc(b: int) -> void:
	var o := _blocs[b]
	var f := Vector3i(mini(o.x + BLOC, _x.size() - 1), mini(o.y + BLOC, _y.size() - 1), mini(o.z + BLOC, _z.size() - 1))
	var p := Vector3(_x[o.x], _y[o.y], _z[o.z])
	var q := Vector3(_x[f.x], _y[f.y], _z[f.z])
	var d := chair.champ((p + q) * 0.5)
	if absf(d) > p.distance_to(q) * 0.8 + 0.02:
		_resultats[b] = PackedFloat32Array([d])
		return
	var v := PackedFloat32Array()
	for k in range(o.z, mini(o.z + BLOC, _z.size())):
		for j in range(o.y, mini(o.y + BLOC, _y.size())):
			for i in range(o.x, mini(o.x + BLOC, _x.size())):
				v.append(chair.champ(Vector3(_x[i], _y[j], _z[k])))
	_resultats[b] = v


func _en_parallele(f: Callable, n: int) -> void:
	WorkerThreadPool.wait_for_group_task_completion(WorkerThreadPool.add_group_task(f, n))


## Un sommet par case traversée. La case 0 est à cheval sur le milieu de la bête : son sommet est commun aux deux côtés.
func _mailler() -> void:
	var nx := _x.size()
	var ny := _y.size()
	var nz := _z.size()
	var droite := PackedInt32Array()
	var gauche := PackedInt32Array()
	droite.resize(_champ.size())
	droite.fill(-1)
	gauche.resize(_champ.size())
	gauche.fill(-1)
	var v := PackedFloat32Array()
	v.resize(8)
	for k in nz - 1:
		for j in ny - 1:
			var base := _rang(0, j, k)
			for c in nx:
				# Case c : entre les plans c - 1 et c ; la case 0 va de -x0 à x0.
				var a := maxi(c - 1, 0)
				var dedans := 0
				v[0] = _champ[base + a]
				v[1] = _champ[base + c]
				v[2] = _champ[base + nx + a]
				v[3] = _champ[base + nx + c]
				v[4] = _champ[base + nx * ny + a]
				v[5] = _champ[base + nx * ny + c]
				v[6] = _champ[base + nx * ny + nx + a]
				v[7] = _champ[base + nx * ny + nx + c]
				for w in 8:
					if v[w] < 0.0:
						dedans += 1
				if dedans == 0 or dedans == 8:
					continue
				var xa := -_x[0] if c == 0 else _x[a]
				var p := _milieu(v, Vector3(xa, _y[j], _z[k]), Vector3(_x[c], _y[j + 1], _z[k + 1]))
				if c == 0:
					p.x = 0.0
				droite[base + c] = points.size()
				gauche[base + c] = points.size()
				points.append(p)
				if c > 0:
					gauche[base + c] = points.size()
					points.append(Vector3(-p.x, p.y, p.z))
	var dy := nx
	var dz := nx * ny
	for k in range(1, nz - 1):
		for j in range(1, ny - 1):
			var base := _rang(0, j, k)
			for i in nx - 1:
				var r := base + i
				var s := _champ[r] < 0.0
				if s != (_champ[r + 1] < 0.0):
					_carre(droite, gauche, r + 1, r + 1 - dy, r + 1 - dy - dz, r + 1 - dz)
				if s != (_champ[r + dy] < 0.0):
					_carre(droite, gauche, r, r + 1, r + 1 - dz, r - dz)
				if s != (_champ[r + dz] < 0.0):
					_carre(droite, gauche, r, r + 1, r + 1 - dy, r - dy)


func _milieu(v: PackedFloat32Array, p: Vector3, q: Vector3) -> Vector3:
	var somme := Vector3.ZERO
	var n := 0
	for axe: int in [1, 2, 4]:
		for a in 8:
			if a & axe or (v[a] < 0.0) == (v[a | axe] < 0.0):
				continue
			var t := v[a] / (v[a] - v[a | axe])
			var c := Vector3(float(a & 1), float((a >> 1) & 1), float((a >> 2) & 1))
			if axe == 1:
				c.x = t
			elif axe == 2:
				c.y = t
			else:
				c.z = t
			somme += c
			n += 1
	return p + (q - p) * (somme / n)


func _carre(droite: PackedInt32Array, gauche: PackedInt32Array, a: int, b: int, c: int, d: int) -> void:
	for t: PackedInt32Array in [droite, gauche]:
		triangles.append_array(PackedInt32Array([t[a], t[b], t[c], t[a], t[c], t[d]]))


func _lisser_sur_chair() -> void:
	_resultats.clear()
	_resultats.resize(ceili(points.size() / 256.0))
	_en_parallele(_poser_lot, _resultats.size())
	normales.clear()
	var poses := PackedVector3Array()
	for r: Array in _resultats:
		poses.append_array(r[0])
		normales.append_array(r[1])
	points = poses
	orienter(points, normales, triangles)


func _poser_lot(l: int) -> void:
	var p := PackedVector3Array()
	var n := PackedVector3Array()
	for i in range(l * 256, mini((l + 1) * 256, points.size())):
		var q := points[i]
		var g := chair.normale(q)
		q += g * clampf(-chair.champ(q), -0.006, 0.006)
		if points[i].x == 0.0:
			q.x = 0.0
			g.x = 0.0
			g = g.normalized()
		q.y = maxf(q.y, 0.0)
		p.append(q)
		n.append(g)
	_resultats[l] = [p, n]


## Sens du moteur : une face vue de dehors tourne comme une montre.
static func orienter(p: PackedVector3Array, n: PackedVector3Array, t: PackedInt32Array) -> void:
	for i in range(0, t.size(), 3):
		var a := t[i]
		var b := t[i + 1]
		var c := t[i + 2]
		if (p[b] - p[a]).cross(p[c] - p[a]).dot(n[a] + n[b] + n[c]) > 0.0:
			t[i + 1] = c
			t[i + 2] = b


## Niveaux de détail fabriqués par le moteur, du plus fin au plus grossier : une liste de triangles par niveau.
func niveaux() -> Array[PackedInt32Array]:
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = points
	t[Mesh.ARRAY_NORMAL] = normales
	t[Mesh.ARRAY_INDEX] = triangles
	var m := ImporterMesh.new()
	m.add_surface(Mesh.PRIMITIVE_TRIANGLES, t)
	m.generate_lods(60.0, 25.0, [])
	var r: Array[PackedInt32Array] = [triangles]
	for i in m.get_surface_lod_count(0):
		r.append(m.get_surface_lod_indices(0, i))
	return r


## Arêtes qui n'ont pas exactement deux faces : 0 pour une maille fermée.
static func trous(t: PackedInt32Array, p: PackedVector3Array) -> int:
	var aretes := {}
	var cles := {}
	var id := PackedInt32Array()
	for q in p:
		var c := Vector3i((q * 100000.0).round())
		if not cles.has(c):
			cles[c] = cles.size()
		id.append(cles[c])
	for i in range(0, t.size(), 3):
		for k in 3:
			var a := id[t[i + k]]
			var b := id[t[i + (k + 1) % 3]]
			var c := Vector2i(mini(a, b), maxi(a, b))
			aretes[c] = aretes.get(c, 0) + 1
	var n := 0
	for c: Vector2i in aretes:
		if aretes[c] != 2:
			n += 1
	return n
