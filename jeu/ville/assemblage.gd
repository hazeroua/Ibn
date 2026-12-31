extends Resource
## Instructions de montage locales aux maillages. Les textures et les surfaces
## restent partagées. Le montage se fait en atelier.
@export var changements: Dictionary
@export var poses: Dictionary
@export var partages: Dictionary
@export var affectations: Dictionary
@export var grille: PackedFloat32Array
@export var retours: PackedByteArray


func poser(ville: Node3D) -> void:
	for chemin: String in changements:
		var noeud := ville.get_node(chemin) as MeshInstance3D
		var m := noeud.mesh as ArrayMesh
		var nouveau := ArrayMesh.new()
		for j in m.get_surface_count():
			var a := m.surface_get_arrays(j)
			var fiche: Dictionary = changements[chemin].get(str(j),{})
			if fiche:
				var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
				if p.size() != fiche.n:
					push_error("Réimporter les appuis de "+chemin)
					return
				var modifs: PackedFloat32Array = fiche.modifs
				var normales: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
				var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
				var couleurs: PackedColorArray = a[Mesh.ARRAY_COLOR]
				for id: int in fiche.copies:
					p.append(p[id])
					normales.append(normales[id])
					couleurs.append(couleurs[id])
				for k in range(0,fiche.indices.size(),2):
					indices[fiche.indices[k]] = fiche.indices[k+1]
				const pas := 5
				for k in range(0,modifs.size(),pas):
					var id := int(modifs[k])
					normales[id] = normales[id].rotated(Vector3.UP,modifs[k+4])
					p[int(modifs[k])] = Vector3(modifs[k+1],modifs[k+2],modifs[k+3])
				var blocs: PackedFloat32Array = fiche.blocs
				for k in range(0,blocs.size(),8):
					var centre := Vector3(blocs[k],blocs[k+1],blocs[k+2])
					var taille := Vector3(blocs[k+3],blocs[k+4],blocs[k+5])
					var rotation := Basis(Vector3.UP,blocs[k+6])
					var teinte := couleurs[int(blocs[k+7])]
					for face in 5:
						var n := [Vector3.LEFT,Vector3.RIGHT,Vector3.FORWARD,Vector3.BACK,Vector3.UP][face] as Vector3
						var u := n.cross(Vector3.UP if face<4 else Vector3.RIGHT)
						var v := u.cross(n)
						var base := p.size()
						for signe: Vector2 in [Vector2(-1,-1),Vector2(1,-1),Vector2(1,1),Vector2(-1,1)]:
							var q := (n+u*signe.x+v*signe.y+Vector3.UP)*taille*0.5
							p.append(centre+rotation*q)
							normales.append(rotation*n)
							couleurs.append(teinte)
						for i: int in [0,1,2,0,2,3]:
							indices.append(base+i)
				a[Mesh.ARRAY_TANGENT] = null
				a[Mesh.ARRAY_VERTEX] = p
				a[Mesh.ARRAY_NORMAL] = normales
				a[Mesh.ARRAY_COLOR] = couleurs
				a[Mesh.ARRAY_INDEX] = indices
			nouveau.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
			nouveau.surface_set_name(j,m.surface_get_name(j))
			nouveau.surface_set_material(j,m.surface_get_material(j))
		noeud.mesh = nouveau
		if noeud.name.begins_with("loin_"):
			ville.get_node(chemin.replace("loin_","ombre_")).mesh = nouveau
	var reutiliser := {}
	for chemin: String in affectations:
		var id: String = affectations[chemin]
		var instance := ville.get_node(chemin) as MultiMeshInstance3D
		var lot := instance.multimesh.duplicate() as MultiMesh
		if not reutiliser.has(id):
			var a := lot.mesh.surface_get_arrays(0)
			var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
			var liste: PackedFloat32Array = partages[id]
			for k in range(0,liste.size(),4):
				p[int(liste[k])] = Vector3(liste[k+1],liste[k+2],liste[k+3])
			a[Mesh.ARRAY_VERTEX] = p
			var m := ArrayMesh.new()
			m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
			m.surface_set_name(0,(lot.mesh as ArrayMesh).surface_get_name(0))
			reutiliser[id] = m
		lot.mesh = reutiliser[id]
		instance.multimesh = lot
	for chemin: String in poses:
		var instance := ville.get_node(chemin) as MultiMeshInstance3D
		var lot := instance.multimesh.duplicate() as MultiMesh
		var tampon := lot.buffer
		var liste: PackedFloat32Array = poses[chemin]
		for k in range(0,liste.size(),13):
			for j in 12:
				tampon[int(liste[k])+j] = liste[k+1+j]
		lot.buffer = tampon
		instance.multimesh = lot

