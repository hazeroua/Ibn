extends RefCounted
## Yeux, paupières et harnachement barbe : tapis, selle à haut troussequin, étriers larges, collier, bride et rênes.

const Chair := preload("res://cheval/outils/chair.gd")
const Morceaux := preload("res://cheval/outils/morceaux.gd")
const PARTOUT := Vector3(0.0, 1.1, INF)

var b: Morceaux
var cuir := _teinte("6a3d24")
var cuir_sombre := _teinte("4a2a1b")
var garance := _teinte("932e27")
var safran := _teinte("d39847")
var indigo := _teinte("27335b")
var ecru := _teinte("d9c7a3")
var fer := _teinte("6b5f54")
var laiton := _teinte("a97f3c")


static func _teinte(h: String, k := 1.0) -> Color:
	var l := Color(h).srgb_to_linear() * k
	l.a = 1.0
	return l


func _init(m: Morceaux) -> void:
	b = m


static func _uni(k: Color) -> Callable:
	return func(_i: int, _j: int) -> Color: return k


static func _sur(nom: StringName) -> Callable:
	return func(_q: Vector3) -> Dictionary: return {nom: 1.0}


func yeux() -> void:
	for s: float in [1.0, -1.0]:
		var peau := b.chair.poser(Chair.sur_tete(0.156, 0.022, s * 0.085), 0.0, 0.05)
		var o := peau + b.chair.normale(peau) * -0.0105
		b.boule(o, Vector3(0.0165, 0.0195, 0.0225), 12, 18, Color.WHITE, Morceaux.OEIL, _sur(&"tete"))
		# Paupières : un bourrelet lourd au-dessus, mobile, un plus fin dessous. Leur bord arrière rentre dans la peau.
		_paupiere(o, s, 0.36, 1.5, 0.0024, &"paupieres")
		_paupiere(o, s, -0.62, -1.5, 0.0016, &"tete")


func _paupiere(o: Vector3, s: float, q0: float, q1: float, e: float, nom: StringName) -> void:
	var point := func(i: int, j: int) -> Vector3:
		var u := -1.0 + j / 6.0
		var ferme := sqrt(1.0 - u * u * 0.92)
		var q := lerpf(q0, q1, i / 5.0) * lerpf(0.55, 1.0, ferme)
		var gonfle := e * (1.0 + 1.1 * sin(PI * minf(i / 3.0, 1.0)))
		return o + Vector3(s * (0.0168 + gonfle) * cos(q) * (0.3 + 0.7 * ferme), (0.0198 + gonfle) * sin(q) * (0.25 + 0.75 * ferme) - 0.003 * u, u * (0.0235 + gonfle))
	b.nappe(5, 12, point, _uni(_teinte("2a1f1a")), Morceaux.CUIR, _sur(nom), o)


func harnacher() -> void:
	_tapis()
	_selle()
	for s: float in [1.0, -1.0]:
		_quartier(s)
		_etrier(s)
		_brides(s)
	_sangle_et_collier()
	_tetieres()


## Tapis de laine : galon safran, filet écru, champ garance, bande indigo. Il se pose sur le dos et le suit.
func _tapis() -> void:
	const Z: Array[float] = [-0.41, -0.385, -0.345, -0.31, -0.29, -0.18, -0.05, 0.08, 0.14, 0.16, 0.2, 0.235, 0.26]
	const U: Array[float] = [0.0, 0.035, 0.09, 0.14, 0.17, 0.27, 0.38, 0.5, 0.62, 0.73, 0.83, 0.86, 0.91, 0.965, 1.0]
	var point := func(i: int, j: int) -> Vector3:
		var u := U[j] * 2.0 - 1.0
		return b.sur_corps(Z[i], 1.75 * u, 0.016 + 0.008 * u ** 4)
	var teinte := func(i: int, j: int) -> Color:
		var k := mini(mini(j, 14 - j), mini(i, 12 - i))
		return [safran, ecru, garance, indigo][k] if k < 4 else garance
	b.nappe(12, 14, point, teinte, Morceaux.LAINE, b.peser, PARTOUT)
	# L'épaisseur du bord : une lisière qui rentre vers le poil.
	for bord: int in [0, 12]:
		var lisiere := func(i: int, j: int) -> Vector3:
			var u := U[j] * 2.0 - 1.0
			return b.sur_corps(Z[bord], 1.75 * u, (0.016 + 0.008 * u ** 4) * (1 - i))
		b.nappe(1, 14, lisiere, _uni(safran), Morceaux.LAINE, b.peser, Vector3(0, 1.1, -0.07))
	for s: float in [1.0, -1.0]:
		for i in 10:
			var z := -0.4 + i * 0.072
			var q := b.sur_corps(z, 1.75 * s, 0.02)
			b.cordon(_degager([q + Vector3(0, 0.006, 0), q + Vector3(s * 0.004, -0.03, 0), q + Vector3(s * 0.006, -0.066, 0)], 0.012),
				PackedFloat32Array([0.005, 0.0125, 0.009]), 5, safran if i % 2 else garance, Morceaux.LAINE, b.peser)


