extends RefCounted
## Le volume d'un cheval barbe : une seule chair fondue, négative dedans, positive dehors (mètres).
## Repère de fabrication : +Z vers l'avant, x positif seulement (la bête est symétrique). La peau est tournée vers -Z à la fin.
## Proportions reprises de nos mesures : 1,50 m au garrot, dos court, encolure rouée, tête fine.

const NUQUE := Vector2(1.795, 0.905)
## Un anneau : y, z, x, demi-largeur, demi-hauteur du côté du dos (ou de l'avant), de l'autre côté.
const TRONC := [
	[1.2, -0.755, 0, 0.075, 0.07, 0.09], [1.175, -0.7, 0, 0.15, 0.14, 0.2], [1.15, -0.58, 0, 0.202, 0.25, 0.2],
	[1.14, -0.42, 0, 0.222, 0.306, 0.225], [1.135, -0.28, 0, 0.222, 0.302, 0.232], [1.11, -0.12, 0, 0.244, 0.315, 0.262],
	[1.1, 0.05, 0, 0.252, 0.318, 0.298], [1.1, 0.2, 0, 0.236, 0.383, 0.325], [1.11, 0.33, 0, 0.213, 0.4, 0.307],
	[1.12, 0.45, 0, 0.188, 0.36, 0.26], [1.12, 0.56, 0, 0.145, 0.24, 0.215], [1.11, 0.625, 0, 0.095, 0.14, 0.15]]
const ENCOLURE := [
	[1.17, 0.36, 0, 0.17, 0.27, 0.28], [1.29, 0.5, 0, 0.142, 0.238, 0.245], [1.42, 0.62, 0, 0.122, 0.225, 0.212],
	[1.55, 0.725, 0, 0.103, 0.207, 0.173], [1.665, 0.81, 0, 0.086, 0.167, 0.132], [1.745, 0.866, 0, 0.06, 0.086, 0.085],
	[1.79, 0.9, 0, 0.05, 0.05, 0.055]]
## Longueur depuis la nuque, demi-largeur, côté chanfrein, côté ganache.
const TETE := [
	[-0.012, 0.042, 0.028, 0.045], [0.04, 0.068, 0.05, 0.085], [0.1, 0.08, 0.062, 0.12], [0.165, 0.083, 0.067, 0.138],
	[0.22, 0.076, 0.067, 0.132], [0.28, 0.061, 0.066, 0.102], [0.34, 0.051, 0.064, 0.074], [0.41, 0.048, 0.061, 0.062],
	[0.465, 0.052, 0.055, 0.057], [0.51, 0.049, 0.046, 0.051], [0.535, 0.034, 0.029, 0.033]]
const ANTERIEUR := [
	[1.16, 0.42, 0.108, 0.085, 0.13, 0.13], [1.03, 0.42, 0.122, 0.09, 0.125, 0.135], [0.92, 0.405, 0.134, 0.08, 0.097, 0.118],
	[0.82, 0.402, 0.142, 0.067, 0.08, 0.088], [0.7, 0.408, 0.145, 0.051, 0.059, 0.06], [0.585, 0.415, 0.145, 0.039, 0.043, 0.04],
	[0.535, 0.42, 0.145, 0.043, 0.047, 0.041], [0.485, 0.422, 0.145, 0.0445, 0.047, 0.043], [0.445, 0.418, 0.145, 0.036, 0.037, 0.04],
	[0.4, 0.414, 0.145, 0.028, 0.0255, 0.0375], [0.3, 0.412, 0.145, 0.025, 0.0235, 0.0365], [0.225, 0.41, 0.145, 0.0265, 0.0255, 0.04],
	[0.18, 0.411, 0.145, 0.0335, 0.032, 0.046], [0.15, 0.424, 0.145, 0.031, 0.03, 0.037], [0.112, 0.449, 0.145, 0.028, 0.0285, 0.028],
	[0.078, 0.466, 0.145, 0.037, 0.038, 0.034]]
