extends RefCounted

const HAUTEURS: Array[float] = [1.75, 1.0, 0.2]
var _regard := PhysicsRayQueryParameters3D.new()

func _init() -> void:
	_regard.collision_mask = Monde.COUCHE_DECOR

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
