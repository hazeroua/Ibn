extends SceneTree
## Fabrique Tunis une fois pour toutes et la range dans res://ville/fabrique/ et res://ville/ville.tscn.
## `node outils/godot.mjs script res://ville/outils/fabriquer_ville.gd`

const Plan := preload("res://ville/outils/plan_tunis.gd")
const Maille := preload("res://ville/outils/maille.gd")
const Socle := preload("res://ville/outils/socle.gd")
const Parcelles := preload("res://ville/outils/parcelles.gd")
const Ouvrages := preload("res://ville/outils/ouvrages.gd")
const Facades := preload("res://ville/outils/facades.gd")
const Enceinte := preload("res://ville/outils/enceinte.gd")
const Kasbah := preload("res://ville/outils/kasbah.gd")
const Souk := preload("res://ville/outils/souk.gd")
const Zitouna := preload("res://ville/outils/zitouna.gd")
const Sol := preload("res://ville/outils/sol.gd")
const Eclairage := preload("res://ville/outils/eclairage.gd")

const DOSSIER := "res://ville/fabrique/"
const NOMS: Array[String] = ["gros", "moyen", "fin", "massif", "loin"]
## Distance d'affichage depuis le centre de l'îlot, et fondu.
const PORTEES: Array[float] = [118.0, 74.0, 36.0, 0.0, 0.0]
const FONDU: Array[float] = [0.0, 10.0, 6.0, 0.0, 0.0]
## Le lointain paraît un peu avant que le vrai ne s'efface : jamais de trou.
const DEBUT_LOIN := 110.0
const COMPRIME := Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES

var m := Maille.new()
var s := Socle.new()
var _debut := 0


func _initialize() -> void:
	_fabriquer.call_deferred()


func _etape(nom: String) -> void:
	print("%6.1f s  %s" % [(Time.get_ticks_msec() - _debut) / 1000.0, nom])


func _fabriquer() -> void:
	_debut = Time.get_ticks_msec()
	var des := RandomNumberGenerator.new()
	des.seed = 732
	var o := Ouvrages.new(m, des)
	var p := Parcelles.new()
	p.decouper()
	_etape("plan : %d maisons" % p.maisons.size())
	var f := Facades.new(m, o, s, des)
	for q in p.maisons:
		f.maison(q)
	_etape("façades : %d boutiques, %d toiles, %d passages ; plus long mur nu sur rue %.2f m" % [f.boutiques, f.toiles, f.sabats, f.plus_nu])
	for q in p.maisons:
		for c in p.pieces(q):
			s.prisme(c, Plan.SOL - 0.5, Plan.SOL + q.h, q.genre == &"terrasse")
	m.massif = true
	for atelier: GDScript in [Enceinte, Kasbah, Souk, Zitouna]:
		var a: RefCounted = atelier.new(m, o, s, des)
		a.call(&"batir")
	_etape("monuments")
	Sol.new(m, o, s, des).batir(p)
	_etape("sol")
	m.massif = false
	var e := Eclairage.new(m, o, s, des)
	var essai := _dresser()
	for i in 3:
		await physics_frame
	e.espace = root.world_3d.direct_space_state
	print("          échoppes fermées : ", _fermer_echoppes(e.espace, o))
	e.batir(p)
	essai.free()
	_etape("lanternes : %d rues pavées, %d ruelles ; %d points de rue pavée éclairés sur %d" % [e.pavees, e.ruelles, e.clairs, e.points])
	_vider()
	var racine := _assembler()
	_etape("mailles")
	_eclaircir(&"flanerie", 90)
	_eclaircir(&"coin", 70)
	_naviguer(racine)
	_etape("navigation")
	_ranger(racine)
	_etape("rangé")
	quit()


