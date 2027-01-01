extends "res://foule/outils/mesure_tissu.gd"
## Reconstituer en atelier les surfaces d'appui après le mélange du giron.
## Les mains et les manches ne doivent pas servir de surface de réception.
func charger(s: Skeleton3D) -> void:
	preparer(s)
	var habit := s.get_node(^"Habit") as MeshInstance3D
	var taille := positions.size()
	for n in habit.mesh.get_surface_count():
		taille-=habit.mesh.surface_get_array_len(n)
	torse.clear()
	uniques.clear()
	var vus := {}
	for n in habit.mesh.get_surface_count():
		var a := habit.mesh.surface_get_arrays(n)
		var indices: PackedInt32Array=a[Mesh.ARRAY_INDEX]
		var melanges := habit.mesh.surface_get_blend_shape_arrays(n)
		var siege := habit.get_blend_shape_value(0)
		if siege>0. and not melanges.is_empty():
			var cible: PackedVector3Array=melanges[0][0]
			for i in cible.size():
				if habit.mesh.blend_shape_mode==Mesh.BLEND_SHAPE_MODE_RELATIVE:
					positions[i+taille]+=siege*cible[i]
				else:
					positions[i+taille]=positions[i+taille].lerp(cible[i],siege)
		for k in range(0,indices.size(),3):
			var ok := true
			for i in 3:
				var j := indices[k+i]+taille
				var b := os[j*4]
				if (b>=8 and b<=27) or (b>=32 and b<=51) or (b>=65 and b<=68) or positions[j].y>1.3 or positions[j].y<.12: ok=false
			if not ok: continue
			for i in 3:
				var j := indices[k+i]+taille
				torse.append(j)
				if not vus.has(j):
					vus[j]=true
					uniques.append(j)
		taille+=habit.mesh.surface_get_array_len(n)
	lier(s)
	court=s.get_node(^"Pans").tunique
	for i: int in [28,29,52,53]: points.append(s.get_bone_global_pose(i).origin)
	axe=s.get_bone_global_pose(1).origin
	var faces := PackedVector3Array()
	for i in uniques:
		deplaces[i]=_jambe(_plier(i),i)
	for i in torse: faces.append(deplaces[i])
	tissu.create_from_faces(faces)

func lier(s: Skeleton3D) -> void:
	for i in plis.size():
		var j := peau.get_bind_bone(i)
		if j<0: j=s.find_bone(peau.get_bind_name(i))
		if j>=0: plis[i]=s.get_bone_global_pose(j)*peau.get_bind_pose(i)

func distance(s: Skeleton3D,cote: int,assis: bool) -> Vector2:
	var n := Vector3.UP if assis else Vector3.FORWARD
	var d := Vector2(INF,INF)
	var m := 12+24*cote
	var inverse := s.get_bone_global_pose(m).affine_inverse()
	for i: int in paume[cote]:
		var p := _plier(i)
		var local := inverse*p
		var b := os[4*i]
		if b==m and local.y>-.035: continue
		var contact := tissu.intersect_segment(p+n*.204,p-n*.169)
		if contact:
			var j := int(b!=m)
			d[j]=minf(d[j],n.dot(p-Vector3(contact.position)))
	return d
