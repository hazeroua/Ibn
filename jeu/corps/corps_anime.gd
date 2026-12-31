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
## Geste de `poser(&"travail")`, selon le métier.
var travail := &"marteler"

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
var _tour := 0
var _attente := 0.0
var _immobile := 0.0
var _calme := false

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
	_changer(&"sol")
	var p := get_parent() as CollisionObject3D
	if p:
		_pieds.exclus = [p.get_rid()]
	_etoffe.active = traine
	if sobre:
		# Sans pose nouvelle, ni appuis, ni regard, ni étoffe : un corps en réserve ne coûte rien
		squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
		_pieds.pas_sonde = 4
	_tour = int(phase * 60.0)
	if phase > 0.0:
		arbre.advance(phase)


static func _couleur_heros(code: String) -> Vector3:
	var c := Color(code).srgb_to_linear()
	return Vector3(c.r, c.g, c.b)


## vitesse_locale : dans le repère du corps, -Z devant.
func animer(vitesse_locale: Vector3, au_sol: bool, delta: float) -> void:
	var v := Vector2(vitesse_locale.x, vitesse_locale.z).length() / echelle
	_vitesse = move_toward(_vitesse, v, 14.0 * delta)
	_en_l_air = 0.0 if au_sol else _en_l_air + delta
	if pose == &"debout":
		_changer(&"air" if _en_l_air > 0.09 else &"sol")
		if _etat == &"air":
			var a: float = arbre.get(P_AIR)
			arbre.set(P_AIR, lerpf(a, smoothstep(2.5, -3.5, vitesse_locale.y), 1.0 - exp(-9.0 * delta)))
		var sens := -1.0 if vitesse_locale.z > 0.6 * v and v > 0.1 else 1.0
		arbre.set(P_VITESSE, _vitesse)
		arbre.set(P_BOUGE, smoothstep(0.04, 0.5, _vitesse))
		arbre.set(P_CADENCE, sens * _vitesse / foulee(_vitesse))
	elif pose == &"en_selle":
		var g := smoothstep(3.5, 7.0, v)
		arbre.set(P_SELLE, g)
		arbre.set(P_TROT, lerpf(clampf(v * 0.6, 0.15, 1.0), 1.9, g))
	if global_position.distance_squared_to(_place) > 1.0:
		_pieds.oublier()
	_place = global_position
	if sobre:
		_attente += delta
		_tour += 1
		if _tour % 16 == 0:
			_mesurer()
		# Un geste sur place peut être échantillonné moins souvent au loin.
		var cadence := CADENCES[_niveau]
		if _niveau >= 2 and pose != &"debout":
			cadence *= 2
		if _tour % cadence != 0:
			return
		delta = _attente
		_attente = 0.0
	var debout := pose == &"debout" and _etat == &"sol" and _niveau == 0
	if sobre and debout:
		# Immobile sur du plat depuis un moment : ses pieds tiennent sans aide
		_immobile = _immobile + delta if _vitesse < 0.02 else 0.0
		if _immobile > 0.8 and (_calme or _pieds.au_repos()):
			_calme = true
			debout = false
		else:
			_calme = false
	_pieds.actif_sol = debout
	_jambes.active = debout
	_pieds.active = debout
	_redresser.active = debout
	if _niveau == 0:
		_suivre_du_regard(delta)
	arbre.advance(delta)
	if sobre and _niveau == 0:
		squelette.advance(delta)


func poser(nom: StringName) -> void:
	if not ETATS.has(nom):
		push_warning("Pose inconnue : %s" % nom)
		return
	pose = nom
	_pieds.oublier()
	if nom != &"debout":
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
	var n := 0
	while n < 3 and d > NIVEAUX[n]:
		n += 1
	if d > 4.0 and vers.dot(cam.global_basis.z) > 0.0:
		n = maxi(n, 2)
	if n == _niveau:
		return
	var change := (n == 0) != (_niveau == 0)
	_niveau = n
	if not change:
		return
	_pieds.oublier()
	_tete.active = n == 0
	_yeux[0].active = n == 0
	_yeux[1].active = n == 0
	_etoffe.active = traine and n == 0


func _changer(etat: StringName) -> void:
	if etat == _etat:
		return
	_etat = etat
	arbre.set(P_ETAT, String(etat))


func _suivre_du_regard(delta: float) -> void:
	var haut := 1.62 * echelle
	var repos := Vector3(sin(_lacet) * 1.2, haut - 0.35, -5.0)
	_lacet += delta * 0.37
	var but := repos
	var voulu := 0.0
	if _vise:
		var l := to_local(_cible)
		if l.z < 0.35 * absf(l.x) and l.length() > 0.4:
			but = l
			voulu = 1.0
	_regard = move_toward(_regard, voulu, 2.4 * delta)
	_oeil.position = _oeil.position.lerp(but, 1.0 - exp(-7.0 * delta))
	_tete.influence = smoothstep(0.0, 1.0, _regard) * 0.85