## Siège creux, pommeau dressé devant, troussequin haut qui tient les reins.
func _selle() -> void:
	var largeur := _courbe([[-0.335, 0.115], [-0.27, 0.158], [-0.2, 0.178], [-0.1, 0.176], [0.02, 0.16], [0.1, 0.13], [0.15, 0.096], [0.178, 0.072], [0.195, 0.054]])
	var hauteur := _courbe([[-0.335, 1.625], [-0.31, 1.6], [-0.27, 1.55], [-0.2, 1.492], [-0.1, 1.466], [0.02, 1.464], [0.1, 1.492], [0.15, 1.582], [0.178, 1.628], [0.195, 1.64]])
	const N := 16
	const M := 12
	var dessus := func(i: int, j: int) -> Vector3:
		var z := -0.335 + 0.53 * i / N
		var u := -1.0 + 2.0 * j / M
		return Vector3(u * largeur.call(z), hauteur.call(z) - absf(u) ** 2.2 * 0.105, z + 0.075 * u * u * smoothstep(-0.2, -0.32, z) - 0.03 * u * u * smoothstep(0.13, 0.18, z))
	var dessous := func(i: int, j: int) -> Vector3:
		var q: Vector3 = dessus.call(i, j)
		var sol := b.sur_corps(q.z, asin(clampf(q.x / 0.32, -1.0, 1.0)), 0.014)
		return Vector3(q.x * 0.99, minf(sol.y, q.y - 0.018), q.z)
	var teinte := func(i: int, j: int) -> Color:
		if i == 0 or i == N or j == 0 or j == M:
			return laiton
		var use := exp(-pow((i - 8.5) / 3.0, 2.0)) * exp(-pow((j - 6.0) / 3.5, 2.0))
		return cuir.lerp(_teinte("a06a3e"), 0.6 * use)
	b.nappe(N, M, dessus, teinte, Morceaux.CUIR, _sur(&"tronc"), Vector3(0, 1.2, -0.07))
	# Flancs de la selle, du bord du siège jusqu'au tapis, tout autour.
	var tour: Array[Vector2i] = []
	for i in N + 1:
		tour.append(Vector2i(i, 0))
	for j in range(1, M + 1):
		tour.append(Vector2i(N, j))
	for i in range(N - 1, -1, -1):
		tour.append(Vector2i(i, M))
	for j in range(M - 1, -1, -1):
		tour.append(Vector2i(0, j))
	var flanc := func(i: int, j: int) -> Vector3:
		var k := tour[j]
		return (dessus.call(k.x, k.y) as Vector3).lerp(dessous.call(k.x, k.y), i / 2.0)
	b.nappe(2, tour.size() - 1, flanc, _uni(cuir_sombre), Morceaux.CUIR, _sur(&"tronc"), Vector3(0, 1.45, -0.07))
	for i: int in [0, N]:
		var bord := PackedVector3Array()
		var r := PackedFloat32Array()
		for j in range(0, M + 1, 2):
			bord.append(dessus.call(i, j))
			r.append(0.0095)
		b.cordon(bord, r, 6, cuir_sombre, Morceaux.CUIR, _sur(&"tronc"))