## Une échoppe où le comptoir de `decors` toucherait un mur ou son voisin reste fermée : volets clos, pas de vendeur.
func _fermer_echoppes(espace: PhysicsDirectSpaceState3D, o: Ouvrages) -> Array[Vector3]:
	var closes: Array[Vector3] = []
	var gardes: Array[Vector3] = []
	var forme := BoxShape3D.new()
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = forme
	for r: Dictionary in s.reperes.duplicate():
		if r["groupe"] != &"etal" or not r["metas"].has("large"):
			continue
		var p: Vector3 = r["p"]
		var large := float(r["metas"]["large"])
		var k := clampf((large - 0.12) / 2.4, 0.74, 1.0)
		var t := Transform3D(Basis(Vector3.UP, r["angle"]), p)
		forme.size = Vector3(2.38, 1.28, 1.2) * k
		q.transform = t * Transform3D(Basis.IDENTITY, Vector3(0, 0.85, -1.03) * k)
		var centre := q.transform.origin
		if espace.intersect_shape(q, 1).is_empty() and gardes.all(func(g: Vector3) -> bool: return g.distance_to(centre) > 2.6):
			gardes.append(centre)
			continue
		closes.append(p.snappedf(0.1))
		s.reperes.erase(r)
		m.ici(p.x, p.z)
		m.repere = t * Transform3D(Basis(Vector3.UP, PI), Vector3.ZERO)
		o.porte(0, large - 0.05, 2.35, 0.75, Ouvrages.BLEU)
		s.boite(m.repere * Transform3D(Basis.IDENTITY, Vector3(0, 1.2, 0.8)), Vector3(large, 2.4, 0.2))
	return closes


## Les solides de la ville, le temps de mesurer ce que chaque lanterne éclaire.
func _dresser() -> Node3D:
	var racine := Node3D.new()
	for k in s.formes:
		var b := StaticBody3D.new()
		for f: Array in s.formes[k]:
			var c := CollisionShape3D.new()
			c.shape = f[0]
			c.transform = f[1]
			b.add_child(c)
		racine.add_child(b)
	root.add_child(racine)
	return racine


func _vider() -> void:
	DirAccess.make_dir_recursive_absolute(DOSSIER)
	for f in DirAccess.get_files_at(DOSSIER):
		DirAccess.remove_absolute(DOSSIER + f)


func _assembler() -> Node3D:
	var racine := Node3D.new()
	racine.name = "Ilots"
	var corps: Dictionary[Vector2i, StaticBody3D] = {}
	for k: Vector2i in s.formes.keys() + s.sols.keys():
		if corps.has(k):
			continue
		var b := StaticBody3D.new()
		b.name = "Ilot_%d_%d" % [k.x, k.y]
		b.collision_layer = 1
		b.collision_mask = 0
		_ajouter(racine, b, racine)
		corps[k] = b
		for f: Array in s.formes.get(k, []):
			_forme(racine, b, f[0], f[1])
		if s.sols.has(k):
			var c := ConcavePolygonShape3D.new()
			c.set_faces(s.sols[k])
			_forme(racine, b, c, Transform3D.IDENTITY)
		var e := s.ecran(k)
		if e:
			var i := OccluderInstance3D.new()
			i.name = "Ecran"
			i.occluder = e
			_ajouter(b, i, racine)
	var groupes: Dictionary[String, Array] = {}
	for l: Maille.Lot in m.lots.values():
		if l.points.is_empty():
			continue
		var g := "%d_%d_%d" % [l.couche, l.case.x, l.case.y]
		if not groupes.has(g):
			groupes[g] = []
		groupes[g].append(l)
	for g in groupes:
		_image(racine, corps, g, groupes[g])
	return racine


func _forme(racine: Node3D, b: StaticBody3D, forme: Shape3D, t: Transform3D) -> void:
	var c := CollisionShape3D.new()
	c.shape = forme
	c.transform = t
	_ajouter(b, c, racine)


func _ajouter(parent: Node, n: Node, racine: Node) -> void:
	parent.add_child(n, true)
	n.owner = racine


