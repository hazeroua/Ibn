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
	# Unique entrée de ciel, sous le linteau, entre les deux portières.
	# Le faisceau s'arrête aux épaules de l'invité.
	var porte := SpotLight3D.new()
	add_child(porte)
	porte.position = Vector3(0,2.26,-11.8)-position
	porte.rotation = Vector3(-.099,PI,0.)
	porte.spot_angle = 20.
	porte.spot_range = 15.9
	porte.spot_attenuation = .42
	porte.spot_angle_attenuation = 1.25
	porte.light_color = Color("879aba")
	porte.light_energy = .81
	porte.light_specular = .10
