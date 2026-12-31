class_name CorpsAnime
extends Node3D
## Un corps qui vit : interface commune du héros et des passants (CONTRATS.md).
## `animer(vitesse_locale, au_sol, delta)` à chaque pas de physique, `poser(nom)`, `regarder(point)`.

## Distance d'un cycle (deux pas) selon la vitesse : la même table que corps/outils/gestes.mjs.
const FOULEE: Array[Vector2] = [Vector2(0.0, 0.5), Vector2(0.8, 1.0), Vector2(1.4, 1.4), Vector2(1.9, 1.56), Vector2(3.4, 2.4), Vector2(5.4, 3.26)]
## Poses du contrat, et métiers : le nom de l'état dans l'arbre d'animation.
const ETATS: Dictionary[StringName, StringName] = {
	&"debout": &"sol", &"en_selle": &"en_selle", &"assis": &"assis", &"assis_siege": &"assis_siege", &"priere": &"priere",
	&"travail": &"marteler", &"marteler": &"marteler", &"petrir": &"petrir", &"balayer": &"balayer",
	&"parler": &"parler", &"ecouter": &"ecouter", &"attendre": &"attendre", &"vendre": &"vendre",
}
## Passants : distances (m) où l'on passe au niveau suivant, et nombre de pas de physique entre deux poses.
const NIVEAUX: Array[float] = [12.0, 24.0, 45.0]
const CADENCES: Array[int] = [1, 2, 3, 6]
const PORTEES_TISSU: Array[float] = [3.0, 5.0, 9.0, 12.0]
const PORTEES_OMBRES: Array[float] = [21.0, 30.0, 44.0, 58.0]
const PORTEES_APPUIS: Array[float] = [6.0, 8.0, 10.0, 12.0]
const P_ETAT := &"parameters/etat/transition_request"
const P_VITESSE := &"parameters/allures/blend_position"
const P_CADENCE := &"parameters/cadence/scale"
const P_BOUGE := &"parameters/bouge/blend_amount"
const P_AIR := &"parameters/air/blend_amount"
const P_SELLE := &"parameters/selle/blend_amount"
const P_TROT := &"parameters/cheval/scale"

## Taille du corps : un homme d'un mètre soixante-dix-sept vaut 1.
@export var echelle := 1.0

## Un passant s'allège loin de la caméra : pas d'appuis au sol, puis une pose sur deux, puis une sur quatre.
var sobre := false
## Porte une étoffe qui balance dans le dos.
var traine := true
## Décalage de départ, pour que deux voisins ne bougent pas ensemble (secondes).
var phase := 0.0
var rythme := 1.0
var longueur := 1.0
var amplitude := 1.0
## Geste de `poser(&"travail")`, selon le métier.
var travail := &"marteler"
var vente_assise := false

var pose := &"debout"

var _vitesse := 0.0
var _etat := &""
var _en_l_air := 0.0
var _regard := 0.0
var _cible := Vector3.ZERO
var _vise := false
var _lacet := 0.0
var _place := Vector3.ZERO
var _niveau := 0
var _cadence_repos := 1
var _hors_champ := false
var _visage := true
var _ombre := true
var _abrite := false
var _sonde_mur := PhysicsRayQueryParameters3D.new()
var _tour := 0
var _attente := 0.0
var _immobile := 0.0
var _cap := 0.0
var _virage := 0.0
var _elan := 0.0
var _marche := 0.0
var _temps := 0.0
@onready var _souplesse := preload("res://corps/souplesse.gd").new()
@onready var _drape := preload("res://corps/drape.gd").new()

@onready var squelette: Skeleton3D = $Squelette
@onready var arbre: AnimationTree = $Arbre
@onready var _oeil: Node3D = $Regard
@onready var _tete: LookAtModifier3D = $Squelette/Tete
@onready var _pieds: PiedsAuSol = $Squelette/Viser
@onready var _jambes: TwoBoneIK3D = $Squelette/Jambes
@onready var _redresser: PiedsAuSol = $Squelette/Redresser
@onready var _yeux: Array[LookAtModifier3D] = [$Squelette/OeilG, $Squelette/OeilD]
@onready var _etoffe: SpringBoneSimulator3D = $Squelette/Etoffe


