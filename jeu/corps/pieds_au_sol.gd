class_name PiedsAuSol
extends SkeletonModifier3D
## Donne aux jambes leurs cibles : le pied qui porte reste où il s'est posé, et suit la pente ou la marche.
## Trois nœuds se suivent sous le squelette : celui-ci (VISER), TwoBoneIK3D (le moteur plie), puis le même en REDRESSER.

enum Role { VISER, REDRESSER }

const COTES: Array[String] = ["G", "D"]
## Points de la semelle : talon et plante, dans le repère du pied au repos.
const TALON := Vector3(0.0, -0.085, 0.055)
const PLANTE := Vector3(0.0, -0.085, -0.095)
const CONTACT := 0.014
const LACHE := 0.26
## Un pied posé tourne d'autant contre le corps, au plus.
const CAP_MAX := 0.75

@export var role := Role.VISER
@export var cibles: Array[NodePath] = []
@export var poles: Array[NodePath] = []
@export var autre: NodePath

## Réglés par le corps : le sol n'est cherché que lorsque les pieds y sont.
var actif_sol := false
var heros := false
var chercher_sol := true
## Le sol se cherche un pas sur `pas_sonde` ; entre deux, la dernière réponse sert.
var pas_sonde := 1
var poids := Vector3.ZERO
var roulis := 0.0
var vitesse := 0.0

var _pieds: Array[int] = []
var _cuisses: Array[int] = []
var _tibias: Array[int] = []
var _bassin := -1
var _nc: Array[Node3D] = []
var _np: Array[Node3D] = []
var _ancre: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var _pose: Array[bool] = [false, false]
var _ecart: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var _haut: Array[float] = [0.0, 0.0]
var _cap: Array[float] = [0.0, 0.0]
var _lacet := INF
var _tour := 0
var _sol: Array[float] = [0.0, 0.0]
var _normale: Array[Vector3] = [Vector3.UP, Vector3.UP]
var _pente: Array[Vector3] = [Vector3.UP, Vector3.UP]
var _voulue: Array[Basis] = [Basis.IDENTITY, Basis.IDENTITY]
var _sur_talon: Array[bool] = [false, false]
var _descente := 0.0
var _rayon: RayCast3D
var _pas := -1
var _progression := 0.0
var _depart := Vector3.ZERO
var _angle_depart := 0.0
var _buts: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var _viser: PiedsAuSol


func _ready() -> void:
	_reperer(get_skeleton())
	if role == Role.REDRESSER:
		_viser = get_node(autre) as PiedsAuSol
		return
	_rayon = RayCast3D.new()
	_rayon.enabled = false
	_rayon.collision_mask = 1
	_rayon.top_level = true
	_rayon.target_position = Vector3.DOWN * 0.85
	add_child(_rayon)
	for p in cibles:
		_nc.append(get_node(p) as Node3D)
	for p in poles:
		_np.append(get_node(p) as Node3D)


func exclure(corps: CollisionObject3D) -> void:
	_rayon.add_exception(corps)


func _reperer(s: Skeleton3D) -> void:
	_bassin = s.find_bone("bassin")
	for c in COTES:
		_pieds.append(s.find_bone("pied" + c))
		_cuisses.append(s.find_bone("cuisse" + c))
		_tibias.append(s.find_bone("tibia" + c))


## Après un transport : les pieds oublient où ils étaient.
func oublier() -> void:
	_pas = -1
	for i in 2:
		_pose[i] = false
		_ecart[i] = Vector3.ZERO
		_haut[i] = 0.0
		_cap[i] = 0.0
	_lacet = INF
	_descente = 0.0


func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	if s == null:
		return
	if role == Role.VISER:
		_chercher(s, delta)
	else:
		for i in 2:
			var g := s.get_bone_global_pose(_pieds[i])
			s.set_bone_global_pose(_pieds[i], Transform3D(_viser._voulue[i], g.origin))


