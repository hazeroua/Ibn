extends SceneTree
## Fabrique `terre/donnees/relief.res` : hauteurs, normales et cartes du sol.
##   node outils/godot.mjs script res://terre/outils/fabriquer_relief.gd

const GeoTerre := preload("res://terre/outils/geo.gd")
const N := DonneesRelief.COTE
const PAS := DonneesRelief.PAS
const DEMI := DonneesRelief.DEMI
const PORTEE_PISTE := 13.0

var _geo := GeoTerre.new()
var _lignes: Array[PackedFloat32Array] = []
var _octets: Array[PackedByteArray] = []
var _h := PackedFloat32Array()
var _piste := PackedFloat32Array()
var _codes: Dictionary[Vector2i, int] = {}


func _initialize() -> void:
	var t0 := Time.get_ticks_msec()
	_preparer_parcelles()
	_h = _par_lignes(_ligne_hauteurs)
	_h = _par_lignes(_ligne_entre)
	print("hauteurs : %d ms" % (Time.get_ticks_msec() - t0))
	_tracer_pistes()
	_h = _par_lignes(_ligne_finale)
	print("pistes et ville : %d ms" % (Time.get_ticks_msec() - t0))
	var r := DonneesRelief.new()
	r.hauteurs = _h
	r.normales = _image(_ligne_normales, N, Image.FORMAT_RGBA8)
	r.sols = _image(_ligne_sols, N, Image.FORMAT_RGBA8)
	r.milieux = _image(_ligne_milieux, DonneesRelief.CASES / 2 + 1, Image.FORMAT_RGBA8)
	r.bornes = _borner()
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://terre/donnees"))
	var e := ResourceSaver.save(r, "res://terre/donnees/relief.res", ResourceSaver.FLAG_COMPRESS)
	var octets := FileAccess.get_file_as_bytes("res://terre/donnees/relief.res").size()
	print("relief : %s, %.1f Mo, %d ms" % [error_string(e), octets / 1048576.0, Time.get_ticks_msec() - t0])
	_controler()
	quit(0 if e == OK else 1)


func _x(i: int) -> float:
	return i * PAS - DEMI


func _par_lignes(f: Callable) -> PackedFloat32Array:
	_lignes.clear()
	_lignes.resize(N)
	WorkerThreadPool.wait_for_group_task_completion(WorkerThreadPool.add_group_task(f, N))
	var tout := PackedFloat32Array()
	for l in _lignes:
		tout.append_array(l)
	return tout


func _image(f: Callable, cote: int, format: Image.Format) -> Image:
	_octets.clear()
	_octets.resize(cote)
	WorkerThreadPool.wait_for_group_task_completion(WorkerThreadPool.add_group_task(f, cote))
	var tout := PackedByteArray()
	for l in _octets:
		tout.append_array(l)
	return Image.create_from_data(cote, cote, false, format, tout)


func _ligne_hauteurs(j: int) -> void:
	var l := PackedFloat32Array()
	l.resize(N)
	if j % 2 == 0:
		var z := _x(j)
		for i in range(0, N, 2):
			l[i] = _geo.hauteur(_x(i), z)
		for i in range(1, N, 2):
			l[i] = (l[i - 1] + l[i + 1]) * 0.5
	_lignes[j] = l


## Le relief large n'a rien de plus fin que 40 m : un rang sur deux suffit, les bosses viennent ensuite au pas entier.
func _ligne_entre(j: int) -> void:
	if j % 2 == 0:
		_lignes[j] = _h.slice(j * N, j * N + N)
		return
	var l := PackedFloat32Array()
	l.resize(N)
	for i in N:
		l[i] = (_h[(j - 1) * N + i] + _h[(j + 1) * N + i]) * 0.5
	_lignes[j] = l


func _preparer_parcelles() -> void:
	for j in range(-40, 41):
		for i in range(-40, 41):
			_codes[Vector2i(i, j)] = _geo.culture(i, j) * 32 + _geo.rang(i, j)


