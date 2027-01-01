extends SceneTree
## Contrôle des lots et des attributs nécessaires à la fusion des scènes.
func _initialize() -> void:
	_relever.call_deferred()

func _relever() -> void:
	for nom in ["ville/quartiers_lies","ville/series_liees","ville/decors_lies","fabrique/mosquees","terre/donnees/lieux","ville/marche"]:
		var scene := (load("res://"+nom+".scn") as PackedScene).instantiate()
		var types := {}
		print(nom)
		for n in scene.find_children("*","GeometryInstance3D",true,false):
			var lot := n as MultiMeshInstance3D
			if not lot and not n is MeshInstance3D: continue
			var m: ArrayMesh = lot.multimesh.mesh if lot else n.mesh
			var cle := str(m.surface_get_name(0)," ",int(lot!=null),int(n.visibility_range_begin>0.),int(n.visibility_range_end>0.),int(not n.visibility_parent.is_empty()))
			if not types.has(cle):
				var t := m.surface_get_arrays(0)
				var champs := []
				for j in t.size():
					if t[j]!=null: champs.append([j,type_string(typeof(t[j])),float(t[j].size())/t[0].size()])
				print(cle," ",n.name," ",m.get_surface_count()," surfaces ",n.position," ",champs," ",lot.multimesh.buffer.size()/lot.multimesh.instance_count if lot else 0)
				if t[Mesh.ARRAY_CUSTOM0]!=null: print(t[Mesh.ARRAY_CUSTOM0].slice(0,8))
				types[cle]=[0,{},0,0]
			var ligne: Array = types[cle]
			ligne[0]+=1
			ligne[1][m]=true
			ligne[2]+=m.surface_get_array_index_len(0)/3*(lot.multimesh.instance_count if lot else 1)
			ligne[3]+=int(n.cast_shadow!=0)
		for cle in types:
			var ligne: Array=types[cle]
			ligne[1]=ligne[1].size()
			print(cle," ",ligne)
		scene.free()
	quit()
