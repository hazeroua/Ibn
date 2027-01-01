extends MeshInstance3D
## Au-delà de la dernière tenture, une seule toile derrière la porte.
func _init() -> void:
	var toile := QuadMesh.new()
	toile.size = Vector2(26.,14.)
	var nuit := ShaderMaterial.new()
	nuit.shader = preload("res://recit/nuit.gdshader")
	toile.material = nuit
	mesh = toile
	position = Vector3(0,1.1,-13.6)
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
