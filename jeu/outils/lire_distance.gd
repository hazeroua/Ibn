extends Node
## Exercer les vrais boutons et leur effet sans modifier la partie du joueur.
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	get_window().mode = Window.MODE_WINDOWED
	get_window().position = Vector2i(-4000,-4000)
	get_window().size = Vector2i(1920,1080)
	var livre := Menu.new()
	livre.demonstration = true
	add_child(livre)
	livre.ouvrir()
	livre.reglages()
	Reglages.qualite = 4
	var correct := true
	for q in 5:
		livre._changer(0,1)
		correct = correct and Reglages.profil==q and Reglages.distance==Reglages.QUALITES[q].cran
		var distance := Reglages.distance
		var avant := Reglages.vision.projection
		livre._changer(1,1)
		correct = correct and Reglages.profil==q and Reglages.distance!=distance and avant!=Reglages.vision.projection
		livre._changer(1,-1)
	livre._choisir(1)
	for i in 36: await RenderingServer.frame_post_draw
	var fichier := OS.get_environment("VUES").path_join("reglages.png")
	var erreur := get_viewport().get_texture().get_image().save_png(fichier)
	print("Réglages ",correct," capture ",erreur)
	get_tree().quit(int(not correct or erreur!=OK))