## Distance à la piste la plus proche ; le sol y est ramené au profil lissé de la piste.
func _tracer_pistes() -> void:
	_piste.resize(N * N)
	_piste.fill(PORTEE_PISTE)
	for nom in _geo.pistes:
		var pts := _geo.pistes[nom]
		var large: float = GeoTerre.TRACES[nom][0]
		var montagne := nom == &"montagne"
		var brut := PackedFloat32Array()
		for p in pts:
			brut.append(_lire(p.x, p.y))
		var h := _adoucir(pts, brut, 0.44 if montagne else 0.22)
		var portee := 48.0 if montagne else 14.0
		var poids := PackedFloat32Array()
		var cases := {}
		for s in pts.size() - 1:
			var a := pts[s]
			var b := pts[s + 1]
			var m := portee + large
			for j in range(maxi(0, ceili((minf(a.y, b.y) - m + DEMI) / PAS)), mini(N - 1, floori((maxf(a.y, b.y) + m + DEMI) / PAS)) + 1):
				for i in range(maxi(0, ceili((minf(a.x, b.x) - m + DEMI) / PAS)), mini(N - 1, floori((maxf(a.x, b.x) + m + DEMI) / PAS)) + 1):
					var p := Vector2(_x(i), _x(j))
					var ab := b - a
					var t := clampf((p - a).dot(ab) / ab.length_squared(), 0.0, 1.0)
					var d := p.distance_to(a + ab * t) - large
					var k := j * N + i
					if d < portee and (not cases.has(k) or cases[k].x > d):
						cases[k] = Vector3(d, lerpf(h[s], h[s + 1], t), lerpf(h[s] - brut[s], h[s + 1] - brut[s + 1], t))
		for k: int in cases:
			var c: Vector3 = cases[k]
			_piste[k] = minf(_piste[k], c.x)
			# Le flanc suit d'abord l'écart entre la piste et le relief, puis se cale sur la chaussée.
			var flanc := _h[k] + c.z * smoothstep(portee, 3.0, c.x)
			_h[k] = lerpf(flanc, c.y, smoothstep(5.0, 0.0, c.x))


func _adoucir(pts: PackedVector2Array, brut: PackedFloat32Array, pente: float) -> PackedFloat32Array:
	var h := brut.duplicate()
	for tour in 12:
		var g := h.duplicate()
		for i in range(1, h.size() - 1):
			h[i] = (g[i - 1] + 2.0 * g[i] + g[i + 1]) * 0.25
	for i in range(h.size() - 1, 0, -1):
		h[i - 1] = maxf(h[i - 1], h[i] - pts[i].distance_to(pts[i - 1]) * pente)
	for i in range(1, h.size()):
		h[i] = maxf(h[i], h[i - 1] - pts[i].distance_to(pts[i - 1]) * pente)
	return h


func _lire(x: float, z: float) -> float:
	return _h[clampi(roundi((z + DEMI) / PAS), 0, N - 1) * N + clampi(roundi((x + DEMI) / PAS), 0, N - 1)]


func _ligne_finale(j: int) -> void:
	var l := PackedFloat32Array()
	l.resize(N)
	var z := _x(j)
	for i in N:
		var x := _x(i)
		var k := j * N + i
		var d := _piste[k]
		var h := _h[k]
		# Sur la piste, à peine de bosses ; un léger creux au milieu, un talus au bord.
		h += _geo.bosses(x, z) * lerpf(0.3, 1.0, smoothstep(0.0, 5.0, d)) * smoothstep(-1.5, 1.0, h)
		h += 0.12 * smoothstep(1.4, 0.2, absf(d - 1.2)) - 0.12 * smoothstep(0.5, -1.5, d)
		# Au 1/128 de mètre : le fichier se compresse, l'œil n'y voit rien.
		l[i] = roundf(GeoTerre.border_ville(x, z, h) * 128.0) / 128.0
	_lignes[j] = l


func _pente(i: int, j: int) -> Vector2:
	var g := maxi(i - 1, 0)
	var d := mini(i + 1, N - 1)
	var n := maxi(j - 1, 0)
	var s := mini(j + 1, N - 1)
	return Vector2((_h[j * N + d] - _h[j * N + g]) / ((d - g) * PAS), (_h[s * N + i] - _h[n * N + i]) / ((s - n) * PAS))


