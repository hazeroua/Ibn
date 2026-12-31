extends Node3D
## Preuve que la ville se parcourt. `node outils/godot.mjs lancer res://ville/outils/essai_ville.tscn 60`
## Des corps de la taille du héros vont de chaque porte aux grands lieux ; ceux de Barq passent les portes.

const SOL := 12.0
const DEPARTS: Dictionary[String, Vector3] = {"Bab el-Bhar": Vector3(173, SOL, 0), "Bab Jedid": Vector3(0, SOL, 153), "Bab Souika": Vector3(0, SOL, -153)}
const BUTS: Dictionary[String, Vector3] = {
	"salle de la Zitouna": Vector3(-16.5, SOL + 0.4, 12), "Kasbah, palais": Vector3(-134, SOL + 5, -6), "souk": Vector3(30, SOL, 56),
}
## Depuis Bab el-Bhar seulement.
const HAUTS: Dictionary[String, Vector3] = {
	"rempart ouest": Vector3(-168.6, SOL + 8, 40), "rempart est": Vector3(168.6, SOL + 8, 20), "terrasse de la place": Vector3(63, SOL + 4.2, 14),
	"terrasse des potiers": Vector3(44, SOL + 4.2, -35), "terrasse du sud": Vector3(40, SOL + 4.2, 136), "terrasse du nord": Vector3(42, SOL + 4.2, -136),
}


class Marcheur:
	var nom := ""
	var corps: CharacterBody3D
	var chemin := PackedVector3Array()
	var but := Vector3.ZERO
	var i := 1
	var vitesse := 5.4
	var fini := false
	var pire := 0.0
	var fige := 0.0
	var duree := 0.0


var _marcheurs: Array[Marcheur] = []
var _details := {}
var _matieres := {}
var _rates := 0
var _ville: Node3D


func _ready() -> void:
	var t := Time.get_ticks_msec()
	var scene := load("res://ville/ville.tscn") as PackedScene
	var lu := Time.get_ticks_msec()
	_ville = scene.instantiate() as Node3D
	var pose := Time.get_ticks_msec()
	add_child(_ville)
	print("chargement : %d ms lecture, %d ms fabrication, %d ms _ready" % [lu - t, pose - lu, Time.get_ticks_msec() - pose])
	_peser()
	# Le dehors, que `terre` donne dans le jeu
	for q: Vector3 in [Vector3(1, 0, 0), Vector3(-1, 0, 0), Vector3(0, 0, 1), Vector3(0, 0, -1)]:
		var b := StaticBody3D.new()
		_boite(b, Vector3(60, 1, 420) if q.x else Vector3(420, 1, 60))
		b.position = q * Vector3(174.6 + 30.0, 0, 154.6 + 30.0) + Vector3.UP * (SOL - 0.5)
		add_child(b)
	var carte := get_world_3d().navigation_map
	NavigationServer3D.map_set_use_async_iterations(carte, false)
	for r in NavigationServer3D.map_get_regions(carte):
		NavigationServer3D.region_set_use_async_iterations(r, false)
	var debut := Time.get_ticks_msec()
	while Time.get_ticks_msec() - debut < 8000:
		await get_tree().physics_frame
		if NavigationServer3D.map_get_iteration_id(carte) > 0 and range(1, 3).all(func(c: int) -> bool: return NavigationServer3D.map_get_path(carte, Vector3(30, SOL, 60), Vector3(30, SOL, 50), true, c).size() > 1):
			break
	print("navigation prête en %d ms" % (Time.get_ticks_msec() - debut))
	for q in _ville.find_children("*", "NavigationRegion3D", true, false):
		var r := q as NavigationRegion3D
		print("navigation : %s, %d polygones, limites %s, active %s, tour %d" % [r.name, r.navigation_mesh.get_polygon_count(), r.get_bounds(), NavigationServer3D.map_is_active(carte), NavigationServer3D.map_get_iteration_id(carte)])
	_faces()
	_reperes()
	_recoins()
	_lancer()


