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
var _reserve: Resource
var _colonnes_liees := false
var _simple: ShaderMaterial
var _fine: ShaderMaterial
var _marchandises: ShaderMaterial
var _ilots: Array[MeshInstance3D] = []
var _gabarits := PackedVector2Array()


func _ready() -> void:
	process_priority = 111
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
			if nom=="decors": _preparer_decors(morceau)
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
	_preparer_ilots()
	_preparer_series()
	var debris := preload("res://ville/debris.gd").new()
	debris.repartir($Decors)
	var ressources := load("res://ville/reliefs.res") as Planches
	preload("res://ville/grimpantes.gd").planter(self, ressources)
	planches.clear()
	_poser_rues(ressources.images[0])
	$Decors.add_child(debris)
	# chantier.js : shadowSide = DoubleSide. Les pans de mur et certains toits ne sont
	# qu'une face. Pour la passe d'ombre seule, inutile de charger la matière du crépi.
	var masque := StandardMaterial3D.new()
	masque.cull_mode = BaseMaterial3D.CULL_DISABLED
	masque.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_relier_pieces()
	preload("res://ville/fontaines.gd").new().poser(self)
	var series := $Series
	for n in find_children("*", "GeometryInstance3D", true, false):
		var i := n as GeometryInstance3D
		if i.has_meta(&"ombre_courte"): continue
		if i.get_parent() == series or i.has_meta(&"pavage"):
			continue
		if i.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			i.material_override = masque
		if i.visibility_range_end > 0.0 or i.visibility_range_begin > 0.0:
			_lointains.append(i)
			_portees.append(Vector2(i.visibility_range_begin, i.visibility_range_end))
			var boite := i.custom_aabb
			if not boite.has_surface(): boite = i.get_aabb()
			if i.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_ON and i.visibility_range_begin==0. and boite.size.y<2. and i is MeshInstance3D:
				var ombre := MeshInstance3D.new()
				ombre.mesh = i.mesh
				ombre.transform = i.transform
				_ombre_courte(ombre)
				i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				i.get_parent().add_child(ombre)
			if not boite.has_surface() and i is MultiMeshInstance3D:
				boite = _mesurer(i as MultiMeshInstance3D)
				i.custom_aabb = boite
			_gabarits.append(Vector2(boite.size.y,boite.size.length()*.5))
	# Prête dès le premier passage : sinon les premiers trajets ne connaissent que le dehors.
	for n in find_children("*", "NavigationRegion3D", true, false):
		NavigationServer3D.region_set_use_async_iterations((n as NavigationRegion3D).get_rid(), false)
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


# Les deux colonnes de la scène ont des marges indépendantes à 11 m.
func _relier_pieces() -> void:
	if _colonnes_liees: return
	for n: Node in find_children("c*","MultiMeshInstance3D",true,false):
		var pres := n as MultiMeshInstance3D
		if pres.multimesh.mesh.surface_get_material(0)!=Ambiance.matiere(&"mosquee_piece"):
			continue
		var loin := n.get_parent().get_node_or_null("l"+n.name.substr(1)) as MultiMeshInstance3D
		if loin:
			var boite := _mesurer(pres).merge(_mesurer(loin))
			pres.custom_aabb = boite
			loin.custom_aabb = boite
			pres.visibility_range_end = 0.
			pres.visibility_range_end_margin = 0.
			pres.visibility_parent = pres.get_path_to(loin)


func _mesurer(i: MultiMeshInstance3D) -> AABB:
	var m := i.multimesh
	var t := m.buffer
	var boite := AABB()
	var forme := m.mesh.get_aabb()
	if t.is_empty(): return forme
	var pas := t.size()/maxi(1,m.instance_count)
	# Le serveur sans affichage ne restitue pas tous les tampons graphiques.
	if pas < 12:
		return i.custom_aabb if i.custom_aabb.has_volume() else m.get_aabb()
	for k in m.instance_count:
		var b := SemisTerre.pose(t,k*pas)*forme
		boite = b if k==0 else boite.merge(b)
	return boite


