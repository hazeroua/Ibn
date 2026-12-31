extends "res://terre/outils/essai_terre.gd"
## node outils/godot.mjs lancer res://terre/outils/essai_prairie.tscn 10
## Mêmes positions et mêmes orientations pour la référence et pour le nouveau terrain.
const VUES := [Vector2(-350, 330), Vector2(240, 40), Vector2(400, 75), Vector2(620, 905),
	Vector2(620, 928), Vector2(-750, 920), Vector2(395, 95)]
const Estive := preload("res://terre/estive.gd")


class Marcheur extends CharacterBody3D:
	var monture: CharacterBody3D


func _essayer() -> void:
	var c := Camera3D.new()
	c.fov = 60.0
	c.far = 4500.0
	add_child(c)
	c.make_current()
	for niveau: int in [2, 0]:
		Reglages.qualite = niveau
		Reglages.appliquer(false)
		var sommet := Vector2i.ZERO
		var medianes: Array[int] = []
		for v: Vector2 in VUES:
			var p := Vector3(v.x, Monde.hauteur(v.x, v.y) + 2, v.y)
			var pire := Vector2i.ZERO
			var temps: Array[int] = []
			for k in 120:
				var avant := Vector3(0, -0.09, 1).normalized().rotated(Vector3.UP, k * TAU / 120)
				var q := p + Vector3(k * 0.1, 0, 0)
				c.look_at_from_position(q, q + avant)
				var t := Time.get_ticks_usec()
				_terre.call(&"_suivre", q, avant)
				temps.append(Time.get_ticks_usec() - t)
				if k % 10 == 0:
					var plans := _pans(c)
					var parts: Dictionary = _terre.call(&"compter", func(b: AABB) -> bool: return _visible(b, plans))
					var total := Vector2i.ZERO
					for nom: String in parts:
						total += parts[nom]
					if total.x > pire.x:
						pire = total
			temps.sort()
			medianes.append(temps[60])
			print("Vue ", niveau, " ", v, " ", pire, " µs médiane/p90 ", temps[60], "/", temps[108])
			if pire.x > sommet.x:
				sommet = pire
		medianes.sort()
		_voir("budget " + str(niveau), sommet.x <= 300000 and sommet.y <= 150, "%s, médiane des médianes %d µs" % [sommet, medianes[3]])
		_depuis(c, Vector2(640, 965), ^"Oasis", Vector2(625, 937))
		_depuis(c, Vector2(410, 118), ^"Lac", Vector2(395, 99))
		_depuis(c, Vector2(638, 917), ^"Oasis", Vector2(641, 940))
		_depuis(c, Vector2(395, 74), ^"Lac", Vector2(397, 96))
	var couleurs := preload("res://terre/outils/couleurs_prairie.gd").new()
	_voir("couleurs des trois lots", couleurs.controler(_terre.get(&"_pres")), couleurs.bilan)
	await _traverser(c)
	print("VERDICT prairie ", _rates, " échec(s)")
	get_tree().quit(1 if _rates else 0)


## À hauteur d'homme. Tester le dos des moutons et les épaules du berger
## contre le relief et les vraies toiles, y compris les pans sans collision.
func _depuis(c: Camera3D, depart: Vector2, nom: NodePath, cible: Vector2) -> void:
	var oeil := _a_terre(depart) + Vector3.UP * 1.8
	c.look_at_from_position(oeil, _a_terre(cible) + Vector3.UP * 0.8)
	_terre.call(&"_suivre", oeil, -c.global_basis.z)
	var estive := _terre.get_node(^"Estive")
	var troupeau := estive.get_node(nom) as Node3D
	var faces := PackedVector3Array()
	if nom == ^"Oasis":
		var toiles := estive.get_node(^"Nomades/Toiles") as MeshInstance3D
		faces = toiles.global_transform * toiles.mesh.get_faces()
	var lot := troupeau.get_child(0) as Estive.Lot
	var mm := lot.multimesh
	var vus := 0
	var profils := 0
	var plans := _pans(c)
	for j in mm.instance_count:
		var t := lot.global_transform * lot.poses[j]
		var taille := (t * mm.mesh.get_aabb()).size.y
		var dos := t * Vector3(0, 0.58, 0)
		if lot.is_visible_in_tree() and taille > 0.65 and taille < 1.32 and _degager(oeil, dos, plans, faces):
			vus += 1
			if absf(t.basis.z.normalized().dot(oeil.direction_to(dos))) < 0.8:
				profils += 1
	var berger := troupeau.get_child(3) as CorpsAnime
	var p := berger.global_position
	var bon := berger.is_visible_in_tree() and absf(p.y - Monde.hauteur(p.x, p.z)) < 0.005
	bon = bon and -berger.global_basis.z.dot(p.direction_to(troupeau.global_position)) > 0.95
	bon = bon and _degager(oeil, p + 1.4 * Vector3.UP, plans, faces)
	_voir("vue " + str(depart), vus >= 6 and profils >= 2 and bon, "%d moutons, %d profils, berger %s" % [vus, profils, bon])


