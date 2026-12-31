extends Node3D
## Contrôle du dehors, sans fenêtre : `node outils/godot.mjs lancer res://terre/outils/essai_terre.tscn 130` (moins : coupé avant la fin).
## 2 000 hauteurs comparées à la collision, Barq au galop jusqu'à l'oliveraie et au lac, puis les chiffres.

const POINTS := 2000
const BARQ := "res://cheval/cheval.tscn"
const Geo := preload("res://terre/outils/geo.gd")
## Les pistes suivies, comme un cavalier : nom, départ et arrivée sur chacune.
const COURSES: Dictionary[String, Array] = {
	"oliveraie": [[&"ronde", Vector2(200, 4), Vector2(0, 177)], [&"puits", Vector2(0, 177), Vector2(-70, 330)], [&"oliveraie", Vector2(-70, 330), Vector2(-300, 324)]],
	"lac": [[&"oasis", Vector2(200, 4), Vector2(235, 80)], [&"lac", Vector2(235, 80), Vector2(415, 71)]],
}

var _rates := 0
var _arrivees := 0
var _terre: Node3D


func _ready() -> void:
	var t0 := Time.get_ticks_msec()
	var scene := load("res://terre/terre.tscn") as PackedScene
	_terre = scene.instantiate() as Node3D
	add_child(_terre)
	print("chargement : %d ms" % (Time.get_ticks_msec() - t0))
	_essayer.call_deferred()


func _essayer() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame
	_comparer()
	if "--poids" in OS.get_cmdline_user_args():
		await _chiffrer()
		get_tree().quit(1 if _rates else 0)
		return
	# Les deux courses en même temps : elles partent du même endroit mais ne se gênent pas (voir _galoper).
	var carte := get_world_3d().navigation_map
	var debut := Time.get_ticks_msec()
	var but := Vector3(-300, Monde.hauteur(-300, 324), 324)
	while Time.get_ticks_msec() - debut < 15000:
		# Sans fenêtre les images défilent trop vite : on laisse aux fils le temps de finir.
		OS.delay_msec(40)
		await get_tree().physics_frame
		if NavigationServer3D.map_get_iteration_id(carte) > 0 and NavigationServer3D.map_get_closest_point(carte, but).distance_to(but) < 4.0:
			break
	print("  carte de navigation prête en %d ms" % (Time.get_ticks_msec() - debut))
	var geo := Geo.new()
	for nom in COURSES:
		var points := PackedVector2Array()
		for e: Array in COURSES[nom]:
			points.append_array(_troncon(geo.pistes[e[0]], e[1], e[2]))
		_voir("piste de la course " + nom, points.size() > 5, "%d points" % points.size())
		_galoper(nom, points)
		await get_tree().create_timer(7.0, true, true).timeout
	while _arrivees < COURSES.size():
		await get_tree().physics_frame
	_cheminer()
	await _chiffrer()
	print("essai terre : ", "tout passe" if _rates == 0 else "%d raté(s)" % _rates)
	get_tree().quit(1 if _rates else 0)


func _voir(quoi: String, bon: bool, valeur: Variant) -> void:
	if bon:
		print("  %s : oui (%s)" % [quoi, valeur])
	else:
		_rates += 1
		printerr("ERREUR terre, %s : non (%s)" % [quoi, valeur])


