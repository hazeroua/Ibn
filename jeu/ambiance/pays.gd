extends RefCounted
## Matériaux opaques du paysage et meules. Adapter une seule fois les
## ressources partagées à la fin du montage, sans dupliquer les images.
var conversions: Dictionary[StandardMaterial3D, ShaderMaterial] = {}

func installer(terre: Node) -> void:
	var faites: Dictionary[Mesh, bool] = {}
	for n: GeometryInstance3D in terre.find_children("*","GeometryInstance3D",true,false):
		if n.material_override:
			if n.material_override.resource_path == "res://terre/paille.res":
				n.material_override = _adapter(n.material_override, true)
			continue
		var m: Mesh
		if n is MeshInstance3D:
			m = (n as MeshInstance3D).mesh
		elif n is MultiMeshInstance3D and (n as MultiMeshInstance3D).multimesh:
			m = (n as MultiMeshInstance3D).multimesh.mesh
		if not m is ArrayMesh or faites.has(m):
			continue
		faites[m] = true
		for i in m.get_surface_count():
			var source := m.surface_get_material(i) as StandardMaterial3D
			if source and Matieres._faites.find_key(source) != null:
				m.surface_set_material(i,_adapter(source, false))

func _adapter(source: StandardMaterial3D, fibres: bool) -> ShaderMaterial:
	if conversions.has(source):
		return conversions[source]
	var m := ShaderMaterial.new()
	m.shader = load("res://ambiance/fibres.gdshader" if fibres else "res://ambiance/pays.gdshader")
	var ton := source.albedo_color.srgb_to_linear()
	m.set_shader_parameter(&"pigment_pays",Vector3(ton.r,ton.g,ton.b))
	m.set_shader_parameter(&"motif_pays",source.albedo_texture)
	m.set_shader_parameter(&"rugueux_pays",source.roughness)
	if not fibres:
		m.set_shader_parameter(&"taille_pays",source.uv1_scale.x)
		m.set_shader_parameter(&"projeter_pays",source.uv1_triplanar)
		m.set_shader_parameter(&"relief_pays",source.normal_texture)
		m.set_shader_parameter(&"pores_pays",source.ao_texture)
		m.set_shader_parameter(&"metal_pays",source.metallic)
	conversions[source] = m
	return m
