extends SceneTree
## Contrôle hors arbre, en mètres. Soude les coutures d'UV au millimètre.
const Trousse := preload("res://terre/outils/trousse.gd")
var alertes: Array[Dictionary] = []
var triangles := 0
var appels := 0
var pieces := 0


func _initialize() -> void:
	var debut := Time.get_ticks_msec()
	var essai := Trousse.new()
	essai.tube(&"laine", Transform3D.IDENTITY, 1.5, 0.18, 2.25, 12, Color.TAN)
	_surface("ancienne meule", essai.maille(), 0, Transform3D.IDENTITY)
	if alertes.is_empty() or not "12 côtés" in alertes[0].texte:
		push_error("Régression sur la meule à douze côtés")
		quit(1)
		return
	print("Témoin ", alertes[0].texte)
	alertes.clear()
	for nom in ["camp", "lieux"]:
		var chrono := Time.get_ticks_usec()
		var scene := load("res://terre/donnees/" + nom + ".scn") as PackedScene
		if not scene:
			quit(1)
			return
		var racine := scene.instantiate()
		var duree := Time.get_ticks_usec() - chrono
		triangles = 0
		appels = 0
		pieces = 0
		_visiter(racine, Transform3D.IDENTITY)
		racine.free()
		print(nom, " : ", triangles, " triangles, ", appels, " surfaces, ", pieces, " pièces, chargement ", duree, " µs")
	alertes.sort_custom(func(a, b): return a.score > b.score)
	# Une ligne par famille, avec la position du pire exemplaire.
	var familles := {}
	for alerte in alertes:
		var famille: Dictionary = familles.get_or_add(alerte.cle, {"n":0,"pire":alerte.texte})
		famille.n += 1
	var lignes := familles.values()
	# Réserver au moins une ligne aux pans si les volumes occupent tout le début.
	for ligne in lignes:
		if "pan uni" in ligne.pire and lignes.find(ligne) >= 10:
			lignes[9] = ligne
			break
		elif "pan uni" in ligne.pire:
			break
	for i in mini(10,lignes.size()):
		print(lignes[i].n, " × ", lignes[i].pire)
	print(alertes.size(), " alertes en ", Time.get_ticks_msec() - debut, " ms")
	quit()


func _visiter(n: Node, t: Transform3D) -> void:
	if n is Node3D:
		t = t * n.transform
	var m: Mesh
	var fois := 1
	var tampon := PackedFloat32Array()
	if n is MeshInstance3D:
		m = n.mesh
	elif n is MultiMeshInstance3D and n.multimesh:
		var lot: MultiMesh = n.multimesh
		m = lot.mesh
		fois = lot.instance_count
		tampon = lot.buffer
	if m and fois > 0:
		for k in m.get_surface_count():
			appels += 1
			var nombre: int = m.surface_get_array_index_len(k)
			triangles += (nombre if nombre > 0 else m.surface_get_array_len(k)) * fois / 3
			if n.name != &"Loin":
				for i in fois:
					var pose := t
					if not tampon.is_empty():
						pose = t * _instance(tampon,i*12)
					_surface(String(n.name), m, k, pose)
	for enfant in n.get_children():
		_visiter(enfant, t)


## Le serveur sans affichage renvoie l'identité pour get_instance_transform.
## Lire les lignes 3 × 4 déposées par fabriquer_lieux._lot.
func _instance(b: PackedFloat32Array,i: int) -> Transform3D:
	return Transform3D(Vector3(b[i],b[i+4],b[i+8]), Vector3(b[i+1],b[i+5],b[i+9]),
		Vector3(b[i+2],b[i+6],b[i+10]), Vector3(b[i+3],b[i+7],b[i+11]))


func _racine(p: PackedInt32Array, i: int) -> int:
	while p[i] != i:
		p[i] = p[p[i]]
		i = p[i]
	return i


func _surface(nom: String, m: Mesh, k: int, t: Transform3D) -> void:
	var a := m.surface_get_arrays(k)
	var v: PackedVector3Array = t * (a[Mesh.ARRAY_VERTEX] as PackedVector3Array)
	var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX] != null else PackedInt32Array(range(v.size()))
	var parents := PackedInt32Array()
	var soudure := {}
	for i in v.size():
		var cle := Vector3i((v[i]*1000).round())
		parents.append(soudure.get_or_add(cle, i))
	for f in range(0, idx.size(), 3):
		var r := _racine(parents, idx[f])
		parents[_racine(parents, idx[f+1])] = r
		parents[_racine(parents, idx[f+2])] = r
	var groupes := {}
	for f in range(0, idx.size(), 3):
		var g: Array = groupes.get_or_add(_racine(parents, idx[f]), [])
		g.append(f)
	var mat := String(m.surface_get_name(k)) if m is ArrayMesh else ""
	for groupe in groupes.values():
		pieces += 1
		_piece(nom + "/" + mat, groupe, idx, v, a[Mesh.ARRAY_COLOR])


func _piece(nom: String, faces: Array, idx: PackedInt32Array, v: PackedVector3Array, tons: Variant) -> void:
	var boite := AABB(v[idx[faces[0]]], Vector3.ZERO)
	var points := PackedVector2Array()
	var plans := {}
	var pan := 0.0
	for f: int in faces:
		var i := idx[f]
		var j := idx[f+1]
		var k := idx[f+2]
		for id: int in [i,j,k]:
			var p := v[id]
			boite = boite.expand(p)
			points.append(Vector2(p.x,p.z).snappedf(0.001))
		if tons != null and (tons[i] != tons[j] or tons[i] != tons[k]):
			continue
		var croix := (v[j]-v[i]).cross(v[k]-v[i])
		var normale := croix.normalized().snappedf(0.001)
		var cle := [normale, snappedf(normale.dot(v[i]),0.01), tons[i] if tons != null else Color.WHITE]
		plans[cle] = plans.get(cle,0.0) + croix.length()*0.5
		pan = maxf(pan, plans[cle])
	var raison := ""
	var score := 0.0
	if pan > 4.0:
		raison = "pan uni %.1f m²" % pan
		score = sqrt(pan)
	if minf(boite.size.x,boite.size.z) > 0.50:
		var coque := Geometry2D.convex_hull(points)
		var n := coque.size()-1
		if n >= 6 and n < 20:
			var c := Vector2.ZERO
			for i in n:
				c += coque[i]
			c /= n
			var bas := INF
			var haut := 0.0
			var corde := 0.0
			for i in n:
				var r := c.distance_to(coque[i])
				bas = minf(bas,r)
				haut = maxf(haut,r)
				corde = maxf(corde,coque[i].distance_to(coque[i+1]))
			if bas > haut*0.81 and haut > 0.30 and corde < haut*1.21:
				raison = "%d côtés Ø %.2f m" % [n,haut*2]
				score = 100+haut*(20-n)
	if raison:
		alertes.append({"cle":nom+raison.get_slice(" ",0),"score":score,"texte":"%s %s %s" % [nom,boite.get_center().snappedf(0.1),raison]})
