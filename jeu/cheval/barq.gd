class_name Barq
extends CharacterBody3D
## Barq, provisoire : se monte, se conduit, vient quand on siffle. Contrat des montures : voir CONTRATS.md.

const TROT := 4.2
const GALOP := 11.5
const SAUT := 5.0

var cavalier: Heros
var _ordre := Vector3.ZERO
var _court := false
var _saute := false
var _appelant: Node3D
var _bloque := 0.0
var _gravite: float = ProjectSettings.get_setting("physics/3d/default_gravity")

## Assise du cavalier : l'origine du héros, tournée vers l'avant du cheval.
@onready var selle: Node3D = $Selle


func _ready() -> void:
	add_to_group(&"monture")
	Monde.barq = self
	add_child(Provisoire.cheval())


func recevoir(h: Heros) -> void:
	cavalier = h
	_appelant = null


func liberer() -> void:
	cavalier = null
	_ordre = Vector3.ZERO


## Ordre du cavalier, à chaque pas de physique. d : direction voulue dans le monde, longueur de 0 à 1.
func conduire(d: Vector3, courir: bool, sauter: bool) -> void:
	_ordre = d
	_court = courir
	_saute = sauter


func venir(vers: Node3D) -> void:
	_appelant = vers
	_bloque = 0.0


func _physics_process(delta: float) -> void:
	if cavalier == null:
		_repondre(delta)
	var allure := Vector2(velocity.x, velocity.z).length()
	var voulu := _ordre.length() * (GALOP if _court else TROT)
	if _ordre.length_squared() > 0.01:
		var ecart := angle_difference(rotation.y, atan2(-_ordre.x, -_ordre.z))
		rotation.y += clampf(ecart, -1.0, 1.0) * lerpf(3.2, 1.7, minf(allure / GALOP, 1.0)) * delta
		# On ralentit pour prendre un virage serré.
		voulu *= clampf(1.25 - absf(ecart) * 0.45, 0.25, 1.0)
	allure = move_toward(allure, voulu, (5.0 if voulu > allure else 9.0) * delta)
	var chute := velocity.y - _gravite * delta
	if is_on_floor():
		chute = SAUT if _saute and allure > 3.0 else 0.0
	_saute = false
	var avant := -global_basis.z * allure
	velocity = Vector3(avant.x, chute, avant.z)
	move_and_slide()


func _repondre(delta: float) -> void:
	_ordre = Vector3.ZERO
	if not is_instance_valid(_appelant):
		return
	var v := _appelant.global_position - global_position
	v.y = 0.0
	var distance := v.length()
	if distance < 2.8:
		_appelant = null
		return
	_bloque = _bloque + delta if get_real_velocity().length() < 0.8 else 0.0
	if distance > 90.0 or _bloque > 2.5:
		_reapparaitre()
		return
	_ordre = v / distance * clampf(distance / 8.0, 0.35, 1.0)
	_court = distance > 14.0


## Trop loin ou coincé : il arrive de derrière la caméra, là où personne ne regarde.
func _reapparaitre() -> void:
	_bloque = 0.0
	var arriere := Monde.camera.global_basis.z
	arriere.y = 0.0
	var p := _appelant.global_position + arriere.normalized() * 16.0
	p.y = Monde.sol_sous(Vector3(p.x, _appelant.global_position.y, p.z), 4.0) + 0.1
	global_position = p
	velocity = Vector3.ZERO
	reset_physics_interpolation()
