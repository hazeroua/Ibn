extends SceneTree
## node outils/godot.mjs script res://foule/outils/fabriquer_places.gd
## Le chargement différé laisse Godot installer les autoloads du jeu.
func _initialize() -> void:
	_fabriquer.call_deferred()

func _fabriquer() -> void:
	var debut := Time.get_ticks_msec()
	var atelier := load("res://foule/outils/atelier_places.gd") as GDScript
	if not atelier or not atelier.can_instantiate():
		quit(1)
		return
	var scene := Node3D.new()
	root.add_child(scene)
	for nom in ["terre", "ville"]:
		var decor := load("res://%s/%s.tscn" % [nom,nom]) as PackedScene
		if not decor:
			quit(1)
			return
		var module := decor.instantiate()
		scene.add_child(module)
	var source: Node = load("res://foule/outils/description.gd").new()
	scene.add_child(source)
	source.hameaux.ouvrir()
	await physics_frame
	await physics_frame
	var bon: bool = atelier.new().fabriquer(source)
	print("Fabrication des places en ", Time.get_ticks_msec()-debut, " ms")
	quit(0 if bon else 1)
