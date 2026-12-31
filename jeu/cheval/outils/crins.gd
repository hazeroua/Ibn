extends RefCounted
## Crinière, toupet, queue et fanons : des mèches courbes, découpées en brins par `crins.gdshader`.
## Chaque mèche tombe depuis sa racine en glissant sur la peau, puis suit les os les plus proches.

const Chair := preload("res://cheval/outils/chair.gd")
const Morceaux := preload("res://cheval/outils/morceaux.gd")

var b: Morceaux
## Triangles de chaque mèche, pour en retirer au loin.
var meches: Array[PackedInt32Array] = []
var _r := RandomNumberGenerator.new()


func _init(m: Morceaux) -> void:
	b = m
	_r.seed = 1347


func pousser() -> void:
	# Sous les mèches éparses, le tronçon suit la croupe jusqu'à la naissance des crins.
	var racines := PackedVector3Array([Vector3(0, 1.305, -0.686), Vector3(0, 1.25, -0.76),
			Vector3(0, 1.17, -0.8), Vector3(0, 1.075, -0.837), Vector3(0, 0.985, -0.859)])
	var attache := func(q: Vector3) -> Dictionary: return _poids_queue(q.y)
	b.cordon(racines, PackedFloat32Array([0.025, 0.039, 0.036, 0.03, 0.012]), 7, Color("241712").srgb_to_linear(), Morceaux.POIL, attache)
	meches.append(b.t)
	b.t = PackedInt32Array()
	for i in 138:
		_criniere(fposmod(i * 0.618, 1.0), i < 60)
	for i in 16:
		_toupet()
	for i in 82:
		_queue(i < 32)
	for pied: Array in [[&"bouletAG", 0.145, 0.372], [&"bouletAD", -0.145, 0.372], [&"bouletPG", 0.14, -0.66], [&"bouletPD", -0.14, -0.66]]:
		for i in 4:
			var q := b.chair.poser(Vector3(pied[1] + _r.randf_range(-0.018, 0.018), 0.2, pied[2]), 0.0, 0.05)
			var nom: StringName = pied[0]
			_meche(_tomber(q, Vector3(0, -1, -0.4), 0.04, 3, 0.0015, 0.05), 0.022, func(_t: float, _q: Vector3) -> Dictionary: return {nom: 1.0}, 0.8)


## La ligne du dessus de l'encolure, du garrot (0) à la nuque (1).
func _crete(u: float) -> Vector3:
	var x := 0.55 + 4.75 * u
	var a := Chair.lire(Chair.ENCOLURE, x)
	var d := Chair.lire(Chair.ENCOLURE, x + 0.1)
	var axe := Vector2(d[0] - a[0], d[1] - a[1]).normalized()
	return b.chair.poser(Vector3(0, a[0] + axe.y * a[4], a[1] - axe.x * a[4]), 0.0, 0.06)


func _criniere(u: float, fond: bool) -> void:
	var s := -1.0 if _r.randf() < 0.88 else 1.0
	var q := _crete(u) + Vector3(s * 0.012 * _r.randf(), 0, 0)
	var l := (0.25 + 0.12 * sin(PI * minf(1.0, u * 1.1))) * _r.randf_range(0.75, 1.2) * (0.55 if s > 0.0 else 1.0) * smoothstep(-0.15, 0.15, u)
	var racine := b.peser(q)
	var chaine := clampf(u * 1.05 * (OssatureCheval.CRINS - 1), 0.0, OssatureCheval.CRINS - 1.001)
	var pesee := func(t: float, point: Vector3) -> Dictionary:
		var w := {}
		var lache := minf(1.0, 1.15 * pow(t, 1.4)) * lerpf(0.12, 0.74, smoothstep(0.04, 0.5, u)) * (1.0 if s < 0.0 else 0.4)
		# La sous-couche reste sur le cou même quand la nuque descend.
		var base := b.peser(point) if point.y > 1.24 else racine
		for o: StringName in base:
			w[o] = base[o] * (1.0 - lache)
		var k := int(chaine)
		var etage := clampf(t * 2.6 - 0.3, 0.0, 1.999)
		for i in 2:
			var a := lache * ((1.0 - (chaine - k)) if i == 0 else chaine - k)
			var f := etage - int(etage)
			_ajouter(w, StringName("crin" + "ABC"[int(etage)] + str(k + i + 1)), a * (1.0 - f))
			_ajouter(w, StringName("crin" + "ABC"[int(etage) + 1] + str(k + i + 1)), a * f)
		return w
	var d := Vector3(s * _r.randf_range(0.7, 1.2), _r.randf_range(0.12, 0.4), _r.randf_range(-0.35, 0.1))
	_meche(_tomber(q, d, l, 7, 0.006 if fond else _r.randf_range(0.012, 0.028), 0.16), 0.082 if fond else _r.randf_range(0.028, 0.059), pesee, 0.6 if fond else 1.0)


func _toupet() -> void:
	var x := _r.randf_range(-0.026, 0.026)
	var q := b.chair.poser(Chair.sur_tete(_r.randf_range(0.005, 0.03), 0.045, x), 0.003, 0.06)
	var pesee := func(t: float, _q: Vector3) -> Dictionary:
		var k := smoothstep(0.05, 0.4, t)
		var f := smoothstep(0.4, 0.9, t)
		return {&"tete": 1.0 - k, &"toupet1": k * (1.0 - f), &"toupet2": k * f}
	_meche(_tomber(q, Vector3(x * 6.0 - 0.1, 0.05, 0.6), _r.randf_range(0.14, 0.23), 6, _r.randf_range(0.006, 0.014), 0.14), _r.randf_range(0.026, 0.042), pesee, 1.0)