func _image(racine: Node3D, corps: Dictionary[Vector2i, StaticBody3D], nom: String, lots: Array) -> void:
	var premier: Maille.Lot = lots[0]
	var couche := premier.couche
	var pas := Maille.PAS[couche]
	var centre := Vector3((premier.case.x + 0.5) * pas, Plan.SOL, (premier.case.y + 0.5) * pas)
	var im := ImporterMesh.new()
	for l: Maille.Lot in lots:
		var t := []
		t.resize(Mesh.ARRAY_MAX)
		for i in l.points.size():
			l.points[i] -= centre
		t[Mesh.ARRAY_VERTEX] = l.points
		t[Mesh.ARRAY_NORMAL] = l.normales
		t[Mesh.ARRAY_TANGENT] = l.tangentes
		t[Mesh.ARRAY_COLOR] = l.teintes
		t[Mesh.ARRAY_TEX_UV] = l.uv
		t[Mesh.ARRAY_INDEX] = l.indices
		im.add_surface(Mesh.PRIMITIVE_TRIANGLES, t, [], {}, null, l.matiere, COMPRIME)
	if couche != Maille.Couche.FIN:
		im.generate_lods(25.0, 60.0, [])
	var maille := im.get_mesh()
	var chemin := "%s%s_%s.res" % [DOSSIER, NOMS[couche], nom.substr(2)]
	ResourceSaver.save(maille, chemin, ResourceSaver.FLAG_COMPRESS)
	maille.take_over_path(chemin)
	var i := MeshInstance3D.new()
	i.name = "%s_%s" % [NOMS[couche].capitalize(), nom.substr(2)]
	i.mesh = maille
	i.position = centre
	if couche == Maille.Couche.LOIN:
		i.visibility_range_begin = DEBUT_LOIN
	elif couche == Maille.Couche.GROS:
		i.visibility_range_end = PORTEES[couche]
	elif couche != Maille.Couche.MASSIF:
		i.visibility_range_end = PORTEES[couche]
		i.visibility_range_end_margin = FONDU[couche]
		i.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	if couche == Maille.Couche.FIN or couche == Maille.Couche.LOIN:
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var k := Socle.case(centre.x, centre.z)
	_ajouter(corps.get(k, racine), i, racine)


func _naviguer(racine: Node3D) -> void:
	for q in s.reperes:
		var t := Transform3D(Basis(Vector3.UP, q["angle"]), q["p"])
		var metas: Dictionary = q["metas"]
		if q["groupe"] == &"etal":
			s.reserver(t, float(metas["large"]) + 0.1, 1.4, 1.7)
		elif q["groupe"] == &"coin" and not metas.has("arbre"):
			var demi := float(metas["taille"]) * 0.5
			s.reserver(t, demi * 2.0, demi, demi)
	var source := NavigationMeshSourceGeometryData3D.new()
	source.add_faces(s.nav, Transform3D.IDENTITY)
	# Les gens (couche 1), puis les bêtes (couche 2), qui veulent plus de place.
	for q: Array in [["gens", 1, 0.5, 2.0], ["betes", 2, 1.25, 3.0]]:
		if q[1] == 2:
			_fermer_ruelles()
			source.clear()
			source.add_faces(s.nav, Transform3D.IDENTITY)
		var n := NavigationMesh.new()
		n.cell_size = 0.25
		n.cell_height = 0.25
		n.agent_radius = q[2]
		n.agent_height = q[3]
		n.agent_max_climb = 0.25
		n.agent_max_slope = 45.0
		n.region_min_size = 12.0
		n.edge_max_error = 1.0
		n.filter_baking_aabb = AABB(Vector3(-178, 10, -158), Vector3(356, 22, 316))
		NavigationServer3D.bake_from_source_geometry_data(n, source)
		var chemin := "%snavigation_%s.res" % [DOSSIER, q[0]]
		ResourceSaver.save(n, chemin, ResourceSaver.FLAG_COMPRESS)
		n.take_over_path(chemin)
		var r := NavigationRegion3D.new()
		r.name = "Navigation_" + str(q[0])
		r.navigation_layers = q[1]
		r.navigation_mesh = n
		_ajouter(racine, r, racine)
		print("          navigation %s : %d polygones" % [q[0], n.get_polygon_count()])


