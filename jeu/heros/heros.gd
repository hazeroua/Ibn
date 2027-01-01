class_name Heros
extends CharacterBody3D
## Le héros : marcher, courir, sauter, monter Barq, s'asseoir. L'image du corps vient du module `corps`.

enum Etat { A_PIED, EN_SELLE, ASSIS }

const Couture := preload("res://corps/couture/personne.gd")
const CORPS := "res://corps/corps_heros.tscn"
const POSES: Array[StringName] = [&"debout", &"en_selle", &"assis"]
const MARCHE := 1.9
const COURSE := 5.4
# Sommet discret à 60 Hz identique à 5,4 m/s sous 14 m/s² (1,087 m).
const SAUT := 4.536
const PORTEE_MONTURE := 3.2
## Tolérance du saut : juste après le bord, juste avant de toucher le sol (s).
const INDULGENCE := 0.12
var etat := Etat.A_PIED
var monture: CharacterBody3D
var corps: Node3D
var salle: PriereFoule

const Gestes := preload("res://heros/gestes.gd")
var gestes: Gestes
var passage := preload("res://heros/mise_en_selle.gd").new()
var escalade := preload("res://heros/escalade.gd").new()
var secours := preload("res://heros/secours.gd").new()
var _pas := KinematicCollision3D.new()
var _debout: CapsuleShape3D
var _assis := CapsuleShape3D.new()
@onready var _lever := ShapeCast3D.new()
var _rebord := false
var franchissement := true
var _pivot := false
var _poussee := 0.0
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
	_debout = forme.shape as CapsuleShape3D
	_assis.radius = _debout.radius
	_assis.height = 1.0
	_lever.enabled = false
	_lever.shape = _debout
	_lever.position.y = forme.position.y+.012
	_lever.target_position = Vector3.ZERO
	_lever.collision_mask = collision_mask
	_lever.max_results = 1
	add_child(_lever)
	# Après la monture : la selle est déjà à sa place pour ce pas.
	process_physics_priority = 10
	corps = _habiller()
	add_child(corps)
	if corps is CorpsAnime:
		gestes = Gestes.new()
		gestes.installer(self,corps)
	escalade.installer(self)


func _habiller() -> Node3D:
	if ResourceLoader.exists(CORPS):
		return Couture.heros()
	return Provisoire.bonhomme()


func _physics_process(delta: float) -> void:
	if passage.actif:
		passage.avancer(self,delta)
	else:
		match etat:
			Etat.A_PIED:
				_marcher(delta)
				if not escalade.actif: secours.suivre(self,_direction,delta)
			Etat.EN_SELLE:
				_chevaucher()
			Etat.ASSIS:
				_rester_assis()
		if Input.is_action_just_pressed(&"siffler") and etat != Etat.EN_SELLE and Monde.barq and Monde.barq.has_method(&"venir"):
			Monde.remous.emit(global_position, 0.3, &"siffler")
			Monde.barq.call(&"venir", self)
	if corps.has_method(&"animer"):
		var vraie := Vector3.ZERO if escalade.actif else get_real_velocity() if etat == Etat.A_PIED and not passage.actif else velocity
		if corps is CorpsAnime:
			var anime := corps as CorpsAnime
			var manuel := Reglages.qualite==0 and etat==Etat.A_PIED and not passage.actif
			if manuel!=anime._manuel:
				anime._manuel = manuel
				anime.squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL if manuel else Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_PHYSICS
			var au_sol := escalade.actif or passage.actif or etat!=Etat.A_PIED or is_on_floor() or _rebord
			gestes.suivre(au_sol,velocity.y,delta)
			anime.animer(global_basis.inverse()*vraie,au_sol,delta)
		else:
			corps.call(&"animer", global_basis.inverse() * vraie, passage.actif or etat == Etat.EN_SELLE or is_on_floor(), delta)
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


func _marcher(delta: float, saut_presse := Input.is_action_just_pressed(&"sauter")) -> void:
	if secours.fondu>0.:
		# Éviter qu’un nouveau saut ou une mise en selle interrompe le fondu.
		velocity = Vector3.ZERO
		return
	if escalade.actif:
		escalade.avancer(self,delta)
		return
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
	var effort := _effort(horizontal,cible,allure,delta) if au_sol else 5.0
	var plan := horizontal.move_toward(cible,effort*delta)
	_en_l_air = 0.0 if au_sol else _en_l_air + delta
	_saut_demande = 0.0 if saut_presse else _saut_demande + delta
	if franchissement and escalade.vouloir(self,d,au_sol,_saut_demande==0.,delta): return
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
	# La collision franchit le nez immédiatement. Les deux sondes des pieds
	# lisent le sol depuis le corps amorti et gardent leurs ancres monde.
	if au_sol and (is_on_floor() or _rebord):
		var cran := global_position.y-avant.origin.y
		var retard := corps.position.y
		if absf(cran)>.008 or absf(retard)>.001:
			retard = clampf(retard-cran,-.31,.24)
		corps.position.y = move_toward(retard,0,minf(absf(retard)*(1.0-exp(-15*delta))+.001,1.42*delta))
	else:
		corps.position.y = move_toward(corps.position.y,0,2.4*delta)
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