static func _axe_queue(y: float) -> float:
	var pts: Array[Vector2] = [Vector2(1.31, -0.7), Vector2(1.17, -0.8), Vector2(0.98, -0.86), Vector2(0.76, -0.885), Vector2(0.55, -0.89), Vector2(0.2, -0.88)]
	for i in range(1, pts.size()):
		if y >= pts[i].x or i == pts.size() - 1:
			return lerpf(pts[i - 1].y, pts[i].y, smoothstep(pts[i - 1].x, pts[i].x, y))
	return -0.88


func _queue(fond: bool) -> void:
	var y0 := 1.31 - 0.6 * _r.randf() ** 1.3
	var y1 := 0.195 + 0.36 * _r.randf() ** 1.2
	var a := _r.randf() * TAU
	var large := 0.4 if fond else 0.35 + 0.65 * sqrt(_r.randf())
	var onde := _r.randf() * 6.0
	var points := PackedVector3Array()
	var dehors := PackedVector3Array()
	for k in 9:
		var t := k / 8.0
		var y := lerpf(y0, y1, t)
		var r := large * (0.022 + 0.062 * smoothstep(1.28, 0.85, y)) * (1.0 - 0.7 * smoothstep(0.62, 0.25, y)) * smoothstep(-0.25, 0.3, t)
		var w := 0.012 * sin(onde + t * 5.0) * t
		points.append(Vector3(sin(a) * r + w, y, _axe_queue(y) + cos(a) * r * 0.85 - 0.012 * t + w * 0.6))
		dehors.append(Vector3(sin(a), 0.15, cos(a)).normalized())
	var pesee := func(_t: float, q: Vector3) -> Dictionary: return _poids_queue(q.y)
	_meche([points, dehors], _r.randf_range(0.036, 0.072), pesee, 0.6 if fond else 1.0)


static func _poids_queue(y: float) -> Dictionary:
	const NOEUDS: Array[float] = [1.32, 1.21, 1.08, 0.87, 0.655, 0.44]
	const OS: Array[StringName] = [&"bassin", &"queue1", &"queue2", &"queue3", &"queue4", &"queue5"]
	for i in range(1, NOEUDS.size()):
		if y > NOEUDS[i]:
			var f := smoothstep(NOEUDS[i - 1], NOEUDS[i], y)
			return {OS[i - 1]: 1.0 - f, OS[i]: f}
	return {&"queue5": 1.0}


static func _ajouter(w: Dictionary, nom: StringName, k: float) -> void:
	w[nom] = w.get(nom, 0.0) + k


## Descend de proche en proche, sans entrer dans la peau. Rend les points et la direction du dehors.
func _tomber(q: Vector3, d: Vector3, l: float, pas: int, garde: float, folie: float) -> Array:
	var points := PackedVector3Array([q])
	var dehors := PackedVector3Array([b.chair.normale(q)])
	d = d.normalized()
	for i in pas:
		q += d * (l / pas)
		var ecart := b.chair.champ(q)
		if ecart < garde:
			q += b.chair.normale(q) * (garde - ecart)
		points.append(q)
		dehors.append(b.chair.normale(q))
		d = Vector3(d.x * 0.55 + _r.randf_range(-0.5, 0.5) * folie, d.y - 0.8, d.z * 0.7 + _r.randf_range(-0.5, 0.5) * folie).normalized()
	return [points, dehors]


## Une mèche bombée, trois points de large. UV : travers et longueur ; UV2 : tirage et longueur en mètres.
func _meche(chemin: Array, large: float, pesee: Callable, clarte: float) -> void:
	var q: PackedVector3Array = chemin[0]
	var dehors: PackedVector3Array = chemin[1]
	var m := q.size()
	var debut := b.p.size()
	var tirage := _r.randf()
	var ton := Color("1a1110").srgb_to_linear().lerp(Color("483022").srgb_to_linear(), 0.46 * _r.randf() ** 2.0) * (clarte * _r.randf_range(0.75, 1.25))
	var long := 0.0
	for i in m - 1:
		long += q[i].distance_to(q[i + 1])
	for i in m:
		var t := float(i) / (m - 1)
		var axe := q[mini(i + 1, m - 1)] - q[maxi(i - 1, 0)]
		var g := dehors[i]
		var cote := axe.cross(g).normalized()
		g = cote.cross(axe).normalized()
		if g.dot(dehors[i]) < 0.0:
			g = -g
		var w := large * 0.5 * (0.7 + 0.5 * sin(PI * minf(t * 1.1, 1.0))) * (1.0 - 0.69 * t * t)
		var nuance := ton * lerpf(0.77, 1.65, t)
		nuance.a = lerpf(0.55, 1.0, smoothstep(0.0, 0.35, t)) * lerpf(0.7, 1.0, clarte)
		for j: float in [-1.0, 0.0, 1.0]:
			var p := q[i] + cote * w * j - g * absf(j) * w * 0.35
			b.sommet(p, (g + cote * j * 0.55).normalized(), nuance, Vector2(j * 0.5 + 0.5, t), Vector2(tirage, long), pesee.call(t, q[i]))
	var tri := PackedInt32Array()
	for i in m - 1:
		for j in 2:
			var a := debut + i * 3 + j
			tri.append_array(PackedInt32Array([a, a + 4, a + 1, a, a + 3, a + 4]))
	preload("res://cheval/outils/peau.gd").orienter(b.p, b.n, tri)
	meches.append(tri)


## Garde une mèche sur `pas` : la première liste est complète.
func triangles(pas: int) -> PackedInt32Array:
	var r := PackedInt32Array()
	for i in range(0, meches.size(), pas):
		r.append_array(meches[i])
	return r
