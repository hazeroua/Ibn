extends RefCounted
## Mesurer sur les triangles habillés à la fin de la pose. Aucune lecture
## des maillages ni construction de volumes de test pendant le jeu.
var torse := PackedInt32Array()
var paume := [PackedInt32Array(),PackedInt32Array()]
var positions := PackedVector3Array()
var os := PackedInt32Array()
var poids := PackedFloat32Array()
var plis: Array[Transform3D] = []
var peau: Skin
var uniques := PackedInt32Array()
var deplaces := PackedVector3Array()
var cartes := PackedVector2Array()
var types := PackedVector2Array()
var points := PackedVector3Array()
var bras := PackedVector3Array()
var pentes := PackedFloat32Array()
var limites := PackedFloat32Array()
var axe := Vector3.ZERO
var court := false
var flanc := false
var tissu := TriangleMesh.new()

func preparer(s: Skeleton3D) -> void:
	var chair := s.get_node(^"Chair") as MeshInstance3D
	var habit := s.get_node(^"Habit") as MeshInstance3D
	peau = habit.skin
	plis.resize(peau.get_bind_count())
	for n: MeshInstance3D in [chair,habit]:
		if not n.visible:
			continue
		for surface in n.mesh.get_surface_count():
			var a := n.mesh.surface_get_arrays(surface)
			var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
			var bones: PackedInt32Array = a[Mesh.ARRAY_BONES]
			var w: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
			var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
			var debut := positions.size()
			positions.append_array(points)
			cartes.resize(debut)
			types.resize(debut)
			if n==habit:
				cartes.append_array(a[Mesh.ARRAY_TEX_UV])
				if a[Mesh.ARRAY_TEX_UV2]!=null: types.append_array(a[Mesh.ARRAY_TEX_UV2])
				types.resize(positions.size())
			os.append_array(bones)
			poids.append_array(w)
			var devant := PackedByteArray()
			devant.resize(points.size())
			for i in points.size():
				var q := points[i]
				var b := bones[i*4]
				if (b>=12 and b<=27) or (b>=36 and b<=51):
					paume[int(b>=36)].append(i+debut)
				elif n==habit and (b<=3 or (b>=69 and b<83) or b==28 or b==52) and q.y>.51 and q.y<1.38 and absf(q.x)<.42:
					devant[i] = 1
			for i in range(0,indices.size(),3):
				var u := indices[i]
				var v := indices[i+1]
				var z := indices[i+2]
				if devant[u] and devant[v] and devant[z]:
					torse.append(u+debut)
					torse.append(v+debut)
					torse.append(z+debut)

	var vus := {}
	for i in torse:
		if not vus.has(i):
			vus[i]=true
			uniques.append(i)
	deplaces.resize(positions.size())

func _plier(i: int) -> Vector3:
	var ici := positions[i]
	var p := Vector3.ZERO
	for j in range(4*i,4*i+4):
		if poids[j]>0.:
			p += plis[os[j]]*ici*poids[j]
	return p

func mesurer(s: Skeleton3D, sens: int, repere: int) -> float:
	for i in plis.size():
		var j := peau.get_bind_bone(i)
		if j<0:
			j = s.find_bone(peau.get_bind_name(i))
		if j>=0:
			plis[i] = s.get_bone_global_pose(j)*peau.get_bind_pose(i)
	var faces := PackedVector3Array()
	faces.resize(torse.size())
	_lire(s)
	for i in uniques: deplaces[i]=_flanc(_plier(i),i) if flanc else _plier(i)
	for i in torse.size():
		faces[i] = deplaces[torse[i]]
	tissu.create_from_faces(faces)
	var axe := s.get_bone_global_pose(3).basis*(Vector3.BACK if repere==4 else (Vector3(sens,0,0) if repere==3 else Vector3.FORWARD))
	var d := INF
	var details := ""
	for i: int in paume[int(sens>0)]:
		var point := _plier(i)
		var coup := tissu.intersect_ray(point+axe*.24,-axe)
		if coup:
			if axe.dot(point-Vector3(coup.position))<d:
				d = axe.dot(point-Vector3(coup.position))
				if "--trace" in OS.get_cmdline_user_args():
					var u := torse[coup.face_index*3]
					var local := s.get_bone_global_pose(3).affine_inverse()
					details = str(" main ",local*point," avant ",positions[i]," os ",os[4*i]," tissu ",local*Vector3(coup.position)," avant ",positions[u]," os ",os[4*u])
	if details!="":
		var poignet := s.get_bone_global_pose(36 if sens>0 else 12)
		print("PAUME ",s.get_bone_global_pose(3).affine_inverse()*(poignet*Vector3(-.021*sens,-.08,0)),details)
	return d

