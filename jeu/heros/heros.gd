class_name Heros
extends CharacterBody3D
## Le héros : marcher, courir, sauter, monter Barq, s'asseoir. L'image du corps vient du module `corps`.

enum Etat { A_PIED, EN_SELLE, ASSIS }

const CORPS := "res://corps/corps_heros.tscn"
const POSES: Array[StringName] = [&"debout", &"en_selle", &"assis"]
const MARCHE := 1.9
const COURSE := 5.4
const SAUT := 5.4
const PORTEE_MONTURE := 3.2
## Tolérance du saut : juste après le bord, juste avant de toucher le sol (s).
const INDULGENCE := 0.12
## Durée de la descente de cheval (s).
const DESCENTE := 0.45

var etat := Etat.A_PIED
var monture: CharacterBody3D
var corps: Node3D

var _gravite: float = ProjectSettings.get_setting("physics/3d/default_gravity")
var _en_l_air := 0.0
var _saut_demande := 1.0
## Avancement de la descente, de 0 à 1, et ses deux bouts.
var _descente := 1.0
var _de_selle := Transform3D.IDENTITY
var _au_sol := Transform3D.IDENTITY

@onready var camera: CameraSuivi = $Camera
@onready var forme: CollisionShape3D = $Forme


func _ready() -> void:
	add_to_group(&"heros")
	Monde.heros = self
	# Après la monture : la selle est déjà à sa place pour ce pas.
	process_physics_priority = 10
	corps = _habiller()
	add_child(corps)


func _habiller() -> Node3D:
	if ResourceLoader.exists(CORPS):
		var scene := load(CORPS) as PackedScene
		if scene:
			return scene.instantiate() as Node3D
	return Provisoire.bonhomme()


func _physics_process(delta: float) -> void:
	match etat:
		Etat.A_PIED:
			if _descente < 1.0:
				_glisser_au_sol(delta)
			else:
				_marcher(delta)
		Etat.EN_SELLE:
			_chevaucher()
		Etat.ASSIS:
			_rester_assis()
	if Input.is_action_just_pressed(&"siffler") and etat != Etat.EN_SELLE and Monde.barq and Monde.barq.has_method(&"venir"):
		Monde.remous.emit(global_position, 0.3, &"siffler")
		Monde.barq.call(&"venir", self)
	if corps.has_method(&"animer"):
		var vraie := get_real_velocity() if etat == Etat.A_PIED and _descente >= 1.0 else velocity
		corps.call(&"animer", global_basis.inverse() * vraie, etat == Etat.EN_SELLE or is_on_floor(), delta)
	if global_position.y < Monde.hauteur(global_position.x, global_position.z) - 15.0:
		_remonter()


## Tombé sous le monde : on revient à la surface. En selle, c'est la monture qu'il faut remonter, elle nous porte.
func _remonter() -> void:
	if etat != Etat.EN_SELLE:
		placer(global_position)
		return
	var p := monture.global_position
	p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 3.0) + 0.1
	monture.global_position = p
	monture.velocity = Vector3.ZERO
	monture.reset_physics_interpolation()
	global_transform = (monture.get(&"selle") as Node3D).global_transform.orthonormalized()
	reset_physics_interpolation()


func _marcher(delta: float) -> void:
	var d := _direction_monde()
	var allure := COURSE if Input.is_action_pressed(&"courir") else MARCHE
	var au_sol := is_on_floor()
	var plan := Vector3(velocity.x, 0.0, velocity.z).move_toward(d * allure, (16.0 if au_sol else 5.0) * delta)
	_en_l_air = 0.0 if au_sol else _en_l_air + delta
	_saut_demande = 0.0 if Input.is_action_just_pressed(&"sauter") else _saut_demande + delta
	var chute := 0.0 if au_sol else velocity.y - _gravite * delta
	if _saut_demande < INDULGENCE and _en_l_air < INDULGENCE:
		chute = SAUT
		_en_l_air = INDULGENCE
		_saut_demande = INDULGENCE
	velocity = Vector3(plan.x, chute, plan.z)
	move_and_slide()
	if d.length_squared() > 0.01:
		# Au demi-tour le corps freine avant de pivoter, puis amortit les derniers degrés.
		var but := atan2(-d.x, -d.z)
		var ecart := absf(angle_difference(rotation.y, but))
		var limite := lerpf(10.0, 5.0, smoothstep(1.9, COURSE, plan.length()))
		rotation.y = rotate_toward(rotation.y, but, minf(limite * delta, ecart * (1.0 - exp(-13.0 * delta))))
	if Input.is_action_just_pressed(&"monter"):
		_chercher_monture()
	elif Input.is_action_just_pressed(&"asseoir") and au_sol:
		_changer(Etat.ASSIS)


