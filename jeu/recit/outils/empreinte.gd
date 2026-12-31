extends RefCounted
## Mesurer une fois au contact les deux surfaces de peau après déformation.
## Projection verticale autour des paumes, une colonne tous les deux millimètres.
const RAYON := 52
const LARGEUR := 2*RAYON+1
const PAS := .002
var y := PackedFloat32Array()
var signe := 1.0

func prendre(s: Skeleton3D, centre: Vector3, dessus: bool) -> void:
	signe = -1.0 if dessus else 1.0
	y.resize(LARGEUR*LARGEUR)
	y.fill(-INF)
	var chair := s.get_node(^"Chair") as MeshInstance3D
	var liens: Array[Transform3D] = []
	for i in chair.skin.get_bind_count():
		var os := chair.skin.get_bind_bone(i)
		if os<0:
			os = s.find_bone(chair.skin.get_bind_name(i))
		liens.append(s.global_transform*s.get_bone_global_pose(os)*chair.skin.get_bind_pose(i))
	for k in chair.mesh.get_surface_count():
		var table := chair.mesh.surface_get_arrays(k)
		var sommets: PackedVector3Array = table[Mesh.ARRAY_VERTEX]
		var os: PackedInt32Array = table[Mesh.ARRAY_BONES]
		var poids: PackedFloat32Array = table[Mesh.ARRAY_WEIGHTS]
		var indices: PackedInt32Array = table[Mesh.ARRAY_INDEX]
		for i in sommets.size():
			var p := Vector3.ZERO
			for b in range(i*4,i*4+4):
				if poids[b]>.0001:
					p += (liens[os[b]]*sommets[i])*poids[b]
			sommets[i] = p-centre
		for i in range(0,indices.size(),3):
			var a := sommets[indices[i]]
			if a.length_squared()>.04:
				continue
			_triangle(a,sommets[indices[i+1]],sommets[indices[i+2]])

func _triangle(a: Vector3,b: Vector3,c: Vector3) -> void:
	var u := b-a
	var v := c-a
	var det := u.x*v.z-u.z*v.x
	if absf(det)<1e-10:
		return
	var debut := maxi(-RAYON,ceili(minf(a.x,minf(b.x,c.x))/PAS))
	var fin := mini(RAYON,floori(maxf(a.x,maxf(b.x,c.x))/PAS))
	for j in range(maxi(-RAYON,ceili(minf(a.z,minf(b.z,c.z))/PAS)),mini(RAYON,floori(maxf(a.z,maxf(b.z,c.z))/PAS))+1):
		for i in range(debut,fin+1):
			var x := i*PAS-a.x
			var z := j*PAS-a.z
			var l := (x*v.z-z*v.x)/det
			var m := (z*u.x-x*u.z)/det
			if l<0 or m<0 or l+m>1:
				continue
			var k := (j+RAYON)*LARGEUR+i+RAYON
			y[k] = maxf(y[k],signe*(a.y+l*u.y+m*v.y))

func ecart(autre: RefCounted) -> float:
	var d := INF
	for i in y.size():
		d = minf(d,-y[i]-autre.y[i])
	for i in y.size():
		if absf(d+y[i]+autre.y[i])<.00001:
			print("Contact ",Vector2(i%LARGEUR-RAYON,floori(i/float(LARGEUR))-RAYON)*PAS," hauteurs ",y[i]," ",-autre.y[i])
			break
	return d
