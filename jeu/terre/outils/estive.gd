extends SceneTree
## Convertit les trois poses de estive.mjs en attributs de sommet.
const Catalogue := preload("res://terre/donnees_estive.gd")


func _initialize() -> void:
	var f := FileAccess.open("res://terre/outils/estive.bin", FileAccess.READ)
	if not f:
		printerr("Lancer d'abord node jeu/terre/outils/estive.mjs")
		quit(1)
		return
	var catalogue := Catalogue.new()
	for bete in 3:
		var n := f.get_32()
		var points := f.get_buffer(12 * n).to_vector3_array()
		var normales := f.get_buffer(12 * n).to_vector3_array()
		var tons := f.get_buffer(12 * n).to_vector3_array()
		var milieu := f.get_buffer(12 * n).to_vector3_array()
		var bas := f.get_buffer(12 * n).to_vector3_array()
		var broutant := f.get_buffer(12 * n).to_vector3_array()
		var couleurs := PackedColorArray()
		var pose := PackedVector4Array()
		var penche := PackedVector4Array()
		for i in n:
			var c := tons[i]
			couleurs.append(Color(c.x, c.y, c.z))
			var uv := broutant[i].octahedron_encode()
			pose.append(Vector4(milieu[i].x, milieu[i].y, milieu[i].z, uv.x))
			penche.append(Vector4(bas[i].x, bas[i].y, bas[i].z, uv.y))
		var t := []
		t.resize(Mesh.ARRAY_MAX)
		t[Mesh.ARRAY_VERTEX] = points
		t[Mesh.ARRAY_NORMAL] = normales
		t[Mesh.ARRAY_COLOR] = couleurs
		t[Mesh.ARRAY_CUSTOM0] = pose.to_byte_array().to_float32_array()
		t[Mesh.ARRAY_CUSTOM1] = penche.to_byte_array().to_float32_array()
		var format := (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
		for niveau in 3:
			var m := ArrayMesh.new()
			t[Mesh.ARRAY_INDEX] = f.get_buffer(4 * f.get_32()).to_int32_array()
			m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t, [], {}, format)
			catalogue.betes.append(m)
	assert(f.get_position() == f.get_length())
	var err := ResourceSaver.save(catalogue, "res://terre/donnees/estive.res", ResourceSaver.FLAG_COMPRESS)
	quit(err)
