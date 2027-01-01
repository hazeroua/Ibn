extends Node3D
## Tunis dans ses murs, celle de la version Three.js. Tout est fabriqué d'avance dans res://fabrique/ (ville/outils/three) ;
## ici on pose les matières, le sol des rues, et on suit la distance d'affichage choisie par le joueur.

const LIES := {"solides":"assises","quartiers":"quartiers_lies","decors":"decors_lies"}
const MORCEAUX: Array[String] = ["quartiers", "series", "decors", "mosquees", "solides", "ecrans", "reperes"]
## Emprise des rues et de leur collision.
@export var nappe_rues: Vector2
@export var demi_emprise: Vector2

var _portees: Array[Vector2] = []
var _lointains: Array[GeometryInstance3D] = []
var _series: Array[MultiMeshInstance3D] = []
var _rayons := PackedFloat32Array()
var _simple: ShaderMaterial


func _ready() -> void:
	var corriger: bool = not get_meta(&"temoin",false) and ResourceLoader.exists("res://ville/assemblage.res")
	var lies := LIES.duplicate()
	if ResourceLoader.exists("res://ville/series_liees.scn"):
		lies["series"] = "series_liees"
	for fichier: String in lies.values():
		corriger = corriger and ResourceLoader.exists("res://ville/"+fichier+".scn")
	# Lire et décompresser en parallèle. Instancier dans l'ordre initial, sur le fil principal.
	var silhouettes: Dictionary[MeshInstance3D,NodePath] = {}
	var en_cours := {}
	var planches := {}
	if corriger:
		for nom in MORCEAUX:
			var fichier := "res://ville/"+str(lies[nom])+".scn" if lies.has(nom) else Ambiance.FABRIQUE+nom+".scn"
			if ResourceLoader.load_threaded_request(fichier, "PackedScene") == OK:
				en_cours[fichier] = true
		# La décompression des planches se recouvre avec l'instanciation des rues.
		for nom: String in ["pierres","reliefs","mosquee_couleurs","mosquee_reliefs","matieres_couleurs","matieres_reliefs","scans_reliefs","scans_couleurs"]:
			var chemin := ("res://ville/" if nom in ["pierres","reliefs"] else Ambiance.FABRIQUE)+nom+".res"
			if ResourceLoader.load_threaded_request(chemin) == OK:
				planches[chemin] = null
	for nom in MORCEAUX:
		var chemin := Ambiance.FABRIQUE + nom + ".scn"
		if corriger and lies.has(nom):
			chemin = "res://ville/"+str(lies[nom])+".scn"
		var scene := (ResourceLoader.load_threaded_get(chemin) if en_cours.has(chemin) else load(chemin)) as PackedScene
		if scene:
			var morceau := scene.instantiate()
			if nom in ["series", "decors", "mosquees"]:
				# Lots immobiles : interpoler imposerait une relecture GPU par lot.
				morceau.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
			if nom == "reperes":
				# Le marché fournit les deux régions complètes, tables de fruits comprises.
				for region in morceau.find_children("*", "NavigationRegion3D", true, false):
					region.free()
			add_child(morceau)
			if nom == "quartiers":
				_lier_silhouettes(morceau,silhouettes)
	add_child((load("res://ville/marche.scn") as PackedScene).instantiate())
	var etals := preload("res://ville/etals.scn").instantiate()
	add_child(etals)
	for table in etals.get_children():
		if table is StaticBody3D:
			table.add_to_group(&"petit_etal")
	for chemin: String in planches:
		planches[chemin] = ResourceLoader.load_threaded_get(chemin)
	Ambiance.habiller(self)
	_preparer_series()
	var debris := preload("res://ville/debris.gd").new()
	debris.repartir($Decors)
	$Decors.add_child(debris)
	var ressources := load("res://ville/reliefs.res") as Planches
	preload("res://ville/grimpantes.gd").planter(self, ressources)
	planches.clear()
	_poser_rues(ressources.images[0])
	# chantier.js : shadowSide = DoubleSide. Les pans de mur et certains toits ne sont
	# qu'une face. Pour la passe d'ombre seule, inutile de charger la matière du crépi.
	var masque := StandardMaterial3D.new()
	masque.cull_mode = BaseMaterial3D.CULL_DISABLED
	masque.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var series := $Series
	for n in find_children("*", "GeometryInstance3D", true, false):
		var i := n as GeometryInstance3D
		if i.get_parent() == series:
			continue
		if i.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			i.material_override = masque
		if i.visibility_range_end > 0.0 or i.visibility_range_begin > 0.0:
			_lointains.append(i)
			_portees.append(Vector2(i.visibility_range_begin, i.visibility_range_end))
	# Prête dès le premier passage : sinon les premiers trajets ne connaissent que le dehors.
	for n in find_children("*", "NavigationRegion3D", true, false):
		NavigationServer3D.region_set_use_async_iterations((n as NavigationRegion3D).get_rid(), false)
	preload("res://ville/fontaines.gd").new().poser(self)
	# Les bassins viennent de remplacer des maillages. Lier les niveaux
	# seulement une fois leur base définitive installée dans le moteur.
	for niveau: MeshInstance3D in silhouettes:
		niveau.visibility_parent = silhouettes[niveau]
	Reglages.change.connect(_regler)
	_regler()