## Changer les bases avant l'entrée dans le monde. Après add_child,
## chaque changement d'un lot réveille les dépendances de visibilité.
func _preparer_decors(decors: Node) -> void:
	const FICHIER := "res://principal/lointains.res"
	if not ResourceLoader.exists(FICHIER) or decors.scene_file_path.is_empty(): return
	var reserve := load(FICHIER)
	if reserve.get_meta(&"source")!=preload("res://principal/series.gd").signature(decors): return
	_reserve = reserve
	var profils: Dictionary = reserve.get_meta(&"lots_prets",{})
	for enfant: Node in decors.get_children():
		if not profils.has(enfant.name): continue
		if enfant is MultiMeshInstance3D: enfant.multimesh = profils[enfant.name]
		else: enfant.mesh = profils[enfant.name]


func _preparer_ilots() -> void:
	const Preparer := preload("res://principal/series.gd")
	if not _reserve: return
	var reserve := _reserve
	_reserve = null
	var colonnes: Dictionary = reserve.get_meta(&"colonnes",{})
	if reserve.get_meta(&"pierre","")==FileAccess.get_sha256($Mosquees.scene_file_path):
		for enfant: Node in $Mosquees.get_children():
			if colonnes.has(enfant.name): _remplacer(enfant,colonnes[enfant.name])
		_fusionner_pierres(reserve.get_meta(&"pierres",[]))
	if reserve.get_meta(&"tentes","")==FileAccess.get_sha256($Quartiers.scene_file_path):
		_fusionner_tissus(reserve.get_meta(&"toiles"))
	_marchandises = ShaderMaterial.new()
	_marchandises.shader = load("res://principal/lointains.gdshader")
	_marchandises.set_shader_parameter(&"photos_objets",Ambiance.couches("scans_couleurs"))
	for nom: String in reserve.get_meta(&"noms"):
		$Decors.get_node(nom).set_meta(&"ilot",true)
	var mailles: Array = reserve.get_meta(&"mailles").duplicate()
	var boutiques: Array = reserve.get_meta(&"poteries",[])
	if boutiques.size()==2 and reserve.get_meta(&"series")==Preparer.signature($Series):
		var fusion := {}
		for nom: String in boutiques[0]: fusion[StringName(nom)] = true
		$Series.set_meta(&"fusion",fusion)
		if "--integrite-formes" in OS.get_cmdline_user_args():
			$Series.set_meta(&"debut_fusions",mailles.size())
		mailles.append_array(boutiques[1])
	# Les mandataires de distance ne sont jamais des surfaces proches.
	# Séparer leurs triangles des surfaces physiques sondées par les rayons.
	var fond := Node3D.new()
	fond.name = "Lointains"
	fond.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(fond)
	for m: Mesh in mailles:
		var i := MeshInstance3D.new()
		i.mesh = m
		i.material_override = _marchandises
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_ilots.append(i)
		fond.add_child(i)


func _fusionner_tissus(donnees: Dictionary) -> void:
	for genre: String in donnees:
		for n: Node in $Quartiers.get_children():
			if not n.name.begins_with(genre+"_"): continue
			if genre=="toile" and n.cast_shadow!=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF:
				_ombre_courte(n)
			else: n.free()
		for forme: Mesh in donnees[genre]:
			var i := MeshInstance3D.new()
			i.name = genre+"_"+str($Quartiers.get_child_count())
			i.mesh = forme
			i.material_override = Ambiance.matiere(genre)
			i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			i.visibility_range_end = 1.
			$Quartiers.add_child(i)


func _ombre_courte(i: GeometryInstance3D) -> void:
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	i.set_meta(&"ombre_courte",true)
	i.visibility_range_begin = 0.
	i.visibility_range_end = 15.
	i.visibility_range_end_margin = 3.
	i.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF


func _fusionner_pierres(lignes: Array) -> void:
	_colonnes_liees = not lignes.is_empty()
	for ligne: Array in lignes:
		var loin := $Mosquees.get_node(String(ligne[0])) as MultiMeshInstance3D
		var m := MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.use_colors = true
		m.use_custom_data = true
		m.mesh = loin.multimesh.mesh
		m.instance_count = ligne[2].size()/20
		m.custom_aabb = ligne[3]
		m.buffer = ligne[2]
		loin.multimesh = m
		loin.custom_aabb = ligne[3]
		for nom: String in ligne[1]:
			if nom!=ligne[0]: $Mosquees.get_node(nom).free()
		for nom: StringName in ligne[5]:
			var pres := $Mosquees.get_node(String(nom)) as MultiMeshInstance3D
			pres.custom_aabb = ligne[5][nom]
			pres.visibility_range_end = 0.
			pres.visibility_range_end_margin = 0.
			pres.visibility_parent = pres.get_path_to(loin)


