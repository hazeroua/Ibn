extends SceneTree
## Où l'on peut marcher dehors : autour de Tunis et le long des pistes, pour les gens et pour les bêtes.
## `donnees/navigation.scn`. À refaire après semis, lieux et ville.
##   node outils/godot.mjs script res://terre/outils/fabriquer_navigation.gd

const GeoTerre := preload("res://terre/outils/geo.gd")
const DONNEES := "res://terre/donnees/"
const CARREAU := 125.0
const DEMI := CARREAU * 0.5
const TOUR := 170.0
const COULOIR := 22.0
const MARGE := 4.0
## Nom, couche, rayon, hauteur.
const CORPS: Array[Array] = [["Gens", 1, 0.5, 1.75], ["Betes", 2, 1.25, 2.5]]

var _relief: DonneesRelief
var _geo := GeoTerre.new()
var _route := preload("res://terre/outils/piste.gd").new()
var _obstacles: Dictionary[Vector2i, PackedVector3Array] = {}
var _faits := 0


func _initialize() -> void:
	var t0 := Time.get_ticks_msec()
	_relief = load(DONNEES + "relief.res") as DonneesRelief
	_rassembler()
	var racine := Node3D.new()
	racine.name = "Navigation"
	var travaux: Array[NavigationRegion3D] = []
	# Tout se compte en demi-carreaux. Ceux des bêtes sont décalés d'un cran : deux cartes aux mêmes bords se gêneraient.
	for c in CORPS:
		for tj in 32:
			for ti in 32:
				var i: int = ti * 2 + int(c[1]) - 1
				var j: int = tj * 2 + int(c[1]) - 1
				var faces := _terrain(i, j)
				if faces.is_empty():
					continue
				for q: Vector2i in [Vector2i(0, 0), Vector2i(1, 0), Vector2i(0, 1), Vector2i(1, 1)]:
					faces.append_array(_obstacles.get(Vector2i(i, j) + q, PackedVector3Array()))
				var source := NavigationMeshSourceGeometryData3D.new()
				source.add_faces(faces, Transform3D.IDENTITY)
				var n := NavigationMesh.new()
				n.cell_size = 0.25
				n.cell_height = 0.25
				n.agent_radius = c[2]
				n.agent_height = c[3]
				n.agent_max_climb = 0.25
				n.agent_max_slope = 40.0
				n.region_min_size = 12.0
				n.edge_max_error = 3.0
				n.detail_sample_distance = 48.0
				n.detail_sample_max_error = 5.0
				n.border_size = MARGE
				n.filter_baking_aabb = AABB(Vector3(i * DEMI - DonneesRelief.DEMI - MARGE, -20.0, j * DEMI - DonneesRelief.DEMI - MARGE), Vector3(CARREAU + MARGE * 2.0, 360.0, CARREAU + MARGE * 2.0))
				var r := NavigationRegion3D.new()
				r.name = "%s_%d_%d" % [c[0], i, j]
				r.navigation_mesh = n
				r.navigation_layers = c[1]
				travaux.append(r)
				NavigationServer3D.bake_from_source_geometry_data_async(n, source, func() -> void: _faits += 1)
	print("carreaux à cuire : %d, %d ms" % [travaux.size(), Time.get_ticks_msec() - t0])
	while _faits < travaux.size():
		await process_frame
	var polygones := 0
	for r in travaux:
		var n := r.navigation_mesh.get_polygon_count()
		if n == 0:
			r.free()
			continue
		polygones += n
		racine.add_child(r)
		r.owner = racine
	# Aux portes, la ville s'arrête au mur et le dehors un peu après : un lien les réunit.
	for p: Array in [["BabElBhar", Vector3(163, 12, 0), Vector3(177, 12, 0)], ["BabJedid", Vector3(0, 12, 143), Vector3(0, 12, 157)], ["BabSouika", Vector3(0, 12, -143), Vector3(0, 12, -157)]]:
		var l := NavigationLink3D.new()
		l.name = p[0]
		l.start_position = p[1]
		l.end_position = p[2]
		l.navigation_layers = 3
		racine.add_child(l)
		l.owner = racine
	var s := PackedScene.new()
	s.pack(racine)
	var e := ResourceSaver.save(s, DONNEES + "navigation.scn", ResourceSaver.FLAG_COMPRESS)
	print("navigation : %s, %d régions, %d polygones, %.1f Mo, %d ms" % [error_string(e), racine.get_child_count(), polygones,
		FileAccess.open(DONNEES + "navigation.scn", FileAccess.READ).get_length() / 1048576.0, Time.get_ticks_msec() - t0])
	racine.free()
	quit()


