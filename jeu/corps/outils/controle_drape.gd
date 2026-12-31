extends SceneTree
## Charger les personnages après les autoloads du jeu.
func _initialize() -> void:
	_lancer.call_deferred()

func _lancer() -> void:
	var essai := load("res://corps/outils/mesure_drape.gd") as GDScript
	if not essai or not essai.can_instantiate():
		quit(1)
		return
	root.add_child(essai.new())
