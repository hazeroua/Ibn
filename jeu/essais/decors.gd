extends EssaiBase
## Objets qui flottent ou s'enfoncent, répétitions vides, grandes étendues nues en ville et dans les champs.

const VIDE := 15.0

## Choses vues, rangées par case de 15 m pour chercher vite les voisines.
var _cases: Dictionary[Vector2i, PackedVector3Array] = {}
var _vides: Array[String] = []


func jouer() -> void:
	_ranger_tout()
	if sabote:
		_saboter()
	voir("aucune répétition vide", _vides.is_empty(), "%d %s" % [_vides.size(), _vides.slice(0, 4)])
	await get_tree().physics_frame
	_poses()
	_etendue("dans Tunis", _points_ville(), 0.0)
	_etendue("dans les champs", _points_champs(), 0.05)


func _saboter() -> void:
	var i := MeshInstance3D.new()
	i.mesh = BoxMesh.new()
	i.name = "Flottant"
	i.set_meta(&"module", "decors")
	add_child(i)
	i.global_position = Vector3(230, 15, 10)
	var m := MultiMeshInstance3D.new()
	m.name = "Vide"
	m.multimesh = MultiMesh.new()
	m.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	m.multimesh.instance_count = 5
	add_child(m)
	_vides.clear()
	_cases.clear()
	_ranger_tout()


func _ranger_tout() -> void:
	for p in PlantesEssai.lieux():
		_ranger(p)
	for n in tous(get_tree().root, &"MultiMeshInstance3D"):
		var g := n as MultiMeshInstance3D
		if g.multimesh == null or g.multimesh.instance_count == 0:
			continue
		var o := origines(g)
		if o.is_empty():
			# Les halos des lampes sont posés en jeu : sans fenêtre, rien ne permet de les relire.
			if g.name != &"Halos":
				_vides.append(str(g.get_path()).right(60))
		for p in o:
			_ranger(p)
	for n in tous(get_tree().root, &"MeshInstance3D"):
		var g := n as MeshInstance3D
		if g.mesh == null or not g.is_visible_in_tree() or module(g) in ["heros", "foule", "cheval"]:
			continue
		var b := g.global_transform * g.get_aabb()
		if b.size.x < 25.0 and b.size.z < 25.0 and b.size.y > 0.05:
			_ranger(b.get_center())


func _ranger(p: Vector3) -> void:
	var c := Vector2i(floori(p.x / VIDE), floori(p.z / VIDE))
	var t: PackedVector3Array = _cases.get(c, PackedVector3Array())
	t.append(p)
	_cases[c] = t


## Ce qui porte l'objet : du décor, ou le dessus d'un autre objet affiché.
func _poses() -> void:
	var objets: Array[Vector3] = []
	var noms: Array[String] = []
	var dessus: Array[AABB] = []
	var entiers: Dictionary[Node, AABB] = {}
	for n in tous(get_tree().root, &"GeometryInstance3D"):
		var m := String(n.get_meta(&"module", module(n)))
		if m != "decors" or not (n as Node3D).is_visible_in_tree():
			continue
		if n is MultiMeshInstance3D:
			for p in origines(n as MultiMeshInstance3D):
				objets.append(p)
				noms.append(n.name)
		elif n is MeshInstance3D and (n as MeshInstance3D).mesh:
			var b := (n as MeshInstance3D).global_transform * (n as MeshInstance3D).get_aabb()
			# Un étal est fait de plusieurs maillages : c'est l'ensemble qui touche le sol.
			var tout: Node = n.get_parent() if n.get_parent() is StaticBody3D else n
			entiers[tout] = entiers[tout].merge(b) if entiers.has(tout) else b
	var corps: Array[RID] = []
	corps.resize(objets.size())
	for n in entiers:
		var b := entiers[n]
		objets.append(Vector3(b.get_center().x, b.position.y, b.get_center().z))
		noms.append(n.name)
		corps.append((n as StaticBody3D).get_rid() if n is StaticBody3D else RID())
		dessus.append(b)
	if objets.is_empty():
		absent("objets posés (module decors absent)")
		return
	var flottent: Array[String] = []
	var enfonces: Array[String] = []
	for i in objets.size():
		var p := objets[i]
		var q := PhysicsRayQueryParameters3D.create(p + Vector3.UP * 0.3, p + Vector3.DOWN * 30.0, Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS)
		if corps[i].is_valid():
			q.exclude = [corps[i]]
		var t := espace().intersect_ray(q)
		var ecart: float = p.y - t["position"].y if t else 30.0
		if ecart > 0.06 and not _porte(p, dessus):
			flottent.append("%s %.2f m en %s" % [noms[i], ecart, p.round()])
		elif ecart < -0.12:
			enfonces.append("%s %.2f m en %s" % [noms[i], -ecart, p.round()])
	voir("rien ne flotte", flottent.is_empty(), "%d sur %d %s" % [flottent.size(), objets.size(), flottent.slice(0, 4)])
	voir("rien ne s'enfonce", enfonces.is_empty(), "%d sur %d %s" % [enfonces.size(), objets.size(), enfonces.slice(0, 4)])