func _chercher(s: Skeleton3D, delta: float) -> void:
	var monde := s.global_transform
	var inverse := monde.affine_inverse()
	var doux := 1.0 - exp(-14.0 * delta)
	var bas := 0.0
	_tour += 1
	var lacet := monde.basis.get_euler().y
	var tourne := 0.0 if _lacet == INF else wrapf(lacet - _lacet, -PI, PI)
	_lacet = lacet
	for i in 2:
		var g := s.get_bone_global_pose(_pieds[i])
		var t := g * TALON
		var p := g * PLANTE
		var porte := t if t.y < p.y else p
		var tenu := actif_sol and porte.y < CONTACT
		var cheville := monde * g.origin
		# En pivot ou en fin de marche, ramener les pieds un à un. Le second
		# reste ancré tant que le premier n'a pas fini son petit arc.
		var leve := 0.0
		if heros and t.y < p.y and g.origin.z < -0.16 and vitesse < 3.4:
			# Amortir les derniers millimètres autour du talon. La plante
			# se rabat selon le film, sans modifier l'ancre horizontale.
			var appui := smoothstep(0.35, 0.9, vitesse) * (1.0 - smoothstep(2.0, 3.4, vitesse))
			leve = -t.y * (1.0 - smoothstep(0.0, CONTACT, t.y)) * appui
		if _pas < 0 and tenu and vitesse < 0.24 and (absf(_cap[i]) > 0.38 or _ecart[i].length() > 0.075):
			_pas = i
			_progression = 0.0
			_depart = cheville + _ecart[i]
			_angle_depart = lacet + _cap[i]
		if _pas == i:
			_progression = minf(1.0, _progression + delta * 4.8)
			leve = 0.048 * sin(PI * _progression)
			var retour := smoothstep(0.0, 1.0, _progression)
			_ecart[i] = ((_depart - cheville) * Vector3(1, 0, 1)).limit_length(LACHE) * (1.0 - retour)
			_cap[i] = clampf(angle_difference(lacet, _angle_depart), -CAP_MAX, CAP_MAX) * (1.0 - retour)
			tenu = false
			if _progression >= 1.0:
				_pas = -1
		elif tenu:
			# Le corps tourne, la semelle non
			_cap[i] = clampf(_cap[i] - tourne, -CAP_MAX, CAP_MAX)
			var vire := Basis(Vector3.UP, _cap[i])
			if _pose[i]:
				# L'écart qui garde en place le point d'appui de l'image d'avant ; puis l'appui passe du talon à la plante sans saut
				var e := _ancre[i] - cheville - vire * (monde * (t if _sur_talon[i] else p) - cheville)
				e.y = 0.0
				_ecart[i] = e.limit_length(LACHE)
			_ancre[i] = cheville + _ecart[i] + vire * (monde * porte - cheville)
		else:
			var rend := 1.0 - exp(-11.0 * delta)
			_ecart[i] = _ecart[i].lerp(Vector3.ZERO, rend)
			_cap[i] = lerpf(_cap[i], 0.0, rend)
		_pose[i] = tenu
		var ici := cheville + Basis(Vector3.UP, _cap[i]) * (monde * porte - cheville)
		_sur_talon[i] = t.y < p.y
		_sonder(i, monde, ici + _ecart[i], doux)
		bas = minf(bas, _haut[i] * inverse.basis.y.length())
		_buts[i] = g.origin + inverse.basis * _ecart[i] + Vector3.UP * (_haut[i] * inverse.basis.y.length() + leve)
		var incline := Basis(Quaternion(Vector3.UP, (inverse.basis * _pente[i]).normalized()))
		_voulue[i] = incline * Basis(Vector3.UP, _cap[i]) * g.basis
	_descente = lerpf(_descente, bas, doux)
	# Les cibles sont déjà mémorisées. Déplacer le bassin ne les entraîne plus.
	s.set_bone_pose_position(_bassin, s.get_bone_pose_position(_bassin) + poids + Vector3.UP * _descente)
	s.set_bone_pose_rotation(_bassin, Quaternion(Vector3.BACK, roulis) * s.get_bone_pose_rotation(_bassin))
	for i in 2:
		var g := s.get_bone_global_pose(_pieds[i])
		var hanche := s.get_bone_global_pose(_cuisses[i]).origin
		var genou := s.get_bone_global_pose(_tibias[i])
		var vers := genou.origin - (hanche + g.origin) * 0.5
		if vers.length() < 0.02:
			vers = -s.get_bone_global_pose(_cuisses[i]).basis.z
		_np[i].transform = Transform3D(Basis.IDENTITY, genou.origin + vers.normalized() * 0.6)
		_nc[i].transform = Transform3D(Basis.IDENTITY, _buts[i])


## Rien à corriger : le sol est plat sous lui, les pieds sont là où le geste les met.
func au_repos() -> bool:
	return absf(_haut[0]) < 0.006 and absf(_haut[1]) < 0.006 and _ecart[0].length_squared() < 0.0001 and _ecart[1].length_squared() < 0.0001 and absf(_cap[0]) < 0.02 and absf(_cap[1]) < 0.02


## Hauteur et pente du sol sous le pied, par rapport au pied du corps.
func _sonder(i: int, monde: Transform3D, ici: Vector3, doux: float) -> void:
	var h := 0.0
	var n := Vector3.UP
	if actif_sol and chercher_sol and (_tour + i) % pas_sonde != 0:
		h = _sol[i]
		n = _normale[i]
	elif actif_sol and chercher_sol:
		_rayon.global_position = Vector3(ici.x, monde.origin.y + 0.45, ici.z)
		_rayon.force_raycast_update()
		if _rayon.is_colliding():
			var y := _rayon.get_collision_point().y
			h = clampf(y - monde.origin.y, -0.28, 0.32)
			n = _rayon.get_collision_normal()
			if n.y < 0.75:
				n = Vector3.UP
		_sol[i] = h
		_normale[i] = n
	_haut[i] = lerpf(_haut[i], h, doux)
	_pente[i] = _pente[i].lerp(n, doux).normalized()
