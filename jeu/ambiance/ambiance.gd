class_name Ambiance
## Les matières et la carte de lumière reprises de la version Three.js.
## `Ambiance.matiere(&"bati")` : le nom est celui de la surface fabriquée par ville/outils/three.

const FABRIQUE := "res://fabrique/"
const GENRES: Array[StringName] = [&"bati", &"serie", &"marche", &"toile", &"lueur", &"decor", &"plante", &"trace", &"rue", &"mosquee", &"mosquee_uv", &"mosquee_piece", &"menu"]

static var _matieres: Dictionary[StringName, ShaderMaterial] = {}
static var _textures: Dictionary[String, Texture2DArray] = {}
const RUES: Array[StringName] = [&"bati", &"serie", &"serie_loin", &"marche", &"toile", &"decor", &"plante", &"trace", &"rue", &"menu"]
static var _poussiere := 0.0
static var _simples := false


static func air_souk(densite: float, simples: bool) -> void:
	if absf(densite - _poussiere) < 0.00001 and simples == _simples and (densite == 0.0) == (_poussiere == 0.0):
		return
	_poussiere = densite
	_simples = simples
	for genre in RUES:
		if _matieres.has(genre):
			_regler_air(_matieres[genre])


static func _regler_air(m: ShaderMaterial) -> void:
	m.set_shader_parameter(&"poussiere_souk", _poussiere)
	m.set_shader_parameter(&"rais_simples", _simples)


## Faux tant que les fichiers de res://fabrique/ n'ont pas été fabriqués (voir README).
static func prete() -> bool:
	return ResourceLoader.exists(FABRIQUE + "matieres_couleurs.res")


static func planches(nom: String) -> Planches:
	return load(FABRIQUE + nom + ".res") as Planches


static func couches(nom: String) -> Texture2DArray:
	if not _textures.has(nom):
		_textures[nom] = planches(nom).couches()
	return _textures[nom]


static func matiere(genre: StringName) -> ShaderMaterial:
	if _matieres.has(genre):
		return _matieres[genre]
	var m := ShaderMaterial.new()
	m.shader = load("res://ambiance/%s.gdshader" % ("serie" if genre == &"serie_loin" else genre)) as Shader
	if genre == &"serie_loin":
		m.set_shader_parameter(&"serie_loin", true)
	if genre in RUES:
		_regler_air(m)
	if genre != &"lueur":
		m.set_shader_parameter(&"mat_couleurs", couches("matieres_couleurs"))
		m.set_shader_parameter(&"mat_reliefs", couches("matieres_reliefs"))
	if genre == &"decor" or genre == &"plante":
		m.set_shader_parameter(&"obj_couleurs", couches("scans_couleurs"))
		m.set_shader_parameter(&"obj_reliefs", couches("scans_reliefs"))
	if genre == &"rue":
		var carte := planches("rues")
		var pierres := load("res://ville/pierres.res") as Planches
		m.set_shader_parameter(&"pierres", pierres.couches())
		m.set_shader_parameter(&"carte", ImageTexture.create_from_image(carte.images[0]))
	if genre == &"menu":
		var rue := matiere(&"rue")
		m.set_shader_parameter(&"pierres", rue.get_shader_parameter(&"pierres"))
		m.set_shader_parameter(&"carte", rue.get_shader_parameter(&"carte"))
	if String(genre).begins_with("mosquee"):
		m.set_shader_parameter(&"mqCouleurs", couches("mosquee_couleurs"))
		m.set_shader_parameter(&"mqReliefs", couches("mosquee_reliefs"))
		m.set_shader_parameter(&"mqSculpt", couches("mosquee_sculpture"))
		m.set_shader_parameter(&"mqSuie", ImageTexture.create_from_image(planches("mosquee_suie").images[0]))
		m.set_shader_parameter(&"mqNuage_", ImageTexture.create_from_image(planches("mosquee_nuage").images[0]))
	_matieres[genre] = m
	return m


## Pose sa matière sur chaque surface d'une branche, d'après le nom de la surface.
static func habiller(racine: Node) -> void:
	var faites: Dictionary[Mesh, bool] = {}
	for n in racine.find_children("*", "GeometryInstance3D", true, false):
		var maille: ArrayMesh = null
		if n is MeshInstance3D:
			maille = (n as MeshInstance3D).mesh as ArrayMesh
		elif n is MultiMeshInstance3D:
			maille = (n as MultiMeshInstance3D).multimesh.mesh as ArrayMesh
		if maille == null or faites.has(maille):
			continue
		faites[maille] = true
		for k in maille.get_surface_count():
			maille.surface_set_material(k, matiere(StringName(maille.surface_get_name(k))))
