extends Node3D
var sonde := PhysicsShapeQueryParameters3D.new()
var carte: RID
var total := 0
var etal := {}
const Pas := 500.0

func _ready() -> void:
	NavigationServer3D.map_set_use_async_iterations(get_world_3d().navigation_map,false)
	for nom in ["terre","ville"]:
		add_child((load("res://%s/%s.tscn" % [nom,nom]) as PackedScene).instantiate())
	for i in 8:
		await get_tree().physics_frame
	carte = get_world_3d().navigation_map
	while NavigationServer3D.map_get_iteration_id(carte) == 0:
		await get_tree().physics_frame
	var capsule := CapsuleShape3D.new()
	capsule.radius = .31
	capsule.height = 1.75
	sonde.shape = capsule
	sonde.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	var ancres: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://recit/donnees/ancres.json"))
	ancres.merge(preload("res://recit/lieux.gd").lire("ecole").places,true)
	var ecarts := {}
	for nom: String in ancres:
		var a: Dictionary = ancres[nom]
		var p := Vector3(a.x,a.y,a.z)
		if p.y == 0:
			p.y = Monde.sol_sous(Vector3(p.x,Monde.hauteur(p.x,p.z),p.z),1.6)
		var q := choisir(p)
		if not q.is_finite():
			print("IMPOSSIBLE ",nom,p)
			continue
		if q.distance_to(Vector3(a.x,a.y,a.z)) > .025:
			ecarts[nom] = [q.x,q.y,q.z]
		total += 1
		if "--detail" in OS.get_cmdline_user_args():
			print(nom," navigation ",NavigationServer3D.map_get_closest_point(carte,q)," sol ",q)
	if "--ecrire" in OS.get_cmdline_user_args():
		var f := FileAccess.open("res://recit/donnees/ecarts.json",FileAccess.WRITE)
		f.store_line(JSON.stringify(ecarts,"  ",true))
		f.close()
	var l := preload("res://recit/lieux.gd").new()
	l.ouvrir(l.lire("mission1").etapes)
	var erreurs := ancres.size()-total
	# La prise vise un fruit, donc la géométrie visible et non la boîte du comptoir.
	var ecart := _etal(l.points.fruit)
	print("Écart au décor de l’étal ",ecart," m")
	if ecart>.06 or not _alignement(l.ville):
		erreurs += 1
	for nom: String in l.points:
		if nom=="fruit":
			continue
		var p := l.points[nom]
		var sol := choisir(p)
		if p.distance_to(sol)>.09:
			print(nom," à déplacer ",p," -> ",sol)
			erreurs += 1
	print("VERDICT ancres ",total," écarts ",ecarts.size()," défauts ",erreurs)
	get_tree().quit(0 if erreurs==0 else 1)

func _etal(cible: Vector3) -> float:
	var distance := INF
	var point := Vector3.ZERO
	for n: GeometryInstance3D in find_children("*","GeometryInstance3D",true,false):
		if not n.is_visible_in_tree() or n.visibility_range_begin>2 or n.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			continue
		if not (n.global_transform*n.get_aabb()).grow(.3).has_point(cible):
			continue
		var m: Mesh
		var serie: MultiMesh
		if n is MultiMeshInstance3D:
			serie = n.multimesh
			m = serie.mesh
		elif n is MeshInstance3D:
			m = n.mesh
		if not m:
			continue
		for i in (serie.instance_count if serie else 1):
			var t := n.global_transform
			if serie:
				t *= serie.get_instance_transform(i)
			if not (t*m.get_aabb()).grow(.3).has_point(cible):
				continue
			for j in m.get_surface_count():
				var sommets: PackedVector3Array = m.surface_get_arrays(j)[Mesh.ARRAY_VERTEX]
				for p: Vector3 in sommets:
					var v := t*p
					if absf(v.x-cible.x)<1.5 and absf(v.z-cible.z)<2.4 and absf(v.y-cible.y)<.7:
						etal[Vector3i((v*Pas).round())] = true
					var d := cible.distance_squared_to(v)
					if d<distance:
						distance = d
						point = v
	print("Point de l’étal ",point)
	return sqrt(distance)

func _alignement(ville: Dictionary) -> bool:
	var fruits: Dictionary = preload("res://recit/lieux.gd").lire("fruits")
	const Etal := preload("res://recit/etal.gd")
	var a: Array = ville.comptoir
	var cadre := Transform3D(Basis(Vector3.UP,a[3]),Vector3(a[0],a[1],a[2]))
	var nombre := 0
	for f: Array in fruits.figues:
		var bout := cadre*Etal._pose(f,0)*Etal._pose(f,6)*Vector3(0,1.3*f[12],0)
		var k := Vector3i((bout*Pas).round())
		var trouve := false
		for i in range(-1,2):
			for j in range(-1,2):
				for z in range(-1,2):
					if etal.has(k+Vector3i(i,j,z)):
						trouve = true
		if trouve:
			nombre += 1
	print("Queues de figues sur la géométrie de la ville ",nombre,"/",fruits.figues.size())
	return nombre==fruits.figues.size()

func choisir(p: Vector3) -> Vector3:
	for rayon in 51:
		var n := maxi(1,rayon*6)
		for i in n:
			var q := p+Vector3.RIGHT.rotated(Vector3.UP,TAU*i/n)*rayon*.22
			q.y = Monde.sol_sous(q,.52)
			if absf(q.y-p.y) > 0.53:
				continue
			sonde.transform = Transform3D(Basis.IDENTITY,q+Vector3.UP*.95)
			if get_world_3d().direct_space_state.intersect_shape(sonde,1).is_empty():
				return q
	return Vector3.INF

