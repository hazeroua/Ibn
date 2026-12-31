extends SceneTree


func _init() -> void:
	var dossier := ProjectSettings.globalize_path("res://../.moteur/export/").simplify_path()
	preload("res://ville/outils/three/reliefs.gd").fabriquer(dossier + "/")
	quit()
