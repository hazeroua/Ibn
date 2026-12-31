extends SceneTree
## Contrôle sans fenêtre des ressources de Tunis et de la lumière du soir.

func _init() -> void:
	_verifier.call_deferred()


func _verifier() -> void:
	var ressources := load("res://ville/reliefs.res") as Planches
	assert(ressources.images.size() == 3)
	for i in [1, 2]:
		var image := ressources.images[i]
		print("Feuilles ", image.get_used_rect(), " ", image.get_pixel(128, 128))
	var ville: Node = load("res://ville/ville.tscn").instantiate()
	root.add_child(ville)
	var camera := Camera3D.new()
	camera.position = Vector3(30, 14, -3)
	root.add_child(camera)
	var soleil: Node = load("res://lumiere/lumiere.tscn").instantiate()
	root.add_child(soleil)
	var nombre := 0
	for enfant in ville.get_children():
		if enfant is MultiMeshInstance3D:
			nombre += enfant.multimesh.instance_count
	print("Grimpantes ", nombre)
	assert(nombre == 941)
	assert(ressources.infos.especes[0].poses.size() == 826)
	var sol := ville.get_node("Sol").get_child(0) as CollisionShape3D
	var forme := sol.shape as HeightMapShape3D
	var donnees := []
	var valeurs := forme.map_data
	for i in range(0, valeurs.size(), 97):
		if is_finite(valeurs[i]):
			donnees.append(valeurs[i])
	print("Relief ", donnees.min() * sol.scale.y, " à ", donnees.max() * sol.scale.y)
	assert(donnees.min() < 0 and donnees.max() > 0)
	soleil._tout_refaire(17.0)
	assert(is_equal_approx(soleil.jour.force, 5.5))
	assert(is_equal_approx(soleil.jour.hemi, 0.98))
	assert(soleil.direction.is_equal_approx(Jour.direction_astre(17.0)))
	assert(soleil._touche(Vector3(22.0, 14.0, -4.0), Vector3.DOWN * 4.0))
	assert(soleil._rayon.get_collider() == ville.get_node("Sol"))
	var debut := Time.get_ticks_usec()
	print("17 h ", soleil.direction, " ", soleil.jour.force, " ", soleil._mesurer())
	print("Mesure en microsecondes ", Time.get_ticks_usec() - debut)
	var rue := Ambiance.matiere(&"rue")
	var menus := Ambiance.matiere(&"menu")
	for cle in [&"nappe", &"carte", &"pierres", &"mat_couleurs", &"mat_reliefs"]:
		assert(rue.get_shader_parameter(cle) != null)
		assert(rue.get_shader_parameter(cle) == menus.get_shader_parameter(cle))
	var pierres := load("res://ville/pierres.res") as Planches
	assert(pierres.images.size() == 2)
	for i in pierres.images:
		assert(i.get_size() == Vector2i(2048, 2048))
		assert(i.get_format() == Image.FORMAT_RGBA8 and i.get_mipmap_count() == 11)
	for nom in ["rue", "menu", "bati", "grimpantes"]:
		var shader := load("res://ambiance/" + nom + ".gdshader") as Shader
		print(nom, " ", shader.get_shader_uniform_list().size())
	soleil._image.aller("jour", 1.0)
	for i in 60:
		soleil._image.avancer(1.0 / 60.0)
		assert(soleil._image.table != null)
	print("Contrôles terminés")
	quit()