func _rester_assis() -> void:
	if Entrees.direction().length() > 0.3 or Input.is_action_just_pressed(&"asseoir") or Input.is_action_just_pressed(&"sauter"):
		_changer(Etat.A_PIED)


func _chevaucher() -> void:
	if not is_instance_valid(monture):
		_changer(Etat.A_PIED)
		return
	monture.call(&"conduire", _direction_monde(), Input.is_action_pressed(&"courir"), Input.is_action_just_pressed(&"sauter"))
	var selle: Node3D = monture.get(&"selle")
	global_transform = selle.global_transform.orthonormalized()
	velocity = monture.velocity
	if Input.is_action_just_pressed(&"monter") and monture.velocity.length() < 3.0:
		_descendre()


func _direction_monde() -> Vector3:
	var e := Entrees.direction()
	return Vector3(e.x, 0.0, e.y).rotated(Vector3.UP, camera.lacet)


func _chercher_monture() -> void:
	var proche: CharacterBody3D = null
	var distance := PORTEE_MONTURE
	for m: Node in get_tree().get_nodes_in_group(&"monture"):
		var c := m as CharacterBody3D
		if c and global_position.distance_to(c.global_position) < distance and _voie_libre(global_position, c.global_position):
			proche = c
			distance = global_position.distance_to(c.global_position)
	if proche:
		monture = proche
		monture.call(&"recevoir", self)
		_changer(Etat.EN_SELLE)
		Monde.en_selle.emit(monture)


## On descend du côté libre, le gauche d'abord ; sans place, on reste en selle.
func _descendre() -> void:
	for cote: Vector3 in [Vector3.LEFT, Vector3.RIGHT, Vector3.BACK * 1.6]:
		var p := monture.global_position + monture.global_basis * cote * 1.15
		p.y = Monde.sol_sous(p) + 0.05
		if absf(p.y - monture.global_position.y) < 1.2 and _voie_libre(monture.global_position, p) and _libre(p):
			monture.call(&"liberer")
			monture = null
			_de_selle = global_transform
			_au_sol = Transform3D(Basis(Vector3.UP, global_basis.get_euler().y), p)
			_descente = 0.0
			_changer(Etat.A_PIED)
			Monde.a_pied.emit()
			return


## Aucun mur entre deux points posés au sol, à hauteur de genou comme de poitrine.
func _voie_libre(a: Vector3, b: Vector3) -> bool:
	for h: float in [0.6, 1.3]:
		var q := PhysicsRayQueryParameters3D.create(a + Vector3.UP * h, b + Vector3.UP * h, Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS)
		q.hit_from_inside = true
		if get_world_3d().direct_space_state.intersect_ray(q):
			return false
	return true


## La jambe passe par-dessus la selle, puis on se laisse tomber. La place et le trajet sont déjà vérifiés.
func _glisser_au_sol(delta: float) -> void:
	_descente = minf(_descente + delta / DESCENTE, 1.0)
	var t := _de_selle.interpolate_with(_au_sol, smoothstep(0.0, 1.0, _descente))
	t.origin.y = lerpf(_de_selle.origin.y, _au_sol.origin.y, _descente * _descente) + sin(_descente * PI) * 0.12
	global_transform = t
	if _descente >= 1.0:
		global_transform = _au_sol
		forme.set_deferred(&"disabled", false)


func _libre(p: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = forme.shape
	q.transform = Transform3D(Basis.IDENTITY, p + forme.position + Vector3.UP * 0.08)
	q.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_PASSANTS | Monde.COUCHE_OBJETS
	q.exclude = [get_rid()]
	return get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()


func _changer(nouvel_etat: Etat) -> void:
	etat = nouvel_etat
	velocity = Vector3.ZERO
	forme.set_deferred(&"disabled", etat == Etat.EN_SELLE or _descente < 1.0)
	camera.en_selle = etat == Etat.EN_SELLE
	if etat != Etat.EN_SELLE and _descente >= 1.0:
		rotation = Vector3(0.0, rotation.y, 0.0)
	if corps.has_method(&"poser"):
		corps.call(&"poser", POSES[etat])


## Pose le héros quelque part, d'un coup, sur le sol.
func placer(p: Vector3, angle := rotation.y) -> void:
	p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 3.0) + 0.1
	if _descente < 1.0:
		_descente = 1.0
		forme.set_deferred(&"disabled", false)
	global_transform = Transform3D(Basis(Vector3.UP, angle), p)
	velocity = Vector3.ZERO
	reset_physics_interpolation()
	camera.rejoindre(angle)
