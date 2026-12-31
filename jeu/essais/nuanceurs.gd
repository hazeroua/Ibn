extends EssaiBase
## Les fautes de nuanceur et de matière que le moteur sans fenêtre laisse passer. Il dit lui-même la syntaxe, les
## types et les noms inconnus (sonde_nuanceur.gd). Il tait : une variable globale absente du projet, une image jamais
## posée, un réglage mal nommé, un maillage à qui il manque ce que la matière lit.

var _fautes: Dictionary[String, bool] = {}
var _vus: Dictionary[int, bool] = {}
var _matieres := 0
var _globales := RegEx.create_from_string("(?m)^\\s*global\\s+uniform\\s+(\\w+)\\s+(\\w+)")
var _uniformes := RegEx.create_from_string("(?m)^\\s*(?:instance\\s+|global\\s+)?uniform\\s+(?:lowp\\s+|mediump\\s+|highp\\s+)?\\w+\\s+(\\w+)")
var _poses := RegEx.create_from_string("set_(?:instance_)?shader_parameter\\(\\s*&?\"([^\"%]+)\"\\s*,")


func jouer() -> void:
	if sabote:
		_saboter()
	_lire_fichiers()
	await get_tree().process_frame
	for n in get_tree().root.find_children("*", "", true, false):
		if n is GeometryInstance3D:
			_geometrie(n as GeometryInstance3D)
		elif n is WorldEnvironment and (n as WorldEnvironment).environment and (n as WorldEnvironment).environment.sky:
			_matiere((n as WorldEnvironment).environment.sky.sky_material, null, 0, "ciel")
	print("  matières posées dans le monde : ", _matieres)
	voir("matières et maillages vont ensemble", _fautes.is_empty(), "%d faute(s) %s" % [_fautes.size(), "\n     ".join(_resumer())])


## Une même faute sur cent lots ne fait qu'une ligne.
func _resumer() -> PackedStringArray:
	var r: Dictionary[String, int] = {}
	for f in _fautes:
		var cle := RegEx.create_from_string("@(\\w+)@\\d+").sub(f, "$1", true)
		r[cle] = r.get(cle, 0) + 1
	var l := PackedStringArray()
	for k in r:
		l.append("%s (%d fois)" % [k, r[k]])
	return l.slice(0, 14)


func _saboter() -> void:
	var s := Shader.new()
	s.code = "shader_type spatial;\nuniform sampler2D jamais_posee;\nglobal uniform float personne;\nvoid fragment() { ALBEDO = texture(jamais_posee, UV2).rgb * COLOR.rgb * personne; NORMAL_MAP = vec3(0.5); }"
	var m := ShaderMaterial.new()
	m.shader = s
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3.ZERO, Vector3.UP, Vector3.RIGHT])
	var a := ArrayMesh.new()
	a.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t)
	a.surface_set_material(0, m)
	var i := MeshInstance3D.new()
	i.name = "Sabote"
	i.mesh = a
	add_child(i)
	_examiner_code("sabotage", s.code)


func _lire_fichiers() -> void:
	var noms: Dictionary[String, bool] = {}
	var scripts: Array[String] = []
	var nuanceurs := 0
	for f in _fichiers("res://"):
		if f.get_extension() in ["gdshader", "gdshaderinc"]:
			var code := FileAccess.get_file_as_string(f)
			_examiner_code(f, code)
			nuanceurs += 1
			for r in _uniformes.search_all(code):
				noms[r.get_string(1)] = true
			if f.get_extension() == "gdshader" and (load(f) as Shader).get_shader_uniform_list().is_empty() and code.contains("\nuniform "):
				_fautes["%s ne se compile pas" % f] = true
		elif f.get_extension() == "gd" and not f.begins_with("res://essais/"):
			scripts.append(f)
	for f in scripts:
		for r in _poses.search_all(FileAccess.get_file_as_string(f)):
			if not noms.has(r.get_string(1)):
				_fautes["%s règle « %s », qu'aucun nuanceur ne lit" % [f, r.get_string(1)]] = true
	print("  nuanceurs lus : ", nuanceurs)


func _fichiers(dossier: String) -> Array[String]:
	var r: Array[String] = []
	for d in DirAccess.get_directories_at(dossier):
		if not d.begins_with("."):
			r.append_array(_fichiers(dossier.path_join(d)))
	for f in DirAccess.get_files_at(dossier):
		r.append(dossier.path_join(f))
	return r