func _ready() -> void:
	squelette.scale = Vector3.ONE * echelle
	if not sobre:
		# Palette de l'étudiant de Three.js : laine écrue, burnous bleu ardoise et galon d'or vieilli.
		var chair := squelette.get_node(^"Chair") as MeshInstance3D
		var habit := squelette.get_node(^"Habit") as MeshInstance3D
		chair.set_instance_shader_parameter(&"teint", _couleur_heros("9c7555"))
		chair.set_instance_shader_parameter(&"poil", _couleur_heros("17110d"))
		chair.set_instance_shader_parameter(&"iris", _couleur_heros("3f2614"))
		habit.set_instance_shader_parameter(&"robe", _couleur_heros("a3977f"))
		habit.set_instance_shader_parameter(&"ceinture", _couleur_heros("4a302b"))
		habit.set_instance_shader_parameter(&"manteau", _couleur_heros("33424e"))
		habit.set_instance_shader_parameter(&"coiffe", _couleur_heros("a89c86"))
		habit.set_instance_shader_parameter(&"cuir", _couleur_heros("5f4529"))
		habit.set_instance_shader_parameter(&"galon", _couleur_heros("75664a"))
		habit.set_instance_shader_parameter(&"motif", Vector4(0.0, 0.0, 0.16, 0.0))
		var source := "res://corps/donnees/three_heros.res"
		if ResourceLoader.exists(source):
			chair.mesh = load(source)
			chair.set_instance_shader_parameter(&"gain_burnous", 1.65)
			habit.visible = false
	_place = global_position
	_cap = global_rotation.y
	_temps = phase * 3.27
	_lacet = phase * 2.4
	_souplesse.preparer(squelette, _pieds)
	_souplesse.heros = not sobre
	_pieds.heros = not sobre
	_souplesse.amplitude = amplitude
	_drape.preparer(squelette, $Squelette/Chair, phase)
	if $Squelette/Habit.visible:
		$Squelette/Chair.material_override = null
		_drape.active = false
	else:
		_centrer_yeux(_drape.maille)
	_changer(&"sol")
	var p := get_parent() as CollisionObject3D
	if p:
		_pieds.exclure(p)
	_etoffe.active = traine and not _drape.active
	if sobre:
		# Sans pose nouvelle, ni appuis, ni regard, ni étoffe : un corps en réserve ne coûte rien
		squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
		_pieds.pas_sonde = 4
		_sonde_mur.collision_mask = Monde.COUCHE_DECOR
	_tour = int(phase * 60.0)
	if phase > 0.0:
		# Activer le cycle pendant l'amorçage, sinon le mélange au repos
		# laisse tous les marcheurs au premier talon du même film.
		arbre.set(P_BOUGE, 1.0)
		arbre.advance(0.0)
		arbre.advance(phase)
		arbre.set(P_BOUGE, 0.0)
		arbre.advance(phase)


static func _couleur_heros(code: String) -> Vector3:
	var c := Color(code).srgb_to_linear()
	return Vector3(c.r, c.g, c.b)


func _centrer_yeux(surface: MeshInstance3D) -> void:
	if not surface.mesh.has_meta(&"pivots_yeux"):
		return
	# Les variantes d'une même carrure ont des orbites différentes.
	var centres: PackedVector3Array = surface.mesh.get_meta(&"pivots_yeux")
	var peau := surface.skin.duplicate() as Skin
	for i in 2:
		var k := squelette.find_bone("oeilG" if i == 0 else "oeilD")
		var local := centres[i] - squelette.get_bone_global_rest(squelette.get_bone_parent(k)).origin
		squelette.set_bone_rest(k, Transform3D(Basis.IDENTITY, local))
		squelette.set_bone_pose_position(k, local)
		peau.set_bind_pose(k, Transform3D(Basis.IDENTITY, -centres[i]))
		_yeux[i].primary_limit_angle = 0.45
		_yeux[i].secondary_limit_angle = 0.30
	surface.skin = peau


func partager_appuis(habit: MeshInstance3D) -> void:
	_drape.partager(habit)


