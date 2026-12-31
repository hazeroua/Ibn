extends EssaiBase
## Le vrai plan de Tunis, ses solides, ses repères et sa navigation, sans menu ni décor rendu.
func _derouler() -> void:
	Reglages.qualite = 2
	Heure.regler(9.0)
	bloc(Vector3(0,11.5,0), Vector3(350,1,310))
	for nom: String in ["solides", "reperes"]:
		var morceau := (load(Ambiance.FABRIQUE + nom + ".scn") as PackedScene).instantiate()
		for region in morceau.find_children("*", "NavigationRegion3D", true, false):
			region.free()
		add_child(morceau)
	for chemin: String in ["ville/marche.scn", "ville/etals.scn", "cheval/cheval.tscn", "foule/foule.tscn", "heros/heros.tscn"]:
		var module_jeu := (load("res://" + chemin) as PackedScene).instantiate()
		add_child(module_jeu)
	for region: NavigationRegion3D in find_children("*", "NavigationRegion3D", true, false):
		NavigationServer3D.region_set_use_async_iterations(region.get_rid(), false)
	await pas(3)
	var h := Monde.heros as Heros
	h.placer(Monde.DEPART, -PI / 2)
	Monde.barq.global_position = Monde.DEPART + Vector3(5, 0.1, 2.5)
	Monde.barq.velocity = Vector3.ZERO
	h.camera.make_current()
	var carte := h.get_world_3d().navigation_map
	for i in 600:
		if NavigationServer3D.map_get_iteration_id(carte) > 0:
			break
		OS.delay_msec(4)
		await pas(1)
	Heure.regler(9.0)
	voir("navigation prête", NavigationServer3D.map_get_iteration_id(carte) > 0, NavigationServer3D.map_get_iteration_id(carte))
	Monde.pret.emit()
	await pas(10)
	print("Départ ", h.global_position, " navigation ", NavigationServer3D.map_get_closest_point(h.get_world_3d().navigation_map, Monde.DEPART))
	await jouer()
	finir()
