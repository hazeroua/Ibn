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
var etat := Etat.A_PIED
var monture: CharacterBody3D
var corps: Node3D
var salle: PriereFoule

var secours := preload("res://heros/secours.gd").new()
var _pas := KinematicCollision3D.new()
var _rebord := false
var franchissement := true
var _pivot := false
var _retard := 0.0
var _direction := Vector3.ZERO
var _gravite: float = ProjectSettings.get_setting("physics/3d/default_gravity")
var _en_l_air := 0.0
var _saut_demande := 1.0

@onready var camera: CameraSuivi = $Camera
@onready var forme: CollisionShape3D = $Forme


func _ready() -> void:
	add_to_group(&"heros")
	Monde.heros = self
	secours.installer(self)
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
			_marcher(delta)
			secours.suivre(self,_direction,delta)
		Etat.EN_SELLE:
			_chevaucher()
		Etat.ASSIS:
			_rester_assis()
	if Input.is_action_just_pressed(&"siffler") and etat != Etat.EN_SELLE and Monde.barq and Monde.barq.has_method(&"venir"):
		Monde.remous.emit(global_position, 0.3, &"siffler")
		Monde.barq.call(&"venir", self)
	if corps.has_method(&"animer"):
		var vraie := get_real_velocity() if etat == Etat.A_PIED else velocity
		if corps is CorpsAnime:
			var anime := corps as CorpsAnime
			var manuel := Reglages.qualite==0 and etat==Etat.A_PIED
			if manuel!=anime._manuel:
				anime._manuel = manuel
				anime.squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL if manuel else Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_PHYSICS
			anime.animer(global_basis.inverse()*vraie,etat==Etat.EN_SELLE or is_on_floor(),delta)
		else:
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
	var au_sol := is_on_floor() or _rebord
	var cap := atan2(-d.x,-d.z)
	var angle := absf(angle_difference(rotation.y,cap))
	var horizontal := Vector3(velocity.x,0,velocity.z)
	if d==Vector3.ZERO or angle<0.36:
		_pivot = false
	elif angle>deg_to_rad(120) and au_sol:
		_pivot = true
	if d!=Vector3.ZERO and (_direction==Vector3.ZERO or d.dot(_direction)<0.5):
		_retard = 0.06
	_direction = d
	_retard = maxf(0,_retard-delta)
	if corps is CorpsAnime:
		(corps as CorpsAnime).anticiper(d,delta)
	var cible := Vector3.ZERO if _pivot else d*allure
	if corps is CorpsAnime:
		cible = (corps as CorpsAnime).equilibre.devier(cible)
	if salle and au_sol:
		cible = salle.freiner(global_position,cible,14)
	var plan := horizontal.move_toward(cible,(16.0 if au_sol else 5.0)*delta)
	_en_l_air = 0.0 if au_sol else _en_l_air + delta
	_saut_demande = 0.0 if Input.is_action_just_pressed(&"sauter") else _saut_demande + delta
	var chute := 0.0 if au_sol else velocity.y - _gravite * delta
	if _saut_demande < INDULGENCE and _en_l_air < INDULGENCE:
		chute = SAUT
		_en_l_air = INDULGENCE
		_saut_demande = INDULGENCE
	velocity = Vector3(plan.x, chute, plan.z)
	_rebord = false
	var avant := global_transform
	move_and_slide()
	if franchissement and chute <= 0.0 and plan.length_squared() > 0.001 and is_on_wall() and (au_sol or is_on_floor()):
		_franchir(avant, plan * delta)
	if corps is CorpsAnime:
		(corps as CorpsAnime).equilibre.contacts(corps,self,plan)
	if d.length_squared() > 0.01 and _retard<=0 and (not _pivot or plan.length()<0.65):
		# Au demi-tour le corps freine avant de pivoter, puis amortit les derniers degrés.
		var but := atan2(-d.x, -d.z)
		var ecart := absf(angle_difference(rotation.y, but))
		var limite := lerpf(10.0, 5.0, smoothstep(1.9, COURSE, plan.length()))
		rotation.y = rotate_toward(rotation.y, but, minf(limite * delta, ecart * (1.0 - exp(-13.0 * delta))))
	if Input.is_action_just_pressed(&"monter"):
		_chercher_monture()
	elif Input.is_action_just_pressed(&"asseoir") and au_sol:
		_changer(Etat.ASSIS)