static func _courbe(points: Array) -> Callable:
	return func(x: float) -> float:
		for i in range(1, points.size()):
			if x <= points[i][0] or i == points.size() - 1:
				var u := clampf((x - points[i - 1][0]) / (points[i][0] - points[i - 1][0]), 0.0, 1.0)
				var avant: float = points[maxi(i - 2, 0)][1]
				var apres: float = points[mini(i + 1, points.size() - 1)][1]
				return cubic_interpolate(points[i - 1][1], points[i][1], avant, apres, u)
		return points[0][1]


func _quartier(s: float) -> void:
	var point := func(i: int, j: int) -> Vector3:
		var u := i / 6.0
		var v := j / 5.0
		return b.sur_corps(-0.13 + 0.3 * v + (0.5 - v) * 0.1 * u, s * (0.56 + 1.12 * u - 0.12 * (2.0 * v - 1.0) ** 2 * u), 0.03)
	var teinte := func(i: int, j: int) -> Color: return cuir_sombre if i == 6 or j == 0 or j == 5 else cuir
	b.nappe(6, 5, point, teinte, Morceaux.CUIR, _sur(&"tronc"), PARTOUT)
	# L'étrivière part de la selle, passe sur le quartier et tombe jusqu'à l'étrier.
	var haut := b.sur_corps(0.01, s * 0.95, 0.036)
	var milieu := b.sur_corps(0.03, s * 1.4, 0.04)
	b.cordon(PackedVector3Array([haut, milieu, Vector3(s * 0.318, 1.05, 0.05), Vector3(s * 0.32, 0.925, 0.085)]),
		PackedFloat32Array([0.014, 0.014, 0.013, 0.012]), 6, cuir_sombre, Morceaux.CUIR, _sur(&"tronc"), Vector3.RIGHT, 0.3)


## Étrier barbe : une feuille de fer pliée en U, large semelle et joues découpées.
func _etrier(s: float) -> void:
	var point := func(i: int, j: int) -> Vector3:
		var a := -1.0 + i / 6.0
		var v := -1.0 + j
		var h := maxf(0.0, absf(a) - 0.45) / 0.55
		var large := 0.052 * minf(1.0, absf(a) / 0.5) ** 0.7 * (1.0 - 0.3 * h)
		return Vector3(s * 0.32 + signf(a) * large, 0.815 + 0.115 * h ** 1.15, 0.09 + v * 0.085 * (1.0 - 0.65 * h ** 1.5))
	b.nappe(12, 2, point, _uni(fer), Morceaux.METAL, _sur(&"tronc"), Vector3(s * 0.32, 0.88, 0.09), true)
	b.cordon(PackedVector3Array([Vector3(s * 0.32 - 0.038, 0.928, 0.09), Vector3(s * 0.32 + 0.038, 0.928, 0.09)]),
		PackedFloat32Array([0.006, 0.006]), 6, fer, Morceaux.METAL, _sur(&"tronc"))


func _sangle_et_collier() -> void:
	var sangle := func(i: int, j: int) -> Vector3:
		return b.sur_corps(0.05 + 0.02 * i, 1.55 + (TAU - 3.1) * j / 18.0, 0.003 if i == 0 or i == 4 else 0.011)
	b.nappe(4, 18, sangle, _uni(cuir_sombre), Morceaux.CUIR, b.peser, PARTOUT)
	var coller := func(q: Vector3) -> Dictionary:
		# La sangle ne doit pas suivre le muscle voisin quand l'épaule roule.
		return b.peser(b.chair.poser(q, 0.0, 0.04))
	var ligne := func(a: float) -> Vector3:
		return Vector3(sin(a) * 0.235, 1.2 - 0.13 * cos(a), 0.25 + 0.44 * maxf(0.0, cos(a)) ** 0.8)
	var collier := func(i: int, j: int) -> Vector3:
		var q: Vector3 = ligne.call(-1.5 + 3.0 * i / 20.0)
		q.y += (j - 1.5) * 0.013
		return b.chair.poser(q, 0.014 if j == 0 or j == 3 else 0.022, 0.3)
	b.nappe(20, 3, collier, _uni(garance), Morceaux.LAINE, coller, Vector3(0, 1.1, 0.25))
	for k in range(-3, 4):
		var q := b.chair.poser(ligne.call(k * 0.36), 0.022, 0.3)
		_gland(q, 0.085, 0.02, safran if k % 2 else garance, _attache(coller.call(q)))