func _porte(p: Vector3, dessus: Array[AABB]) -> bool:
	for b in dessus:
		if absf(b.end.y - p.y) < 0.08 and p.x > b.position.x and p.x < b.end.x and p.z > b.position.z and p.z < b.end.z:
			return true
	return false


## Points à ciel ouvert, au niveau de la rue.
func _points_ville() -> PackedVector3Array:
	var r := PackedVector3Array()
	if get_tree().get_nodes_in_group(&"flanerie").is_empty() and get_tree().get_nodes_in_group(&"etal").is_empty():
		return r
	for x in range(-160, 161, 5):
		for z in range(-140, 141, 5):
			var t := rayon(Vector3(x, 60, z), Vector3(x, 5, z))
			if t and t["position"].y < Monde.SOL_TUNIS + 1.5:
				r.append(t["position"])
	return r


func _points_champs() -> PackedVector3Array:
	var r := PackedVector3Array()
	if not Monde.hauteur_terrain.is_valid():
		return r
	for i in 400:
		var a := hasard.randf() * TAU
		var d := hasard.randf_range(230.0, 900.0)
		var p := Vector3(cos(a) * d, 0, sin(a) * d)
		p.y = Monde.hauteur(p.x, p.z)
		var lac: Vector3 = Monde.LIEUX[&"lac"]
		if a_plat(p, Vector3(lac.x, 0, lac.y)) > lac.z:
			r.append(p)
	return r


## Vide : aucun mur ni objet à moins de quinze mètres.
func _etendue(ou: String, points: PackedVector3Array, permis: float) -> void:
	if points.is_empty():
		absent("étendues nues " + ou)
		return
	var nus: Array[String] = []
	for p in points:
		if not _voisin(p):
			nus.append(str(p.round()))
	voir("pas d'étendue nue " + ou, nus.size() <= points.size() * permis, "%d points nus sur %d %s" % [nus.size(), points.size(), nus.slice(0, 4)])


func _voisin(p: Vector3) -> bool:
	var c := Vector2i(floori(p.x / VIDE), floori(p.z / VIDE))
	for dx in [-1, 0, 1]:
		for dz in [-1, 0, 1]:
			for q: Vector3 in _cases.get(c + Vector2i(dx, dz), PackedVector3Array()):
				if a_plat(p, q) < VIDE:
					return true
	for k in 8:
		var d := Vector3.FORWARD.rotated(Vector3.UP, k * PI / 4.0) * VIDE
		var t := rayon(p + Vector3.UP * 1.2, p + Vector3.UP * 1.2 + d)
		if t and absf(t["normal"].y) < 0.5:
			return true
	return false