func _ligne_normales(j: int) -> void:
	var l := PackedByteArray()
	l.resize(N * 4)
	var z := _x(j)
	var nord := maxi(0, j - 7) * N
	var sud := mini(N - 1, j + 7) * N
	for i in N:
		var p := _pente(i, j)
		# La fosse sous la ville ne doit pas assombrir le pied des murs.
		if GeoTerre.distance_mur(_x(i), _x(j)) < 3.0:
			p = Vector2.ZERO
		var n := Vector3(-p.x, 1.0, -p.y).normalized()
		l[i * 4] = roundi((signf(n.x) * sqrt(absf(n.x)) * 0.5 + 0.5) * 254.0)
		l[i * 4 + 1] = roundi((signf(n.z) * sqrt(absf(n.z)) * 0.5 + 0.5) * 254.0)
		# Courbure à quatorze mètres et emprise des massifs de teinterSol.
		var autour := _h[nord + i] + _h[sud + i] + _h[j * N + maxi(0, i - 7)] + _h[j * N + mini(N - 1, i + 7)]
		var creux := autour * 0.25 - _h[j * N + i]
		l[i * 4 + 2] = roundi(127.0 + 127.0 * creux / (1.5 + absf(creux)))
		var x := _x(i)
		var massif := maxf(smoothstep(0.02, 0.35, _geo.djebel(x, z)), smoothstep(0.04, 0.3, _geo.massifs(x, z)))
		l[i * 4 + 3] = roundi(255.0 * massif)
	_octets[j] = l


func _ligne_sols(j: int) -> void:
	var l := PackedByteArray()
	l.resize(N * 4)
	var z := _x(j)
	for i in N:
		var x := _x(i)
		var d := _piste[j * N + i]
		var bord := -4.0
		var code := 0
		var part := _geo.cultivable(x, z)
		if part > 0.0:
			var p := _geo.parcelle(x, z)
			code = _codes[Vector2i(int(p.x), int(p.y))]
			if code >= 32:
				bord = minf(minf(p.z, d - 1.0), (part - 0.5) * 8.0)
		l[i * 4] = clampi(roundi((d + 4.0) * 15.0), 0, 255)
		l[i * 4 + 1] = clampi(roundi((bord + 4.0) * 15.0), 0, 255)
		l[i * 4 + 2] = code
		l[i * 4 + 3] = roundi(255.0 * smoothstep(1.06, 0.93, _geo.sebkha(x, z)))
	_octets[j] = l


func _ligne_milieux(j: int) -> void:
	var cote := DonneesRelief.CASES / 2 + 1
	var l := PackedByteArray()
	l.resize(cote * 4)
	for i in cote:
		var m := _geo.milieu(_x(i * 2), _x(j * 2), _h[j * 2 * N + i * 2], _pente(i * 2, j * 2).length())
		for k in 4:
			l[i * 4 + k] = roundi(m[k] * 255.0)
	_octets[j] = l


func _borner() -> PackedVector2Array:
	var b := PackedVector2Array()
	for tj in 32:
		for ti in 32:
			var v := Vector2(INF, -INF)
			for j in range(tj * 64, tj * 64 + 65):
				for i in range(ti * 64, ti * 64 + 65):
					var h := _h[j * N + i]
					v = Vector2(minf(v.x, h), maxf(v.y, h))
			b.append(v)
	return b


func _controler() -> void:
	for nom in _geo.pistes:
		var pts := _geo.pistes[nom]
		var pire := 0.0
		var bas := INF
		var haut := -INF
		for i in range(1, pts.size()):
			var a := _lire(pts[i - 1].x, pts[i - 1].y)
			var b := _lire(pts[i].x, pts[i].y)
			pire = maxf(pire, absf(b - a) / pts[i].distance_to(pts[i - 1]))
			bas = minf(bas, b)
			haut = maxf(haut, b)
		print("piste %s : de %.1f à %.1f m, pente la plus forte %.2f" % [nom, bas, haut, pire])
	for p: Vector2 in [Vector2(200, 4), Vector2(183, 0), Vector2(0, 0), Vector2(620, 40), Vector2(-350, 330), Vector2(-1000, 1550), Vector2(1180, 1280), Vector2(-1900, 0), Vector2(0, 1900), Vector2(1900, 1900), Vector2(0, -1900)]:
		print("  ", p, " : ", _lire(p.x, p.y))
