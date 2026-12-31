extends SceneTree
## Lance mesures.gd une fois les services du jeu chargés.


func _initialize() -> void:
	_lancer.call_deferred()


func _lancer() -> void:
	var s := load("res://lumiere/outils/mesures.gd") as GDScript
	if s == null or not s.can_instantiate():
		printerr("ERREUR : mesures.gd ne se compile pas")
		quit(1)
		return
	root.add_child(s.new() as Node)
