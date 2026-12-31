extends RefCounted
## Chaque secteur partage les mêmes feuilles. Le moteur écarte les secteurs hors du champ.

static func planter(parent: Node3D, ressources: Planches) -> void:
	var numero := 0
	for espece: Dictionary in ressources.infos.especes:
		numero += 1
		var m := ShaderMaterial.new()
		m.shader = preload("res://ambiance/grimpantes.gdshader")
		m.set_shader_parameter(&"feuilles", ImageTexture.create_from_image(ressources.images[numero]))
		var forme := _forme(espece)
		forme.surface_set_material(0, m)
		var secteurs := {}
		for pose: Dictionary in espece.poses:
			var a: Array = pose.m
			var cle := Vector2i(floori(a[12] / 16.0), floori(a[14] / 16.0))
			if not secteurs.has(cle):
				secteurs[cle] = []
			secteurs[cle].append(pose)
		for poses: Array in secteurs.values():
			var lot := MultiMesh.new()
			lot.transform_format = MultiMesh.TRANSFORM_3D
			lot.use_colors = true
			lot.mesh = forme
			lot.instance_count = poses.size()
			for i in poses.size():
				var a: Array = poses[i].m
				var c: Array = poses[i].c
				lot.set_instance_transform(i, Transform3D(Vector3(a[0], a[1], a[2]), Vector3(a[4], a[5], a[6]),
					Vector3(a[8], a[9], a[10]), Vector3(a[12], a[13], a[14])))
				lot.set_instance_color(i, Color(c[0], c[1], c[2]))
			var pied := MultiMeshInstance3D.new()
			pied.multimesh = lot
			pied.name = espece.nom
			pied.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			pied.visibility_range_end = 45.0
			parent.add_child(pied)


static func _forme(e: Dictionary) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	var points: PackedFloat32Array = e.points
	var normales: PackedFloat32Array = e.normales
	var uv: PackedFloat32Array = e.uv
	a[Mesh.ARRAY_VERTEX] = points.to_byte_array().to_vector3_array()
	a[Mesh.ARRAY_NORMAL] = normales.to_byte_array().to_vector3_array()
	a[Mesh.ARRAY_TEX_UV] = uv.to_byte_array().to_vector2_array()
	var couleurs := PackedColorArray()
	for i in e.souplesse.size():
		couleurs.append(Color(e.couleurs[3*i], e.couleurs[3*i+1], e.couleurs[3*i+2], e.souplesse[i]))
	a[Mesh.ARRAY_COLOR] = couleurs
	var forme := ArrayMesh.new()
	forme.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return forme
