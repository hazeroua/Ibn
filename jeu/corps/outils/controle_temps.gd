extends "res://corps/outils/controle_passants.gd"
## Temps des corps, par distance et en réserve : node outils/godot.mjs lancer res://corps/outils/controle_temps.tscn 90


func _faire() -> void:
	await get_tree().physics_frame
	var foule := _foule()
	_budget(foule)
	await _temps(foule)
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
	var sommes := Vector3i.ZERO
	var surfaces := 0
	for c in foule:
		var m := _chair(c).mesh as ArrayMesh
		var niveaux := _compter(m)
		sommes += Vector3i(niveaux[0], niveaux[1], niveaux[2])
		surfaces += m.get_surface_count()
	var octets := 0
	for image in (load("res://corps/donnees/tissages.res") as Planches).images:
		octets += image.get_data_size()
	_voir("niveaux sur 40 corps", sommes.z < sommes.y and sommes.y < sommes.x,
		"%s triangles, %d surfaces par passe, tissages %.2f Mio" % [sommes, surfaces, octets / 1048576.0])
