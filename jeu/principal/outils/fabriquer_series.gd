extends SceneTree
## À relancer après fabrication des séries, sans fenêtre. Même calcul que le jeu,
## sans aller rechercher chaque tampon de matrices sur la carte graphique.
const SOURCE := "res://ville/series_liees.scn"
const DECORS := "res://ville/decors_lies.scn"
const SORTIE := "res://principal/series.res"

func _initialize() -> void:
	_calculer.call_deferred()

func _calculer() -> void:
	var ville := (load("res://ville/ville.tscn") as PackedScene).instantiate()
	var series := (load(SOURCE) as PackedScene).instantiate()
	ville.add_child(series)
	ville.call(&"_preparer_series")
	var rayons: PackedFloat32Array = ville.get(&"_rayons")
	var boites: Array[AABB] = []
	var ok := series.get_child_count() == rayons.size() and not rayons.is_empty()
	for i: MultiMeshInstance3D in series.get_children():
		var m := i.multimesh
		ok = ok and m.custom_aabb.is_finite() and m.custom_aabb.get_longest_axis_size() > 0
		boites.append(m.custom_aabb)
	var menus := {}
	var decors := (load(DECORS) as PackedScene).instantiate()
	for i in decors.get_children():
		if i is MultiMeshInstance3D and i.multimesh.mesh.surface_get_name(0) == "menu":
			var tampon: PackedFloat32Array = i.multimesh.buffer
			ok = ok and tampon.size() == i.multimesh.instance_count * 16
			menus[i.name] = tampon
	decors.free()
	if ok:
		var r := Resource.new()
		r.set_meta(&"source", FileAccess.get_sha256(SOURCE))
		r.set_meta(&"decors", FileAccess.get_sha256(DECORS))
		r.set_meta(&"menus", menus)
		r.set_meta(&"boites", boites)
		r.set_meta(&"rayons", rayons)
		ok = ResourceSaver.save(r, SORTIE, ResourceSaver.FLAG_COMPRESS) == OK
		if ok:
			var relu := ResourceLoader.load(SORTIE, "", ResourceLoader.CACHE_MODE_IGNORE)
			ok = relu.get_meta(&"boites") == boites and relu.get_meta(&"rayons") == rayons and relu.get_meta(&"menus") == menus
	print("Limites des séries : ",boites.size()," lots et ",menus.size()," groupes au sol, relecture identique : ",ok)
	ville.free()
	quit(0 if ok else 1)
