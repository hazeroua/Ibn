extends SceneTree
## Ce que le moteur sans fenêtre garde ou perd : un essai n'a le droit de croire que ce qui passe ici.
## Relevé le 30 décembre 2026 : `MultiMesh.set_instance_transform` est perdu (tampon vide), `MultiMesh.buffer` est gardé.


func _initialize() -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = BoxMesh.new()
	mm.instance_count = 2
	mm.set_instance_transform(1, Transform3D(Basis.IDENTITY, Vector3(5, 6, 7)))
	print("sonde set_instance_transform : relu ", mm.get_instance_transform(1).origin, ", tampon de ", mm.buffer.size())
	mm.buffer = PackedFloat32Array([1, 0, 0, 1, 0, 1, 0, 2, 0, 0, 1, 3, 1, 0, 0, 5, 0, 1, 0, 6, 0, 0, 1, 7])
	print("sonde buffer : relu ", mm.get_instance_transform(1).origin, ", tampon de ", mm.buffer.size(), ", boîte ", mm.get_aabb())
	ResourceSaver.save(mm, "user://sonde.res")
	var r := ResourceLoader.load("user://sonde.res", "", ResourceLoader.CACHE_MODE_IGNORE) as MultiMesh
	print("sonde buffer rechargé : ", r.instance_count, " répétitions, tampon de ", r.buffer.size())
	var im := ImporterMesh.new()
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, SphereMesh.new().get_mesh_arrays())
	im.generate_lods(60.0, 25.0, [])
	var lods: Array = RenderingServer.mesh_get_surface(im.get_mesh().get_rid(), 0).get("lods", [])
	print("sonde niveaux de détail relus : ", lods.size(), " sur ", im.get_surface_lod_count(0))
	quit()
