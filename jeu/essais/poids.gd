extends EssaiBase
## Poids de l'image dans huit endroits fixes, quatre regards chacun, contre le budget de CONTRATS.
## La carte graphique n'existe pas ici : triangles et objets sont comptés à la main (cadre, distance, niveaux de
## détail, murs qui cachent). C'est une estimation ; le temps mesuré est celui des scripts et de la physique seuls.

const ENDROITS: Dictionary[String, Vector3] = {
	"Bab el-Bhar, dehors": Vector3(200, 12, 4), "Bab el-Bhar, dedans": Vector3(155, 12, 0), "coeur de Tunis": Vector3(0, 12, 0),
	"nord des souks": Vector3(-40, 12, -70), "Bab Jedid": Vector3(0, 12, 135), "oliveraie": Vector3(-350, 12, 330),
	"lac": Vector3(420, 12, 60), "aqueduc et sebkha": Vector3(-520, 12, -360),
}
## Triangles, objets dessinés.
const BUDGET: Dictionary[String, Array] = {
	"ville": [300000, 200], "terre": [300000, 150], "foule": [220000, 160], "corps": [220000, 160], "heros": [40000, 12],
	"cheval": [60000, 25], "decors": [120000, 120], "total": [1000000, 650],
}
const MS_MAX := 5.0
const CORPS_MAX := 40

var _mailles: Dictionary[Mesh, Array] = {}
var _debut := Time.get_ticks_msec()


func jouer() -> void:
	voir("chargement sous 20 s", Time.get_ticks_msec() - _debut < 20000, "%.1f s sans carte graphique" % ((Time.get_ticks_msec() - _debut) / 1000.0))
	if sabote:
		_saboter()
	var pires: Dictionary[String, Array] = {}
	var corps_pire := 0
	var ms_pire := 0.0
	var ou_ms := ""
	for nom: String in ENDROITS:
		var h := Monde.heros as Heros
		h.placer(_dans_la_rue(ENDROITS[nom]), 0.0)
		await secondes(0.5)
		var debut := Time.get_ticks_usec()
		var images := Engine.get_process_frames()
		await secondes(1.0)
		var ms := (Time.get_ticks_usec() - debut) / 1000.0 / maxi(Engine.get_process_frames() - images, 1)
		if ms > ms_pire:
			ms_pire = ms
			ou_ms = nom
		corps_pire = maxi(corps_pire, _corps_animes())
		for a in 4:
			h.camera.lacet = a * PI / 2.0
			await pas(4)
			var c := _compter(h.camera)
			for m: String in c:
				if not pires.has(m) or c[m][0] > pires[m][0]:
					pires[m] = [c[m][0], c[m][1], "%s, %d°" % [nom, a * 90]]
	for m: String in pires:
		var b: Array = BUDGET.get(m, [50000, 25])
		voir("poids de " + m, pires[m][0] <= b[0] and pires[m][1] <= b[1], "%d triangles sur %d, %d objets sur %d (%s)" % [pires[m][0], b[0], pires[m][1], b[1], pires[m][2]])
	voir("corps animés", corps_pire <= CORPS_MAX + 9, "%d au plus" % corps_pire)
	# À 30 images fixes par seconde, une image compte deux pas de physique : le pire cas du vrai jeu.
	voir("scripts et physique sous 5 ms", ms_pire <= MS_MAX, "%.2f ms par image (%s)" % [ms_pire, ou_ms])
	print("  mémoire hors carte graphique : %d Mo, %d nœuds, %d orphelins" % [int(Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0),
		int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT)), int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))])
	voir("aucun nœud oublié", Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT) < 1.0, Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))


## Le point de rue le plus proche : un endroit fixe peut tomber dans une maison.
func _dans_la_rue(p: Vector3) -> Vector3:
	var mieux := p
	var d := 60.0
	for n in get_tree().get_nodes_in_group(&"flanerie"):
		var q := (n as Node3D).global_position
		if a_plat(p, q) < d and absf(p.x) < 170.0 and absf(p.z) < 150.0:
			d = a_plat(p, q)
			mieux = q
	return mieux


func _saboter() -> void:
	var m := SphereMesh.new()
	m.radial_segments = 256
	m.rings = 256
	for k in 60:
		var i := MeshInstance3D.new()
		i.mesh = m
		add_child(i)
		i.global_position = Vector3(200 + k % 8, 14, 4 + k * 0.2)


func _corps_animes() -> int:
	var n := 0
	for s in tous(get_tree().root, &"Skeleton3D"):
		n += 1 if (s as Node3D).is_visible_in_tree() and s.can_process() else 0
	return n