const POSTERIEUR := [
	[1.22, -0.5, 0.108, 0.1, 0.17, 0.17], [1.08, -0.49, 0.122, 0.115, 0.185, 0.22], [0.96, -0.455, 0.134, 0.108, 0.155, 0.232],
	[0.86, -0.43, 0.14, 0.09, 0.112, 0.18], [0.77, -0.475, 0.142, 0.067, 0.076, 0.106], [0.69, -0.545, 0.142, 0.049, 0.053, 0.057],
	[0.62, -0.61, 0.142, 0.04, 0.042, 0.043], [0.565, -0.655, 0.142, 0.041, 0.046, 0.047], [0.51, -0.662, 0.141, 0.0365, 0.04, 0.043],
	[0.45, -0.655, 0.14, 0.0305, 0.0305, 0.038], [0.34, -0.641, 0.14, 0.027, 0.0265, 0.038], [0.24, -0.627, 0.14, 0.0285, 0.0275, 0.041],
	[0.185, -0.62, 0.14, 0.035, 0.034, 0.047], [0.15, -0.605, 0.14, 0.032, 0.031, 0.038], [0.112, -0.579, 0.14, 0.029, 0.0295, 0.029],
	[0.078, -0.562, 0.14, 0.038, 0.039, 0.035]]
## Sabot : couronne, puis paroi évasée ; la sole est coupée à plat à y = 0.
const SABOT := [
	[0.09, -0.004, 0, 0.036, 0.037, 0.034], [0.077, 0.0, 0, 0.0425, 0.044, 0.039], [0.04, 0.008, 0, 0.048, 0.054, 0.043],
	[-0.02, 0.016, 0, 0.056, 0.066, 0.049]]
const OREILLE := [
	[1.771, 0.901, 0.039, 0.02, 0.017, 0.017], [1.807, 0.905, 0.044, 0.0225, 0.0174, 0.0174], [1.8435, 0.9, 0.051, 0.028, 0.0168, 0.0168],
	[1.88, 0.9, 0.055, 0.0258, 0.0134, 0.0134], [1.916, 0.909, 0.052, 0.0155, 0.009, 0.009], [1.939, 0.917, 0.047, 0.008, 0.0065, 0.0065]]

