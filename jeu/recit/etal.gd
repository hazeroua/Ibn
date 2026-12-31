extends Node3D
## Les fruits d'origine font partie du maillage du quartier. À portée de main,
## une peau continue épouse chaque fruit, y compris le bout de sa queue.
const Profil := [
	Vector2(0,-.84),Vector2(.44,-.81),Vector2(.70,-.71),Vector2(.91,-.535),
	Vector2(1.035,-.30),Vector2(1.075,-.02),Vector2(1.02,.29),Vector2(.86,.56),
	Vector2(.59,.805),Vector2(.325,1.02),Vector2(.231,1.16),Vector2(.20,1.3),
	Vector2(.14,1.342),Vector2(0,1.35)]
const Pres := [0,1,2,3,4,5,6,7,8,9,10,11,12,13]
const Moyen := [0,2,4,5,7,9,11,13]

func installer(ville: Dictionary) -> void:
	var fruits: Dictionary = preload("res://recit/lieux.gd").lire("fruits")
	var repere: Array = ville.comptoir
	position = Vector3(repere[0],repere[1],repere[2])
	rotation.y = repere[3]
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = .69
	var fin := _figue(Pres,14,mat)
	var simple := _figue(Moyen,9,mat)
	var plateaux := {}
	for f: Array in fruits.figues:
		var t := _pose(f,0)
		if not plateaux.has(t):
			plateaux[t] = []
		plateaux[t].append(f)
	for t: Transform3D in plateaux:
		var lot: Array = plateaux[t]
		var donnees := PackedFloat32Array()
		for f: Array in lot:
			var pose := _pose(f,6)
			var b := pose.basis * float(f[12])
			var v := pose.origin
			var c := Color.hex((int(f[13])<<8)|255).srgb_to_linear()
			donnees.append_array(PackedFloat32Array([
				b.x.x,b.y.x,b.z.x,v.x,b.x.y,b.y.y,b.z.y,v.y,b.x.z,b.y.z,b.z.z,v.z,c.r,c.g,c.b,1]))
		_plateau(fin,donnees,t,0,1.95)
		_plateau(simple,donnees,t,1.95,4.7)
	var melons := MeshInstance3D.new()
	var p: Array = ville.melons
	melons.position = Vector3(p[0],p[1],p[2])
	melons.mesh = _melons(fruits.melons,mat)
	melons.visibility_range_end = 12
	add_child(melons)

static func _pose(f: Array,i: int) -> Transform3D:
	return Transform3D(Basis.from_euler(Vector3(f[i+4],f[i+3],f[i+5])),Vector3(f[i],f[i+1],f[i+2]))

func _plateau(fruit: Mesh, donnees: PackedFloat32Array,t: Transform3D,debut: float,fin: float) -> void:
	var serie := MultiMesh.new()
	serie.transform_format = MultiMesh.TRANSFORM_3D
	serie.use_colors = true
	serie.mesh = fruit
	serie.instance_count = donnees.size() >> 4
	serie.buffer = donnees
	var n := MultiMeshInstance3D.new()
	n.transform = t
	n.multimesh = serie
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	n.visibility_range_begin = debut
	n.visibility_range_end = fin
	add_child(n)

func _figue(rangs: Array,n: int,mat: Material) -> Mesh:
	var sommets := PackedVector3Array()
	var normales := PackedVector3Array()
	var couleurs := PackedColorArray()
	var indices := PackedInt32Array()
	for i in rangs.size():
		var j: int = rangs[i]
		var p: Vector2 = Profil[j]
		var pente: Vector2 = Profil[mini(j+1,Profil.size()-1)]-Profil[maxi(j-1,0)]
		for k in n:
			var a := TAU*k/n
			var axe := Vector3(cos(a),0,sin(a))
			sommets.append(axe*p.x+Vector3.UP*p.y)
			normales.append((axe*pente.y-Vector3.UP*pente.x).normalized())
			var teinte := lerpf(.44,1.0,smoothstep(-.83,.5,p.y))*(.964+.036*cos(a*7))
			couleurs.append(Color(teinte,teinte,teinte,1))
			if i==0:
				continue
			var u := i*n+k
			var v := i*n+(k+1)%n
			if i>1:
				indices.append_array(PackedInt32Array([u-n,v-n,u]))
			if i<rangs.size()-1:
				indices.append_array(PackedInt32Array([u,v-n,v]))
	return _surface(sommets,normales,couleurs,indices,mat)

func _melons(lot: Dictionary,mat: Material) -> Mesh:
	var sommets := PackedVector3Array()
	var normales := PackedVector3Array()
	var couleurs := PackedColorArray()
	for i in range(0,lot.sommets.size(),3):
		sommets.append(Vector3(lot.sommets[i],lot.sommets[i+1],lot.sommets[i+2]))
		normales.append(Vector3(lot.normales[i],lot.normales[i+1],lot.normales[i+2]))
		couleurs.append(Color(lot.couleurs[i],lot.couleurs[i+1],lot.couleurs[i+2]))
	var indices := PackedInt32Array(lot.indices)
	indices.reverse()
	return _surface(sommets,normales,couleurs,indices,mat)

func _surface(p: PackedVector3Array,n: PackedVector3Array,c: PackedColorArray,i: PackedInt32Array,mat: Material) -> Mesh:
	var table := []
	table.resize(Mesh.ARRAY_MAX)
	table[Mesh.ARRAY_VERTEX] = p
	table[Mesh.ARRAY_NORMAL] = n
	table[Mesh.ARRAY_COLOR] = c
	table[Mesh.ARRAY_INDEX] = i
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,table)
	m.surface_set_material(0,mat)
	return m
