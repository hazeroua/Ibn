extends Node3D
## Les quatre cercles du décor restent en place. Les cinquante-six autres
## emploient les pierres du premier, répétées sur le relief par MultiMesh.
const Lieux := preload("res://recit/lieux.gd")
var points := PackedVector3Array()
var centre: Vector3
var lots: Array[MultiMeshInstance3D] = []
var vus := PackedByteArray()
var nombre := 0
var rythme := 0.0
var duree := 0.0
var complet := 0.0
var rayon := PhysicsRayQueryParameters3D.new()
var toiles := StaticBody3D.new()
var fumee: MultiMeshInstance3D

func installer(l: Lieux) -> void:
	centre = l.points.centre_foyers
	var plan: Dictionary = l.ville.campagne
	var modele: MeshInstance3D = get_tree().root.find_child("Bivouac",true,false)
	var nomades := get_tree().root.find_child("Nomades",true,false)
	var tentes: MeshInstance3D = nomades.get_node_or_null(^"Toiles") if nomades else null
	var loin: MeshInstance3D = nomades.get_node_or_null(^"Loin") if nomades else null
	var poses := Lieux.lire("foyers") as Array
	var fumants := PackedInt32Array(plan.fumants)
	var prises := {}
	for v: Array in plan.existants:
		var meilleur := INF
		var place := -1
		for i in poses.size():
			var d := Vector2(centre.x+poses[i][0]-v[0],centre.z+poses[i][1]-v[1]).length_squared()
			if d<meilleur and not prises.has(i):
				place = i
				meilleur = d
		prises[place] = v
	var ajouts: Array[Transform3D] = []
	var braises: Array[Transform3D] = []
	var colonnes: Array[Transform3D] = []
	for i in poses.size():
		var p := centre+Vector3(poses[i][0],0,poses[i][1])
		if prises.has(i):
			p = Vector3(prises[i][0],0,prises[i][1])
		p.y = Monde.hauteur(p.x,p.z)
		points.append(p)
		var orientation := Basis(Vector3.UP,i*2.39)
		if not prises.has(i):
			ajouts.append(Transform3D(orientation,p))
		braises.append(Transform3D(orientation,p+Vector3.UP*.105))
		if i in fumants:
			colonnes.append(Transform3D(Basis.IDENTITY,p))
	vus.resize(points.size())
	rayon.collision_mask = Monde.COUCHE_DECOR
	var origine: Array = plan.existants.front()
	if modele:
		_lot(_foyer(modele,Vector3(origine[0],Monde.hauteur(origine[0],origine[1]),origine[1])),ajouts,0,290)
	var camps: Array[Transform3D] = []
	for q: Array in plan.toiles:
		var ici := centre+Vector3(q[0],0,q[1])
		ici.y = Monde.hauteur(ici.x,ici.z)
		camps.append(Transform3D(Basis(Vector3.UP,camps.size()*1.94).scaled(Vector3.ONE*q[2]),ici))
	if tentes and loin:
		_lot(tentes.mesh,camps,0,96,tentes.material_override)
		_lot(loin.mesh,camps,96,590,loin.material_override)
		# Même emprise que les tentes de la terre, aux dimensions du bivouac.
		toiles.collision_mask = 0
		add_child(toiles)
		for forme in nomades.get_children():
			if not forme is CollisionShape3D or not forme.shape is BoxShape3D: continue
			for tente in camps:
				var c := CollisionShape3D.new()
				var boite := BoxShape3D.new()
				boite.size = forme.shape.size*tente.basis.get_scale().x
				c.shape = boite
				c.transform = (tente*forme.transform).orthonormalized()
				toiles.add_child(c)
		visibility_changed.connect(_presence)
		_presence()
	else: toiles.free()
	var disque := CylinderMesh.new()
	disque.top_radius = .49
	disque.bottom_radius = .59
	disque.height = .07
	disque.radial_segments = 10
	disque.rings = 0
	var feu := StandardMaterial3D.new()
	feu.albedo_color = Color("98390f")
	feu.emission_enabled = true
	feu.emission = Color("ff6415")
	feu.emission_energy_multiplier = 1.65
	_lot(disque,braises,0,480,feu)
	var voile := QuadMesh.new()
	voile.size = Vector2(7,12)
	voile.center_offset = Vector3(0,6,0)
	var cendre := ShaderMaterial.new()
	cendre.shader = preload("res://recit/fumee.gdshader")
	_lot(voile,colonnes,0,840,cendre)
	fumee = lots.back()
	Reglages.change.connect(_qualite)
	_qualite()

func _presence() -> void:
	toiles.collision_layer = Monde.COUCHE_DECOR if is_visible_in_tree() else 0

func _qualite() -> void:
	var basse := Reglages.qualite==0
	fumee.multimesh.visible_instance_count = 8 if basse else -1
	fumee.visibility_range_end = 560 if basse else 840

func _foyer(modele: MeshInstance3D, origine: Vector3) -> ArrayMesh:
	var resultat := ArrayMesh.new()
	for i in modele.mesh.get_surface_count():
		var a := modele.mesh.surface_get_arrays(i)
		var sommets: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		var coupe := SurfaceTool.new()
		coupe.begin(Mesh.PRIMITIVE_TRIANGLES)
		var total := 0
		for j in range(0,indices.size(),3):
			if sommets[indices[j]].distance_squared_to(origine)>2.25:
				continue
			for k in 3:
				var n := indices[j+k]
				if a[Mesh.ARRAY_COLOR]!=null: coupe.set_color(a[Mesh.ARRAY_COLOR][n])
				if a[Mesh.ARRAY_TEX_UV]!=null: coupe.set_uv(a[Mesh.ARRAY_TEX_UV][n])
				coupe.set_normal(a[Mesh.ARRAY_NORMAL][n])
				coupe.add_vertex(sommets[n]-origine)
			total += 1
		if total:
			coupe.set_material(modele.get_active_material(i))
			coupe.index()
			coupe.commit(resultat)
	return resultat

func _lot(maille: Mesh, poses: Array[Transform3D], proche: float, loin: float, mat: Material = null) -> void:
	var lot := MultiMeshInstance3D.new()
	var m := MultiMesh.new()
	m.transform_format = MultiMesh.TRANSFORM_3D
	m.mesh = maille
	m.instance_count = poses.size()
	var boite := AABB()
	for i in poses.size():
		var t := poses[i]
		t.origin -= centre
		m.set_instance_transform(i,t)
		boite = boite.merge(t*maille.get_aabb())
	lot.multimesh = m
	lot.custom_aabb = boite.grow(6)
	lot.position = centre
	lot.material_override = mat
	lot.visibility_range_begin = proche
	lot.visibility_range_end = loin
	lot.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(lot)
	lots.append(lot)

func compter(vue: Camera3D, dt: float) -> void:
	duree += dt
	rythme -= dt
	if rythme>0: return
	rythme = .108
	rayon.from = vue.global_position
	for i in points.size():
		if vus[i]: continue
		var point := points[i]+Vector3.UP*.23
		if not vue.is_position_in_frustum(point): continue
		rayon.to = point
		if not vue.get_world_3d().direct_space_state.intersect_ray(rayon).is_empty(): continue
		vus[i] = 1
		nombre += 1
		return