## La phase vient de la distance vraiment parcourue. À la reprise, le pied
## porteur donne tout de suite une impulsion, puis la poussée monte en 80 ms.
func _effort(v: Vector3, cible: Vector3, allure: float, dt: float) -> float:
	var appui := 1.0
	if corps is CorpsAnime:
		var c := corps as CorpsAnime
		var charge := cos(2.0*TAU*(c._cycle-.12))
		if not c._pieds._pose[0] and not c._pieds._pose[1]:
			charge = minf(charge,0.0)
		appui += .125*c._marche*charge
	var vitesse := v.length()
	# Dévier une course engage l'appui latéral sans refaire tout le démarrage.
	var travers := absf(v.cross(cible).y)
	if vitesse>.7 and travers>vitesse*.36 and not _pivot:
		return lerpf(11.0,17.4,smoothstep(.75,3.8,vitesse))*appui
	if cible.is_zero_approx() or v.dot(cible-v)<-.1:
		_poussee = 0.0
		# L'arrêt s'allonge en course. Si l'on change de pied, garder
		# assez de frein pour prendre le virage à l'intérieur d'une ruelle.
		var frein := lerpf(8.7,14.2,smoothstep(.8,4.8,vitesse))
		if not cible.is_zero_approx() or _pivot:
			frein = maxf(frein,13.4)
		return frein*appui
	_poussee = minf(1.0,_poussee+dt/.08)
	var force := 7.12 if allure==COURSE else 5.9
	return force*lerpf(.43,1.0,_poussee)*appui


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
		_lever.force_shapecast_update()
		if not _lever.is_colliding():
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
	if proche is Barq:
		passage.commencer(self,proche,true)


func _descendre() -> void:
	if monture is Barq:
		passage.commencer(self,monture,false)


## Aucun mur entre deux points posés au sol, à hauteur de genou comme de poitrine.
func _voie_libre(a: Vector3, b: Vector3) -> bool:
	for h: float in [0.6, 1.3]:
		var q := PhysicsRayQueryParameters3D.create(a + Vector3.UP * h, b + Vector3.UP * h, Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS)
		q.hit_from_inside = true
		if get_world_3d().direct_space_state.intersect_ray(q):
			return false
	return true


## Installation directe réservée aux mises en scène.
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
	forme.shape = _assis if etat==Etat.ASSIS else _debout
	forme.position.y = (_assis.height if etat==Etat.ASSIS else _debout.height)*.5
	corps.position.y = 0.0
	velocity = Vector3.ZERO
	forme.set_deferred(&"disabled", etat == Etat.EN_SELLE)
	camera.en_selle = etat == Etat.EN_SELLE
	if etat != Etat.EN_SELLE:
		rotation = Vector3(0.0, rotation.y, 0.0)
	if corps.has_method(&"poser"):
		corps.call(&"poser", POSES[etat])


## Le livre interrompt même une montée à moitié faite. Si Barq portait
## le héros, chercher de quoi les poser tous deux, sans laisser un ordre actif.
func revenir_rue() -> void:
	var b := monture as Barq
	var p := secours.vers_rue()
	var cap := camera.lacet
	passage.annuler(self)
	if b and b.cavalier==self:
		b.liberer()
		monture = null
		_changer(Etat.A_PIED)
	if etat!=Etat.A_PIED:
		_changer(Etat.A_PIED)
	if b:
		for i in 32:
			var q := p+Vector3.RIGHT.rotated(Vector3.UP,i*2.4)*(2.3+.16*i)
			q.y = secours.sol(q,.6,.6)
			if not is_finite(q.y): continue
			var axe := Vector3.FORWARD.rotated(Vector3.UP,cap)
			if not secours.libre(q-axe*.82,secours.DUR|Monde.COUCHE_PASSANTS,axe*1.64): continue
			if not b._tient(q,Basis(Vector3.UP,cap)): continue
			b._poser_a(q+Vector3.UP*.04,cap)
			break
		Monde.a_pied.emit()
	placer(p,cap)
	secours.dernier = p
	secours.rue = p


## Pose le héros quelque part, d'un coup, sur le sol.
func placer(p: Vector3, angle := rotation.y) -> void:
	passage.annuler(self)
	escalade.effacer()
	corps.position.y = 0.0
	if secours.case_de(p)>=0 and secours.sur(p):
		p.y = Monde.sol_sous(p,0.35)+0.06
	else:
		p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 3.0) + 0.1
	global_transform = Transform3D(Basis(Vector3.UP, angle), p)
	secours.effacer(p)
	secours.souvenir(p)
	velocity = Vector3.ZERO
	reset_physics_interpolation()
	camera.rejoindre(angle)
	_rebord = false
	_pivot = false
	_poussee = 0.0
	_en_l_air = 0.0
	_saut_demande = 1.0
	_direction = Vector3.ZERO
	if corps is CorpsAnime:
		gestes.effacer()
		(corps as CorpsAnime).reinitialiser()

## Le livre suspend aussi les mises à jour du squelette. Finir le fondu
## vers la respiration une seule fois, sans déplacer la capsule ni le temps du jeu.
func _notification(quoi: int) -> void:
	if quoi!=NOTIFICATION_PAUSED or not is_node_ready() or not corps is CorpsAnime:
		return
	var c := corps as CorpsAnime
	if etat!=Etat.A_PIED or passage.actif or escalade.actif or c.pose!=&"debout" or not is_physics_processing():
		return
	c._marche = 0.0
	c._vitesse = 0.0
	c._avant = 0.0
	c._elan = 0.0
	c._depart = 0.0
	c._pieds.oublier()
	c.animer(Vector3.ZERO,true,0.0)
	c.arbre.advance(.33)
	var mode := c.squelette.modifier_callback_mode_process
	c.squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	c.squelette.advance(1./60)
	c.squelette.modifier_callback_mode_process = mode
