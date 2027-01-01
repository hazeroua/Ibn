extends SceneTree
## À lancer après exporter_damas.mjs. Les matières sont celles des étals.
const DOSSIER := "res://recit/.essai/"
var matieres := {}
var triangles := 0

func _initialize() -> void:
	var debut := Time.get_ticks_msec()
	var fichier := FileAccess.open(DOSSIER+"damas.bin",FileAccess.READ)
	var groupes := [ArrayMesh.new(),ArrayMesh.new(),ArrayMesh.new()]
	while fichier.get_position()<fichier.get_length():
		var lot := fichier.get_32()
		var nom := fichier.get_buffer(fichier.get_32()).get_string_from_utf8()
		var n := fichier.get_32()
		var ni := fichier.get_32()
		var a := []
		a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = fichier.get_buffer(n*12).to_vector3_array()
		a[Mesh.ARRAY_NORMAL] = fichier.get_buffer(n*12).to_vector3_array()
		a[Mesh.ARRAY_COLOR] = fichier.get_buffer(n*16).to_color_array()
		a[Mesh.ARRAY_TEX_UV] = fichier.get_buffer(n*8).to_vector2_array()
		a[Mesh.ARRAY_INDEX] = fichier.get_buffer(ni*4).to_int32_array()
		var m: ArrayMesh = groupes[lot]
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
		if not matieres.has(nom): matieres[nom] = _matiere(nom)
		m.surface_set_material(m.get_surface_count()-1,matieres[nom])
		triangles += ni/3
	var tente := Resource.new()
	tente.set_meta("salle",groupes[0])
	tente.set_meta("plateau",groupes[1])
	tente.set_meta("roi",groupes[2])
	var erreur := ResourceSaver.save(tente,"res://recit/donnees/damas.res",ResourceSaver.FLAG_COMPRESS)
	print("Damas ",triangles," triangles, ",matieres.size()," matières, ",Time.get_ticks_msec()-debut," ms, ",error_string(erreur))
	quit(erreur)

func _matiere(nom: String) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.roughness = .83
	if nom=="tapis":
		var dessin := Image.create_from_data(2048,1024,false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(DOSSIER+"tapis.bin"))
		dessin.resize(1024,512,Image.INTERPOLATE_LANCZOS)
		dessin.generate_mipmaps()
		m.albedo_texture = ImageTexture.create_from_image(dessin)
		m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	elif nom=="metal" or nom=="ivoire":
		m.metallic = .59 if nom=="metal" else .04
		m.roughness = .34
	else:
		var texture := Matieres.DOSSIER+nom+"_couleur.webp"
		if ResourceLoader.exists(texture):
			m.albedo_texture = load(texture)
			m.albedo_color = Color(1.38,1.38,1.38)
			m.uv1_scale = Vector3.ONE*2.7
	return m
