extends Node3D
## Sondes réutilisées. Les résultats restent sur les nœuds, sans créer de tableau de contacts.
const DECOR := Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
var balai := ShapeCast3D.new()
var place := ShapeCast3D.new()
var _gens := ShapeCast3D.new()
var _rayon := RayCast3D.new()
var _boule := SphereShape3D.new()
var _etals := PackedVector3Array()
var _attente := 0.0
var _ralentir := 0.0
var _proches := false
var sols: Array[StringName] = [&"", &"", &"", &""]


func preparer(tronc: Shape3D) -> void:
	top_level = true
	global_transform = Transform3D.IDENTITY
	for sonde: ShapeCast3D in [balai, place, _gens]:
		sonde.enabled = false
		sonde.max_results = 1
		sonde.collision_mask = DECOR
		sonde.target_position = Vector3.ZERO
		add_child(sonde)
	balai.shape = _boule
	place.shape = tronc
	var foule := SphereShape3D.new()
	foule.radius = 2.45
	_gens.shape = foule
	_gens.collision_mask = Monde.COUCHE_PASSANTS
	_rayon.enabled = false
	_rayon.collision_mask = Monde.COUCHE_DECOR
	add_child(_rayon)
	for n: Node3D in get_tree().get_nodes_in_group(&"etal"):
		_etals.append(n.global_position)


func tient(t: Transform3D) -> bool:
	place.transform = t
	place.force_shapecast_update()
	return not place.is_colliding()


func voir(p: Vector3, axe: Vector3, portee: float, rayon: float) -> float:
	if not is_equal_approx(_boule.radius, rayon):
		_boule.radius = rayon
	balai.position = p
	balai.target_position = axe * portee
	balai.force_shapecast_update()
	if balai.is_colliding() and balai.get_collision_normal(0).y > 0.62:
		return portee
	return portee * balai.get_closest_collision_safe_fraction()


func libre(p: Vector3) -> bool:
	voir(p, Vector3.ZERO, 0.0, 0.3)
	return not balai.is_colliding()


func hauteur(p: Vector3, haut: float, bas: float) -> float:
	_rayon.position = p + Vector3.UP * haut
	_rayon.target_position = Vector3.DOWN * (haut + bas)
	_rayon.force_raycast_update()
	return _rayon.get_collision_point().y if _rayon.is_colliding() else Monde.hauteur(p.x, p.z)


func masque(de: Vector3, vers: Vector3) -> bool:
	_rayon.position = de
	_rayon.target_position = vers - de
	_rayon.hit_from_inside = true
	_rayon.force_raycast_update()
	_rayon.hit_from_inside = false
	return _rayon.is_colliding()


func sonder(a: AppuisCheval) -> void:
	for i in 4:
		var p := a.pinces[i]
		a.sols[i] = hauteur(p, 0.6, 0.9)
		a.normales[i] = _rayon.get_collision_normal() if _rayon.is_colliding() else Vector3.UP
		var objet := _rayon.get_collider()
		sols[i] = objet.get_meta(&"sol") if objet and objet.has_meta(&"sol") else &""


## Le freinage commence à une distance d'arrêt des étals ou d'un passant dans l'axe.
func au_pas(p: Vector3, avant: Vector3, vitesse: float, delta: float) -> bool:
	_attente -= delta
	_ralentir -= delta
	if _attente <= 0.0:
		_attente = 0.12
		var devant := avant * (1.0 + vitesse * vitesse / 17.0)
		_gens.position = p + Vector3.UP
		_gens.target_position = devant
		_gens.force_shapecast_update()
		_proches = _gens.is_colliding()
		if _proches:
			_ralentir = 0.72
		elif absf(p.y - Monde.SOL_TUNIS) < 6.0 and absf(p.x) < 200.0 and absf(p.z) < 185.0:
			for etal in _etals:
				if Geometry3D.get_closest_point_to_segment(etal, p, p + devant).distance_squared_to(etal) < 36.0:
					_ralentir = 0.55
					break
	return _ralentir > 0.0


func gens_proches() -> bool:
	return _proches


func franchissable(p: Vector3, axe: Vector3, bas: float, v: float, h: float, duree: float) -> bool:
	# La tête du cavalier doit passer, et il faut une vraie réception de l'autre côté.
	var fin := v * duree
	var ou := p + axe * fin
	var y := hauteur(ou, 1.65, 2.0)
	if absf(y - ou.y) > 0.52 or not _rayon.is_colliding() or _rayon.get_collision_normal().y < 0.8:
		return false
	var libre_bas := voir(p + Vector3.UP * (h + 0.53), axe, maxf(bas + 2.0, fin), 0.34)
	if libre_bas < maxf(bas + 2.0, fin) - 0.01:
		return false
	return voir(p + Vector3.UP * 3.48, axe, fin, 0.38) >= fin - 0.01