func _comparer() -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 7
	var espace := get_world_3d().direct_space_state
	var relief := _terre.get_node(^"Relief") as StaticBody3D
	var pire := 0.0
	var vus := 0
	for k in POINTS:
		# La moitié près de Tunis, l'autre partout.
		var e := 600.0 if k % 2 else 1930.0
		var x := r.randf_range(-e, e)
		var z := r.randf_range(-e, e)
		var q := PhysicsRayQueryParameters3D.create(Vector3(x, 700, z), Vector3(x, -60, z), Monde.COUCHE_DECOR)
		var exclus: Array[RID] = []
		# On traverse arbres et murs : seul le relief compte ici.
		for essai in 8:
			q.exclude = exclus
			var t := espace.intersect_ray(q)
			if t.is_empty():
				break
			if t["collider"] == relief:
				vus += 1
				pire = maxf(pire, absf(t["position"].y - Monde.hauteur(x, z)))
				break
			exclus.append(t["rid"])
	_voir("hauteur égale à la collision", vus == POINTS and pire < 0.02, "%d points, écart le plus grand %.4f m" % [vus, pire])
	var mur := 0.0
	for k in 400:
		var a := k / 400.0 * 4.0
		var p := Vector2(lerpf(-182, 182, fmod(a, 1.0)), 161.0) if a < 2.0 else Vector2(181.0, lerpf(-162, 162, fmod(a, 1.0)))
		if Vector2(maxf(absf(p.x) - 170.0, 0.0), maxf(absf(p.y) - 150.0, 0.0)).length() > 12.0:
			continue
		mur = maxf(mur, absf(Monde.hauteur(p.x, p.y if int(a) % 2 else -p.y) - 12.0))
	_voir("12 m au pied des murs", mur == 0.0, mur)
	_voir("creusé sous Tunis", Monde.hauteur(0, 0) == 11.0, Monde.hauteur(0, 0))
	# Le bleu de la carte chargée décide de la matière et du semis, même si
	# le générateur a changé depuis la dernière fabrication.
	var donnees := _terre.get(&"relief") as DonneesRelief
	var pixel := Vector2i(((Vector2(240, 40) + Vector2.ONE * DonneesRelief.DEMI) / DonneesRelief.PAS).round())
	var sol := donnees.sols.get_pixelv(pixel)
	_voir("chaume vers le lac", sol.b8 / 32 == Geo.Culture.BLE and sol.g * 17.0 - 4.0 >= 2.2, sol.b8)

	var semis := load("res://terre/donnees/semis.res") as DonneesSemis
	var distance_min := INF
	for tronc in semis.troncs:
		distance_min = minf(distance_min, Vector2(tronc.x, tronc.z).distance_to(Vector2(240, 40)))
	_voir("passage libre dans le chaume", distance_min >= 8.0, "%.2f m" % distance_min)
	var oliviers := 0
	for nom: StringName in [&"olivier_a", &"olivier_b"]:
		var places := semis.places[nom]
		for k in range(0, places.size(), 12):
			if Vector2(places[k + 3], places[k + 11]).distance_to(Vector2(240, 40)) < 19.0:
				oliviers += 1
	_voir("oliviers autour du chaume", oliviers >= 5, oliviers)
	var arches := _terre.get_node_or_null(^"Lieux/ArcadesLacTablier0") as MultiMeshInstance3D
	_voir("aqueduc vers le lac", arches != null and arches.multimesh.instance_count >= 8, arches)


func _a_terre(p: Vector2) -> Vector3:
	return Vector3(p.x, Monde.hauteur(p.x, p.y), p.y)


## Le morceau de piste entre deux lieux, dans le sens de la marche.
func _troncon(piste: PackedVector2Array, de: Vector2, vers: Vector2) -> PackedVector2Array:
	var a := 0
	var b := 0
	for i in piste.size():
		if piste[i].distance_to(de) < piste[a].distance_to(de):
			a = i
		if piste[i].distance_to(vers) < piste[b].distance_to(vers):
			b = i
	var t := piste.slice(mini(a, b), maxi(a, b) + 1)
	if a > b:
		t.reverse()
	return t


func _galoper(nom: String, points: PackedVector2Array) -> void:
	var barq := (load(BARQ) as PackedScene).instantiate() as CharacterBody3D
	add_child(barq)
	barq.collision_mask &= ~Monde.COUCHE_BETES
	var depart := points[0]
	barq.global_position = Vector3(depart.x, Monde.hauteur(depart.x, depart.y) + 0.2, depart.y)
	# Un cavalier endormi : sans lui, la monture n'écoute pas les ordres.
	var cavalier := (load("res://heros/heros.tscn") as PackedScene).instantiate() as Heros
	cavalier.process_mode = Node.PROCESS_MODE_DISABLED
	add_child(cavalier)
	cavalier.global_position = barq.global_position
	barq.call(&"recevoir", cavalier)
	var bloque := 0
	var total := 0
	var pire := 0
	var but := 1
	while but < points.size() and total < 60 * 120:
		var c: Vector2 = points[but]
		var v := Vector3(c.x - barq.global_position.x, 0.0, c.y - barq.global_position.z)
		if v.length() < 9.0:
			but += 1
			continue
		barq.call(&"conduire", v.normalized(), true, false)
		await get_tree().physics_frame
		total += 1
		bloque = bloque + 1 if total > 60 and barq.get_real_velocity().length() < 2.0 else 0
		pire = maxi(pire, bloque)
		if bloque > 180:
			break
	_voir("galop jusqu'à : " + nom, but == points.size(), "%.0f s, arrêt le plus long %.1f s, arrivé en %s" % [total / 60.0, pire / 60.0, barq.global_position])
	barq.queue_free()
	cavalier.free()
	_arrivees += 1


