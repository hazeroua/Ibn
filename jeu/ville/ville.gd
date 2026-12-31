extends Node3D
## Tunis dans ses murs, celle de la version Three.js. Tout est fabriqué d'avance dans res://fabrique/ (ville/outils/three) ;
## ici on pose les matières, le sol des rues, et on suit la distance d'affichage choisie par le joueur.

const MORCEAUX: Array[String] = ["quartiers", "series", "decors", "mosquees", "solides", "ecrans", "reperes"]
## Emprise des rues et de leur collision.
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
	var ressources := load("res://ville/reliefs.res") as Planches
	preload("res://ville/grimpantes.gd").planter(self, ressources)
	_poser_rues(ressources.images[0])
	# chantier.js : shadowSide = DoubleSide. Les pans de mur et certains toits ne sont
	# qu'une face. Pour la passe d'ombre seule, inutile de charger la matière du crépi.
	var masque := StandardMaterial3D.new()
	masque.cull_mode = BaseMaterial3D.CULL_DISABLED
	masque.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	for n in find_children("*", "GeometryInstance3D", true, false):
		var i := n as GeometryInstance3D
		if i.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			i.material_override = masque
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


func _poser_rues(nappe: Image) -> void:
	var mat := Ambiance.matiere(&"rue")
	var relief := ImageTexture.create_from_image(nappe)
	mat.set_shader_parameter(&"nappe", relief)
	var menus := Ambiance.matiere(&"menu")
	menus.set_shader_parameter(&"nappe", relief)
	menus.set_shader_parameter(&"sol_tunis", Monde.SOL_TUNIS)
	# Les quatre grilles de sol_nappe.js suivent la caméra dans le nuanceur.
	var plaque := PlaneMesh.new()
	plaque.size = Vector2(192, 192)
	plaque.subdivide_width = 191
	plaque.subdivide_depth = 191
	plaque.material = mat
	for niveau in 5:
		var i := MeshInstance3D.new()
		i.name = "Rues%d" % niveau
		if niveau == 4:
			var fond := PlaneMesh.new()
			fond.size = RUES
			fond.subdivide_width = 87
			fond.subdivide_depth = 77
			fond.material = mat
			i.mesh = fond
		else:
			i.mesh = plaque
		i.set_instance_shader_parameter(&"niveau", float(niveau))
		i.position.y = Monde.SOL_TUNIS
		i.custom_aabb = AABB(Vector3(-176, -4, -156), Vector3(352, 5, 312))
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(i)
	var corps := StaticBody3D.new()
	corps.name = "Sol"
	corps.collision_layer = Monde.COUCHE_DECOR
	corps.collision_mask = 0
	# Même relief sous les pieds, sans la hauteur de l'eau.
	const PAS := 0.125
	var marge := roundi((RUES.x * 0.5 - DEMI.x) / PAS)
	var fond := nappe.get_region(Rect2(marge, marge, nappe.get_width() - 2 * marge, nappe.get_height() - 2 * marge))
	fond.convert(Image.FORMAT_RF)
	# Jolt conserve une carte de hauteurs compacte si elle est carrée.
	var cote := fond.get_width()
	var carre := Image.create_empty(cote, cote, false, Image.FORMAT_RF)
	carre.fill(Color(NAN, 0, 0))
	carre.blit_rect(fond, Rect2i(Vector2i.ZERO, fond.get_size()), Vector2i(0, (cote - fond.get_height()) >> 1))
	var forme := HeightMapShape3D.new()
	forme.update_map_data_from_image(carre, 0.0, 1.0 / PAS)
	var c := CollisionShape3D.new()
	c.shape = forme
	c.scale = Vector3.ONE * PAS
	c.position.y = Monde.SOL_TUNIS + 0.03
	corps.add_child(c)
	add_child(corps)