func _boite(b: StaticBody3D, taille: Vector3) -> void:
	var f := BoxShape3D.new()
	f.size = taille
	var n := CollisionShape3D.new()
	n.shape = f
	b.add_child(n)


func _peser() -> void:
	var total := 0
	var octets := 0
	for f in DirAccess.get_files_at("res://ville/fabrique/"):
		octets += FileAccess.get_file_as_bytes("res://ville/fabrique/" + f).size()
	var lignes := PackedStringArray()
	var par_couche: Dictionary[String, int] = {}
	for b in _ville.find_child("Ilots", true, false).get_children():
		var tri := 0
		var objets := 0
		for i in b.find_children("*", "MeshInstance3D", true, false):
			var maille := (i as MeshInstance3D).mesh as ArrayMesh
			for k in maille.get_surface_count():
				var n := floori(maille.surface_get_array_index_len(k) / 3.0)
				tri += n
				objets += 1
				if str(i.name).begins_with("Gros") or str(i.name).begins_with("Massif"):
					var nom := maille.surface_get_name(k)
					_matieres[nom] = _matieres.get(nom, 0) + n
				var c := str(i.name).get_slice("_", 0)
				par_couche[c] = par_couche.get(c, 0) + n
		total += tri
		if tri:
			lignes.append("%s:%dk/%d" % [str(b.name).trim_prefix("Ilot_"), roundi(tri / 1000.0), objets])
	print("îlots (triangles/objets) : ", " ".join(lignes))
	print("matières des gros : ", _matieres)
	print("total : %d triangles %s, %.1f Mo sur disque" % [total, par_couche, octets / 1e6])
	_pire_vue()


## Borne haute de ce qui se dessine : tout ce qui est à portée et dans un champ de 100 degrés, sans compter les murs qui cachent.
func _pire_vue() -> void:
	var pire := 0
	var objets := 0
	var ou := ""
	for o: Vector3 in [Vector3(35, 13.6, -4), Vector3(30, 13.6, 50), Vector3(120, 13.6, -3), Vector3(-16, 14, -15), Vector3(-168.6, 21.6, 40), Vector3(63, 17.8, 14), Vector3(0, 13.6, 120), Vector3(-60, 13.6, -52)]:
		for a in 8:
			var d := Vector2.from_angle(TAU * a / 8.0)
			var tri := 0
			var n := 0
			for q in _ville.find_children("*", "MeshInstance3D", true, false):
				var i := q as MeshInstance3D
				var e := i.global_position - o
				var loin := e.length()
				if (i.visibility_range_end > 0.0 and loin > i.visibility_range_end) or loin < i.visibility_range_begin:
					continue
				if loin > 28.0 and Vector2(e.x, e.z).normalized().dot(d) < 0.6:
					continue
				var maille := i.mesh as ArrayMesh
				for k in maille.get_surface_count():
					tri += _vus(maille, k, maxf(loin - 17.0, 1.0))
					n += 1
			if tri > pire:
				pire = tri
				objets = n
				ou = str(o)
	print("pire vue, détails réduits au loin, sans compter les murs qui cachent : %d triangles, %d objets, depuis %s" % [pire, objets, ou])


## Triangles restants à cette distance : le moteur prend le plus léger des détails qui tienne sous un pixel.
func _vus(maille: ArrayMesh, k: int, loin: float) -> int:
	var cle := [maille, k]
	if not _details.has(cle):
		_details[cle] = RenderingServer.mesh_get_surface(maille.get_rid(), k).get("lods", [])
	var n := maille.surface_get_array_index_len(k)
	var octets := 2 if maille.surface_get_array_len(k) <= 65536 else 4
	for l: Dictionary in _details[cle]:
		if float(l["edge_length"]) * 627.0 / loin <= 1.0:
			n = floori((l["index_data"] as PackedByteArray).size() / float(octets))
	return floori(n / 3.0)


