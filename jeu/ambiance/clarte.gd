class_name Clarte
## La carte de lumière de la ville au fil du jour, calculée d'avance et fondue entre deux heures.
## Sert aussi à deviner ce que voit l'œil : `en(p)` rend la part du ciel et le soleil renvoyé en un point.

const ORIGINE := Vector3(-177.5, 11.95, -157.5)
const PAS := Vector3(1.25, 1.4, 1.25)
const LEVER := 6.0
const COUCHER := 18.0

var part := 0.0

var _planches: Planches
var _heures: PackedFloat32Array
var _tranches := 0
var _volumes: Dictionary[int, ImageTexture3D] = {}
var _a := -1
var _b := -1


func _init() -> void:
	_planches = Ambiance.planches("clarte")
	_heures = PackedFloat32Array(_planches.infos["heures"])
	_tranches = _planches.infos["nz"]
	RenderingServer.global_shader_parameter_set(&"am_volume_feux", Ambiance.planches("feux").volume())
	# Tous prêts d'avance : en charger un pendant la marche ferait un à-coup.
	for k in _heures.size():
		_volumes[k] = _planches.volume(k * _tranches, _tranches)


## La nuit, le premier volume sert seul : le soleil n'y entre pas.
func suivre(heure: float) -> void:
	var n := _heures.size()
	var a := 0
	var b := 0
	part = 0.0
	if heure > LEVER and heure < COUCHER:
		a = n - 1
		while a > 0 and _heures[a] > heure:
			a -= 1
		b = (a + 1) % n
		var fin := COUCHER if b == 0 else _heures[b]
		part = clampf((heure - _heures[a]) / (fin - _heures[a]), 0.0, 1.0)
	if a != _a:
		_a = a
		RenderingServer.global_shader_parameter_set(&"am_volume_a", _volumes[a])
	if b != _b:
		_b = b
		RenderingServer.global_shader_parameter_set(&"am_volume_b", _volumes[b])
	RenderingServer.global_shader_parameter_set(&"am_heure", part)


## x : part du ciel visible ; y : soleil renvoyé ; z : soleil tamisé. (1, 0, 0) hors de la ville.
func en(p: Vector3) -> Vector3:
	# Même filtrage trilinéaire que textureLod() dans am_eclairer, y compris au pied
	# d'un mur. En dessous de la grille, le nuanceur lit la tranche basse, pas le plein ciel.
	var q := (p - ORIGINE) / PAS
	var i := _planches.images[0]
	if q.x <= 0.0 or q.z <= 0.0 or q.x >= i.get_width() or q.y >= i.get_height() or q.z >= _tranches:
		return Vector3(1.0, 0.0, 0.0)
	q = (q - Vector3.ONE * 0.5).maxf(0.0)
	var bas := Vector3i(q)
	var haut := (bas + Vector3i.ONE).min(Vector3i(i.get_width(), i.get_height(), _tranches) - Vector3i.ONE)
	var f := q - Vector3(bas)
	var c := _lire(_a, bas, haut, f)
	if part > 0.0:
		c = c.lerp(_lire(_b, bas, haut, f), part)
	return Vector3(c.r * c.r, c.g * c.g, c.b * c.b)


func _lire(k: int, a: Vector3i, b: Vector3i, f: Vector3) -> Color:
	var i := k * _tranches
	return _plan(_planches.images[i + a.z], a, b, f).lerp(_plan(_planches.images[i + b.z], a, b, f), f.z)


func _plan(i: Image, a: Vector3i, b: Vector3i, f: Vector3) -> Color:
	var u := i.get_pixel(a.x, a.y).lerp(i.get_pixel(b.x, a.y), f.x)
	var v := i.get_pixel(a.x, b.y).lerp(i.get_pixel(b.x, b.y), f.x)
	return u.lerp(v, f.y)
