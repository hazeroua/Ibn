class_name CameraSuivi
extends Camera3D
## Caméra à l'épaule. Bouge à chaque image affichée, sur la position lissée du héros : ni saccade, ni retard de la souris.

const RAYON := 0.22

var lacet := 0.0
var tangage := -0.12
var en_selle := false

var _recul := 3.4
var _voulu := 3.4
var _pivot := Vector3.ZERO
var _repos := 0.0
var _sphere := SphereShape3D.new()
@onready var _sonde := ShapeCast3D.new()
var _selle := 0.0
var _pente := 0.0
var _envol := 0.0
var _retard := 0.0
var _cap := 0.0
var _epaule := 0.32
var corps_en_retrait := false
var _ombres: Dictionary[GeometryInstance3D, int] = {}
var _fondu := 0.0
const DUREE := 0.38
var _coupe := 1.0
var _avant := Vector3.ZERO
var _encolure := Vector3.ZERO
var _sens := 1.0
@onready var _pan := ColorRect.new()
var _laine := ShaderMaterial.new()

@onready var _sujet: Heros = get_parent()


func _ready() -> void:
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	process_priority = 100
	fov = 60.0
	near = 0.08
	far = 4500.0
	_sphere.radius = RAYON
	_sonde.enabled = false
	_sonde.top_level = true
	_sonde.shape = _sphere
	_sonde.max_results = 1
	_sonde.collision_mask = Monde.COUCHE_DECOR
	add_child(_sonde)
	Monde.camera = self
	var couche := CanvasLayer.new()
	add_child(couche)
	_laine.shader = preload("res://cheval/manteau.gdshader")
	_laine.set_shader_parameter(&"laine", preload("res://matieres/laine_couleur.webp"))
	_pan.material = _laine
	_pan.mouse_filter = Control.MOUSE_FILTER_IGNORE
	couche.add_child(_pan)
	_pan.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_pan.hide()


func balayer(b: CharacterBody3D, monte: bool) -> void:
	_coupe = 0.0
	# Profiter du passage opaque pour prendre l'axe du cheval. La souris reste libre.
	lacet = b.global_rotation.y
	_cap = lacet
	_retard = 0.0
	_avant = _pivot
	_encolure = b.global_transform * Vector3(0, 1.68, -0.38)
	_sens = 1.0 if monte else -1.0
	_laine.set_shader_parameter(&"sens", _sens)
	_laine.set_shader_parameter(&"temps", 0.0)
	_pan.show()


func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		_tourner((e as InputEventMouseMotion).screen_relative * 0.0022 * Reglages.souris)


func _tourner(d: Vector2) -> void:
	if d.is_zero_approx():
		return
	_repos = 0.0
	lacet = wrapf(lacet - d.x, -PI, PI)
	tangage = clampf(tangage - d.y, -1.25, 0.7)


func _process(delta: float) -> void:
	_tourner(Entrees.camera() * 2.6 * delta)
	_repos += delta
	var t := _sujet.get_global_transform_interpolated()
	var v := _sujet.velocity
	var vite := Vector2(v.x, v.z).length()
	var cap := atan2(t.basis.z.x, t.basis.z.z)
	var change := 1.0 - exp(-4.5 * delta)
	var b := _sujet.monture as Barq if en_selle else null
	var monte := float(en_selle)
	_selle = lerpf(_selle, monte, change)
	var galop := smoothstep(3.0, 11.5, vite) * _selle
	var libre_vue := smoothstep(0.5, 1.45, _repos)
	# Le lacet sert aussi à conduire. Seule l'image prend du retard sur le virage.
	if en_selle and vite > 1.1:
		var rappel := libre_vue * smoothstep(1.1, 4.0, vite)
		lacet = lerp_angle(lacet, cap, 1.0 - exp(-1.65 * rappel * delta))
	var tour := angle_difference(_cap, cap)
	_cap = cap
	_retard = clampf((_retard - tour * galop * libre_vue) * exp(-6.5 * delta), -0.16, 0.16)
	var pente := b.corps.rotation.x if b and b.corps.au_sol else 0.0
	_pente = lerpf(_pente, clampf(pente, -0.38, 0.38), change)
	var saut := sin(PI * b.corps.saut) if b and b.corps.saut >= 0.0 else 0.0
	_envol = lerpf(_envol, saut, 1.0 - exp(-8.0 * delta))
	var montee := smoothstep(0.025, 0.32, _pente)
	var angle := 60.0 + 11.0 * galop
	if Input.is_action_pressed(&"regarder"):
		angle = 34.0
	fov = lerpf(fov, angle, change)
	_voulu = lerpf(_voulu, 3.4 + _selle * 0.88 + 0.36 * galop + 0.85 * montee + 0.3 * _envol, change)
	_epaule = lerpf(_epaule, 0.32 + 0.23 * _selle - 0.1 * galop + _retard, change)
	var haut := t.origin + Vector3.UP * (1.55 - 0.60 * _selle + 0.34 * _envol)
	var y := lerpf(_pivot.y, haut.y, 1.0 - exp(-(14.0 - 4.0 * _selle) * delta))
	_pivot = Vector3(haut.x, haut.y if absf(y - haut.y) > 1.5 else y, haut.z)
	var vise := tangage + 0.055 * _selle + _pente * 0.58 - 0.085 * _envol
	var orientation := Basis.from_euler(Vector3(vise, lacet + _retard, -0.07 * _retard))
	var bras := orientation * Vector3(_epaule, 0.12 + 0.18 * montee, _voulu)
	if _coupe < 1.0:
		_coupe = minf(1.0, _coupe + delta / DUREE)
		var u := smoothstep(0.0, 1.0, _coupe)
		var passe := 4.0 * u * (1.0 - u)
		_pivot = _avant.lerp(_pivot, u).lerp(_encolure, passe)
		bras += orientation * Vector3(0.38 * _sens, 0.18, -1.78) * passe
		_laine.set_shader_parameter(&"temps", _coupe)
		if _coupe >= 1.0:
			_pan.hide()
	var libre := bras.length() * _part_libre(bras)
	_recul = minf(libre, lerpf(_recul, libre, 1.0 - exp(-5.0 * delta)))
	global_transform = Transform3D(orientation, _pivot + bras.normalized() * _recul)
	# Quand le mur ramène la caméra dans le crâne, garder l'ombre du héros au sol.
	var fondu := 0.0 if en_selle else 1.0 - smoothstep(0.9, 1.35, _recul)
	if not is_equal_approx(fondu, _fondu) and _sujet.corps:
		_fondu = fondu
		corps_en_retrait = is_equal_approx(fondu, 1.0)
		if _ombres.is_empty():
			for m: MeshInstance3D in _sujet.corps.find_children("*", "MeshInstance3D", true, false):
				_ombres[m] = m.cast_shadow
		for m in _ombres:
			m.transparency = 0.0 if corps_en_retrait else fondu
			m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if corps_en_retrait else _ombres[m]


func _part_libre(bras: Vector3) -> float:
	_sonde.global_position = _pivot
	_sonde.target_position = bras
	_sonde.force_shapecast_update()
	return maxf(_sonde.get_closest_collision_safe_fraction(), 0.08)


func rejoindre(angle: float) -> void:
	lacet = angle
	_cap = angle
	_retard = 0.0
	tangage = -0.12
	_pivot = _sujet.global_position + Vector3.UP * 1.55
	# Tout de suite en place : derrière le menu, le jeu est en pause et la caméra ne bougerait pas.
	_process(0.0)