## Le relief d un carreau qui commence au demi-carreau (ti, tj), une maille sur deux, là où l'on a le droit d'aller.
func _terrain(ti: int, tj: int) -> PackedVector3Array:
	var faces := PackedVector3Array()
	var c := Vector2((ti + 1) * DEMI - DonneesRelief.DEMI, (tj + 1) * DEMI - DonneesRelief.DEMI)
	var points := PackedVector2Array()
	for nom in _geo.pistes:
		for p in _geo.pistes[nom]:
			if maxf(absf(p.x - c.x), absf(p.y - c.y)) < CARREAU * 0.5 + COULOIR + MARGE:
				points.append(p)
	for p in _route.points:
		if p.distance_squared_to(c) < pow(CARREAU+MARGE,2):
			points.append(p)
	var place := _route.lieu.replat
	var village := c.distance_to(_route.centre) < place + CARREAU
	if not village and points.is_empty() and GeoTerre.distance_mur(c.x, c.y) > TOUR + CARREAU:
		return faces
	for j in range(maxi(tj * 32 - 2, 0), mini(tj * 32 + 66, DonneesRelief.CASES), 2):
		for i in range(maxi(ti * 32 - 2, 0), mini(ti * 32 + 66, DonneesRelief.CASES), 2):
			var x := (i + 1) * DonneesRelief.PAS - DonneesRelief.DEMI
			var z := (j + 1) * DonneesRelief.PAS - DonneesRelief.DEMI
			var d := GeoTerre.distance_mur(x, z)
			var au_village := village and Vector2(x,z).distance_to(_route.centre) < place
			if d < 2.0 or not (d < TOUR or au_village or _proche(points, Vector2(x, z))):
				continue
			var v: Array[Vector3] = []
			for q: Vector2i in [Vector2i(0, 0), Vector2i(2, 0), Vector2i(0, 2), Vector2i(2, 2)]:
				v.append(Vector3((i + q.x) * DonneesRelief.PAS - DonneesRelief.DEMI, _relief.hauteurs[(j + q.y) * DonneesRelief.COTE + i + q.x], (j + q.y) * DonneesRelief.PAS - DonneesRelief.DEMI))
			if minf(minf(v[0].y, v[1].y), minf(v[2].y, v[3].y)) < -0.3:
				continue
			faces.append_array([v[0], v[1], v[2], v[1], v[3], v[2]])
	return faces


func _proche(points: PackedVector2Array, p: Vector2) -> bool:
	for q in points:
		if q.distance_squared_to(p) < COULOIR * COULOIR:
			return true
	return false


func _rassembler() -> void:
	var semis := load(DONNEES + "semis.res") as DonneesSemis
	for t in semis.troncs:
		_boite(Transform3D(Basis.IDENTITY, Vector3(t.x, t.y + 1.0, t.z)), Vector3(t.w * 1.8, 3.4, t.w * 1.8))
	var murets := semis.places[&"muret"]
	for i in range(0, murets.size(), 12):
		_boite(Transform3D(Basis(Vector3(murets[i], 0, murets[i + 8]).normalized(), Vector3.UP, Vector3(-murets[i + 8], 0, murets[i]).normalized()), Vector3(murets[i + 3], murets[i + 7] + 0.3, murets[i + 11])), Vector3(3.0, 2.0, 0.6))
	var lieux := (load(DONNEES + "lieux.scn") as PackedScene).instantiate()
	for c: CollisionShape3D in lieux.find_children("*", "CollisionShape3D", true, false):
		if c.shape is BoxShape3D:
			_boite(c.transform, (c.shape as BoxShape3D).size)
		else:
			var y := c.shape as CylinderShape3D
			_boite(c.transform, Vector3(y.radius * 1.9, y.height, y.radius * 1.9))
	lieux.free()
	var camp := (load(DONNEES + "camp.scn") as PackedScene).instantiate() as StaticBody3D
	for c: CollisionShape3D in camp.find_children("*", "CollisionShape3D", true, false):
		_boite(camp.transform * c.transform, (c.shape as BoxShape3D).size)
	camp.free()
	# Les tours et contreforts du rempart débordent sur la campagne.
	var ville := (load("res://fabrique/solides.scn") as PackedScene).instantiate()
	for c: CollisionShape3D in ville.find_children("*", "CollisionShape3D", true, false):
		if c.shape is BoxShape3D and GeoTerre.distance_mur(c.position.x, c.position.z) > -14.0:
			_boite(c.transform, (c.shape as BoxShape3D).size)
	ville.free()


## Boîte pleine, faces dehors, rangée dans chaque carreau qu'elle touche.
func _boite(t: Transform3D, taille: Vector3) -> void:
	var p: Array[Vector3] = []
	for y: float in [-0.5, 0.5]:
		for c: Vector2 in [Vector2(-0.5, -0.5), Vector2(0.5, -0.5), Vector2(0.5, 0.5), Vector2(-0.5, 0.5)]:
			p.append(t * (Vector3(c.x, y, c.y) * taille))
	var f := PackedVector3Array()
	for k in 4:
		var q := (k + 1) % 4
		f.append_array([p[k], p[q], p[q + 4], p[k], p[q + 4], p[k + 4]])
	f.append_array([p[4], p[5], p[6], p[4], p[6], p[7]])
	var r := taille.length() * 0.5 + MARGE
	for j in range(floori((t.origin.z - r + DonneesRelief.DEMI) / DEMI), floori((t.origin.z + r + DonneesRelief.DEMI) / DEMI) + 1):
		for i in range(floori((t.origin.x - r + DonneesRelief.DEMI) / DEMI), floori((t.origin.x + r + DonneesRelief.DEMI) / DEMI) + 1):
			var c := Vector2i(i, j)
			if not _obstacles.has(c):
				_obstacles[c] = PackedVector3Array()
			_obstacles[c].append_array(f)
