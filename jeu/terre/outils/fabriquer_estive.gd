extends SceneTree
## node outils/godot.mjs script res://terre/outils/fabriquer_estive.gd
const Catalogue := preload("res://terre/donnees_estive.gd")
const PLAFONDS := [2820, 376, 100, 2940, 382, 100, 2920, 376, 100]


func _initialize() -> void:
	var sortie := []
	var source := ProjectSettings.globalize_path("res://terre/outils/estive.mjs")
	if OS.execute("node", [source, "--donnees"], sortie) != 0:
		printerr(sortie)
		quit(1)
		return
	var donnees: Array = JSON.parse_string(sortie[0])
	var catalogue := Catalogue.new()
	assert(donnees.size() == PLAFONDS.size())
	for i in donnees.size():
		var lignes: Array = donnees[i].sommets
		var indices := PackedInt32Array(donnees[i].faces)
		var points := PackedVector3Array()
		var normales := PackedVector3Array()
		var couleurs := PackedColorArray()
		var iris := PackedVector2Array()
		var voisins := PackedVector4Array()
		var directions := PackedVector4Array()
		var poids := PackedVector4Array()
		var tons := PackedColorArray()
		for q: Array in lignes:
			points.append(Vector3(q[0], q[1], q[2]))
			normales.append(Vector3(q[3], q[4], q[5]))
			couleurs.append(Color(q[6], q[7], q[8]))
			voisins.append(Vector4(q[9], q[10], q[11], q[18]))
			directions.append(Vector4(q[12], q[13], q[14], q[21]))
			tons.append(Color(q[15], q[16], q[17], q[22]))
			iris.append(Vector2(q[19], q[20]))
			poids.append(Vector4(q[23], q[24], q[25], q[26]))
			assert(normales[-1].is_normalized() and points[-1].is_finite())
		var t := []
		t.resize(Mesh.ARRAY_MAX)
		t[Mesh.ARRAY_VERTEX] = points
		t[Mesh.ARRAY_NORMAL] = normales
		t[Mesh.ARRAY_COLOR] = couleurs
		t[Mesh.ARRAY_TEX_UV] = iris
		t[Mesh.ARRAY_CUSTOM0] = voisins.to_byte_array().to_float32_array()
		t[Mesh.ARRAY_CUSTOM1] = directions.to_byte_array().to_float32_array()
		t[Mesh.ARRAY_CUSTOM2] = tons.to_byte_array().to_float32_array()
		t[Mesh.ARRAY_CUSTOM3] = poids.to_byte_array().to_float32_array()
		t[Mesh.ARRAY_INDEX] = indices
		var format := (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM2_SHIFT)
		format |= Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM3_SHIFT
		var maille := ArrayMesh.new()
		maille.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t, [], {}, format)
		var nombre := maille.surface_get_array_index_len(0) / 3
		print(i, " : ", nombre, " triangles, ", points.size(), " sommets")
		assert(nombre > 0 and nombre <= PLAFONDS[i])
		assert(i % 3 == 0 or nombre == PLAFONDS[i])
		catalogue.betes.append(maille)
	var err := ResourceSaver.save(catalogue, "res://terre/donnees/estive.res", ResourceSaver.FLAG_COMPRESS)
	quit(err)