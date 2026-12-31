extends "res://ville/outils/atelier.gd"
## Le sol de la ville : pavés à rigole, terre battue à ornières, creux et bosses. La maille affichée est celle où l'on marche.

const Parcelles := preload("res://ville/outils/parcelles.gd")
const PAS := 0.6
const NX := 588
const NZ := 520
const X0 := -176.4
const Z0 := -156.0

var _axe := PackedFloat32Array()
var _demi := PackedFloat32Array()
var _pave := PackedFloat32Array()
var _dedans := PackedByteArray()
var _bruit := FastNoiseLite.new()
var _tache := FastNoiseLite.new()


func batir(p: Parcelles) -> void:
	depart()
	_bruit.frequency = 0.16
	_bruit.fractal_octaves = 3
	_tache.seed = 9
	_tache.frequency = 0.05
	_tache.fractal_octaves = 4
	_rues()
	_masquer(p)
	var cases: Dictionary[Vector2i, PackedInt32Array] = {}
	for j in NZ - 1:
		for i in NX - 1:
			var n := i + j * NX
			if _dedans[n] + _dedans[n + 1] + _dedans[n + NX] + _dedans[n + NX + 1] == 4:
				continue
			var c := Socle.case(X0 + (i + 0.5) * PAS, Z0 + (j + 0.5) * PAS)
			if not cases.has(c):
				cases[c] = PackedInt32Array()
			cases[c].append(n)
	for c in cases:
		m.ici((c.x + 0.5) * Socle.PAS, (c.y + 0.5) * Socle.PAS)
		m.viser(GROS, &"sol")
		_ilot(cases[c])


## Distance à l'axe de la rue la plus proche, sa demi-largeur, et si elle est pavée.
func _rues() -> void:
	_axe.resize(NX * NZ)
	_axe.fill(99.0)
	_demi.resize(NX * NZ)
	_demi.fill(2.0)
	_pave.resize(NX * NZ)
	for r in Plan.RUES:
		var pts := Plan.points(r)
		for k in pts.size() - 1:
			var a := pts[k]
			var d := pts[k + 1] - a
			var b := Rect2(a, Vector2.ZERO).expand(pts[k + 1]).grow(6.0)
			for j in range(maxi(0, int((b.position.y - Z0) / PAS)), mini(NZ, int((b.end.y - Z0) / PAS) + 1)):
				for i in range(maxi(0, int((b.position.x - X0) / PAS)), mini(NX, int((b.end.x - X0) / PAS) + 1)):
					var q := Vector2(X0 + i * PAS, Z0 + j * PAS) - a
					var e := (q - d * clampf(q.dot(d) / d.length_squared(), 0.0, 1.0)).length()
					var n := i + j * NX
					if e - r[0] / 2.0 < _axe[n] - _demi[n]:
						_axe[n] = e
						_demi[n] = r[0] / 2.0
						_pave[n] = 1.0 if r[1] else 0.0


func _masquer(p: Parcelles) -> void:
	_dedans.resize(NX * NZ)
	var mosquee := Rect2(-45.6, -29.6, 57.0, 51.2)
	var haut := Rect2(-169.0, -61.0, 46.4, 82.0)
	for j in NZ:
		for i in NX:
			var q := Vector2(X0 + i * PAS, Z0 + j * PAS)
			var cache := haut.has_point(q)
			if absf(q.x) > 168.6 or absf(q.y) > 148.6:
				# Sous le rempart il n'y a pas de sol, sauf dans les trois portes
				var est := absf(q.y) < 3.6 and q.x > 0.0 and q.x < 174.9
				var nord_sud := absf(q.x) < 3.6 and absf(q.y) < 154.9
				cache = cache or not (est or nord_sud)
			elif absf(q.x) < Plan.LIMITE.x + 0.5 and absf(q.y) < Plan.LIMITE.y + 0.5:
				cache = cache or mosquee.has_point(q) or p.en(q) != null
			_dedans[i + j * NX] = 1 if cache else 0


func creux(i: int, j: int) -> float:
	var n := clampi(i, 0, NX - 1) + clampi(j, 0, NZ - 1) * NX
	var x := X0 + i * PAS
	var z := Z0 + j * PAS
	var h := _bruit.get_noise_2d(x, z) * 0.075
	var d := _axe[n]
	if d < _demi[n]:
		if _pave[n] > 0.5:
			h += 0.03 * pow(d / _demi[n], 2.0) - 0.075 * exp(-pow(d / 0.5, 2.0))
		else:
			h += 0.03 - 0.055 * exp(-pow((d - 0.75) / 0.4, 2.0))
	# À fleur du dehors sous les portes
	return h * smoothstep(0.0, 6.0, minf(174.6 - absf(x), 154.6 - absf(z)))


func _ilot(liste: PackedInt32Array) -> void:
	var lot := m._lot
	var places: Dictionary[int, int] = {}
	for n in liste:
		var ids: Array[int] = []
		for k: int in [n, n + 1, n + NX + 1, n + NX]:
			if not places.has(k):
				places[k] = lot.points.size()
				_sommet(lot, k % NX, floori(float(k) / NX))
			ids.append(places[k])
		var p: Array[Vector3] = []
		for k in ids:
			p.append(lot.points[k])
		lot.indices.append_array([ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]])
		s.sol(p[0], p[1], p[2])
		s.sol(p[0], p[2], p[3])


func _sommet(lot: Maille.Lot, i: int, j: int) -> void:
	var x := X0 + i * PAS
	var z := Z0 + j * PAS
	var n := i + j * NX
	var v := Vector3((creux(i - 1, j) - creux(i + 1, j)) / (2.0 * PAS), 1.0, (creux(i, j - 1) - creux(i, j + 1)) / (2.0 * PAS)).normalized()
	var place := Plan.PLACE.has_point(Vector2(x, z)) or Plan.SOUK.has_point(Vector2(x, z))
	var t := _tache.get_noise_2d(x, z)
	var part := _axe[n] / _demi[n]
	var pave := 1.0 if place else _pave[n] * smoothstep(1.6, 1.1, part)
	# Dalles manquantes : la terre reprend sa place
	pave = clampf(pave - smoothstep(0.22, 0.5, t) * 0.8, 0.0, 1.0)
	var c := O.TERRE.lerp(O.ECRUE, 0.42 + t * 0.25).lerp(O.PIERRE * 0.86, pave)
	var usure := 1.0 + t * 0.16 - 0.14 * smoothstep(0.75, 1.0, part)
	if pave > 0.5 and not place:
		usure -= 0.16 * exp(-pow(_axe[n] / 0.45, 2.0))
	lot.points.append(Vector3(x, Plan.SOL + creux(i, j), z))
	lot.normales.append(v)
	var g := (Vector3.RIGHT - v * v.x).normalized()
	lot.tangentes.append_array([g.x, g.y, g.z, 1.0])
	lot.teintes.append(Color(c.r * usure, c.g * usure, c.b * usure, pave))
	lot.uv.append(Vector2(x, z))