## Par surface : triangles pleins, puis couples (écart, triangles) des niveaux de détail.
func _maille(m: Mesh) -> Array:
	if _mailles.has(m):
		return _mailles[m]
	var r: Array = []
	for s in m.get_surface_count():
		var pleins := 0
		var niveaux: Array = []
		if m is ArrayMesh:
			var a := m as ArrayMesh
			var n := a.surface_get_array_index_len(s)
			@warning_ignore("integer_division")
			pleins = (n if n > 0 else a.surface_get_array_len(s)) / 3
			for l: Dictionary in RenderingServer.mesh_get_surface(m.get_rid(), s).get("lods", []):
				@warning_ignore("integer_division")
				niveaux.append([l["edge_length"], (l["index_data"] as PackedByteArray).size() / (2 if a.surface_get_array_len(s) <= 65536 else 4) / 3])
		else:
			var t := m.surface_get_arrays(s)
			var ind: Variant = t[Mesh.ARRAY_INDEX]
			@warning_ignore("integer_division")
			pleins = ((ind as PackedInt32Array).size() if ind else (t[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()) / 3
		r.append([pleins, niveaux])
	_mailles[m] = r
	return r


## Module vers [triangles, objets dessinés] pour ce que la caméra montre.
func _compter(cam: Camera3D) -> Dictionary[String, Array]:
	var r: Dictionary[String, Array] = {"total": [0, 0]}
	var plans := cam.get_frustum()
	var oeil := cam.global_position
	# Mètres couverts par un point de l'écran à un mètre.
	var point := 2.0 * tan(deg_to_rad(cam.fov * 0.5)) / (1080.0 * float(Reglages.niveau()["echelle"]))
	for n in tous(get_tree().root, &"GeometryInstance3D"):
		var g := n as GeometryInstance3D
		if not g.is_visible_in_tree():
			continue
		var maille: Mesh = null
		var fois := 1
		var boite: AABB
		if g is MeshInstance3D:
			maille = (g as MeshInstance3D).mesh
			boite = g.global_transform * g.get_aabb()
		elif g is MultiMeshInstance3D and (g as MultiMeshInstance3D).multimesh:
			var mm := (g as MultiMeshInstance3D).multimesh
			maille = mm.mesh
			fois = mm.instance_count if mm.visible_instance_count < 0 else mm.visible_instance_count
			boite = _boite(g as MultiMeshInstance3D)
		if maille == null or fois == 0 or not _dans(plans, boite):
			continue
		var d := oeil.distance_to(boite.get_center())
		if (g.visibility_range_end > 0.0 and d > g.visibility_range_end + g.visibility_range_end_margin) or d < g.visibility_range_begin - g.visibility_range_begin_margin:
			continue
		if d > 15.0 and _cachee(oeil, boite):
			continue
		var pres := maxf(oeil.distance_to(oeil.clamp(boite.position, boite.end)), 0.1)
		var t := 0
		for s: Array in _maille(maille):
			var tri: int = s[0]
			for l: Array in s[1]:
				if l[0] * g.global_basis.get_scale().x < pres * point / g.lod_bias:
					tri = mini(tri, l[1])
			t += tri * fois
		var m := module(g)
		var c: Array = r.get_or_add(m, [0, 0])
		c[0] += t
		c[1] += maille.get_surface_count()
		r["total"][0] += t
		r["total"][1] += maille.get_surface_count()
	return r


func _boite(g: MultiMeshInstance3D) -> AABB:
	if g.multimesh.custom_aabb.has_volume():
		return g.global_transform * g.multimesh.custom_aabb
	var o := origines(g)
	if o.is_empty():
		return AABB()
	var b := AABB(o[0], Vector3.ZERO)
	for p in o:
		b = b.expand(p)
	return b.grow(g.multimesh.mesh.get_aabb().size.length() * 0.5)


func _dans(plans: Array[Plane], b: AABB) -> bool:
	for p in plans:
		if p.is_point_over(b.get_support(-p.normal)):
			return false
	return true


## Cachée si le décor arrête les rayons vers le centre et les huit coins.
func _cachee(oeil: Vector3, b: AABB) -> bool:
	if b.has_point(oeil) or b.size.length() > 60.0:
		return false
	for k in 9:
		var p := b.get_center() if k == 8 else b.get_center().lerp(b.get_endpoint(k), 0.9)
		var t := rayon(oeil, p)
		if t.is_empty() or b.grow(0.3).has_point(t["position"]):
			return false
	return true