func _remplacer(n: Node,forme: ArrayMesh) -> void:
	var lot := n as MultiMeshInstance3D
	var source: Mesh = lot.multimesh.mesh if lot else n.mesh
	if forme.surface_get_material(0)!=source.surface_get_material(0):
		forme.surface_set_material(0,source.surface_get_material(0))
	if lot: lot.multimesh.mesh = forme
	else: n.mesh = forme


func _process(_delta: float) -> void:
	Reglages.vision.transmettre(_fine)
	Reglages.vision.transmettre(_simple)
	if _marchandises: Reglages.vision.transmettre(_marchandises)


func _regler() -> void:
	var vue := Reglages.vision
	var precision := vue.detail*vue.portee
	var quartiers := $Quartiers
	get_viewport().mesh_lod_threshold = [4.5,3.,1.8,1.15,.85][Reglages.profil]
	for genre in [&"menu", &"rue"]:
		Ambiance.matiere(genre).set_shader_parameter(&"finesse", Reglages.profil)
	for i in _ilots:
		if i.mesh.has_meta(&"ouvrage"): continue
		var plein: float = vue.limite(i.mesh.get_meta(&"hauteur"))+i.get_aabb().size.length()
		i.visibility_range_end = plein*vue.BORD
		i.visibility_range_end_margin = i.visibility_range_end-plein
		i.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	for k in _lointains.size():
		var i := _lointains[k]
		var h := _gabarits[k].x
		var rayon := _gabarits[k].y
		var bornes := _portees[k]
		i.lod_bias = vue.detail
		if i.get_parent()==quartiers and i.name.get_slice("_",0) in ["moyen","loin"]:
			# Parent unique des silhouettes. Le dernier niveau est permanent.
			i.visibility_range_begin = bornes.x*vue.portee*vue.detail
			continue
		# Une paire proche/lointaine importée partage son repère. Prendre
		# en compte le point le plus excentré avant de rejeter l'ensemble.
		if bornes.x>0.:
			i.visibility_range_begin = minf(bornes.x,maxf(7.,minf(13.,h*18.))+rayon)*precision
			if h<=2. or i.has_meta(&"ilot"):
				i.visibility_range_begin = minf(i.visibility_range_begin,13.)
			i.visibility_range_begin_margin = minf(i.visibility_range_begin*.15,2.)
			i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if bornes.y>0.:
			var plein := maxf(maxf(2.,vue.limite(h))+rayon,i.visibility_range_begin*1.25+1.)
			if i.has_meta(&"ilot"):
				# Fin du modèle intermédiaire. Les îlots sont pleins avant ce fondu.
				i.visibility_range_end = (minf(23.,maxf(9.,h*29.))+rayon)*precision
				i.visibility_range_end_margin = i.visibility_range_end*.07
			else:
				i.visibility_range_end = plein*vue.BORD
				i.visibility_range_end_margin = i.visibility_range_end-plein
			i.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	for k in _series.size():
		var i := _series[k]
		var h: float = i.get_meta(&"hauteur")
		var marge := _rayons[k]+.05
		i.visibility_range_begin = 0.
		i.visibility_range_begin_margin = 0.
		i.visibility_range_end_margin = 0.
		i.lod_bias = vue.detail
		if i.material_override == _simple:
			i.visibility_range_end = 0. if i.has_meta(&"ouvrage") else vue.limite(h)*vue.BORD+marge
		else:
			i.visibility_range_end = minf(18.,h*30.)*precision*1.46+marge
			i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if h>.6/vue.detail else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_process(0.)


func _preparer_series() -> void:
	_fine = Ambiance.matiere(&"serie")
	_simple = Ambiance.matiere(&"serie_loin")
	if has_meta(&"bornes_series") and get_meta(&"bornes_series").call($Series, $Decors, _simple, _series, _rayons):
		return
	var preparer := preload("res://principal/series.gd")
	preparer.monter($Series,_simple,_series,_rayons,preparer.calculer($Series))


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
