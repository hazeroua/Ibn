extends SceneTree
## À relancer après fabrication des séries, sans fenêtre. Même calcul que le jeu,
## sans aller rechercher chaque tampon de matrices sur la carte graphique.
const SOURCE := "res://ville/series_liees.scn"
const DECORS := "res://ville/decors_lies.scn"
const SORTIE := "res://principal/series.res"

func _initialize() -> void:
	_calculer.call_deferred()

func _calculer() -> void:
	var origine := FileAccess.get_sha256(SOURCE)
	var decor := FileAccess.get_sha256(DECORS)
	var series := (load(SOURCE) as PackedScene).instantiate()
	var calcul := preload("res://principal/series.gd")
	var groupes := calcul.calculer(series)
	var ok := not groupes.is_empty() and groupes.size()==series.get_child_count()
	for ligne: Array in groupes:
		if not ligne.is_empty():
			ok = ok and ligne[0].is_finite() and not ligne[4].is_empty() and ligne[2]>0 and not ligne[3].is_empty()
	var menus := {}
	var decors := (load(DECORS) as PackedScene).instantiate()
	for i in decors.get_children():
		if i is MultiMeshInstance3D and i.multimesh.mesh.surface_get_name(0) == "menu":
			var tampon: PackedFloat32Array = i.multimesh.buffer
			ok = ok and tampon.size() == i.multimesh.instance_count * 16
			menus[i.name] = calcul.sol(i.multimesh)
	decors.free()
	ok = ok and origine==FileAccess.get_sha256(SOURCE) and decor==FileAccess.get_sha256(DECORS)
	if ok:
		var r := Resource.new()
		r.set_meta(&"source", origine)
		r.set_meta(&"decors", decor)
		r.set_meta(&"menus", menus)
		r.set_meta(&"composition",FileAccess.get_sha256(calcul.Ouvrages.COMPOSITION))
		r.set_meta(&"version",calcul.VERSION)
		r.set_meta(&"groupes",groupes)
		ok = ResourceSaver.save(r, SORTIE, ResourceSaver.FLAG_COMPRESS) == OK
		if ok:
			var relu := ResourceLoader.load(SORTIE, "", ResourceLoader.CACHE_MODE_IGNORE)
			ok = relu.get_meta(&"groupes") == groupes and relu.get_meta(&"menus") == menus
	print("Limites des séries : ",groupes.size()," lots et ",menus.size()," groupes au sol, relecture identique : ",ok)
	series.free()
	quit(0 if ok else 1)