## Rayons à hauteur d'yeux : chaque mur touché doit l'être par son bon côté, sinon on verrait à travers.
func _faces() -> void:
	var tris: Array[Array] = []
	for q in _ville.find_children("Gros*", "MeshInstance3D", true, false) + _ville.find_children("Massif*", "MeshInstance3D", true, false):
		var i := q as MeshInstance3D
		tris.append([i.global_position, i.mesh.generate_triangle_mesh()])
	var hasard := RandomNumberGenerator.new()
	hasard.seed = 5
	var carte := get_world_3d().navigation_map
	var envers := 0
	var touches := 0
	var vide := 0
	var exemples := PackedStringArray()
	for k in 700:
		var p := NavigationServer3D.map_get_closest_point(carte, Vector3(hasard.randf_range(-165, 165), SOL, hasard.randf_range(-145, 145)))
		if p.y > SOL + 2.0:
			continue
		p.y += 1.6
		var d := Vector3.RIGHT.rotated(Vector3.UP, hasard.randf() * TAU)
		d.y = hasard.randf_range(-0.25, 0.35)
		d = d.normalized()
		var proche := 60.0
		var n := Vector3.ZERO
		for t in tris:
			var o: Vector3 = p - t[0]
			if Vector2(o.x, o.z).length() > 85.0:
				continue
			var r: Dictionary = (t[1] as TriangleMesh).intersect_segment(o, o + d * proche)
			if r:
				proche = o.distance_to(r["position"])
				n = r["normal"]
		if n == Vector3.ZERO:
			vide += 1
			continue
		touches += 1
		if n.dot(d) > 0.0:
			envers += 1
			if exemples.size() < 8:
				exemples.append(str((p + d * proche).snappedf(0.1)))
	print("rayons : %d touchent, %d par l'envers %s, %d vers le ciel" % [touches, envers, exemples, vide])
	_voir("murs à l'endroit", envers <= touches * 0.01, envers)


func _reperes() -> void:
	var carte := get_world_3d().navigation_map
	var espace := get_world_3d().direct_space_state
	var forme := CapsuleShape3D.new()
	forme.radius = 0.25
	forme.height = 1.5
	for g: StringName in [&"etal", &"flanerie", &"lampe", &"fontaine", &"puits", &"coin", &"priere", &"ablution"]:
		var n := 0
		var coinces := PackedStringArray()
		for q in get_tree().get_nodes_in_group(g):
			n += 1
			var p := (q as Node3D).global_position
			# Le dehors immédiat des portes revient à la navigation de `terre`
			if absf(p.x) > 174.0 or absf(p.z) > 154.0:
				continue
			if g != &"lampe":
				var bout := NavigationServer3D.map_get_path(carte, Vector3(30, SOL, 5), p, true, 1)
				var retour := NavigationServer3D.map_get_path(carte, p, Vector3(30, SOL, 5), true, 1)
				if not retour.is_empty() and retour[-1].distance_to(Vector3(30, SOL, 5)) > 2.0:
					_voir("on sort de %s %s" % [g, p.snappedf(0.1)], false, retour[-1].snappedf(0.1))
				if not bout.is_empty() and bout[-1].distance_to(p) > 3.4:
					print("  sans accès : %s %s, chemin arrêté en %s" % [g, p.snappedf(0.1), bout[-1].snappedf(0.1)])
			if g in [&"lampe", &"fontaine", &"puits", &"coin"]:
				continue
			var r := PhysicsShapeQueryParameters3D.new()
			r.shape = forme
			r.transform.origin = p + Vector3.UP * 0.95
			r.collision_mask = 1
			var loin := NavigationServer3D.map_get_closest_point(carte, p).distance_to(p)
			if not espace.intersect_shape(r, 1).is_empty() or loin > (3.0 if g == &"etal" else 1.2):
				coinces.append("%s (%.1f)" % [p.snappedf(0.1), loin])
		print("repères %s : %d, mal placés : %d %s" % [g, n, coinces.size(), coinces.slice(0, 5)])
		if coinces:
			_voir("repères %s" % g, false, coinces.size())