## Muscles, os et creux : centre x, y, z ; rayons x, long, court ; grand axe (degrés, 0 = haut, 90 = avant) ; relief.
const MUSCLES := [
	[0.19, 1.24, 0.4, 0.12, 0.2, 0.075, 143, 0.02], [0.21, 1.2, 0.215, 0.12, 0.17, 0.045, 160, -0.014],
	[0.16, 1.31, 0.475, 0.1, 0.17, 0.04, 143, -0.016], [0.2, 1.05, 0.29, 0.1, 0.105, 0.097, 40, 0.021],
	[0.21, 1.09, 0.41, 0.08, 0.11, 0.022, 155, -0.01], [0.14, 1.08, 0.6, 0.07, 0.07, 0.06, 0, 0.016],
	[0.075, 1.0, 0.6, 0.05, 0.09, 0.07, 0, 0.02], [0, 1.03, 0.64, 0.02, 0.13, 0.09, 0, -0.024],
	[0.1, 1.43, 0.27, 0.05, 0.045, 0.14, 0, -0.02], [0.075, 1.45, -0.2, 0.045, 0.05, 0.16, 0, 0.009],
	[0, 1.45, -0.2, 0.016, 0.06, 0.24, 0, -0.008], [0.12, 0.8, 0.19, 0.16, 0.1, 0.055, 0, -0.014],
	[0.2, 1.335, -0.3, 0.06, 0.061, 0.069, 0, 0.017], [0.23, 1.2, -0.235, 0.09, 0.13, 0.065, 12, -0.03],
	[0.15, 1.35, -0.5, 0.09, 0.1, 0.13, 0, 0.012], [0.2, 0.92, -0.315, 0.09, 0.07, 0.05, 0, 0.018],
	[0.21, 1.04, -0.6, 0.09, 0.19, 0.035, 8, -0.009], [0.22, 1.12, -0.46, 0.08, 0.17, 0.09, 25, 0.012],
	[0.1, 1.08, -0.7, 0.07, 0.14, 0.06, 5, 0.018], [0, 1.07, -0.76, 0.028, 0.2, 0.12, 0, -0.05],
	[0.18, 0.78, -0.47, 0.05, 0.09, 0.045, 38, 0.011], [0.14, 0.705, -0.615, 0.03, 0.05, 0.02, 45, 0.01],
	[0.172, 0.68, -0.575, 0.02, 0.06, 0.012, 45, -0.009], [0.112, 0.68, -0.575, 0.02, 0.06, 0.012, 45, -0.009],
	[0.14, 0.612, -0.702, 0.018, 0.034, 0.02, 25, 0.022], [0.172, 0.555, -0.655, 0.02, 0.03, 0.022, 0, 0.004],
	[0.17, 0.585, -0.685, 0.016, 0.03, 0.01, 20, -0.006],
	[0.18, 0.82, 0.44, 0.04, 0.1, 0.03, 0, 0.009], [0.2, 0.78, 0.4, 0.04, 0.13, 0.013, 0, -0.007],
	[0.19, 0.8, 0.345, 0.05, 0.09, 0.03, 0, 0.006], [0.145, 0.5, 0.478, 0.03, 0.03, 0.014, 0, -0.004],
	[0.145, 0.52, 0.373, 0.016, 0.022, 0.016, 0, 0.011], [0.182, 0.5, 0.432, 0.014, 0.022, 0.018, 0, 0.0045], [0.108, 0.5, 0.432, 0.014, 0.022, 0.018, 0, 0.0045],
	[0.17, 0.32, 0.393, 0.013, 0.1, 0.0075, 0, -0.0085],
	[0.12, 0.32, 0.393, 0.013, 0.1, 0.0075, 0, -0.0085], [0.167, 0.355, -0.661, 0.013, 0.11, 0.0075, -7, -0.0085],
	[0.113, 0.355, -0.661, 0.013, 0.11, 0.0075, -7, -0.0085], [0.145, 0.168, 0.368, 0.018, 0.018, 0.014, 0, 0.006],
	[0.14, 0.172, -0.664, 0.018, 0.018, 0.014, 0, 0.006], [0.11, 1.37, 0.71, 0.06, 0.26, 0.022, 38, -0.016],
	[0.1, 1.49, 0.64, 0.05, 0.17, 0.06, 38, 0.012], [0.08, 1.33, 0.78, 0.05, 0.2, 0.03, 38, 0.007]]
## Reliefs de la tête : longueur, hauteur, x ; rayons ; relief ; inclinaison ajoutée.
const FACE := [
	[0.175, -0.075, 0.082, 0.03, 0.06, 0.055, 0.009, 0], [0.265, -0.004, 0.068, 0.025, 0.075, 0.011, 0.0075, 0],
	[0.3, -0.04, 0.06, 0.03, 0.05, 0.022, -0.011, 0], [0.262, -0.075, 0.06, 0.03, 0.02, 0.05, -0.006, 0],
	[0.132, 0.047, 0.078, 0.018, 0.032, 0.012, 0.013, 0], [0.083, 0.044, 0.074, 0.018, 0.018, 0.014, -0.012, 0],
	[0.158, 0.02, 0.088, 0.014, 0.026, 0.018, -0.007, 0], [0.17, -0.012, 0.082, 0.02, 0.03, 0.01, 0.005, 0],
	[0.3, 0.068, 0, 0.03, 0.09, 0.03, 0.007, 0], [0.35, 0.04, 0.046, 0.014, 0.07, 0.014, -0.006, 0],
	[0.482, 0.024, 0.044, 0.014, 0.026, 0.02, 0.011, 0], [0.497, 0.018, 0.053, 0.012, 0.013, 0.008, -0.017, 25],
	[0.44, -0.028, 0.046, 0.02, 0.04, 0.006, -0.006, 0], [0.515, 0.03, 0, 0.012, 0.03, 0.03, -0.004, 0]]
const PAS := 15

var _tronc := _troncons(TRONC, 2)
var _cou := _troncons(ENCOLURE, 3)
var _tete := _troncons(_anneaux_tete(), 2)
var _ant := _troncons(ANTERIEUR, 2)
var _post := _troncons(POSTERIEUR, 2)
var _sabot_ant := _troncons(_decaler(SABOT, 0.468, 0.145), 1)
var _sabot_post := _troncons(_decaler(SABOT, -0.56, 0.14), 1)
var _oreille := _troncons(OREILLE, 2)
var _muscles := _preparer_muscles()


