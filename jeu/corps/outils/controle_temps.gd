extends "res://corps/outils/controle_passants.gd"
## Temps des corps, par distance et en réserve : node outils/godot.mjs lancer res://corps/outils/controle_temps.tscn 90


func _faire() -> void:
	await get_tree().physics_frame
	var foule := _foule()
	_budget(foule)
	await _temps(foule)
	await _plafonds()
	for c in foule:
		add_child(c)
	for cas: Array in [["à 6 m", 6.0, &"debout"], ["à 20 m", 20.0, &"debout"], ["à 35 m", 35.0, &"debout"], ["au travail à 6 m", 6.0, &"travail"]]:
		for i in foule.size():
			foule[i].poser(cas[2])
			foule[i].global_position = DEPART + Vector3(sin(i * 0.157) * cas[1], 0.0, cos(i * 0.157) * cas[1])
		await _pas_entier(foule)
		print("corps, 40 ", cas[0], " : %.2f ms par pas" % await _pas_entier(foule))
	for c in foule:
		c.position.y = -300.0
		c.visible = false
	var rien: Array[CorpsAnime] = []
	await _pas_entier(rien)
	print("corps, 40 en réserve, cachés et jamais animés : %.2f ms par pas" % await _pas_entier(rien))
	for c in foule:
		c.queue_free()
	get_tree().quit(1 if _fautes else 0)


## Bornes de géométrie, indépendantes du choix de niveau par la projection.
## Une passe couleur et, pour le cas proche, une passe d'ombre par surface.
func _budget(foule: Array[CorpsAnime]) -> void:
	var sommes: Array[int] = [0,0,0,0,0,0]
	var surfaces := 0
	for c in foule:
		var chemin := "res://corps/donnees/fins/" + _chair(c).mesh.resource_path.get_file()
		var m := load(chemin) as ArrayMesh
		var niveaux := _compter(m)
		for i in niveaux.size():
			sommes[i] += niveaux[i]
		surfaces += m.get_surface_count()
	var octets := 0
	for fichier: String in ["tissages", "sillons"]:
		for image in (load("res://corps/donnees/%s.res" % fichier) as Planches).images:
			octets += image.get_data_size()
	_voir("niveaux sur 40 corps", sommes[4] > 0 and sommes[4] < sommes[3] and sommes[1] < sommes[0],
		"%s triangles, %d surfaces par passe, textures %.2f Mio" % [sommes, surfaces, octets / 1048576.0])


## Placer quarante personnes dans le champ, puis les rapprocher toutes
## pour contrôler le plafond même quand la projection ne réduit rien.
func _plafonds() -> void:
	var cam := get_viewport().get_camera_3d()
	var groupe := _foule()
	const DISTANCES := [2.0,5.0,8.0,16.0,35.0]
	const MAXIMA := [12000,6000,3000,1300,600]
	for i in groupe.size():
		var c := groupe[i]
		var bande := 0 if i<2 else (1 if i<6 else (2 if i<12 else (3 if i<28 else 4)))
		c.position = cam.global_position + Vector3(0, -1.6, -DISTANCES[bande])
		add_child(c)
		c._drape.maille.lod_bias = 8.0
	await get_tree().process_frame
	await get_tree().process_frame
	var gestion: Node = groupe[0]._distances
	print("corps, répartition de la recette : ",gestion.dernier_total," triangles, ",gestion.appels," appels couleur")
	for i in groupe.size():
		var bande := 0 if i<2 else (1 if i<6 else (2 if i<12 else (3 if i<28 else 4)))
		var m := _chair(groupe[i])
		if m.visible and m.mesh.surface_get_array_index_len(0)/3 > MAXIMA[bande]:
			_fautes += 1
		groupe[i].position = cam.global_position + Vector3(0,-1.6,-1.6)
	await get_tree().process_frame
	await get_tree().process_frame
	var somme := 0
	for c in groupe:
		somme += _chair(c).mesh.surface_get_array_index_len(0)/3
		c.position.z = cam.global_position.z-25.0
	_voir("40 rapprochés", somme < 300000 and somme == gestion.dernier_total,str(somme))
	await get_tree().process_frame
	await get_tree().process_frame
	somme = 0
	for c in groupe:
		somme += _chair(c).mesh.surface_get_array_index_len(0)/3
		c.free()
	_voir("40 à 25 m",somme <= 28000,str(somme))
