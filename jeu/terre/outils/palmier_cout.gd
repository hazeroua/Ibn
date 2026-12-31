extends SceneTree
## Même trajet et mêmes plantations pour comparer les versions sans carte graphique.
func _initialize() -> void:
	_mesurer.call_deferred()


func _mesurer() -> void:
	var f: DonneesFlore = load("res://terre/donnees/flore.res")
	var autres := []
	for nom in f.formes:
		var cout := []
		for m: ArrayMesh in f.formes[nom]:
			cout.append(m.surface_get_array_index_len(0)/3)
			if not nom.begins_with("palmier"):
				autres.append(hash(m.surface_get_arrays(0)))
		if nom.begins_with("palmier"):
			print(nom, " ", cout)
	print("Autres surfaces ", autres.size(), " empreinte ", hash(autres))
	var s = load("res://terre/semis_terre.gd").new()
	s.flore = f
	s.semis = DonneesSemis.new()
	var source: DonneesSemis = load("res://terre/donnees/semis.res")
	for nom in [&"palmier_a",&"palmier_b"]:
		s.semis.places[nom] = source.places[nom]
	var p := s.semis.places[&"palmier_a"] as PackedFloat32Array
	var centre := Vector3(p[-9],0,p[-1])
	root.add_child(s)
	var durees := []
	for tour in 8:
		var t := Time.get_ticks_usec()
		for i in 360:
			var axe := Vector3(sin(i*0.2),0,cos(i*0.2))
			s.suivre(centre-axe*55,axe)
		durees.append((Time.get_ticks_usec()-t)/360.0)
	durees.sort()
	print("Lots ",s.get_child_count()," suivi médian µs ",durees[4])
	s.free()
	quit()
