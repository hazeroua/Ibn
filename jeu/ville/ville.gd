extends Node3D
## Tunis dans ses murs. Tout est fabriqué d'avance (outils/fabriquer_ville.gd) ; ici on pose les matières communes
## et on suit la distance d'affichage choisie par le joueur.

const SOL := "res://ville/sol.gdshader"

var _matieres: Dictionary[StringName, Material] = {}
var _portees: Array[Vector2] = []
var _lointains: Array[GeometryInstance3D] = []


func _ready() -> void:
	for n in find_children("*", "MeshInstance3D", true, false):
		var i := n as MeshInstance3D
		var maille := i.mesh as ArrayMesh
		if maille == null:
			continue
		for k in maille.get_surface_count():
			maille.surface_set_material(k, _matiere(maille.surface_get_name(k)))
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


func _matiere(nom: StringName) -> Material:
	if _matieres.has(nom):
		return _matieres[nom]
	var m: Material
	match nom:
		&"sol":
			m = _sol()
		&"etoffe":
			# Vue de dessous, traversée par le soleil
			var e := Matieres.creer(&"laine").duplicate() as StandardMaterial3D
			e.cull_mode = BaseMaterial3D.CULL_DISABLED
			e.backlight_enabled = true
			e.backlight = Color(0.45, 0.4, 0.33)
			m = e
		&"eau":
			var e := StandardMaterial3D.new()
			e.vertex_color_use_as_albedo = true
			e.vertex_color_is_srgb = true
			e.roughness = 0.06
			m = e
		&"tuile":
			m = Matieres.creer(&"chaux_lisse", Color.WHITE, 1.4)
		_:
			m = Matieres.creer(nom)
	_matieres[nom] = m
	return m


func _sol() -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load(SOL)
	for nom: String in ["pave", "terre"]:
		for image: String in ["couleur", "relief", "orm"]:
			m.set_shader_parameter("%s_%s" % [nom, image], load("%s%s_%s.webp" % [Matieres.DOSSIER, nom, image]))
		m.set_shader_parameter(nom + "_taille", Matieres.TAILLES[StringName(nom)])
	m.set_shader_parameter("moyenne", Matieres.MOYENNE)
	return m