static func sur_tete(l: float, v: float, x := 0.0) -> Vector3:
	return Vector3(x, NUQUE.x - 0.8 * l + 0.6 * v, NUQUE.y + 0.6 * l + 0.8 * v)


static func long_tete(y: float, z: float) -> float:
	return (y - NUQUE.x) * -0.8 + (z - NUQUE.y) * 0.6


static func haut_tete(y: float, z: float) -> float:
	return (y - NUQUE.x) * 0.6 + (z - NUQUE.y) * 0.8


static func long_cou(y: float, z: float) -> float:
	return (y - 1.17) * 0.78 + (z - 0.36) * 0.62


## Le volume entier. torse : sans les membres (tapis et sangle ne descendent pas dans les cuisses).
func champ(p: Vector3, torse := false) -> float:
	var x := absf(p.x)
	var y := p.y
	var z := p.z
	var d := 9.0
	if y > 0.55:
		d = _distance(_tronc, x, y, z)
	if z > 0.1 and y > 0.8:
		d = _fondre(d, _distance(_cou, x, y, z), 0.1)
	if z > 0.7 and y > 1.15:
		d = _fondre(d, _distance(_tete, x, y, z), 0.045)
	if y > 1.7 and z > 0.8:
		d = _fondre(d, _distance(_oreille, x, y, z), 0.012)
		var c := Vector3((x - 0.054) / 0.016, (y - 1.862) / 0.048, (z - 0.919) / 0.016)
		var k := c.length()
		d = maxf(d, -(k - 1.0) * 0.016)
	if not torse and y < 1.45:
		var avant := z > -0.1
		d = _fondre(d, _distance(_ant if avant else _post, x, y, z), 0.07 if avant else 0.08)
		if y < 0.2:
			d = _fondre(d, _distance(_sabot_ant if avant else _sabot_post, x, y, z), 0.008)
			d = maxf(d, -y)
	return d - muscle(x, y, z)


func normale(p: Vector3, torse := false) -> Vector3:
	const E := 0.002
	var a := champ(p + Vector3(E, -E, -E), torse)
	var b := champ(p + Vector3(-E, -E, E), torse)
	var c := champ(p + Vector3(-E, E, -E), torse)
	var d := champ(p + Vector3(E, E, E), torse)
	return Vector3(a - b - c + d, -a - b + c + d, -a + b - c + d).normalized()


## Amène un point à la distance e de la peau, sans le déplacer de plus de `large`.
func poser(p: Vector3, e := 0.0, large := 0.07, torse := false) -> Vector3:
	var reste := large
	for i in 4:
		var d := clampf(e - champ(p, torse), -reste, reste)
		if absf(d) < 0.0003:
			break
		p += normale(p, torse) * d
		reste -= absf(d)
	return p


## Ombre propre du creux, de 0 (bouché) à 1 (dégagé) : combien la chair revient au-dessus du point.
func degagement(p: Vector3, n: Vector3) -> float:
	var ferme := 0.0
	for r: float in [0.02, 0.05, 0.1, 0.18]:
		ferme += maxf(0.0, r - champ(p + n * r)) / r
	return clampf(1.0 - ferme * 0.32, 0.25, 1.0)


func muscle(x: float, y: float, z: float) -> float:
	x = absf(x)
	var s := 0.0
	var m := _muscles
	for i in range(0, m.size(), 10):
		var dy := y - m[i + 1]
		var dz := z - m[i + 2]
		var large := m[i + 9]
		if dy > large or dy < -large or dz > large or dz < -large:
			continue
		var a := (x - m[i]) * m[i + 3]
		var b := (dy * m[i + 6] + dz * m[i + 7]) * m[i + 4]
		var c := (dz * m[i + 6] - dy * m[i + 7]) * m[i + 5]
		var d := a * a + b * b + c * c
		if d < 7.0:
			s += m[i + 8] * exp(-d)
	return s


func distance_membre(x: float, y: float, z: float) -> float:
	return _distance(_ant if z > -0.1 else _post, x, y, z)