## Un cheval ne tourne pas dans une ruelle : elles sont hors de ses trajets, sauf là où une vraie rue les croise.
func _fermer_ruelles() -> void:
	var larges: Array[Array] = Plan.RUES.filter(func(r: Array) -> bool: return r[0] > 3.3)
	for r in Plan.RUES:
		if r[0] > 3.3:
			continue
		var pts := Plan.points(r)
		for k in pts.size() - 1:
			var l := pts[k].distance_to(pts[k + 1])
			var u := (pts[k + 1] - pts[k]) / l
			for i in int(l):
				var c := pts[k] + u * (i + 0.5)
				if larges.all(func(g: Array) -> bool: return _ecart(c, Plan.points(g)) > g[0] / 2.0 + 0.6) and not Plan.PLACE.grow(1.0).has_point(c):
					s.reserver(Transform3D(Basis(Vector3.UP, atan2(u.x, u.y)), Vector3(c.x, Plan.SOL, c.y)), r[0], 0.4, 0.4)


func _ecart(c: Vector2, pts: PackedVector2Array) -> float:
	var d := INF
	for k in pts.size() - 1:
		d = minf(d, c.distance_to(Geometry2D.get_closest_point_to_segment(c, pts[k], pts[k + 1])))
	return d


func _ranger(racine: Node3D) -> void:
	_sceller(racine, DOSSIER + "ilots.scn")
	var reperes := Node3D.new()
	reperes.name = "Reperes"
	var compte: Dictionary[StringName, int] = {}
	for r in s.reperes:
		var groupe: StringName = r["groupe"]
		compte[groupe] = compte.get(groupe, 0) + 1
		var n := Marker3D.new()
		n.name = "%s_%d" % [groupe, compte[groupe]]
		n.position = r["p"]
		n.rotation.y = r["angle"]
		n.add_to_group(groupe, true)
		var metas: Dictionary = r["metas"]
		for cle: String in metas:
			n.set_meta(StringName(cle), metas[cle])
		_ajouter(reperes, n, reperes)
	_sceller(reperes, DOSSIER + "reperes.scn")
	print("repères : ", compte)
	var ville := FileAccess.open("res://ville/ville.tscn", FileAccess.WRITE)
	ville.store_string("""[gd_scene load_steps=4 format=3]

[ext_resource type="Script" path="res://ville/ville.gd" id="1"]
[ext_resource type="PackedScene" path="res://ville/fabrique/ilots.scn" id="2"]
[ext_resource type="PackedScene" path="res://ville/fabrique/reperes.scn" id="3"]

[node name="Ville" type="Node3D"]
script = ExtResource("1")

[node name="Ilots" parent="." instance=ExtResource("2")]

[node name="Reperes" parent="." instance=ExtResource("3")]
""")
	ville.close()


## Garde `combien` repères d'un groupe, bien répartis : d'abord très espacés, puis de moins en moins.
## Dans le cœur (place, mosquée, souk) l'écart exigé est deux fois plus petit.
func _eclaircir(groupe: StringName, combien: int) -> void:
	var tous := s.reperes.filter(func(r: Dictionary) -> bool: return r["groupe"] == groupe)
	# La mosquée garde tout ce qu'on y a posé
	var gardes: Array[Dictionary] = []
	gardes.assign(tous.filter(func(r: Dictionary) -> bool: return Plan.ZITOUNA.has_point(Vector2(r["p"].x, r["p"].z))))
	var ecart := 60.0
	while gardes.size() < mini(combien, tous.size()) and ecart > 1.0:
		for r: Dictionary in tous:
			if gardes.size() >= combien:
				break
			var p: Vector3 = r["p"]
			var e := ecart * (0.45 if Rect2(-50, -36, 110, 128).has_point(Vector2(p.x, p.z)) else 1.0)
			if gardes.all(func(g: Dictionary) -> bool: return (g["p"] as Vector3).distance_to(p) > e):
				gardes.append(r)
		ecart *= 0.85
	s.reperes = s.reperes.filter(func(r: Dictionary) -> bool: return r["groupe"] != groupe or r in gardes)


func _sceller(n: Node, chemin: String) -> void:
	var p := PackedScene.new()
	p.pack(n)
	var e := ResourceSaver.save(p, chemin, ResourceSaver.FLAG_COMPRESS)
	if e != OK:
		printerr("ERREUR : ", chemin, " ", error_string(e))
	n.free()
