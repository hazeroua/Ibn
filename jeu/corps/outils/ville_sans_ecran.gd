extends "res://ville/ville.gd"
## Le serveur sans rendu ne conserve pas les tampons d’instances.
## Les bornes d’affichage de ces seuls lots sont inutiles sans GPU.
func _preparer_series() -> void:
	set(&"_simple",Ambiance.matiere(&"serie_loin"))
