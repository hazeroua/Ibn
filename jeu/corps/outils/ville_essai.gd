extends EssaiBase

class Chargement extends "res://principal/principal.gd":
	func _ajouter(n: Node) -> void:
		if n.scene_file_path == "res://ville/ville.tscn":
			n.set_script(preload("res://corps/outils/ville_sans_ecran.gd"))
		super._ajouter(n)

func _derouler() -> void:
	var jeu := (load("res://principal/principal.tscn") as PackedScene).instantiate()
	if DisplayServer.get_name() == "headless":
		jeu.set_script(Chargement)
	add_child(jeu)
	await Monde.pret
	await pas(10)
	await jouer()
	finir()