## La place du vendeur : on n'y vient pas, on en sort en sautant le comptoir.
func _derriere_un_comptoir(p: Vector3) -> bool:
	return get_tree().get_nodes_in_group(&"etal").any(func(n: Node3D) -> bool: return _plat(n.global_position, p) < 2.0)


## Recoins : partout où un corps tient au sol, un chemin doit mener à la place. Les étals réservés sont à moins de 3 m.
func _recoins() -> void:
	var carte := get_world_3d().navigation_map
	var espace := get_world_3d().direct_space_state
	var forme := CapsuleShape3D.new()
	forme.radius = 0.32
	forme.height = 1.75
	var places := 0
	var perdus := PackedStringArray()
	var coupes := PackedStringArray()
	for x in range(-166, 167, 2):
		for z in range(-146, 147, 2):
			var bas := PhysicsRayQueryParameters3D.create(Vector3(x, SOL + 1.6, z), Vector3(x, SOL - 1, z), 1)
			var r := espace.intersect_ray(bas)
			if r.is_empty() or absf(r["position"].y - SOL) > 0.6:
				continue
			var p: Vector3 = r["position"]
			var q := PhysicsShapeQueryParameters3D.new()
			q.shape = forme
			q.transform.origin = p + Vector3.UP * 1.0
			q.collision_mask = 1
			if not espace.intersect_shape(q, 1).is_empty():
				continue
			places += 1
			var n := NavigationServer3D.map_get_closest_point(carte, p)
			if n.distance_to(p) > 2.2 and not _derriere_un_comptoir(p):
				perdus.append(str(p.snappedf(0.1)))
			elif (x + z) % 8 == 0:
				var c := NavigationServer3D.map_get_path(carte, p, Vector3(34, SOL, 0), true, 1)
				if c.is_empty() or _plat(c[-1], Vector3(34, 0, 0)) > 3.0:
					coupes.append(str(p.snappedf(0.1)))
	print("recoins : %d places au sol, %d loin de tout chemin %s, %d sans trajet vers la place %s" % [places, perdus.size(), perdus.slice(0, 12), coupes.size(), coupes.slice(0, 8)])
	_voir("aucun recoin fermé", perdus.is_empty() and coupes.is_empty(), perdus.size() + coupes.size())


func _lancer() -> void:
	for d in DEPARTS:
		for b in BUTS:
			_partir("%s vers %s" % [d, b], DEPARTS[d], BUTS[b], false)
		# Barq : au trot jusqu'à la Kasbah, et un galop droit à travers la porte
		_partir("Barq, %s vers la Kasbah" % d, DEPARTS[d], Vector3(-126, SOL + 5, -8), true)
		var axe := (DEPARTS[d] * Vector3(1, 0, 1)).normalized()
		for c: float in [-1.2, 0.0, 1.2]:
			var m := _partir("Barq au galop, %s, à %.1f m de l'axe" % [d, c], DEPARTS[d], DEPARTS[d], true, false)
			var a := DEPARTS[d] + axe * 9.0 + axe.cross(Vector3.UP) * c
			a.y = SOL
			m.chemin = PackedVector3Array([a, a - axe * 17.5])
			m.but = m.chemin[1]
			m.corps.position = a + Vector3.UP * 0.1
			m.vitesse = 11.5
	for b in HAUTS:
		_partir("Bab el-Bhar vers %s" % b, DEPARTS["Bab el-Bhar"], HAUTS[b], false)


