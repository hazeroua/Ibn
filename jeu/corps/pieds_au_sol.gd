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
var chercher_sol := true
var exclus: Array[RID] = []
## Le sol se cherche un pas sur `pas_sonde` ; entre deux, la dernière réponse sert.
var pas_sonde := 1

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
var _rayon := PhysicsRayQueryParameters3D.new()
var _viser: PiedsAuSol


func _ready() -> void:
	_rayon.collision_mask = 1
	for p in cibles:
		_nc.append(get_node(p) as Node3D)
	for p in poles:
		_np.append(get_node(p) as Node3D)
	if role == Role.REDRESSER:
		_viser = get_node(autre) as PiedsAuSol


func _reperer(s: Skeleton3D) -> void:
	_bassin = s.find_bone("bassin")
	for c in COTES:
		_pieds.append(s.find_bone("pied" + c))
		_cuisses.append(s.find_bone("cuisse" + c))
		_tibias.append(s.find_bone("tibia" + c))


## Après un transport : les pieds oublient où ils étaient.
func oublier() -> void:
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
	if _bassin < 0:
		_reperer(s)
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
		if tenu:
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
	_descente = lerpf(_descente, bas, doux)
	if absf(_descente) > 0.0005:
		s.set_bone_pose_position(_bassin, s.get_bone_pose_position(_bassin) + Vector3(0.0, _descente, 0.0))
	for i in 2:
		var g := s.get_bone_global_pose(_pieds[i])
		g.origin.y -= _descente
		var hanche := s.get_bone_global_pose(_cuisses[i]).origin
		var genou := s.get_bone_global_pose(_tibias[i])
		var vers := genou.origin - (hanche + g.origin + Vector3(0.0, _descente, 0.0)) * 0.5
		if vers.length() < 0.02:
			vers = -s.get_bone_global_pose(_cuisses[i]).basis.z
		_np[i].transform = Transform3D(Basis.IDENTITY, genou.origin + vers.normalized() * 0.6)
		var but := g.origin + inverse.basis * _ecart[i] + Vector3(0.0, _haut[i] * inverse.basis.y.length(), 0.0)
		_nc[i].transform = Transform3D(Basis.IDENTITY, but)
		var incline := Basis(Quaternion(Vector3.UP, (inverse.basis * _pente[i]).normalized()))
		_voulue[i] = incline * Basis(Vector3.UP, _cap[i]) * g.basis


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
		_rayon.from = Vector3(ici.x, monde.origin.y + 0.45, ici.z)
		_rayon.to = Vector3(ici.x, monde.origin.y - 0.4, ici.z)
		_rayon.exclude = exclus
		var r := get_world_3d().direct_space_state.intersect_ray(_rayon)
		if not r.is_empty():
			var y: float = (r["position"] as Vector3).y
			h = clampf(y - monde.origin.y, -0.28, 0.32)
			n = r["normal"]
			if n.y < 0.75:
				n = Vector3.UP
		_sol[i] = h
		_normale[i] = n
	_haut[i] = lerpf(_haut[i], h, doux)
	_pente[i] = _pente[i].lerp(n, doux).normalized()