func _cheminer() -> void:
	var carte := get_world_3d().navigation_map
	for t: Array in [["Bab el-Bhar à l'oliveraie", 190, 2, -300, 324], ["Bab Jedid au puits", 0, 172, -414, 634], ["Bab Souika au village", 0, -172, -176, -606], ["Bab el-Bhar au lac", 190, 2, 415, 71], ["Bab el-Bhar à l'oasis", 190, 2, 1090, 1210]]:
		for couche: int in [1, 2]:
			var a := Vector3(t[1], Monde.hauteur(t[1], t[2]), t[2])
			var b := Vector3(t[3], Monde.hauteur(t[3], t[4]), t[4])
			var t0 := Time.get_ticks_usec()
			var c := NavigationServer3D.map_get_path(carte, a, b, true, couche)
			var fin := INF if c.is_empty() else Vector2(c[-1].x - b.x, c[-1].z - b.z).length()
			_voir("trajet %s, %s" % [t[0], "gens" if couche == 1 else "bêtes"], fin < 4.0, "%d points, finit à %.1f m, %.1f ms" % [c.size(), fin, (Time.get_ticks_usec() - t0) / 1000.0])


## Les quatre côtés de l'image en 16/9, et l'arrière. Sans fenêtre, la caméra n'a pas de vraie image.
func _pans(c: Camera3D) -> Array[Plane]:
	var b := c.global_basis
	var v := deg_to_rad(30.0)
	var l := atan(tan(v) * 16.0 / 9.0)
	var r: Array[Plane] = []
	for n: Vector3 in [Vector3(cos(l), 0, sin(l)), Vector3(-cos(l), 0, sin(l)), Vector3(0, cos(v), sin(v)), Vector3(0, -cos(v), sin(v)), Vector3(0, 0, 1)]:
		r.append(Plane((b * n).normalized(), c.global_position))
	return r


func _visible(b: AABB, plans: Array[Plane]) -> bool:
	for p in plans:
		if p.distance_to(b.get_support(-p.normal)) > 0.0:
			return false
	return true


func _chiffrer() -> void:
	var camera := Camera3D.new()
	camera.fov = 60.0
	camera.far = 4500.0
	add_child(camera)
	camera.make_current()
	for vue: Array in [["chaume vers le lac", 240, 40, 1.0, 0.0], ["devant Bab el-Bhar, vers les champs", 205, 10, 1.0, 0.6], ["dans l'oliveraie", -350, 330, 1.0, 1.0], ["champs du sud", 90, 300, -1.0, 0.3], ["rive du lac", 400, 75, 1.0, -0.1], ["plaine", -750, 920, -0.5, 1.0], ["pied de l'aqueduc", -200, 330, -0.5, 1.0]]:
		var p := Vector3(vue[1], Monde.hauteur(vue[1], vue[2]) + 2.0, vue[2])
		var pire := Vector2i.ZERO
		var detail := {}
		var duree := 0.0
		for quart in 4:
			camera.look_at_from_position(p, p + Vector3(vue[3], -0.05, vue[4]).rotated(Vector3.UP, quart * PI / 2.0))
			await get_tree().process_frame
			var t0 := Time.get_ticks_usec()
			_terre.call(&"_suivre", p + Vector3(3, 0, 0), -camera.global_basis.z)
			duree = maxf(duree, (Time.get_ticks_usec() - t0) / 1000.0)
			var plans := _pans(camera)
			var parts: Dictionary = _terre.call(&"compter", func(b: AABB) -> bool: return _visible(b, plans))
			var somme := Vector2i.ZERO
			if "--poids" in OS.get_cmdline_user_args():
				print("  ", vue[0], " : ", _terre.get_node(^"Semis").call(&"plus_lourds", 9))
			for nom: String in parts:
				somme += parts[nom]
			if somme.x > pire.x:
				pire = somme
				detail = parts
		_voir("poids, pire de quatre regards, " + vue[0], pire.x <= 300000 and pire.y <= 150, "%d triangles, %d objets, mise à jour %.1f ms ; %s" % [pire.x, pire.y, duree, detail])
		# Un tour complet à 3 degrés par image, en avançant : ce que coûte la caméra du joueur.
		var temps: Array[float] = []
		for pas in 120:
			var vers := Vector3(vue[3], -0.05, vue[4]).rotated(Vector3.UP, deg_to_rad(pas * 3.0)).normalized()
			var t1 := Time.get_ticks_usec()
			_terre.call(&"_suivre", p + Vector3(pas * 0.2, 0, 0), vers)
			temps.append((Time.get_ticks_usec() - t1) / 1000.0)
		temps.sort()
		print("    en tournant : %.1f ms au pire, %.1f ms une image sur dix, %.1f ms d'ordinaire" % [temps[-1], temps[108], temps[60]])
	var octets := 0
	for f in DirAccess.get_files_at("res://terre/donnees"):
		var o := FileAccess.open("res://terre/donnees/" + f, FileAccess.READ).get_length()
		octets += o
		if o > 500000:
			print("  %s : %.1f Mo" % [f, o / 1048576.0])
	print("  fichiers fabriqués : %.1f Mo" % (octets / 1048576.0))