static func _attache(poids: Dictionary) -> Callable:
	return func(_q: Vector3) -> Dictionary: return poids


func _gland(q: Vector3, l: float, r: float, teinte: Color, pesee: Callable) -> void:
	b.cordon(_degager([q, q + Vector3(0, -l * 0.28, 0), q + Vector3(0, -l * 0.65, 0.002), q + Vector3(0, -l, 0.003)], r),
		PackedFloat32Array([r * 0.35, r * 0.65, r, r * 0.8]), 7, teinte, Morceaux.LAINE, pesee)


## Têtière derrière les oreilles, frontal, muserolle.
func _tetieres() -> void:
	for bande: Array in [[0.115, 1.75, 0.022, garance, Morceaux.LAINE], [0.36, PI, 0.026, cuir, Morceaux.CUIR]]:
		var tour: bool = bande[1] == PI
		var point := func(i: int, j: int) -> Vector3:
			var a: float = -bande[1] + 2.0 * bande[1] * j / 24.0
			return b.sur_tete(bande[0] + (i / 3.0 - 0.5) * bande[2], a, 0.0015 if i == 0 or i == 3 else 0.006)
		b.nappe(3, 24, point, _uni(bande[3]), bande[4], _sur(&"tete") if not tour else b.peser, Chair.sur_tete(bande[0], -0.01))


func _brides(s: float) -> void:
	var montant := PackedVector3Array()
	var r := PackedFloat32Array()
	for l: float in [0.115, 0.16, 0.21, 0.26, 0.31, 0.36, 0.42]:
		montant.append(b.sur_tete(l, s * (1.75 + 0.20 * exp(-pow((l - 0.16) / 0.065, 2.0))), 0.006))
		r.append(0.0095)
	b.cordon(montant, r, 6, cuir, Morceaux.CUIR, _sur(&"tete"), Vector3.RIGHT, 0.4)
	_gland(b.sur_tete(0.12, s * 1.72, 0.012), 0.1, 0.016, garance, _sur(&"tete"))
	var mors := b.sur_tete(0.425, s * 1.9, 0.008)
	b.boule(mors, Vector3(0.005, 0.02, 0.02), 6, 12, laiton, Morceaux.METAL, _sur(&"tete"))
	# Rêne : du mors au pommeau, au large de l'encolure ; elle suit la tête d'un bout et la selle de l'autre.
	var points := PackedVector3Array([mors])
	for q: Vector3 in [Vector3(0.09, 1.44, 0.98), Vector3(0.13, 1.44, 0.8), Vector3(0.15, 1.46, 0.6), Vector3(0.12, 1.53, 0.4)]:
		points.append(b.chair.poser(Vector3(q.x * s, q.y, q.z), maxf(0.014, b.chair.champ(Vector3(q.x * s, q.y, q.z), true)), 0.2, true))
	points.append(Vector3(s * 0.03, 1.655, 0.19))
	var courbe := Curve3D.new()
	for i in points.size():
		var pente := (points[mini(i + 1, 5)] - points[maxi(i - 1, 0)]) / 6.0
		courbe.add_point(points[i], -pente, pente)
	var fin := PackedVector3Array()
	var rayon := PackedFloat32Array()
	for i in 21:
		fin.append(courbe.samplef(i / 4.0))
		rayon.append(0.0068)
	var pesee := func(q: Vector3) -> Dictionary:
		var u := clampf((mors.z - q.z) / (mors.z - 0.19), 0.0, 1.0)
		return {&"tete": (1.0 - u) ** 2, &"cou2": 2.0 * u * (1.0 - u) * 0.5, &"cou1": 2.0 * u * (1.0 - u) * 0.5, &"renes": u * u}
	b.cordon(fin, rayon, 6, cuir_sombre, Morceaux.CUIR, pesee, Vector3.RIGHT, 0.5)


## Écarte de la peau ce qui pend dessus.
func _degager(points: Array, e: float) -> PackedVector3Array:
	var r := PackedVector3Array()
	for q: Vector3 in points:
		var d := b.chair.champ(q)
		r.append(q if d > e else b.chair.poser(q, e, 0.06))
	return r