func _partir(nom: String, a: Vector3, b: Vector3, cheval: bool, calculer := true) -> Marcheur:
	var m := Marcheur.new()
	m.nom = nom
	m.but = b
	if calculer:
		m.chemin = NavigationServer3D.map_get_path(get_world_3d().navigation_map, a, b, true, 2 if cheval else 1)
	m.corps = CharacterBody3D.new()
	m.corps.collision_layer = 0
	m.corps.collision_mask = 1
	m.corps.floor_max_angle = 0.8727
	m.corps.floor_snap_length = 0.5 if cheval else 0.35
	if cheval:
		m.vitesse = 4.2
		_capsule(m.corps, 0.4, 1.6, Transform3D(Basis.IDENTITY, Vector3(0, 0.8, 0)))
		_capsule(m.corps, 0.36, 2.2, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3(0, 1.2, 0)))
		# Le cavalier, tête comprise
		_capsule(m.corps, 0.3, 1.75, Transform3D(Basis.IDENTITY, Vector3(0, 1.85, 0)))
	else:
		_capsule(m.corps, 0.3, 1.75, Transform3D(Basis.IDENTITY, Vector3(0, 0.875, 0)))
	add_child(m.corps)
	if not calculer or m.chemin.size() > 1:
		m.corps.position = (m.chemin[0] if calculer else a) + Vector3.UP * 0.1
	else:
		_finir(m, "aucun chemin")
	_marcheurs.append(m)
	return m


func _capsule(c: CharacterBody3D, r: float, h: float, t: Transform3D) -> void:
	var f := CapsuleShape3D.new()
	f.radius = r
	f.height = h
	var n := CollisionShape3D.new()
	n.shape = f
	n.transform = t
	c.add_child(n)


func _physics_process(delta: float) -> void:
	if _marcheurs.is_empty():
		return
	var reste := 0
	for m in _marcheurs:
		if not m.fini:
			reste += 1
			_avancer(m, delta)
	if reste == 0:
		print("essai ville : ", "tout passe" if _rates == 0 else "%d raté(s)" % _rates)
		get_tree().quit(1 if _rates else 0)


func _avancer(m: Marcheur, delta: float) -> void:
	var c := m.corps
	m.duree += delta
	while m.i < m.chemin.size() - 1 and _plat(c.position, m.chemin[m.i]) < 0.5:
		m.i += 1
	var v := m.chemin[m.i] - c.position
	v.y = 0.0
	if m.i == m.chemin.size() - 1 and v.length() < 0.6:
		var bon := _plat(c.position, m.but) < 1.6 and absf(c.position.y - m.but.y) < 0.8
		_finir(m, "" if bon else "arrêté à %s au lieu de %s" % [c.position.snappedf(0.1), m.but])
		return
	var d := v.normalized()
	c.velocity = Vector3(d.x * m.vitesse, 0.0 if c.is_on_floor() else c.velocity.y - 14.0 * delta, d.z * m.vitesse)
	if m.vitesse > 4.0 and d != Vector3.ZERO:
		c.rotation.y = atan2(-d.x, -d.z)
	c.move_and_slide()
	m.fige = m.fige + delta if c.get_real_velocity().length() < 0.4 else 0.0
	if m.fige > 1.5:
		_finir(m, "coincé en %s, vers %s" % [c.position.snappedf(0.1), m.chemin[m.i].snappedf(0.1)])
	elif c.position.y < 5.0:
		_finir(m, "tombé en %s" % c.position.snappedf(0.1))
	elif m.duree > 150.0:
		_finir(m, "trop long")


func _plat(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


func _finir(m: Marcheur, raison: String) -> void:
	m.fini = true
	_voir(m.nom, raison == "", raison if raison else "%.0f s" % m.duree)


func _voir(quoi: String, bon: bool, valeur: Variant) -> void:
	if bon:
		print("oui, %s (%s)" % [quoi, valeur])
	else:
		_rates += 1
		printerr("ERREUR essai ville, %s : non (%s)" % [quoi, valeur])