# Contre-épreuve CPU du sommet envoyé à l'écran par la matière proche.
# Lire les paramètres réellement envoyés, même pendant un changement de pose.
func _lire(s: Skeleton3D) -> void:
	var habit := s.get_node(^"Habit") as MeshInstance3D
	var centre: Variant=habit.get_instance_shader_parameter(&"nat_axe")
	flanc=centre is Vector4 and centre.w==3. and not "--brut" in OS.get_cmdline_user_args()
	if not flanc: return
	axe=Vector3(centre.x,centre.y,centre.z)
	court=s.get_node(^"Pans").tunique
	points.clear()
	bras.clear()
	limites.clear()
	pentes.clear()
	for cote in ["g","d"]:
		for cle in ["coude","poignet","bout"]:
			var v: Vector4=habit.get_instance_shader_parameter("nat_"+cle+"_"+cote)
			bras.append(Vector3(v.x,v.y,v.z))
			if cle=="poignet": limites.append(v.w)
			if cle=="bout": pentes.append(v.w)
		if court:
			for cle in ["haut","bas"]:
				var v: Vector4=habit.get_instance_shader_parameter("cou_"+cle+"_"+cote)
				points.append(Vector3(v.x,v.y,v.z))

func _cuisse(p: Vector3,h: Vector3,k: Vector3,plus: float,face: float) -> Vector3:
	var u := k-h
	var t := clampf((p-h).dot(u)/maxf(.0001,u.length_squared()),0.,1.)
	var n := face*Vector3(0.,-u.z,u.y-.000001).normalized()
	var d := p-h.lerp(k,t)
	var z := d.dot(n)
	var r := lerpf(.10,.086,t)+plus
	var large := maxf(smoothstep(.10,.214,absf(u.x))*smoothstep(.27,.65,t),.83*smoothstep(.65,.94,t))
	var x2 := maxf(0.,d.length_squared()-z*z)*lerpf(.83,.37,large)
	var lim := sqrt(maxf(0.,r*r-x2*.64))
	var bord := 1.-smoothstep(.76,1.56,x2/(r*r))
	return p+n*(bord*clampf(lim-z,0.,.131)*smoothstep(-.178,-.083,z))

func _jambe(p: Vector3,i: int) -> Vector3:
	var uv := cartes[i]
	if uv.x<0.: return p
	if court and types[i].x>=1.5 and types[i].x<3.5 and absf(types[i].y)>=1.:
		if absf(types[i].y)==2.:
			var jambe := 2 if p.x>axe.x else 0
			var hanche := points[jambe]
			var segment := points[jambe+1]-hanche
			var f := clampf((p-hanche).dot(segment)/maxf(.0001,segment.length_squared()),0.,1.)
			var direction := 1. if jambe>0 else -1.
			var ecart := direction*(p.x-hanche.x-f*segment.x)
			p.x+=direction*clampf(.131-ecart,0.,.108)*smoothstep(.067,.153,absf(segment.x))*smoothstep(.24,.57,f)
		var plus := .022 if types[i].x==3. else (.012 if types[i].y==-1. else 0.)
		var face := -1. if types[i].y==-1. else 1.
		p=_cuisse(p,points[0],points[1],plus,face)
		p=_cuisse(p,points[2],points[3],plus,face)
	return p

func _flanc(p: Vector3,i: int) -> Vector3:
	var uv := cartes[i]
	p=_jambe(p,i)
	if p.y>1.3 or (uv.x<.383 and uv.y>.556 and uv.y<.824): return p
	var cote := int(p.x>axe.x)
	var sens := 1. if cote==1 else -1.
	var j := cote*3
	var base := bras[j+1]
	var bout := bras[j+2]
	var longueur := Vector2(bout.y-base.y,bout.z-base.z)
	var delta := Vector2(p.y-base.y,p.z-base.z)
	var t := clampf(delta.dot(longueur)/maxf(.0001,longueur.length_squared()),0.,1.)
	var pli := 1.-smoothstep(.096,.174,(delta-t*longueur).length())
	var d := p-Geometry3D.get_closest_point_to_segment(p,bras[j],base)
	var carre := d.y*d.y+d.z*d.z
	var r := .046*.046
	var manche := (1.-smoothstep(.68*r,1.65*r,carre))*clampf(sqrt(maxf(0.,r-carre*.64))+sens*d.x,0.,.086)*smoothstep(-.115,-.045,-sens*d.x)
	p.x-=sens*maxf(maxf(0.,sens*p.x-maxf(limites[cote],pentes[cote]-.28*p.y))*pli,manche)
	return p