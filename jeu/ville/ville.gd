extends Node3D
## Tunis dans ses murs, celle de la version Three.js. Tout est fabriqué d'avance dans res://fabrique/ (ville/outils/three) ;
## ici on pose les matières, le sol des rues, et on suit la distance d'affichage choisie par le joueur.

const MORCEAUX: Array[String] = ["quartiers", "series", "decors", "mosquees", "solides", "ecrans", "reperes"]
## Le sol des rues, un cheveu au-dessus de la terre.
const RUES := Vector2(352.0, 312.0)
const DEMI := Vector2(174.6, 154.6)

var _portees: Array[Vector2] = []
var _lointains: Array[GeometryInstance3D] = []


func _ready() -> void:
	for nom in MORCEAUX:
		var scene := load(Ambiance.FABRIQUE + nom + ".scn") as PackedScene
		if scene:
			add_child(scene.instantiate())
	Ambiance.habiller(self)
	_poser_rues()
	for n in find_children("*", "GeometryInstance3D", true, false):
		var i := n as GeometryInstance3D
		if i.visibility_range_end > 0.0 or i.visibility_range_begin > 0.0:
			_lointains.append(i)
			_portees.append(Vector2(i.visibility_range_begin, i.visibility_range_end))
	# Prête dès le premier passage : sinon les premiers trajets ne connaissent que le dehors.
	for n in find_children("*", "NavigationRegion3D", true, false):
		NavigationServer3D.region_set_use_async_iterations((n as NavigationRegion3D).get_rid(), false)
	Reglages.change.connect(_regler)
	_regler()


func _regler() -> void:
	var f: float = Reglages.niveau()["distance"]
	for k in _lointains.size():
		_lointains[k].visibility_range_begin = _portees[k].x * f
		_lointains[k].visibility_range_end = _portees[k].y * f


func _poser_rues() -> void:
	var plaque := PlaneMesh.new()
	plaque.size = RUES
	plaque.subdivide_width = 21
	plaque.subdivide_depth = 19
	plaque.material = Ambiance.matiere(&"rue")
	var i := MeshInstance3D.new()
	i.name = "Rues"
	i.mesh = plaque
	i.position.y = Monde.SOL_TUNIS + 0.012
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(i)
	var corps := StaticBody3D.new()
	corps.name = "Sol"
	corps.collision_layer = Monde.COUCHE_DECOR
	corps.collision_mask = 0
	var forme := BoxShape3D.new()
	forme.size = Vector3(DEMI.x * 2.0, 1.0, DEMI.y * 2.0)
	var c := CollisionShape3D.new()
	c.shape = forme
	c.position.y = Monde.SOL_TUNIS - 0.5
	corps.add_child(c)
	add_child(corps)
