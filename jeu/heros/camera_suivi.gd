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
var _requete := PhysicsShapeQueryParameters3D.new()
var corps_en_retrait := false
var _ombres: Dictionary[GeometryInstance3D, int] = {}
var _fondu := 0.0

@onready var _sujet: Heros = get_parent()


func _ready() -> void:
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	process_priority = 100
	fov = 60.0
	near = 0.08
	far = 4500.0
	_sphere.radius = RAYON
	_requete.shape = _sphere
	_requete.collision_mask = Monde.COUCHE_DECOR
	Monde.camera = self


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
	var vite := _sujet.velocity.length()
	# À cheval, la caméra revient doucement derrière quand on lâche la souris.
	if en_selle and _repos > 1.4 and vite > 3.0:
		lacet = lerp_angle(lacet, t.basis.get_euler().y, 1.0 - exp(-1.4 * delta))
	var angle := 66.0 if en_selle and vite > 8.0 else 60.0
	if Input.is_action_pressed(&"regarder"):
		angle = 34.0
	fov = lerpf(fov, angle, 1.0 - exp(-5.0 * delta))
	_voulu = lerpf(_voulu, 5.6 if en_selle else 3.4, 1.0 - exp(-4.0 * delta))
	# En selle, la tête est à 1,62 m au-dessus de l'origine du cavalier : on vise ses épaules.
	var haut := t.origin + Vector3.UP * (1.45 if en_selle else 1.55)
	var y := lerpf(_pivot.y, haut.y, 1.0 - exp(-14.0 * delta))
	_pivot = Vector3(haut.x, haut.y if absf(y - haut.y) > 1.5 else y, haut.z)
	var orientation := Basis.from_euler(Vector3(tangage, lacet, 0.0))
	var bras := orientation * Vector3(0.0 if en_selle else 0.32, 0.12, _voulu)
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
	_requete.transform = Transform3D(Basis.IDENTITY, _pivot)
	_requete.motion = bras
	var r := get_world_3d().direct_space_state.cast_motion(_requete)
	return maxf(r[0], 0.08) if r.size() else 1.0


func rejoindre(angle: float) -> void:
	lacet = angle
	tangage = -0.12
	_pivot = _sujet.global_position + Vector3.UP * 1.55
	# Tout de suite en place : derrière le menu, le jeu est en pause et la caméra ne bougerait pas.
	_process(0.0)
