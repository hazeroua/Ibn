extends Node

const HAUTEURS: Array[float] = [1.75, 1.0, 0.2]
var _regard := PhysicsRayQueryParameters3D.new()
var _origine := Vector3.ZERO
var _axe := Vector3.ZERO
var _longueur := 0.0
var _hauteur := 0.0

func _init() -> void:
	_regard.collision_mask = Monde.COUCHE_DECOR
	process_priority = 101 # Après la caméra à l'épaule, même à faible cadence.


func _process(_delta: float) -> void:
	var foule := get_parent() as Foule
	if not foule._pret or not Monde.heros:
		return
	var h := Monde.heros.get_global_transform_interpolated().origin
	cadrer(get_viewport().get_camera_3d(), h)
	for p in foule.gens:
		if p.etat == PassantFoule.Etat.RESERVE:
			continue
		var fondu := 0.0
		if p.etat != PassantFoule.Etat.RANG and p.global_position.distance_squared_to(h) < 64.0:
			var q := p.get_global_transform_interpolated().origin
			var e := ecart(q)
			if e != Vector3.INF:
				fondu = 1.0 - smoothstep(0.32, 0.81, e.length())
		if fondu != p.corps._drape._effacement:
			p.tramer(fondu)


## Segment réel, y compris le décalage d'épaule et le recul réduit par un mur.
func cadrer(cam: Camera3D, sujet: Vector3) -> void:
	_longueur = 0.0
	if not cam or cam != Monde.camera:
		return
	_origine = sujet
	_axe = cam.global_position - sujet
	_hauteur = _axe.y
	_axe.y = 0.0
	_longueur = _axe.length()
	if _longueur > 0.01:
		_axe /= _longueur


## Distance ramenée à la largeur du couloir, plus large près de l’objectif.
func ecart(p: Vector3) -> Vector3:
	if _longueur < 0.35:
		return Vector3.INF
	var r := p - _origine
	var u := r.dot(_axe)
	if u < 0.04 or u > _longueur + 2.0:
		return Vector3.INF
	var t := clampf(u / _longueur, 0.0, 1.0)
	if r.y + 2.35 < lerpf(0.15, _hauteur, t) or r.y > lerpf(1.95, _hauteur, t) + 0.35:
		return Vector3.INF
	r.y = 0.0
	var ecart_axe := r - _axe * (t * _longueur)
	return ecart_axe / (1.0 + 0.85 * smoothstep(0.25, 0.85, t))


func travers() -> Vector3:
	return Vector3(-_axe.z, 0.0, _axe.x)

## Conserver toute la silhouette, y compris les vêtements et les objets portés.
func dans_le_champ(cam: Camera3D, p: Vector3) -> bool:
	if not cam:
		return false
	for plan in cam.get_frustum():
		if plan.distance_to(p + Vector3.UP) > 1.65:
			return false
	return true

## Tester aussi les bords du manteau, les pieds et la coiffe. Seuls les murs
## fixes peuvent cacher quelqu'un, jamais le dos d'un autre passant.
func protege(cam: Camera3D, p: Vector3) -> bool:
	if not dans_le_champ(cam, p):
		return false
	if cam.global_position.distance_squared_to(p) < 16.0:
		return true
	var espace := cam.get_world_3d().direct_space_state
	var cote := cam.global_basis.x
	_regard.from = cam.global_position
	for h: float in [0.08, 0.15, 0.55, 0.9, 1.3, 1.65, 2.1]:
		for x: float in [0.0, -0.28, 0.28, -0.65, 0.65]:
			_regard.to = p + Vector3.UP * h + cote * x
			if espace.intersect_ray(_regard).is_empty():
				return true
	return false

## Les rangs à l'intérieur de la mosquée peuvent se remplir derrière ses murs.
func vu(cam: Camera3D, p: Vector3) -> bool:
	if not cam:
		return false
	var o := cam.global_position
	var d := p + Vector3.UP - o
	if d.length_squared() < 25.0:
		return true
	if not dans_le_champ(cam, p):
		return false
	var espace := cam.get_world_3d().direct_space_state
	var cote := Vector3(-d.z, 0.0, d.x).normalized() * 0.4
	_regard.from = o
	for haut in HAUTEURS:
		for i in range(-1, 2):
			_regard.to = p + Vector3.UP * haut + cote * i
			if espace.intersect_ray(_regard).is_empty():
				return true
	return false