func _degager(oeil: Vector3, but: Vector3, plans: Array[Plane], faces: PackedVector3Array) -> bool:
	if not _visible(AABB(but, Vector3.ZERO), plans):
		return false
	for i in range(1, 100):
		var p := oeil.lerp(but, i * 0.01)
		var ici := Vector2(p.x, p.z)
		var pacage := minf(ici.distance_to(Estive.PACAGES[0]), ici.distance_to(Estive.PACAGES[1]))
		var herbe := 0.65 * lerpf(0.23, 1.0, smoothstep(7.5, 14.0, pacage))
		if p.y < Monde.hauteur(p.x, p.z) + herbe:
			return false
	for i in range(0, faces.size(), 3):
		if Geometry3D.segment_intersects_triangle(oeil, but, faces[i], faces[i+1], faces[i+2]) != null:
			return false
	return true


func _traverser(c: Camera3D) -> void:
	var marcheur := Marcheur.new()
	var cheval := CharacterBody3D.new()
	add_child(marcheur)
	add_child(cheval)
	Monde.heros = marcheur
	Monde.barq = cheval
	marcheur.position = Vector3(619, Monde.hauteur(619, 909), 909)
	cheval.position = Vector3(622, Monde.hauteur(622, 907), 907)
	var estive := _terre.get_node(^"Estive")
	var pres: Array = _terre.get(&"_pres")
	var matiere: ShaderMaterial = pres[0].matiere
	var precedent := 0.0
	for q in 4:
		Reglages.qualite = q
		Reglages.appliquer(false)
		var portee: float = pres[2].matiere.get_shader_parameter(&"rayon")
		_voir("portée croissante, niveau %d" % q, portee >= precedent, portee)
		precedent = portee
	c.look_at_from_position(marcheur.position + Vector3(0, 2, -4), marcheur.position + Vector3(0, 0.6, 3))
	for k in 36:
		await get_tree().physics_frame
	var pas: Vector4 = matiere.get_shader_parameter(&"pas")
	var sabots: Vector4 = matiere.get_shader_parameter(&"sabots")
	_voir("deux empreintes", pas.x == 619 and sabots.x == 622 and sabots.w > pas.w, sabots)
	marcheur.monture = cheval
	_terre.call(&"_suivre", c.position, -c.basis.z)
	pas = matiere.get_shader_parameter(&"pas")
	_voir("une empreinte en selle", pas.y < -900, pas)
	var total := 0
	var ancre := true
	for lot: MultiMeshInstance3D in estive.find_children("*", "MultiMeshInstance3D", true, false):
		var mm := lot.multimesh
		total += mm.instance_count
		for i in mm.instance_count:
			var point := lot.global_transform * (lot as Estive.Lot).poses[i].origin
			ancre = ancre and absf(point.y - Monde.hauteur(point.x, point.z)) < 0.005
	_voir("animaux sur le relief", total == 28 and ancre, total)
	_voir("camp au premier plan", estive.get_node(^"Nomades/Toiles").visible and estive.get_node(^"Oasis").visible and not estive.get_node(^"Lac").visible, c.position)
	_terre.call(&"_suivre", Monde.DEPART, Vector3.LEFT)
	_voir("lots éteints à Tunis", not estive.get_node(^"Nomades/Loin").visible and not estive.get_node(^"Oasis").visible and pres[0].compter().x == 0, Monde.DEPART)
	Monde.heros = null
	Monde.barq = null
