class_name GuideCheval
extends RefCounted
## Trouve un chemin pour une bête : la navigation du monde (couche `betes`), ou à défaut une grille du moteur,
## remplie en plusieurs pas de physique pour ne jamais faire d'à-coup.

const COUCHE := 2
const PAR_PAS := 120
var _vide := PackedVector3Array()

var _grille := AStarGrid2D.new()
var _requete: ShapeCast3D
var _forme := SphereShape3D.new()
var _de := Vector3.ZERO
var _vers := Vector3.ZERO
var _rang := -1


func preparer(parent: Node3D) -> void:
	_requete = ShapeCast3D.new()
	_requete.enabled = false
	_requete.target_position = Vector3.ZERO
	_requete.max_results = 1
	_forme.radius = 0.72
	_requete.shape = _forme
	_requete.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	parent.add_child(_requete)
	_grille.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES


static func plat(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


## Chemin par la navigation du monde ; vide si elle manque ou ne relie pas les deux points.
static func par_navigation(monde: World3D, de: Vector3, vers: Vector3) -> PackedVector3Array:
	var carte := monde.navigation_map
	if NavigationServer3D.map_get_iteration_id(carte) == 0:
		return PackedVector3Array()
	var c := NavigationServer3D.map_get_path(carte, de, vers, true, COUCHE)
	if c.size() < 2 or plat(c[0], de) > 3.0 or plat(c[-1], vers) > 4.0:
		return PackedVector3Array()
	return c


func chercher(de: Vector3, vers: Vector3) -> void:
	_de = de
	_vers = vers
	_rang = 0
	var milieu := (de + vers) * 0.5
	var cote := clampi(int(maxf(absf(de.x - vers.x), absf(de.z - vers.z))) + 36, 36, 90)
	@warning_ignore("integer_division")
	_grille.region = Rect2i(roundi(milieu.x) - cote / 2, roundi(milieu.z) - cote / 2, cote, cote)
	_grille.update()
	_grille.fill_solid_region(_grille.region, false)


func cherche() -> bool:
	return _rang >= 0


func abandonner() -> void:
	_rang = -1


## À chaque pas de physique tant que `cherche()` : rend le chemin quand la grille est pleine.
func continuer() -> PackedVector3Array:
	var r := _grille.region
	var fin := mini(_rang + PAR_PAS, r.get_area())
	while _rang < fin:
		@warning_ignore("integer_division")
		var c := r.position + Vector2i(_rang % r.size.x, _rang / r.size.x)
		_requete.position = _au_sol(c) + Vector3.UP * 1.05
		_requete.force_shapecast_update()
		if _requete.is_colliding():
			_grille.set_point_solid(c)
		_rang += 1
	if _rang < r.get_area():
		return _vide
	_rang = -1
	var chemin := PackedVector3Array()
	for c in _grille.get_id_path(_libre(_de), _libre(_vers), true):
		chemin.append(_au_sol(c))
	return chemin


func _au_sol(c: Vector2i) -> Vector3:
	var p := Vector3(c.x, 0.0, c.y)
	var t := clampf(plat(p, _de) / maxf(plat(_de, _vers), 0.1), 0.0, 1.0)
	p.y = lerpf(_de.y, _vers.y, t)
	var h := Monde.hauteur(p.x, p.z)
	if absf(h - p.y) < 3.0:
		p.y = h
	return p


## La case libre la plus proche d'un point.
func _libre(p: Vector3) -> Vector2i:
	var c := Vector2i(roundi(p.x), roundi(p.z))
	for r in 5:
		for y in range(-r, r + 1):
			for x in range(-r, r + 1):
				var d := c + Vector2i(x, y)
				if maxi(absi(x), absi(y)) == r and _grille.is_in_boundsv(d) and not _grille.is_point_solid(d):
					return d
	return c