## La capsule accroche un nez avant que son axe ne passe dessus. Éprouver le
## dégagement, l'avancée et la redescente avec la forme du joueur, sans saut.
func _franchir(avant: Transform3D, pas: Vector3) -> void:
	var direction := pas.normalized()
	var gain := (global_position - avant.origin).dot(direction)
	if gain >= pas.length()*0.95:
		return
	var lever := Vector3.UP*0.46
	# Dégager la marge au contact du nez, puis balayer le retour vers l'avant.
	var recul := direction*0.006
	if test_move(avant,-recul,_pas):
		recul = Vector3.ZERO
	var base := avant.translated(-recul)
	if test_move(base,lever,_pas):
		lever = _pas.get_travel()
	if lever.y < 0.04:
		return
	var haut := base.translated(lever)
	if test_move(haut,pas+recul,_pas):
		return
	var suivant := haut.translated(pas+recul)
	# À la tangence exacte du nez, la première verticale peut raser le bord.
	# Éprouver alors 3 cm plus loin, sans allonger le déplacement horizontal.
	var touche := test_move(suivant,-lever,_pas)
	if not touche or _pas.get_travel().y+lever.y<0.0001:
		if test_move(suivant,direction*.03,_pas):
			return
		if not test_move(suivant.translated(direction*.03),-lever,_pas):
			return
	var appui := suivant.origin + _pas.get_travel()
	if appui.y < avant.origin.y+0.0001:
		return
	var objet := _pas.get_collider()
	if not objet is StaticBody3D or not (objet.collision_layer & Monde.COUCHE_DECOR):
		return
	# Un contact oblique sur un coin ne suffit pas. Le dessus doit être accessible.
	if _pas.get_normal().y < 0.64:
		var sonde := haut.translated(direction * 0.185)
		if test_move(haut,direction*0.185,_pas) or not test_move(sonde,-lever,_pas) or _pas.get_normal().y<0.42:
			return
	global_position = appui
	velocity = pas / get_physics_process_delta_time()
	_rebord = true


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
		camera.balayer(proche, true)
		global_transform = (monture.get(&"selle") as Node3D).global_transform.orthonormalized()
		_basculer(Etat.EN_SELLE)
		Monde.en_selle.emit(monture)


## On descend du côté libre, le gauche d'abord ; sans place, on reste en selle.
func _descendre() -> void:
	for cote: Vector3 in [Vector3.LEFT, Vector3.RIGHT, Vector3.BACK * 1.6]:
		var p := monture.global_position + monture.global_basis * cote * 1.15
		p.y = Monde.sol_sous(p) + 0.05
		if absf(p.y - monture.global_position.y) < 1.2 and _voie_libre(monture.global_position, p) and _libre(p):
			camera.balayer(monture, false)
			if monture is Barq:
				(monture as Barq).liberer(cote.x <= 0.0)
			else:
				monture.call(&"liberer")
			monture = null
			global_transform = Transform3D(Basis(Vector3.UP, rotation.y), p)
			_basculer(Etat.A_PIED)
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


## La coupe est franche, y compris pour le fondu de l'arbre et le drapé.
func _basculer(nouvel_etat: Etat) -> void:
	_changer(nouvel_etat)
	reset_physics_interpolation()
	if corps is CorpsAnime:
		var anime := corps as CorpsAnime
		anime.reinitialiser()
		anime.animer(Vector3.ZERO, true, 0.0)
		anime.arbre.advance(0.31)
		anime._drape.neuf = true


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
	forme.set_deferred(&"disabled", etat == Etat.EN_SELLE)
	camera.en_selle = etat == Etat.EN_SELLE
	if etat != Etat.EN_SELLE:
		rotation = Vector3(0.0, rotation.y, 0.0)
	if corps.has_method(&"poser"):
		corps.call(&"poser", POSES[etat])


## Pose le héros quelque part, d'un coup, sur le sol.
func placer(p: Vector3, angle := rotation.y) -> void:
	if secours.case_de(p)>=0 and secours.sur(p):
		p.y = Monde.sol_sous(p,0.35)+0.06
	else:
		p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 3.0) + 0.1
	global_transform = Transform3D(Basis(Vector3.UP, angle), p)
	secours.effort = 0.0
	secours.depart = p
	if secours.sur(p):
		secours.dernier = p
	velocity = Vector3.ZERO
	reset_physics_interpolation()
	camera.rejoindre(angle)
	_rebord = false
	_pivot = false
	_direction = Vector3.ZERO
	if corps is CorpsAnime:
		(corps as CorpsAnime).reinitialiser()
