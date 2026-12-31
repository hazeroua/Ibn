extends SceneTree
## node jeu/ville/outils/three/etals.mjs

func _init() -> void:
	var liste: Array = JSON.parse_string(FileAccess.get_file_as_string("res://ville/outils/three/.etals.json"))
	var groupe := Node3D.new()
	groupe.name = "Etals"
	for k in liste.size():
		var e: Dictionary = liste[k]
		var t := Transform3D(Basis(Vector3.UP, e.angle), Vector3(e.p[0], e.p[1], e.p[2]))
		var i := MeshInstance3D.new()
		i.name = "Etal%d" % k
		i.mesh = _maille(e.pres, e.loin)
		i.transform = t
		i.visibility_range_end = 45.0
		i.visibility_range_end_margin = 2.0
		groupe.add_child(i)
		i.owner = groupe
		var corps := StaticBody3D.new()
		corps.transform = t
		groupe.add_child(corps)
		corps.owner = groupe
		var forme := CollisionShape3D.new()
		var boite := BoxShape3D.new()
		boite.size = Vector3(1.7, 0.75, 0.8)
		forme.shape = boite
		forme.position.y = 0.375
		corps.add_child(forme)
		forme.owner = groupe
	var scene := PackedScene.new()
	var erreur := scene.pack(groupe)
	if erreur == OK and liste.size() == 3:
		erreur = ResourceSaver.save(scene, "res://ville/etals.scn", ResourceSaver.FLAG_COMPRESS)
	print(liste.size(), " étals, ", error_string(erreur))
	groupe.free()
	quit(0 if erreur == OK and liste.size() == 3 else 1)


func _maille(a: Dictionary, b: Dictionary) -> ArrayMesh:
	var tableaux := []
	tableaux.resize(Mesh.ARRAY_MAX)
	var indices := PackedInt32Array(a.i)
	var simples := PackedInt32Array(b.i)
	for j in simples.size():
		simples[j] += a.p.size() / 3
	tableaux[Mesh.ARRAY_VERTEX] = PackedFloat32Array(a.p + b.p).to_byte_array().to_vector3_array()
	tableaux[Mesh.ARRAY_NORMAL] = PackedFloat32Array(a.n + b.n).to_byte_array().to_vector3_array()
	tableaux[Mesh.ARRAY_COLOR] = PackedFloat32Array(a.c + b.c).to_byte_array().to_color_array()
	tableaux[Mesh.ARRAY_TEX_UV] = PackedFloat32Array(a.u + b.u).to_byte_array().to_vector2_array()
	tableaux[Mesh.ARRAY_CUSTOM0] = PackedByteArray()
	tableaux[Mesh.ARRAY_CUSTOM0].resize((a.p.size() + b.p.size()) / 3 * 4)
	indices.reverse()
	simples.reverse()
	tableaux[Mesh.ARRAY_INDEX] = indices
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tableaux, [], {0.032: simples}, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
	m.surface_set_name(0, "decor")
	return m