## vitesse_locale : dans le repère du corps, -Z devant.
func animer(vitesse_locale: Vector3, au_sol: bool, delta: float) -> void:
	if sobre:
		_attente += delta
		_tour += 1
		if _tour % 8 == 0:
			_mesurer()
		# Un geste sur place peut être échantillonné moins souvent au loin.
		var cadence := CADENCES[_niveau]
		if _niveau <= 1 and pose != &"debout" and pose != &"priere":
			cadence = maxi(cadence, _cadence_repos)
		if _niveau >= 2 and pose != &"debout":
			cadence *= 2
		if pose != &"priere":
			if _hors_champ:
				cadence = 15 if pose == &"debout" else 30
			elif _niveau == 2 and Reglages.qualite <= 1:
				cadence = 4 if pose == &"debout" else 8
		if _tour % cadence != 0:
			return
		delta = _attente
		_attente = 0.0
	var v := Vector2(vitesse_locale.x, vitesse_locale.z).length() / echelle
	var transport := global_position.distance_squared_to(_place) > 1.0
	var cap := global_rotation.y
	var tour := 0.0 if transport else angle_difference(_cap, cap) / maxf(delta, 0.001)
	_cap = cap
	_virage = lerpf(_virage, clampf(tour * 0.17, -1.0, 1.0), 1.0 - exp(-11.0 * delta))
	_elan = lerpf(_elan, clampf((v - _vitesse) * 2.8, -1.0, 1.0), 1.0 - exp(-8.0 * delta))
	_temps += delta * rythme
	_vitesse = move_toward(_vitesse, v, 14.0 * delta)
	_en_l_air = 0.0 if au_sol else _en_l_air + delta
	if pose == &"debout":
		_changer(&"air" if _en_l_air > 0.09 else &"sol")
		if _etat == &"air":
			var a: float = arbre.get(P_AIR)
			arbre.set(P_AIR, lerpf(a, smoothstep(2.5, -3.5, vitesse_locale.y), 1.0 - exp(-9.0 * delta)))
		var sens := -1.0 if vitesse_locale.z > 0.6 * v * echelle and v > 0.1 else 1.0
		var allure := _vitesse * longueur * (1.0 - 0.24 * absf(_virage))
		_marche = move_toward(_marche, smoothstep(0.015, 0.78, allure), delta * (6.7 if v > 0.2 else 4.9))
		arbre.set(P_VITESSE, allure)
		arbre.set(P_BOUGE, _marche)
		# Distance réelle / longueur du cycle mélangé, même au départ et en virage.
		arbre.set(P_CADENCE, sens * v / (foulee(maxf(0.8, allure)) * maxf(_marche, 0.37)))
	elif pose == &"en_selle":
		var g := smoothstep(3.5, 7.0, v)
		arbre.set(P_SELLE, g)
		arbre.set(P_TROT, lerpf(clampf(v * 0.6, 0.15, 1.0), 1.9, g))
	if transport:
		_pieds.oublier()
		_drape.neuf = true
	_place = global_position
	var debout := pose == &"debout" and _etat == &"sol" and _niveau == 0
	if sobre and debout:
		# Les appuis restent actifs, mais la dalle immobile est déjà connue.
		_immobile = _immobile + delta if _vitesse < 0.02 else 0.0
		_pieds.pas_sonde = 24 if _immobile > 0.8 else 4
	_pieds.vitesse = v
	_pieds.actif_sol = debout
	_jambes.active = debout
	_pieds.active = debout
	_redresser.active = debout
	if _niveau == 0:
		_suivre_du_regard(delta)
		_souplesse.active = _etat != &"priere" and _etat != &"air" and pose != &"en_selle"
		_souplesse.geste = _etat
		_souplesse.vente = vente_assise and pose == &"assis"
		_souplesse.marche = _marche
		_souplesse.virage = _virage
		_souplesse.elan = _elan
		_souplesse.temps = _temps
	_drape.vitesse = vitesse_locale / echelle
	_drape.virage = _virage
	_drape.sol = au_sol and pose != &"en_selle"
	_drape.clignement = 0.0
	if _visage and _niveau == 0 and pose != &"priere":
		var cycle := fposmod(_temps + 1.27 + 0.26 * sin(_temps * 0.93), 3.74 + 0.55 * sin(phase * 7.0))
		_drape.clignement = smoothstep(0.0, 0.067, cycle) * (1.0 - smoothstep(0.081, 0.195, cycle))
	var duree := delta
	if pose != &"priere" and pose != &"debout" and pose != &"en_selle":
		duree *= rythme * (1.0 + 0.075 * sin(_temps * 1.41))
	arbre.advance(duree)
	if sobre and _niveau == 0:
		squelette.advance(delta)
	elif _niveau > 0 and _drape.active:
		_drape.suivre(squelette, delta, false)


func poser(nom: StringName) -> void:
	if not ETATS.has(nom):
		push_warning("Pose inconnue : %s" % nom)
		return
	pose = nom
	_pieds.oublier()
	if nom != &"debout":
		_marche = 0.0
		_changer(travail if nom == &"travail" else ETATS[nom])


## Décale son geste, pour que deux voisins posés au même instant ne bougent pas ensemble. À faire hors de vue : le geste saute.
func decaler() -> void:
	arbre.advance(0.0)
	arbre.advance(phase)


## Suite de la prière, à `depuis` secondes de son début (un tour dure 40 s et recommence) : debout, incliné, debout, prosterné,
## assis, prosterné. Donner à tous la même horloge ; qui arrive en retard rejoint le rang au bon moment.
func prier(depuis: float = 0.0) -> void:
	pose = &"priere"
	_pieds.oublier()
	_etat = &""
	_changer(&"priere")
	arbre.advance(0.0)
	arbre.advance(fposmod(depuis, 40.0))