func distance_tete(x: float, y: float, z: float) -> float:
	return _distance(_tete, x, y, z)


## Distance à une chaîne d'anneaux. Le côté du dos et celui du ventre ont chacun leur hauteur.
func _distance(s: PackedFloat32Array, x: float, y: float, z: float) -> float:
	var m := 9.0
	for i in range(0, s.size(), PAS):
		if y < s[i + 13] - m or y > s[i + 14] + m:
			continue
		var dy := y - s[i]
		var dz := z - s[i + 1]
		var w := dy * s[i + 2] + dz * s[i + 3]
		var t := clampf(w / s[i + 4], 0.0, 1.0)
		var e := w - t * s[i + 4]
		var a := x - lerpf(s[i + 5], s[i + 6], t)
		var v := dy * s[i + 3] - dz * s[i + 2]
		var rx := lerpf(s[i + 7], s[i + 8], t)
		var rv := lerpf(s[i + 9], s[i + 10], t) if v > 0.0 else lerpf(s[i + 11], s[i + 12], t)
		var re := minf(rx, rv)
		var a1 := a / rx
		var v1 := v / rv
		var e1 := e / re
		var k1 := sqrt(a1 * a1 + v1 * v1 + e1 * e1)
		a1 /= rx
		v1 /= rv
		e1 /= re
		var k2 := sqrt(a1 * a1 + v1 * v1 + e1 * e1)
		m = minf(m, k1 * (k1 - 1.0) / k2 if k2 > 1e-6 else -re)
	return m


func _fondre(a: float, b: float, k: float) -> float:
	var h := maxf(k - absf(a - b), 0.0) / k
	return minf(a, b) - h * h * k * 0.25


## Découpe une chaîne d'anneaux, adoucie, en tronçons courts.
func _troncons(anneaux: Array, sub: int) -> PackedFloat32Array:
	var s := PackedFloat32Array()
	var p := lire(anneaux, 0.0)
	for i in range(1, (anneaux.size() - 1) * sub + 1):
		var q := lire(anneaux, float(i) / sub)
		var dy := q[0] - p[0]
		var dz := q[1] - p[1]
		var l := sqrt(dy * dy + dz * dz)
		var m := maxf(maxf(p[4], p[5]), maxf(q[4], q[5]))
		s.append_array(PackedFloat32Array([p[0], p[1], dy / l, dz / l, l, p[2], q[2], p[3], q[3], p[4], q[4], p[5], q[5],
			minf(p[0], q[0]) - m, maxf(p[0], q[0]) + m]))
		p = q
	return s


static func lire(anneaux: Array, u: float) -> PackedFloat32Array:
	var n := anneaux.size() - 1
	var i := clampi(int(floorf(u)), 0, n - 1)
	var r := PackedFloat32Array()
	for k in 6:
		r.append(cubic_interpolate(anneaux[i][k], anneaux[i + 1][k], anneaux[maxi(0, i - 1)][k], anneaux[mini(n, i + 2)][k], u - i))
	return r


func _anneaux_tete() -> Array:
	var r := []
	for a: Array in TETE:
		var p := sur_tete(a[0], 0.0)
		r.append([p.y, p.z, 0.0, a[1], a[2], a[3]])
	return r


func _decaler(anneaux: Array, z: float, x: float) -> Array:
	var r := []
	for a: Array in anneaux:
		r.append([a[0], a[1] + z, x, a[3], a[4], a[5]])
	return r


func _preparer_muscles() -> PackedFloat32Array:
	var liste := MUSCLES.duplicate()
	for f: Array in FACE:
		var c := sur_tete(f[0], f[1], f[2])
		liste.append([c.x, c.y, c.z, f[3], f[4], f[5], 143.13 + f[7], f[6]])
	var r := PackedFloat32Array()
	for m: Array in liste:
		var t := deg_to_rad(m[6])
		r.append_array(PackedFloat32Array([m[0], m[1], m[2], 1.0 / m[3], 1.0 / m[4], 1.0 / m[5], cos(t), sin(t), m[7], 2.7 * maxf(m[4], m[5])]))
	return r
