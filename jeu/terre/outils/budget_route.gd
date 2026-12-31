extends "res://terre/outils/essai_terre.gd"

## --temoin pour la plaine vierge, --avant pour le précédent tracé aux mêmes points du monde.
var _originaux: Array[Resource] = []


func _ready() -> void:
	if "--avant" in OS.get_cmdline_user_args():
		for fichier: String in ["relief.res","semis.res","silhouettes.res","lieux.scn","navigation.scn"]:
			var r := load("res://terre/outils/.avant/"+fichier)
			if not r:
				get_tree().quit(1)
				return
			_originaux.append(r)
			r.take_over_path("res://terre/donnees/"+fichier)
	elif "--temoin" in OS.get_cmdline_user_args():
		for fichier: String in ["relief.res","semis.res","silhouettes.res"]:
			var r := load("res://terre/outils/.temoin/"+fichier)
			if not r:
				get_tree().quit(1)
				return
			_originaux.append(r)
			r.take_over_path("res://terre/donnees/"+fichier)
	super._ready()


func _essayer() -> void:
	if "--temoin" in OS.get_cmdline_user_args():
		for n in _terre.get_node(^"Lieux").get_children():
			if String(n.name).begins_with("Meules"):
				n.free()
		_terre.get(&"_village").position = Vector3.UP*10000
	var piste := preload("res://terre/outils/piste.gd").new()
	var c := Camera3D.new()
	c.fov = 60.0
	add_child(c)
	c.make_current()
	Reglages.qualite = 2
	Reglages.appliquer(false)
	await get_tree().process_frame
	for s: float in [315,746,958,1273,piste.longueur]:
		var p := _a_terre(piste.point(s) if s<piste.longueur else piste.centre+piste.lieu.puits) + Vector3.UP * 3.0
		var temps: Array[int] = []
		var tri := 0
		var appels := 0
		for i in 120:
			var a := Vector3(-1, -0.1, 0).rotated(Vector3.UP, i * TAU / 120)
			c.look_at_from_position(p, p+a)
			var t := Time.get_ticks_usec()
			_terre.call(&"_suivre", p, a)
			temps.append(Time.get_ticks_usec() - t)
			if i % 5 == 0:
				var plans := _pans(c)
				var parts: Dictionary = _terre.call(&"compter", func(b: AABB) -> bool: return _visible(b, plans))
				var total := Vector2i.ZERO
				for nom: String in parts:
					total += parts[nom]
				tri = maxi(tri, total.x)
				appels = maxi(appels, total.y)
		temps.sort()
		print("m ", s, " triangles ", tri, " appels ", appels, " CPU suivi µs médiane/p90 ", temps[60], "/", temps[108])
	get_tree().quit()