## Tourne la tête et les yeux vers un point du monde. Un point derrière lui, ou aucun, et le regard revient devant.
func regarder(point: Vector3) -> void:
	_cible = point
	_vise = true


func ne_plus_regarder() -> void:
	_vise = false


static func foulee(v: float) -> float:
	for i in range(1, FOULEE.size()):
		if v <= FOULEE[i].x:
			return remap(v, FOULEE[i - 1].x, FOULEE[i].x, FOULEE[i - 1].y, FOULEE[i].y)
	return FOULEE[FOULEE.size() - 1].y * v / FOULEE[FOULEE.size() - 1].x


## Près : tout. Plus loin, ou dans le dos de la caméra : moins souvent, sans appuis, sans regard et sans étoffe calculée.
func _mesurer() -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var vers := global_position - cam.global_position
	var d := vers.length()
	var qualite := Reglages.qualite
	var priere := pose == &"priere"
	_visage = d < 6.5 or priere
	var limite := PORTEES_OMBRES[qualite]
	var ombre := priere or d < limite + (1.0 if _ombre else 0.0)
	_drape.tramer(_drape._effacement, 0.0 if priere else smoothstep(limite - 5.0, limite, d))
	if ombre != _ombre:
		_ombre = ombre
		_drape.maille.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_cadence_repos = 3 if d > 6.5 else (2 if d > 2.5 else 1)
	_drape.portee_complete = d <= PORTEES_TISSU[qualite]
	var n := 0
	while n < 3 and d > NIVEAUX[n]:
		n += 1
	if not priere and n == 0 and d > PORTEES_APPUIS[qualite]:
		n = 1
	# Une marge derrière la caméra laisse encore bouger les ombres proches.
	_hors_champ = not priere and d > 4.0 and vers.dot(cam.global_basis.z) > 2.0
	if d > 3.0 and -vers.dot(cam.global_basis.z) < 0.48 * d:
		n = 3
	if n <= 1 and d > 3.0 and pose != &"priere":
		if _tour % 24 == 0:
			_abrite = _derriere_mur(cam)
		if _abrite:
			n = 2
			_hors_champ = true
	else:
		_abrite = false
	var yeux := n == 0 and _visage
	if _yeux[0].active != yeux:
		_yeux[0].active = yeux
		_yeux[1].active = yeux
	if n == _niveau:
		return
	var change := (n == 0) != (_niveau == 0)
	_niveau = n
	if not change:
		return
	_pieds.oublier()
	_tete.active = n == 0
	_etoffe.active = traine and n == 0 and not _drape.active

func _derriere_mur(cam: Camera3D) -> bool:
	var espace := cam.get_world_3d().direct_space_state
	_sonde_mur.from = cam.global_position
	for i in range(-1, 2):
		var h := 0.35 if i == 0 else 1.8 * echelle
		_sonde_mur.to = global_position + Vector3.UP * h + cam.global_basis.x * (0.4 * i)
		if espace.intersect_ray(_sonde_mur).is_empty():
			return false
	return true


func _changer(etat: StringName) -> void:
	if etat == _etat:
		return
	_etat = etat
	if etat == &"priere":
		_souplesse.active = false
		_pieds.active = false
		_redresser.active = false
		_jambes.active = false
	arbre.set(P_ETAT, etat)


func _suivre_du_regard(delta: float) -> void:
	var haut := 1.62 * echelle
	var coup := sin(_lacet) + 0.29 * sin(3.2 * _lacet)
	var repos := Vector3(coup * 1.2 - 1.9 * _virage, haut - 0.35 + 0.13 * sin(_lacet * 1.8), -5.0)
	_lacet += delta * 0.37 * rythme
	var but := repos
	var voulu := 0.0
	if _vise:
		var l := to_local(_cible)
		if l.z < 0.35 * absf(l.x) and l.length() > 0.4:
			but = l
			voulu = 1.0
	_regard = move_toward(_regard, voulu, 2.4 * delta)
	if _visage and pose != &"priere":
		# Petites fixations entre les mouvements lents de la tête. L'écart
		# angulaire se réduit quand l'interlocuteur capte le regard.
		var fixation := tanh(11.0 * sin(_temps * 2.7 + 0.8 * sin(_temps * 1.33)))
		var angle := 0.044 * (1.0 - 0.79 * _regard)
		but += Vector3(fixation, 0.42 * tanh(9.0 * sin(_temps * 1.93)), 0.0) * angle * absf(but.z)
	_oeil.position = _oeil.position.lerp(but, 1.0 - exp(-7.0 * delta))
	var veille := 0.19 + 0.16 * absf(_virage) if pose == &"debout" else 0.0
	_tete.influence = lerpf(veille, 0.85, smoothstep(0.0, 1.0, _regard))
