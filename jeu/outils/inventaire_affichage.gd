extends SceneTree
## Inventaire des limites AVANT montage. En lecture seule.

func _initialize() -> void:
	for nom in ["ville/decors_lies", "ville/series_liees", "ville/quartiers_lies", "ville/marche", "ville/etals", "terre/donnees/lieux", "fabrique/mosquees"]:
		var scene := (load("res://" + nom + ".scn") as PackedScene).instantiate()
		var types := {}
		for n: GeometryInstance3D in scene.find_children("*","GeometryInstance3D",true,false):
			var lot := n as MultiMeshInstance3D
			if not lot and not n is MeshInstance3D:
				continue
			var m: Mesh = lot.multimesh.mesh if lot else n.mesh
			if not m: continue
			var cle := "%s %s %.1f-%.1f" % ["lot" if lot else "isolé", m.surface_get_name(0) if m is ArrayMesh else "?",n.visibility_range_begin,n.visibility_range_end]
			var v: Array = types.get_or_add(cle,[0,0,INF,0.,0.,0,0,n.name])
			v[0] += 1
			v[1] += lot.multimesh.instance_count if lot else 1
			var b := n.get_aabb()
			v[4] = maxf(v[4],b.size.length()*.5)
			if lot:
				var t := lot.multimesh.buffer
				for k in lot.multimesh.instance_count:
					var j := k*(t.size()/lot.multimesh.instance_count)
					var h := Vector3(t[j+4],t[j+5],t[j+6]).abs().dot(m.get_aabb().size)
					v[2]=minf(v[2],h)
					v[3]=maxf(v[3],h)
			else:
				v[2]=minf(v[2],b.size.y)
				v[3]=maxf(v[3],b.size.y)
			v[5] += m.surface_get_array_index_len(0)/3 * (lot.multimesh.instance_count if lot else 1)
			v[6] += int(n.cast_shadow!=0)
		print(nom," lots, objets, hauteurs, rayon max, triangles, ombres, exemple")
		for c in types: print(c, " ", types[c])
		scene.free()
	var semis := load("res://terre/donnees/semis.res") as DonneesSemis
	var flore := load("res://terre/donnees/flore.res") as DonneesFlore
	for nom: StringName in [&"caillou_a",&"fleur_b",&"rosette_a"]:
		var m: Mesh = flore.formes[nom][0]
		print("Tapis ",nom," ",m.get_aabb().size," ",m.surface_get_array_index_len(0)/3)
	for nom in semis.places:
		var t: PackedFloat32Array = semis.places[nom]
		var echelle := Vector2(INF,0)
		for j in range(0,t.size(),12):
			echelle.x=minf(echelle.x,t[j+5])
			echelle.y=maxf(echelle.y,t[j+5])
		var formes := []
		for m: Mesh in flore.formes.get(nom,[]):
			formes.append([m.get_aabb().size.snapped(Vector3.ONE*.01),m.surface_get_array_index_len(0)/3])
		print(nom," ",t.size()/12," ",echelle," ",formes)
	quit()