# Un seul arbitre par seuil. Deux plages indépendantes laissent un trou
# à froid (marges inversées), même si les deux boîtes ont le même centre.
# Le parent lointain est sans limite. Quand Godot le juge trop proche,
# il rend la main au niveau suivant, en conservant sa propre hystérésis.
func _lier_silhouettes(quartiers: Node, liens: Dictionary[MeshInstance3D,NodePath]) -> void:
	for loin: MeshInstance3D in quartiers.get_children():
		if not loin.name.begins_with("loin_"):
			continue
		var cle := loin.name.trim_prefix("loin_")
		var parent := loin
		for prefixe: String in ["moyen_", "pres_"]:
			var n := quartiers.get_node_or_null(prefixe + cle) as MeshInstance3D
			if n:
				n.visibility_range_end = 0.0
				n.visibility_range_end_margin = 0.0
				liens[n] = n.get_path_to(parent)
				parent = n


func _regler() -> void:
	var f: float = Reglages.niveau()["distance"]
	for genre in [&"menu", &"rue"]:
		Ambiance.matiere(genre).set_shader_parameter(&"finesse", Reglages.qualite)
	for k in _lointains.size():
		_lointains[k].visibility_range_begin = _portees[k].x * f
		_lointains[k].visibility_range_end = _portees[k].y * f
	# Le moteur écarte les lots entiers. Le nuanceur choisit la finesse de chaque
	# objet, y compris quand son lot de loin regroupe plusieurs variantes proches.
	var echelle := maxf(0.75, f)
	for mat: ShaderMaterial in [Ambiance.matiere(&"serie"), _simple]:
		mat.set_shader_parameter(&"distance_serie", echelle)
	for k in _series.size():
		var i := _series[k]
		var marge := _rayons[k] + i.visibility_range_end_margin
		if i.material_override == _simple:
			i.visibility_range_begin = maxf(0.0, 16.0 * echelle - marge)
			i.visibility_range_end = 44.0 * echelle + marge
		else:
			i.visibility_range_end = 20.0 * echelle + marge


func _preparer_series() -> void:
	_simple = Ambiance.matiere(&"serie_loin")
	if has_meta(&"bornes_series") and get_meta(&"bornes_series").call($Series, $Decors, _simple, _series, _rayons):
		return
	for i: MultiMeshInstance3D in $Series.get_children():
		if i.visibility_range_begin > 0.0:
			i.material_override = _simple
		var m := i.multimesh
		var forme := m.mesh.get_aabb()
		var t := m.buffer
		var boite := AABB()
		var centres := AABB()
		for j in m.instance_count:
			var k := j * 20
			var axes := Basis(Vector3(t[k], t[k+4], t[k+8]), Vector3(t[k+1], t[k+5], t[k+9]), Vector3(t[k+2], t[k+6], t[k+10]))
			var p := Vector3(t[k+3], t[k+7], t[k+11])
			var b := Transform3D(axes, p) * forme
			boite = b if j == 0 else boite.merge(b)
			centres = AABB(p, Vector3.ZERO) if j == 0 else centres.expand(p)
		m.custom_aabb = boite
		var c := boite.get_center()
		_series.append(i)
		_rayons.append((c - centres.position).abs().max((centres.end - c).abs()).length())