## Une variable globale doit exister dans project.godot : sinon, au premier chargement, le vrai moteur peut refuser
## le nuanceur, et le moteur sans fenêtre n'en dit rien.
func _examiner_code(ou: String, code: String) -> void:
	var absentes := PackedStringArray()
	for r in _globales.search_all(code):
		if not ProjectSettings.has_setting("shader_globals/" + r.get_string(2)):
			absentes.append(r.get_string(2))
	if absentes.size():
		_fautes["%s : globales absentes de project.godot : %s" % [ou, ", ".join(absentes)]] = true


func _geometrie(g: GeometryInstance3D) -> void:
	var maille: Mesh = null
	if g is MeshInstance3D:
		maille = (g as MeshInstance3D).mesh
	elif g is MultiMeshInstance3D and (g as MultiMeshInstance3D).multimesh:
		maille = (g as MultiMeshInstance3D).multimesh.mesh
	if maille == null:
		return
	for s in maille.get_surface_count():
		var m: Material = g.material_override
		if m == null and g is MeshInstance3D:
			m = (g as MeshInstance3D).get_active_material(s)
		elif m == null:
			m = maille.surface_get_material(s)
		var ou := "%s/%s" % [module(g), g.name]
		if m == null and g.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			continue
		if m == null:
			_fautes["%s : surface sans matière" % ou] = true
			continue
		_matiere(m, maille, s, ou)


func _matiere(m: Material, maille: Mesh, s: int, ou: String) -> void:
	if m == null:
		return
	var cle := hash([m.get_instance_id(), maille.get_instance_id() if maille else 0, s])
	if _vus.has(cle):
		return
	_vus[cle] = true
	_matieres += 1
	var format := 0
	# Les formes toutes faites du moteur ont normales, tangentes et UV, mais ni couleur ni UV2.
	if maille is ArrayMesh:
		format = (maille as ArrayMesh).surface_get_format(s)
	elif maille:
		format = Mesh.ARRAY_FORMAT_NORMAL | Mesh.ARRAY_FORMAT_TANGENT | Mesh.ARRAY_FORMAT_TEX_UV
	if m is ShaderMaterial:
		_maison(m as ShaderMaterial, maille, format, ou)
	elif m is BaseMaterial3D and maille:
		var b := m as BaseMaterial3D
		if b.normal_enabled and not b.uv1_triplanar and not format & Mesh.ARRAY_FORMAT_TANGENT:
			_fautes["%s : relief sans tangentes" % ou] = true
		if b.albedo_texture and not b.uv1_triplanar and not format & Mesh.ARRAY_FORMAT_TEX_UV:
			_fautes["%s : image sans UV" % ou] = true
		if b.shading_mode != BaseMaterial3D.SHADING_MODE_UNSHADED and not format & Mesh.ARRAY_FORMAT_NORMAL:
			_fautes["%s : maillage sans normales" % ou] = true


func _maison(m: ShaderMaterial, maille: Mesh, format: int, ou: String) -> void:
	if m.shader == null:
		_fautes["%s : matière sans nuanceur" % ou] = true
		return
	var code := m.shader.code
	for u: Dictionary in m.shader.get_shader_uniform_list():
		if u["type"] != TYPE_OBJECT:
			continue
		var v: Variant = m.get_shader_parameter(u["name"])
		if v == null:
			# Une image par défaut écrite exprès dans le nuanceur est un choix, pas un oubli.
			if not RegEx.create_from_string("\\b%s\\s*:[^;]*hint_(default|normal|screen|depth)" % u["name"]).search(code):
				_fautes["%s : image « %s » jamais posée" % [ou, u["name"]]] = true
			elif not code.contains("hint_screen_texture") and not code.contains("hint_depth_texture"):
				_fautes["%s : image « %s » laissée à sa valeur par défaut" % [ou, u["name"]]] = true
		elif RegEx.create_from_string("sampler2DArray\\s+%s\\b" % u["name"]).search(code) and not v is TextureLayered:
			_fautes["%s : « %s » attend une planche d'images" % [ou, u["name"]]] = true
	if maille == null:
		return
	var etages := code.substr(maxi(code.find("void vertex"), 0))
	for besoin: Array in [["\\bUV2\\b", Mesh.ARRAY_FORMAT_TEX_UV2, "UV2"], ["\\bUV\\b", Mesh.ARRAY_FORMAT_TEX_UV, "UV"],
			["\\bCOLOR\\b", Mesh.ARRAY_FORMAT_COLOR, "couleur"], ["\\bNORMAL_MAP\\b", Mesh.ARRAY_FORMAT_TANGENT, "tangentes"]]:
		# Un objet répété apporte sa couleur avec sa place.
		if besoin[2] == "couleur" and code.contains("INSTANCE_CUSTOM"):
			continue
		if RegEx.create_from_string(besoin[0]).search(etages) and not format & int(besoin[1]):
			_fautes["%s : le nuanceur lit %s, absent du maillage" % [ou, besoin[2]]] = true