## Les trois couronnes étaient des grilles pleines dont la partie centrale était
## enfouie. Garder la jupe de raccord, y compris le décalage d'un demi-pas du centre.
func _couronne(plaque: PlaneMesh) -> ArrayMesh:
	var a := plaque.get_mesh_arrays()
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var reste := PackedInt32Array()
	var largeur := plaque.subdivide_width + 1
	@warning_ignore("integer_division")
	var bord := largeur / 4 + 5
	for z in largeur:
		var debut := z * largeur * 6
		var fin := debut + largeur * 6
		if z < bord or z >= largeur - bord:
			reste.append_array(indices.slice(debut, fin))
		else:
			reste.append_array(indices.slice(debut, debut + bord * 6))
			reste.append_array(indices.slice(fin - bord * 6, fin))
	a[Mesh.ARRAY_INDEX] = reste
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	m.surface_set_material(0, plaque.material)
	return m


func _poser_rues(nappe: Image) -> void:
	var mat := Ambiance.matiere(&"rue")
	var relief := ImageTexture.create_from_image(nappe)
	mat.set_shader_parameter(&"nappe", relief)
	var menus := Ambiance.matiere(&"menu")
	# Les petits objets au sol emploient le même pavage que la rue.
	for cle: StringName in [&"bruit_ciel", &"bancs_ciel"]:
		menus.set_shader_parameter(cle, mat.get_shader_parameter(cle))
	menus.set_shader_parameter(&"nappe", relief)
	menus.set_shader_parameter(&"sol_tunis", Monde.SOL_TUNIS)
	# Les quatre grilles de sol_nappe.js suivent la caméra dans le nuanceur.
	var plaque := PlaneMesh.new()
	plaque.size = Vector2(96, 96)
	plaque.subdivide_width = 95
	plaque.subdivide_depth = 95
	plaque.material = mat
	var couronne := _couronne(plaque)
	for niveau in 5:
		var i := MeshInstance3D.new()
		i.name = "Rues%d" % niveau
		if niveau == 4:
			var fond := PlaneMesh.new()
			fond.size = nappe_rues
			fond.subdivide_width = roundi(nappe_rues.x/4)-1
			fond.subdivide_depth = roundi(nappe_rues.y/4)-1
			fond.material = mat
			i.mesh = fond
		else:
			i.mesh = plaque if niveau == 0 else couronne
		i.set_instance_shader_parameter(&"niveau", float(niveau))
		i.position.y = Monde.SOL_TUNIS
		i.custom_aabb = AABB(Vector3(-nappe_rues.x/2, -4, -nappe_rues.y/2), Vector3(nappe_rues.x, 5, nappe_rues.y))
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(i)
	var corps := StaticBody3D.new()
	corps.name = "Sol"
	corps.collision_layer = Monde.COUCHE_DECOR
	corps.collision_mask = 0
	# Même relief sous les pieds, sans la hauteur de l'eau.
	const PAS := 0.125
	var marge := roundi((nappe_rues.x * 0.5 - demi_emprise.x) / PAS)
	var fond := nappe.get_region(Rect2(marge, marge, nappe.get_width() - 2 * marge, nappe.get_height() - 2 * marge))
	fond.convert(Image.FORMAT_RF)
	# Jolt conserve une carte de hauteurs compacte si elle est carrée.
	var cote := fond.get_width()
	var carre := Image.create_empty(cote, cote, false, Image.FORMAT_RF)
	carre.fill(Color(NAN, 0, 0))
	carre.blit_rect(fond, Rect2i(Vector2i.ZERO, fond.get_size()), Vector2i(0, (cote - fond.get_height()) >> 1))
	var forme := HeightMapShape3D.new()
	forme.update_map_data_from_image(carre, -0.2 / PAS, 0.2 / PAS)
	var c := CollisionShape3D.new()
	c.shape = forme
	c.scale = Vector3.ONE * PAS
	c.position.y = Monde.SOL_TUNIS + 0.03
	corps.add_child(c)
	add_child(corps)
